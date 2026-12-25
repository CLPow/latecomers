const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (buf) => { let s = ''; for (const x of new Uint8Array(buf)) s += String.fromCharCode(x); return btoa(s); };
const un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const ECDH = { name: 'ECDH', namedCurve: 'P-256' };
const AGAIN_MS = 2000;
const HELD = 12;
const rooms = new Map();
const pairs = new Map();

function roomOf(game, code) {
  const id = `${game}:${code}`;
  if (!rooms.has(id)) {
    rooms.set(id, (async () => {
      const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
      const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('latecomers/' + game), iterations: 210000 }, base, 384));
      return { topic: 'lc2/' + [...bits.slice(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join(''), auth: bits.slice(16) };
    })());
  }
  return rooms.get(id);
}
function pairOf(who) {
  if (!pairs.has(who)) {
    pairs.set(who, crypto.subtle.generateKey(ECDH, false, ['deriveBits']).then(async (k) => ({ key: k.privateKey, pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)) })));
  }
  return pairs.get(who);
}
const aes = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function session(pair, theirs, auth, cid) {
  const pub = await crypto.subtle.importKey('raw', un64(theirs), ECDH, false, []);
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, pair.key, 256);
  const base = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: auth, info: enc.encode('lc:' + cid) }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(key, way, n, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(`${way}:${n}`) }, key, enc.encode(text));
  return { n, i: b64(iv), d: b64(d) };
}
async function open(key, way, m) {
  return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(m.i), additionalData: enc.encode(`${way}:${m.n}`) }, key, un64(m.d)));
}

export const canSeal = () => !!globalThis.crypto?.subtle;

export class SealedLink {
  constructor(raw, { game, role, cid, code }) {
    Object.assign(this, { raw, role, cid, handlers: {}, inQ: Promise.resolve(), outQ: Promise.resolve(), held: [], peers: new Map(), askAt: new Map(), n: 0, top: 0, roomTop: 0, helloAt: 0, over: false });
    this.room = roomOf(game, code);
    this.pair = pairOf(role === 'host' ? 'host:' + code : cid);
    if (role === 'host') { this.roomRaw = crypto.getRandomValues(new Uint8Array(32)); this.roomKey = aes(this.roomRaw); }
    raw.on('connect', () => this.room.then(() => this.emit('connect')));
    raw.on('offline', () => this.emit('offline'));
    raw.on('message', (topic, data) => { this.inQ = this.inQ.then(() => this.take(topic, data)).catch(() => {}); });
  }

  get connected() { return this.raw.connected; }

  get options() { return this.raw.options; }

  on(ev, fn) { (this.handlers[ev] ||= []).push(fn); return this; }

  emit(ev, ...a) { for (const fn of this.handlers[ev] || []) fn(...a); }

  async subscribe(topics, opts, cb) {
    const { topic } = await this.room;
    const list = this.role === 'host' ? topic + '/up' : [topic + '/down', `${topic}/to/${this.cid}`];
    this.raw.subscribe(list, opts, (err) => { if (!err && this.role !== 'host') this.hello(); cb?.(err); });
  }

  async post(to, obj) {
    const { topic } = await this.room;
    if (!this.over && this.raw.connected) this.raw.publish(topic + to, JSON.stringify(obj), { qos: 0 });
  }

  async hello() {
    if (Date.now() - this.helloAt < AGAIN_MS) return;
    this.helloAt = Date.now();
    await this.post('/up', { c: this.cid, h: (await this.pair).pub });
  }

  publish(topic, payload) {
    if (this.role === 'host') {
      const to = topic.split('/to/')[1];
      this.outQ = this.outQ.then(async () => {
        if (!to) { await this.post('/down', await seal(await this.roomKey, 'b', ++this.n, payload)); return; }
        const p = this.peers.get(to);
        if (p) await this.post('/to/' + to, await seal(p.key, 'd', ++p.n, payload));
      }).catch(() => {});
      return;
    }
    if (!this.key) {
      if (!/"ping":1/.test(payload)) this.held = [...this.held, payload].slice(-HELD);
      this.hello();
      return;
    }
    this.outQ = this.outQ.then(async () => this.post('/up', { c: this.cid, ...await seal(this.key, 'u', ++this.n, payload) })).catch(() => {});
  }

  async take(topic, data) {
    const m = JSON.parse(typeof data === 'string' ? data : dec.decode(data));
    if (!m || typeof m !== 'object') return;
    if (this.role === 'host') await this.fromGuest(m); else await this.fromHost(topic, m);
  }

  async fromGuest(m) {
    const cid = m.c;
    if (typeof cid !== 'string' || !/^[a-z0-9]{6,40}$/.test(cid)) return;
    let p = this.peers.get(cid);
    if (typeof m.h === 'string') {
      if (p && p.pub !== m.h) return;
      if (!p) {
        if (this.peers.size > 200) return;
        p = { pub: m.h, key: await session(await this.pair, m.h, (await this.room).auth, cid), n: 0, top: 0 };
        this.peers.set(cid, p);
      }
      await this.post('/to/' + cid, { h: (await this.pair).pub, r: await seal(p.key, 'r', ++p.n, b64(this.roomRaw)) });
      return;
    }
    if (!p) {
      if (Date.now() - (this.askAt.get(cid) || 0) < AGAIN_MS) return;
      if (this.askAt.size > 500) this.askAt.clear();
      this.askAt.set(cid, Date.now());
      await this.post('/to/' + cid, { again: 1 });
      return;
    }
    if (!(m.n > p.top)) return;
    const text = await open(p.key, 'u', m);
    p.top = m.n;
    const env = JSON.parse(text);
    if (env.cid === cid) this.emit('message', 'up', text);
  }

  async fromHost(topic, m) {
    if (m.again) { this.key = null; await this.hello(); return; }
    if (typeof m.h === 'string') {
      const key = await session(await this.pair, m.h, (await this.room).auth, this.cid);
      const raw = un64(await open(key, 'r', m.r));
      if (this.hostPub !== m.h) { this.top = 0; this.hostPub = m.h; }
      if (m.r.n <= this.top) return;
      this.top = m.r.n;
      const id = b64(raw);
      if (this.roomId !== id) { this.roomId = id; this.roomTop = 0; this.roomKey = await aes(raw); }
      this.key = key;
      const wait = this.held;
      this.held = [];
      for (const x of wait) this.publish('', x);
      return;
    }
    const all = topic.endsWith('/down');
    if (!this.key || !(m.n > (all ? this.roomTop : this.top))) return;
    let text;
    try { text = await open(all ? await this.roomKey : this.key, all ? 'b' : 'd', m); } catch { await this.hello(); return; }
    if (all) this.roomTop = m.n; else this.top = m.n;
    this.emit('message', all ? 'down' : 'to', text);
  }

  end(force) {
    const go = () => { this.over = true; this.raw.end(force); };
    if (force === false) this.outQ = this.outQ.then(go, go); else go();
  }
}
