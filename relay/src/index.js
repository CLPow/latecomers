import { DurableObject } from 'cloudflare:workers';
import { GAME_IDS, PAST } from '../../shared/games.js';

const GAMES = [...GAME_IDS, ...PAST.map((g) => g.id)];

const ALLOWED_ORIGINS = [/^https:\/\/clpow\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
const MAX_MESSAGE = 256 * 1024;
const KEEP_DAYS = 90;
const HITS_PER_MINUTE = 150;
const KINDS = ['visit', 'host', 'join', 'game', 'start', 'finish', 'rejoin', 'backup'];
const QUIET = ['start', 'finish', 'rejoin', 'backup'];
const MAX_SNAP = 1000 * 1024;
const GONE_MS = 18000;
const QUICK_MS = 15000;
const STALE_MS = 35000;
const GRANT_MS = 20000;
const WAIT_MS = 15 * 60000;
const MAX_SOCKETS = 64;
const CROWDED = 40;
const DEAD_MS = 60000;
const VOICE_PER_SEC = 60;
const MSGS_PER_SEC = 120;
const BYTES_PER_SEC = 1024 * 1024;
const MAX_BODY = 8000;
const OWNER_MS = 3 * 3600 * 1000;
const HOUR = 3600 * 1000;
const IDLE_MS = 10000;
const SAVE_MS = 30000;
const SEND_MS = 5 * 60000;
const BEAT_MS = 3000;
const LIMITS = { hours: 13000 / 0.128 / 3600, requests: 100000 };
const utcDay = (t) => new Date(t).toISOString().slice(0, 10);
const BOT_UA = /bot|crawl|spider|slurp|headless|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|slack|curl|wget|python|node-fetch|undici|axios|go-http|java\/|lighthouse|pagespeed|phantom|puppeteer|playwright|selenium/i;

const allowed = (origin) => ALLOWED_ORIGINS.some((re) => re.test(origin || ''));

function cors(origin, res) {
  const h = new Headers(res.headers);
  if (allowed(origin)) {
    h.set('Access-Control-Allow-Origin', origin);
    h.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    h.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    h.set('Access-Control-Max-Age', '86400');
    h.set('Vary', 'Origin');
  }
  return new Response(res.body, { status: res.status, headers: h });
}

function sameKey(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function readBody(request) {
  if (Number(request.headers.get('Content-Length')) > MAX_BODY) return {};
  try {
    const body = JSON.parse((await request.text()).slice(0, MAX_BODY));
    return body && typeof body === 'object' ? body : {};
  } catch { return {}; }
}

const cleanName = (n) => String(n || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 24);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    if (url.pathname === '/') return new Response('The Latecomers relay is running.');

    if (url.pathname === '/whichgame') {
      if (request.method === 'OPTIONS') return cors(origin, new Response(null, { status: 204 }));
      if (!allowed(origin)) return new Response('Forbidden origin', { status: 403 });
      const code = String(url.searchParams.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
      if (code.length !== 5) return cors(origin, Response.json({ game: null }));
      const stats = env.STATS.get(env.STATS.idFromName('global'));
      const game = await stats.gameFor(code);
      return cors(origin, Response.json({ game }, { headers: { 'Cache-Control': 'no-store' } }));
    }

    if (url.pathname === '/alive') {
      if (request.method === 'OPTIONS') return cors(origin, new Response(null, { status: 204 }));
      if (!allowed(origin)) return new Response('Forbidden origin', { status: 403 });
      const game = url.searchParams.get('game');
      const code = String(url.searchParams.get('code') || '');
      if (!GAMES.includes(game) || !/^[A-Z0-9]{5}$/.test(code)) return cors(origin, Response.json({ alive: false }));
      const alive = await env.ROOMS.get(env.ROOMS.idFromName(`${game}:${code}`)).alive();
      return cors(origin, Response.json({ alive }, { headers: { 'Cache-Control': 'no-store' } }));
    }

    if (url.pathname === '/hit' || url.pathname === '/feedback' || url.pathname === '/stats' || url.pathname === '/stats/reset') {
      if (request.method === 'OPTIONS') return cors(origin, new Response(null, { status: 204 }));
      const stats = env.STATS.get(env.STATS.idFromName('global'));
      if (url.pathname === '/feedback') {
        if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
        if (!allowed(origin)) return new Response('Forbidden origin', { status: 403 });
        const body = await readBody(request);
        const ua = request.headers.get('User-Agent') || '';
        if (!ua || BOT_UA.test(ua) || body.wd) return cors(origin, new Response(null, { status: 204 }));
        const text = String(body.text || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 1000);
        if (text.length < 3) return cors(origin, new Response('Too short', { status: 400 }));
        const cf = request.cf || {};
        const ok = await stats.feedback({
          game: GAMES.includes(body.game) ? body.game : 'hub',
          ip: request.headers.get('CF-Connecting-IP') || 'unknown',
          name: cleanName(body.name),
          contact: String(body.contact || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80),
          rating: Math.max(0, Math.min(5, Math.round(Number(body.rating) || 0))),
          text,
          country: cf.country || '',
          city: cf.city || '',
          ua: ua.slice(0, 300),
        });
        return cors(origin, new Response(null, { status: ok ? 204 : 429 }));
      }
      if (url.pathname === '/hit') {
        if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
        if (!allowed(origin)) return new Response('Forbidden origin', { status: 403 });
        const body = await readBody(request);
        const kind = KINDS.includes(body.kind) ? body.kind : 'visit';
        const ua = request.headers.get('User-Agent') || '';
        if (!ua || BOT_UA.test(ua) || body.wd) return cors(origin, new Response(null, { status: 204 }));
        const cf = request.cf || {};
        if (!GAMES.includes(body.game)) return cors(origin, new Response('Unknown game', { status: 400 }));
        await stats.hit({
          game: body.game,
          ip: request.headers.get('CF-Connecting-IP') || 'unknown',
          kind,
          name: cleanName(body.name),
          room: String(body.room || '').replace(/[^A-Z0-9]/g, '').slice(0, 5),
          players: Math.max(0, Math.min(64, Number(body.players) || 0)),
          country: cf.country || '',
          city: cf.city || '',
          ua: ua.slice(0, 300),
        });
        return cors(origin, new Response(null, { status: 204 }));
      }
      const auth = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      if (!env.ADMIN_KEY || !sameKey(auth, env.ADMIN_KEY)) return cors(origin, new Response('Unauthorized', { status: 401 }));
      if (url.pathname === '/stats/reset') {
        if (request.method !== 'POST') return cors(origin, new Response('Method not allowed', { status: 405 }));
        await stats.reset();
        return cors(origin, new Response(null, { status: 204 }));
      }
      if (request.method !== 'GET') return cors(origin, new Response('Method not allowed', { status: 405 }));
      const game = GAMES.includes(url.searchParams.get('game')) ? url.searchParams.get('game') : '';
      return cors(origin, Response.json(await stats.report(game), { headers: { 'Cache-Control': 'no-store' } }));
    }

    const match = url.pathname.match(/^\/room\/([a-z-]+)\/([A-Z0-9]{5})$/);
    if (!match || !GAMES.includes(match[1])) return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (!allowed(origin)) return new Response('Forbidden origin', { status: 403 });
    const room = env.ROOMS.get(env.ROOMS.idFromName(match[1] + ':' + match[2]));
    return room.fetch(request);
  },
};

export class Stats extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.recent = new Map();
    this.sql.exec(`CREATE TABLE IF NOT EXISTS visitors (
      game TEXT NOT NULL, ip TEXT NOT NULL, visits INTEGER NOT NULL DEFAULT 0, hosts INTEGER NOT NULL DEFAULT 0, joins INTEGER NOT NULL DEFAULT 0,
      games INTEGER NOT NULL DEFAULT 0, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL, country TEXT, city TEXT, last_ua TEXT, last_name TEXT, PRIMARY KEY (game, ip))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS names (
      game TEXT NOT NULL, name TEXT NOT NULL, ip TEXT NOT NULL, hosts INTEGER NOT NULL DEFAULT 0, joins INTEGER NOT NULL DEFAULT 0, games INTEGER NOT NULL DEFAULT 0,
      first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL, last_room TEXT, PRIMARY KEY (game, name, ip))`);
    this.sql.exec('CREATE TABLE IF NOT EXISTS events (ts INTEGER NOT NULL, game TEXT NOT NULL, ip TEXT NOT NULL, kind TEXT NOT NULL, name TEXT, room TEXT, players INTEGER)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS events_ts ON events (ts)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS feedback (ts INTEGER NOT NULL, game TEXT NOT NULL, ip TEXT NOT NULL, name TEXT, contact TEXT, rating INTEGER, text TEXT NOT NULL, country TEXT, city TEXT, ua TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS usage (day TEXT NOT NULL, game TEXT NOT NULL, ms REAL NOT NULL DEFAULT 0, requests REAL NOT NULL DEFAULT 0, PRIMARY KEY (day, game))');
    this.fbRecent = new Map();
    this.busyAt = 0;
    ctx.blockConcurrencyWhile(async () => {
      if (await ctx.storage.getAlarm() === null) await ctx.storage.setAlarm(Date.now() + 24 * HOUR);
    });
  }

  spend(day, game, ms, requests) {
    this.sql.exec('INSERT INTO usage (day, game, ms, requests) VALUES (?, ?, ?, ?) ON CONFLICT(day, game) DO UPDATE SET ms = ms + excluded.ms, requests = requests + excluded.requests', day, game, ms, requests);
  }

  busy() {
    const now = Date.now();
    this.spend(utcDay(now), 'stats', Math.min(IDLE_MS, now - this.busyAt), 1);
    this.busyAt = now;
  }

  async use(u) {
    this.busy();
    this.spend(u.day, u.game, u.ms, u.joins + (u.msgs + u.beats) / 20);
  }

  usage() {
    const days = this.sql.exec('SELECT day, SUM(ms) / 3600000 AS hours, SUM(requests) AS requests FROM usage WHERE day >= ? GROUP BY day ORDER BY day', utcDay(Date.now() - 13 * 86400000)).toArray();
    return { limits: LIMITS, today: utcDay(Date.now()), days };
  }

  async alarm() {
    this.busy();
    this.prune();
    await this.ctx.storage.setAlarm(Date.now() + 24 * HOUR);
  }

  prune() {
    const cut = Date.now() - KEEP_DAYS * 86400000;
    this.sql.exec('DELETE FROM events WHERE ts < ?', cut);
    this.sql.exec('DELETE FROM visitors WHERE last_seen < ?', cut);
    this.sql.exec('DELETE FROM names WHERE last_seen < ?', cut);
    this.sql.exec('DELETE FROM feedback WHERE ts < ?', cut);
    this.sql.exec('DELETE FROM usage WHERE day < ?', utcDay(cut));
  }

  limited(ip, now) {
    const list = (this.recent.get(ip) || []).filter((t) => now - t < 60000);
    if (list.length >= HITS_PER_MINUTE) return true;
    list.push(now);
    this.recent.set(ip, list);
    if (this.recent.size > 5000) this.recent.clear();
    return false;
  }

  async gameFor(code) {
    this.busy();
    const row = this.sql.exec("SELECT game FROM events WHERE kind = 'host' AND room = ? AND ts > ? ORDER BY ts DESC LIMIT 1", code, Date.now() - 12 * 3600 * 1000).toArray()[0];
    return row ? row.game : null;
  }

  async hit({ game, ip, kind, name, room, players, country, city, ua }) {
    this.busy();
    const now = Date.now();
    if (this.limited(ip, now)) return;
    if (QUIET.includes(kind)) {
      this.sql.exec('INSERT INTO events (ts, game, ip, kind, name, room, players) VALUES (?, ?, ?, ?, NULL, ?, ?)', now, game, ip, kind, room || null, players || null);
      return;
    }
    const col = kind === 'host' ? 'hosts' : kind === 'join' ? 'joins' : kind === 'game' ? 'games' : 'visits';
    this.sql.exec(
      `INSERT INTO visitors (game, ip, first_seen, last_seen, country, city, last_ua, last_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(game, ip) DO UPDATE SET last_seen = excluded.last_seen, country = excluded.country, city = excluded.city,
         last_ua = excluded.last_ua, last_name = COALESCE(excluded.last_name, visitors.last_name)`,
      game, ip, now, now, country, city, ua, name || null,
    );
    this.sql.exec(`UPDATE visitors SET ${col} = ${col} + 1 WHERE game = ? AND ip = ?`, game, ip);
    if (name && kind !== 'visit') {
      this.sql.exec(
        `INSERT INTO names (game, name, ip, first_seen, last_seen, last_room) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(game, name, ip) DO UPDATE SET last_seen = excluded.last_seen, last_room = excluded.last_room`,
        game, name, ip, now, now, room || null,
      );
      this.sql.exec(`UPDATE names SET ${col} = ${col} + 1 WHERE game = ? AND name = ? AND ip = ?`, game, name, ip);
    }
    this.sql.exec('INSERT INTO events (ts, game, ip, kind, name, room, players) VALUES (?, ?, ?, ?, ?, ?, ?)', now, game, ip, kind, name || null, room || null, players || null);
  }

  async feedback({ game, ip, name, contact, rating, text, country, city, ua }) {
    this.busy();
    const now = Date.now();
    const list = (this.fbRecent.get(ip) || []).filter((t) => now - t < 3600000);
    if (list.length >= 6) return false;
    list.push(now);
    this.fbRecent.set(ip, list);
    if (this.fbRecent.size > 5000) this.fbRecent.clear();
    this.sql.exec('INSERT INTO feedback (ts, game, ip, name, contact, rating, text, country, city, ua) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', now, game, ip, name || null, contact || null, rating || null, text, country, city, ua);
    return true;
  }

  async reset() {
    this.sql.exec('DELETE FROM feedback');
    this.sql.exec('DELETE FROM visitors');
    this.sql.exec('DELETE FROM names');
    this.sql.exec('DELETE FROM events');
    this.recent.clear();
  }

  async report(game) {
    this.busy();
    const f = game ? 'WHERE game = ?' : '';
    const g = game ? [game] : [];
    const V = `(SELECT ip, SUM(visits) AS visits, SUM(hosts) AS hosts, SUM(joins) AS joins, SUM(games) AS games,
        MIN(first_seen) AS first_seen, MAX(last_seen) AS last_seen, group_concat(DISTINCT game) AS game_list,
        (SELECT country FROM visitors x WHERE x.ip = v0.ip ORDER BY last_seen DESC LIMIT 1) AS country,
        (SELECT city FROM visitors x WHERE x.ip = v0.ip ORDER BY last_seen DESC LIMIT 1) AS city,
        (SELECT last_ua FROM visitors x WHERE x.ip = v0.ip ORDER BY last_seen DESC LIMIT 1) AS last_ua,
        (SELECT last_name FROM visitors x WHERE x.ip = v0.ip ORDER BY last_seen DESC LIMIT 1) AS last_name
      FROM visitors v0 ${f} GROUP BY ip)`;
    const N = `(SELECT * FROM names ${f})`;
    const visitors = this.sql.exec(`SELECT v.*, (SELECT group_concat(name, ', ') FROM (SELECT DISTINCT name FROM ${N} WHERE ip = v.ip ORDER BY last_seen DESC)) AS names
      FROM ${V} v ORDER BY v.last_seen DESC`, ...g, ...g).toArray();
    const players = this.sql.exec(`SELECT n.name, COUNT(DISTINCT n.ip) AS ip_count, group_concat(DISTINCT n.ip) AS ips, group_concat(DISTINCT n.game) AS game_list,
        SUM(n.hosts) AS hosts, SUM(n.joins) AS joins, SUM(n.games) AS games, MIN(n.first_seen) AS first_seen, MAX(n.last_seen) AS last_seen,
        (SELECT country FROM visitors WHERE ip = (SELECT ip FROM names WHERE name = n.name ORDER BY last_seen DESC LIMIT 1) ORDER BY last_seen DESC LIMIT 1) AS country,
        (SELECT city FROM visitors WHERE ip = (SELECT ip FROM names WHERE name = n.name ORDER BY last_seen DESC LIMIT 1) ORDER BY last_seen DESC LIMIT 1) AS city,
        (SELECT last_ua FROM visitors WHERE ip = (SELECT ip FROM names WHERE name = n.name ORDER BY last_seen DESC LIMIT 1) ORDER BY last_seen DESC LIMIT 1) AS last_ua,
        (SELECT last_room FROM names WHERE name = n.name ORDER BY last_seen DESC LIMIT 1) AS last_room
      FROM ${N} n GROUP BY n.name ORDER BY last_seen DESC`, ...g).toArray();
    const since = Date.now() - 60 * 86400000;
    const ef = game ? 'AND game = ?' : '';
    const days = this.sql.exec(
      `SELECT date(ts / 1000, 'unixepoch') AS day,
              SUM(kind = 'visit') AS visits, SUM(kind = 'host') AS hosts, SUM(kind = 'join') AS joins, SUM(kind = 'game') AS games,
              COUNT(DISTINCT ip) AS unique_ips, COUNT(DISTINCT name) AS unique_names
       FROM events WHERE ts >= ? ${ef} GROUP BY day ORDER BY day`,
      since, ...g,
    ).toArray();
    const recent = this.sql.exec(`SELECT ts, game, ip, kind, name, room, players FROM events WHERE kind NOT IN ('visit', 'rejoin', 'backup') ${ef} ORDER BY ts DESC LIMIT 200`, ...g).toArray();
    const totals = this.sql.exec(`SELECT COUNT(*) AS unique_ips, COALESCE(SUM(visits), 0) AS visits, COALESCE(SUM(hosts), 0) AS hosts,
      COALESCE(SUM(joins), 0) AS joins, COALESCE(SUM(games), 0) AS games, (SELECT COUNT(DISTINCT name) FROM ${N}) AS names FROM ${V}`, ...g, ...g).one();
    const byGame = this.sql.exec(`SELECT game, COUNT(DISTINCT ip) AS unique_ips, SUM(visits) AS visits, SUM(hosts) AS hosts, SUM(joins) AS joins, SUM(games) AS games
      FROM visitors GROUP BY game`).toArray();
    const feedback = this.sql.exec(`SELECT ts, game, ip, name, contact, rating, text, country, city, ua FROM feedback ${game ? 'WHERE game = ?' : ''} ORDER BY ts DESC LIMIT 500`, ...g).toArray();
    const health = this.sql.exec(`WITH r AS (SELECT game, room, date(ts / 1000, 'unixepoch') AS day, SUM(kind = 'start') AS starts, SUM(kind = 'finish') AS finishes
        FROM events WHERE kind IN ('start', 'finish') AND room IS NOT NULL GROUP BY game, room)
      SELECT e.game, SUM(e.kind = 'start') AS starts, SUM(e.kind = 'finish') AS finishes, AVG(CASE WHEN e.kind = 'start' THEN e.players END) AS avg_players,
        SUM(e.kind = 'rejoin') AS rejoins, SUM(e.kind = 'backup') AS backups,
        SUM(e.kind = 'join' AND e.ts >= (SELECT MIN(ts) FROM events WHERE kind = 'start')) AS joins,
        (SELECT COUNT(*) FROM r WHERE r.game = e.game AND starts > 0) AS rooms, (SELECT COUNT(*) FROM r WHERE r.game = e.game AND starts > 1) AS replays
      FROM events e ${game ? 'WHERE e.game = ?' : ''} GROUP BY e.game HAVING starts > 0 OR rejoins > 0 OR backups > 0 ORDER BY starts DESC`, ...g).toArray();
    return { usage: this.usage(), health, generated: Date.now(), game: game || 'all', totals, byGame, days, visitors, players, recent, feedback };
  }
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rates = new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('hb', 'hb'));
    this.busyAt = 0;
    ctx.blockConcurrencyWhile(async () => { this.used = await ctx.storage.get('used') || this.blank(); });
  }

  blank(game = '') {
    const now = Date.now();
    return { game, day: utcDay(now), ms: 0, msgs: 0, beats: 0, joins: 0, from: now, savedAt: now };
  }

  meter(what) {
    const now = Date.now();
    const u = this.used;
    u.ms += Math.min(IDLE_MS, now - this.busyAt);
    this.busyAt = now;
    if (what && what !== 'closed') u[what]++;
    const last = what === 'closed';
    if (!last && now - u.savedAt < SAVE_MS) return;
    u.beats += (this.ctx.getWebSockets().length * (now - u.savedAt)) / BEAT_MS;
    u.savedAt = now;
    this.ctx.waitUntil(last || now - u.from > SEND_MS || u.day !== utcDay(now) ? this.sendUse() : this.ctx.storage.put('used', u));
  }

  async sendUse() {
    const u = this.used;
    if (!u.game) return;
    this.used = this.blank(u.game);
    try {
      await this.env.STATS.get(this.env.STATS.idFromName('global')).use(u);
    } catch {
      for (const k of ['ms', 'msgs', 'beats', 'joins']) this.used[k] += u[k];
    }
    await this.ctx.storage.put('used', this.used);
  }

  async owns(key) {
    const owner = await this.ctx.storage.get('owner');
    if (owner && owner.key !== key && Date.now() - owner.at < OWNER_MS) return false;
    if (key) {
      await this.ctx.storage.put('owner', { key, at: Date.now() });
      await this.ctx.storage.setAlarm(Date.now() + HOUR);
    }
    return true;
  }

  async alarm() {
    this.meter();
    const owner = await this.ctx.storage.get('owner');
    if (!owner) return;
    if (this.hosts().length) await this.ctx.storage.put('owner', { ...owner, at: Date.now() });
    else if (Date.now() - owner.at > OWNER_MS) { await this.sendUse(); await this.ctx.storage.deleteAll(); return; }
    await this.ctx.storage.setAlarm(Date.now() + HOUR);
  }

  flooding(ws, size) {
    const sec = Math.floor(Date.now() / 1000);
    let r = this.rates.get(ws);
    if (!r || r.sec !== sec) this.rates.set(ws, r = { sec, n: 0, bytes: 0 });
    r.n++;
    r.bytes += size;
    return r.n > MSGS_PER_SEC || r.bytes > BYTES_PER_SEC;
  }

  hosts() {
    return this.ctx.getWebSockets('host');
  }

  async awayFor() {
    const list = this.hosts().filter((s) => s.readyState === 1);
    if (!list.length) return Date.now() - (await this.ctx.storage.get('gone') || 0);
    const last = Math.max(this.hostAt || 0, ...list.map((s) => Math.max(this.ctx.getWebSocketAutoResponseTimestamp(s)?.getTime() || 0, s.deserializeAttachment()?.at || 0)));
    return Date.now() - last;
  }

  async waiting() {
    const snap = await this.ctx.storage.get('snap');
    return !!snap && Date.now() - (await this.ctx.storage.get('gone') || snap.at) < WAIT_MS;
  }

  async alive() {
    this.meter();
    return this.hosts().some((s) => s.readyState === 1) || await this.waiting();
  }

  prune() {
    for (const s of this.ctx.getWebSockets()) {
      if (this.ctx.getTags(s)[0] === 'host') continue;
      const at = this.ctx.getWebSocketAutoResponseTimestamp(s)?.getTime();
      if (at && Date.now() - at > DEAD_MS) { try { s.close(4002, 'Silent'); } catch { /* already closed */ } }
    }
  }

  async keep(snap) {
    if (typeof snap === 'string') {
      if (snap.length > MAX_SNAP) return;
      try { await this.ctx.storage.put('snap', { d: snap, at: Date.now() }); } catch { /* storage busy, the next snapshot follows in seconds */ }
      return;
    }
    await this.ctx.storage.delete('snap');
    const out = JSON.stringify({ t: 'closed' });
    for (const s of this.ctx.getWebSockets()) if (this.ctx.getTags(s)[0] !== 'host') this.trySend(s, out);
  }

  async claim(ws, key) {
    if (!/^[a-z0-9]{16,40}$/i.test(key)) return;
    const up = this.hosts().filter((s) => s.readyState === 1);
    const passed = await this.ctx.storage.get('handoff');
    if (!passed && await this.awayFor() < (!up.length ? GONE_MS : up.every((s) => s.deserializeAttachment()?.quick) ? QUICK_MS : STALE_MS)) return;
    const snap = await this.ctx.storage.get('snap');
    const grant = await this.ctx.storage.get('grant');
    if (!snap || (grant && grant.key !== key && Date.now() - grant.at < GRANT_MS)) return;
    await this.ctx.storage.put({ grant: { key, at: Date.now() }, owner: { key, at: Date.now() } });
    this.trySend(ws, JSON.stringify({ t: 'takeover', snap: snap.d }));
  }

  async fetch(request) {
    const url = new URL(request.url);
    this.used.game = url.pathname.split('/')[2];
    this.meter('joins');
    const role = url.searchParams.get('role');
    const cid = (url.searchParams.get('cid') || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
    if (role !== 'host' && role !== 'client') return new Response('Unknown role', { status: 400 });
    const key = (url.searchParams.get('hk') || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
    if (role === 'host' && !await this.owns(key)) {
      const [there, here] = Object.values(new WebSocketPair());
      here.accept();
      here.close(4001, 'This room has another host');
      return new Response(null, { status: 101, webSocket: there });
    }
    if (role === 'client' && (!cid || (this.hosts().length === 0 && !await this.waiting()))) return new Response('Room not found', { status: 404 });
    if (this.ctx.getWebSockets().length > CROWDED) this.prune();
    if (role === 'client' && this.ctx.getWebSockets('c:' + cid).length === 0 && this.ctx.getWebSockets().length >= MAX_SOCKETS) return new Response('Room is full', { status: 429 });
    const [client, server] = Object.values(new WebSocketPair());
    if (role === 'host') {
      for (const old of this.hosts()) {
        try { old.close(old.deserializeAttachment()?.key === key ? 4000 : 4001, 'Replaced by a new host connection'); } catch { /* already closed */ }
      }
      this.ctx.acceptWebSocket(server, ['host']);
      server.serializeAttachment({ key, at: Date.now(), quick: url.searchParams.get('beat') === '3' });
      await this.ctx.storage.delete(['gone', 'grant', 'handoff']);
    } else {
      for (const old of this.ctx.getWebSockets('c:' + cid)) {
        try { old.close(4000, 'Replaced'); } catch { /* already closed */ }
      }
      this.ctx.acceptWebSocket(server, ['c:' + cid]);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, data) {
    this.meter('msgs');
    if (typeof data !== 'string') return;
    const tag = this.ctx.getTags(ws)[0];
    if (data.length > (tag === 'host' ? MAX_SNAP * 2 : MAX_MESSAGE)) return;
    if (tag === 'host') {
      this.hostAt = Date.now();
      let msg;
      try { msg = JSON.parse(data); } catch { return; }
      if (!msg || typeof msg !== 'object') return;
      if ('snap' in msg) { await this.keep(msg.snap); return; }
      if (msg.handoff) {
        if (!await this.ctx.storage.get('snap')) return;
        await this.ctx.storage.put('handoff', true);
        const out = JSON.stringify({ t: 'handoff' });
        for (const s of this.ctx.getWebSockets()) if (this.ctx.getTags(s)[0] !== 'host') this.trySend(s, out);
        return;
      }
      if (data.length > MAX_MESSAGE) return;
      if (typeof msg.to === 'string' && typeof msg.d === 'string') {
        for (const s of this.ctx.getWebSockets('c:' + msg.to)) this.trySend(s, msg.d);
      } else if (typeof msg.b === 'string') {
        for (const s of this.ctx.getWebSockets()) if (this.ctx.getTags(s)[0] !== 'host') this.trySend(s, msg.b);
      }
      return;
    }
    let env;
    try { env = JSON.parse(data); } catch { return; }
    if (!env || typeof env !== 'object' || Array.isArray(env)) return;
    if (this.flooding(ws, data.length)) return;
    if (env.vo && typeof env.vo === 'object') {
      const att = ws.deserializeAttachment() || {};
      const now = Date.now();
      const sec = Math.floor(now / 1000);
      if (att.vs !== sec) { att.vs = sec; att.vn = 0; }
      if (++att.vn > VOICE_PER_SEC) return;
      if (att.from && att.from !== env.vo.from) return;
      if (typeof env.vo.from === 'string') att.from = env.vo.from.slice(0, 64);
      if (env.vo.k === 'join' || env.vo.k === 'here') att.call = true;
      if (env.vo.k === 'leave') att.call = false;
      ws.serializeAttachment(att);
      const frame = env.vo.k === 'f';
      const cid = tag.slice(2);
      const raw = JSON.stringify(env.vo);
      const toHost = JSON.stringify({ cid, m: env.vo });
      for (const s of this.ctx.getWebSockets()) {
        if (s === ws) continue;
        if (this.ctx.getTags(s)[0] === 'host') { this.trySend(s, toHost); continue; }
        if (frame && !s.deserializeAttachment()?.call) continue;
        this.trySend(s, raw);
      }
      return;
    }
    if (typeof env.claim === 'string') { await this.claim(ws, env.claim); return; }
    if (env.quiet) {
      ws.serializeAttachment({ ...(ws.deserializeAttachment() || {}), quiet: true });
      return;
    }
    env.cid = tag.slice(2);
    const out = JSON.stringify(env);
    for (const h of this.hosts()) this.trySend(h, out);
  }

  webSocketClose(ws, code) {
    this.gone(ws);
    try { ws.close(code === 1005 ? 1000 : code, 'Closing'); } catch { /* already closed */ }
  }

  webSocketError(ws) {
    this.gone(ws);
  }

  gone(ws) {
    if (this.ctx.getWebSockets().some((s) => s !== ws && s.readyState === 1)) this.meter();
    else this.meter('closed');
    const tag = this.ctx.getTags(ws)[0];
    if (tag === 'host') { if (!this.hosts().some((s) => s !== ws && s.readyState === 1)) this.ctx.waitUntil(this.ctx.storage.put('gone', Date.now())); return; }
    if (!tag) return;
    if (ws.deserializeAttachment()?.quiet) return;
    const cid = tag.slice(2);
    if (this.ctx.getWebSockets(tag).some((s) => s !== ws && s.readyState === 1)) return;
    for (const h of this.hosts()) this.trySend(h, JSON.stringify({ cid, bye: true }));
  }

  trySend(ws, data) {
    try { ws.send(data); } catch { /* socket closing */ }
  }
}
