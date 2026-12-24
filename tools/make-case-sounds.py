"""Usage: python -I tools/make-case-sounds.py <recordings> <music> <voices> <case>"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
SR = 44100
REC, MUS, VOX, CASE = sys.argv[1:5]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'velvet-case', 'cases', CASE)
SHEET = json.load(open(os.path.join(HERE, 'cases', CASE + '.sound.json'), encoding='utf8'))
bad = []


def read(p, af='', ch=2):
    cmd = ['ffmpeg', '-v', 'error', '-i', p] + (['-af', af] if af else []) + ['-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, ch).copy()


def filt(x, af):
    if not af:
        return x
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', str(x.shape[1]), '-ar', str(SR), '-i', '-', '-af', af, '-f', 'f32le', '-ac', str(x.shape[1]), '-ar', str(SR), '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, x.shape[1]).copy()


def write(name, x, rate='64k', ch=1, ar=SR):
    p = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    peak = np.abs(x).max()
    if peak > .89:
        x = x * (.89 / peak)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', str(x.shape[1]), '-ar', str(SR), '-i', '-', '-ac', str(ch), '-ar', str(ar), '-c:a', 'libmp3lame', '-b:a', rate, p], input=x.astype(np.float32).tobytes(), check=True)
    return len(x) / SR


def weigh(x):
    return filt(x, 'highpass=f=90,treble=g=3:f=2000')


def smooth(x, n=441):
    c = np.concatenate([[0], np.cumsum(np.pad(np.abs(x).astype(np.float64), (n // 2, n - n // 2 - 1)))])
    return (c[n:] - c[:-n]) / n


def loud(x, win=.4, top=.1):
    w = weigh(x).mean(1)
    n = int(win * SR)
    if len(w) < n:
        w = np.pad(w, (0, n - len(w)))
    c = np.concatenate([[0], np.cumsum(w.astype(np.float64) ** 2)])
    e = ((c[n:] - c[:-n]) / n)[::441]
    return 10 * np.log10(np.sort(e)[-max(1, int(len(e) * top)):].mean() + 1e-12)


def fade(x, a=.004, b=.12):
    x = x.copy()
    n, m = min(len(x), int(a * SR)), min(len(x), int(b * SR))
    x[:n] *= np.linspace(0, 1, n)[:, None]
    x[-m:] *= (np.cos(np.linspace(0, np.pi, m)) * .5 + .5)[:, None]
    return x


def cut(c):
    p = next((os.path.join(d, c['src'] + e) for d in (REC, MUS) for e in ('.mp3', '.wav', '.ogg') if os.path.exists(os.path.join(d, c['src'] + e))), None)
    if not p:
        raise FileNotFoundError(c['src'])
    x = read(p)
    if c.get('hp', 60):
        x = filt(x, f"highpass=f={c.get('hp', 60)}")
    if c.get('whole'):
        return x
    n = int(c.get('dur', 2) * SR)
    if 'at' in c:
        s = int(c['at'] * SR)
    else:
        env = smooth(np.abs(x).mean(1))
        if c.get('pick') == 'loud':
            hop, cs = 2205, np.concatenate([[0], np.cumsum(env)])
            i0 = int(np.argmax([cs[min(len(env), i + n)] - cs[i] for i in range(0, max(1, len(env) - n), hop)])) * hop
            env2 = env[i0:i0 + n]
        else:
            i0, env2 = 0, env
        s = i0 + int(np.argmax(env2 > env2.max() * .12)) - int(.03 * SR)
    return x[max(0, s):max(0, s) + n]


def cue(k, c):
    parts = c.get('mix') or [c]
    total = None
    for q in parts:
        y = filt(cut(q), q.get('af', ''))
        y = fade(y, q.get('in', .004), q.get('out', .15 if not q.get('whole') else .01))
        y = y * 10 ** ((q.get('db', 0) + (-20 - loud(y))) / 20) if 'mix' in c else y
        d = int(q.get('off', 0) * SR)
        if total is None:
            total = np.zeros((0, 2), np.float32)
        if len(total) < d + len(y):
            total = np.pad(total, ((0, d + len(y) - len(total)), (0, 0)))
        total[d:d + len(y)] += y
    if 'mix' in c:
        total = filt(total, c.get('af', ''))
    g = 10 ** ((c.get('lufs', -20) - loud(total)) / 20)
    x = total * g
    pk = np.abs(x).max()
    if pk > .85:
        d = float(np.clip(pk / .85 * 1.2, 1.4, 3.2))
        x = np.tanh(x / pk * d) / np.tanh(d) * .85
    dur = write(f's/{k}.mp3', x, '96k' if c.get('music') else '64k', 2 if c.get('music') else 1)
    return round(dur, 2), round(loud(x), 1), round(20 * np.log10(np.abs(x).max()), 1)


def bed(k, c):
    x = None
    for q in c.get('mix') or [c]:
        L = int(c.get('dur', 24) * SR)
        y = filt(cut({**q, 'dur': c.get('dur', 24) + 3, 'at': q.get('at', 1)}), q.get('af', ''))
        need = L + 2 * SR
        while len(y) < need:
            o = int(min(1.5, len(y) / SR / 3) * SR)
            r = np.linspace(0, 1, o)[:, None]
            y = np.concatenate([y[:-o], y[-o:] * np.sqrt(1 - r) + y[:o] * np.sqrt(r), y[o:]])
        y = y[:need]
        o = 2 * SR
        r = np.linspace(0, 1, o)[:, None]
        z = y[:L].copy()
        z[:o] = y[:o] * np.sqrt(r) + y[L:L + o] * np.sqrt(1 - r)
        z *= 10 ** ((q.get('db', 0) + (-30 - loud(z, top=.6))) / 20)
        x = z if x is None else x + z
    x *= 10 ** ((c.get('lufs', -34) - loud(x, top=.6)) / 20)
    pad = SR // 2
    write(f's/{k}.mp3', np.concatenate([x[-pad:], x, x[:pad]]), '64k', 2, 32000)
    return round(len(x) / SR, 4), round(loud(x, top=.6), 1)


def voices():
    times = {}
    lines = {l['id']: l for l in json.loads(subprocess.run(['node', os.path.join(HERE, 'cases', 'lines.mjs'), os.path.join(HERE, 'cases', CASE + '.mjs')], capture_output=True, check=True).stdout.decode('utf8'))}
    def one(job):
        li, lang, i, l = job
        p = os.path.join(VOX, CASE, lang, i + '.wav')
        if not os.path.exists(p):
            bad.append(f'no voice {lang}/{i}')
            return
        x = read(p, 'highpass=f=80', 1)
        e = smooth(x[:, 0])
        on = np.nonzero(e > e.max() * .035)[0]
        x = x[max(0, on[0] - 1300):min(len(x), on[-1] + 5000)]
        if l.get('far'):
            x = filt(x, 'highpass=f=420,highpass=f=420,lowpass=f=2900,lowpass=f=2900,acompressor=threshold=0.08:ratio=6:attack=4:release=60,volume=2')
        x = fade(x, .01, .06) * 10 ** ((-20.5 - loud(x, top=.5)) / 20)
        times.setdefault(i, [0, 0])[li] = int(write(f'{lang}/{i}.mp3', x, '56k', 1, 32000) * 1000)
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(one, [(li, lang, i, l) for li, lang in enumerate(('en', 'zh')) for i, l in lines.items()]))
    return times


rep = {}
if '--no-voice' not in sys.argv:
    t = voices()
    json.dump(t, open(os.path.join(OUT, 'times.json'), 'w'))
    print('voices', len(t), 'longest', max(max(v) for v in t.values()), 'ms')
sheet = {'cues': {}, 'places': {}, 'music': {}, 'lines': SHEET.get('lines', {}), 'loops': {}}
KEEP = ('vol', 'lead', 'after', 'long', 'stops', 'with', 'cut', 'at0')
for k, c in SHEET['cues'].items():
    sheet['cues'][k] = {q: c[q] for q in KEEP if q in c}


def make(job):
    kind, k, c = job
    try:
        rep[k] = bed(k, c) if kind == 'bed' else cue(k, c if kind == 'cue' else {'lufs': -26, 'out': .8, **c})
    except Exception as e:
        bad.append(f'{kind} {k}: {e!r}'[:160])


with ThreadPoolExecutor(6) as ex:
    list(ex.map(make, [(kind, k, c) for kind, name in (('cue', 'cues'), ('spot', 'spots'), ('bed', 'beds')) for k, c in SHEET[name].items()]))
for k in SHEET['beds']:
    if k in rep:
        sheet['loops'][k] = rep[k][0]
for k, c in SHEET['music'].items():
    x = read(os.path.join(MUS, c['src'] + '.wav'))
    x *= 10 ** ((c.get('lufs', -24) - loud(x, top=.4)) / 20)
    write(f'm/{k}.mp3', x, '96k', 2)
    sheet['music'][k] = {q: c[q] for q in ('gap', 'vol') if q in c}
    rep['m/' + k] = (round(len(x) / SR, 1), round(loud(x, top=.4), 1))
sheet['places'] = SHEET['places']
used = set()
for m in re.finditer(r"(?:on|cue): '([a-z-]+)'", open(os.path.join(HERE, 'cases', CASE + '.mjs'), encoding='utf8').read()):
    used.add(m.group(1))
bad += [f'script sound missing: {k}' for k in sorted(used - set(sheet['cues']))]
for p, v in SHEET['places'].items():
    if v['bed'] not in SHEET['beds']:
        bad.append(f'{p}: no bed')
    bad += [f'{p}: no spot {q}' for q in v.get('spots', []) if q not in SHEET['spots']]
json.dump(sheet, open(os.path.join(OUT, 'sound.json'), 'w'), separators=(',', ':'))
for k, v in sorted(rep.items()):
    print(f'{k:18}', *v)
print('PROBLEMS' if bad else 'all sounds present', *bad, sep='\n  ' if bad else ' ')
sys.exit(1 if bad else 0)
