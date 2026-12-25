"""Cut, level and encode the recorded sound effects in shared/sfx, and write AUDIO.md.

Usage: python -I tools/make-sfx.py <raw-dir> <dir with *-source.json> [more source dirs...]
Add --only key,key after the folders to build just those sounds and update their rows.
Every sound is trimmed, folded to mono and levelled to the same loudest-50 ms loudness, so the
per-sound volumes in each game's fx.js mean the same thing for every sound.
"""
import json
import site
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.append(site.getusersitepackages())
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'shared' / 'sfx'
SR = 44100
LOUD, PEAK = -15.0, -1.5
CUTS = {
    'harpgliss': {"max": 1.9, "fade": 0.8, "start": 0.85},
    'crackers': {"max": 2.4, "fade": 0.7, "start": 2.0},
    'gong': {"max": 4.5, "fade": 2.0},
    'waxseal': {"max": 0.35, "fade": 0.1, "start": 0.18},
    'corkpop': {"max": 0.5, "fade": 0.2, "start": 0.88},
    'corkpop2': {"max": 0.8, "fade": 0.35, "start": 0.45},
    'winepour': {"src": "pour", "max": 1.7, "fade": 0.6, "start": 5.2},
    'bottlesmash': {"src": "smash", "max": 1.2, "fade": 0.5, "start": 0.49},
    'chalk1': {"src": "chalk", "max": 0.3, "fade": 0.1, "start": 1.61},
    'chalk2': {"src": "chalk", "max": 0.3, "fade": 0.1, "start": 1.93},
    'chalk3': {"src": "chalk", "max": 0.3, "fade": 0.1, "start": 3.02},
    'clinkb': {"max": 0.9, "fade": 0.4, "start": 0.34},
    'creak': {"max": 1.2, "fade": 0.3, "start": 1.98},
    'airchime': {"src": "chime", "max": 2.6, "fade": 0.8},
    'cabintone': {"src": "tone", "max": 1.0, "fade": 0.4},
    'beltclick': {"src": "belt", "max": 0.25, "fade": 0.08, "start": 0.2},
    'flyover': {"src": "over", "max": 2.5, "fade": 0.7, "start": 4.6},
    'takeoff': {"max": 2.0, "fade": 0.9, "start": 0.9},
    'planeland': {"src": "landing", "max": 2.4, "fade": 1.2, "start": 16},
    'keyjing1': {"src": "keys", "max": 0.75, "fade": 0.25, "start": 1.0},
    'keyjing2': {"src": "keys", "max": 0.75, "fade": 0.25, "start": 2.5},
    'knock': {"max": 0.62, "fade": 0.12, "start": 0.52},
    'latch': {"max": 0.5, "fade": 0.12, "start": 0.35},
    'slamdoor': {"max": 1.3, "fade": 0.6, "start": 0.3},
    'deskbell': {"max": 1.9, "fade": 0.9},
    'pageturn': {"max": 0.8, "fade": 0.2},
    'breaker1': {"max": 0.7, "fade": 0.3},
    'breaker2': {"max": 0.7, "fade": 0.3},
    'lampon': {"max": 0.35, "fade": 0.12},
    'clock': {"max": 0.9, "fade": 0.2},
    'roll': {"max": 3.4, "fade": 0.5},
    'rtune1': {"src": "rtune", "max": 0.6, "fade": 0.2, "start": 10.6},
    'rtune2': {"src": "rtune", "max": 0.6, "fade": 0.2, "start": 13.8},
    'rtune3': {"src": "rtune", "max": 0.6, "fade": 0.2, "start": 17.6},
    'rtune4': {"src": "rtune", "max": 0.6, "fade": 0.2, "start": 23.4},
    'rlock': {"max": 1.9, "fade": 0.5, "start": 2.1},
    'rstatic': {"max": 0.85, "fade": 0.3, "start": 0.15, "lp": 7000},
    'rknob': {"max": 0.35, "fade": 0.12, "start": 0.33},
    'rwheel': {"max": 0.09, "fade": 0.03, "start": 5.62},
    'rswitch1': {"max": 0.2, "fade": 0.05},
    'rswitch2': {"max": 0.2, "fade": 0.05},
    'rhum': {"max": 3.0, "fade": 1.6, "start": 12},
    'deal1': {"max": 0.4, "fade": 0.1},
    'card1': {"max": 0.4, "fade": 0.1},
    'deal2': {"max": 0.4, "fade": 0.1},
    'card2': {"max": 0.4, "fade": 0.1},
    'deal3': {"max": 0.4, "fade": 0.1},
    'card3': {"max": 0.4, "fade": 0.1},
    'deal4': {"max": 0.4, "fade": 0.1},
    'card4': {"max": 0.4, "fade": 0.1},
    'chip1': {"max": 0.5, "fade": 0.15},
    'stack1': {"max": 0.6, "fade": 0.15},
    'dice1': {"max": 1.1, "fade": 0.2},
    'tile1': {"max": 0.3, "fade": 0.1},
    'mine1': {"max": 0.5, "fade": 0.15},
    'wood1': {"max": 0.4, "fade": 0.12},
    'soft1': {"max": 0.4, "fade": 0.12},
    'chip2': {"max": 0.5, "fade": 0.15},
    'stack2': {"max": 0.6, "fade": 0.15},
    'dice2': {"max": 1.1, "fade": 0.2},
    'tile2': {"max": 0.3, "fade": 0.1},
    'mine2': {"max": 0.5, "fade": 0.15},
    'wood2': {"max": 0.4, "fade": 0.12},
    'soft2': {"max": 0.4, "fade": 0.12},
    'chip3': {"max": 0.5, "fade": 0.15},
    'stack3': {"max": 0.6, "fade": 0.15},
    'dice3': {"max": 1.1, "fade": 0.2},
    'tile3': {"max": 0.3, "fade": 0.1},
    'mine3': {"max": 0.5, "fade": 0.15},
    'wood3': {"max": 0.4, "fade": 0.12},
    'soft3': {"max": 0.4, "fade": 0.12},
    'shuffle': {"max": 1.3, "fade": 0.2},
    'fan': {"max": 0.7, "fade": 0.15},
    'shake': {"max": 0.9, "fade": 0.2},
    'slam': {"max": 0.9, "fade": 0.4, "rate": 0.82},
    'metal': {"max": 0.7, "fade": 0.3},
    'glass': {"max": 0.6, "fade": 0.2},
    'riffle': {"max": 1.5, "fade": 0.3},
    'register': {"max": 1.4, "fade": 0.3},
    'gavel': {"max": 0.9, "fade": 0.3},
    'hammer': {"max": 0.3, "fade": 0.1, "start": 2.83},
    'jail': {"max": 2.0, "fade": 0.6},
    'ratchet': {"max": 1.0, "fade": 0.2},
    'clank': {"max": 0.9, "fade": 0.3},
    'rubble': {"max": 2.4, "fade": 0.8, "start": 1.94},
    'boomtoy': {"max": 2.4, "fade": 1.0},
    'foghorn': {"max": 4.0, "fade": 1.6, "start": 1.1},
    'lampout': {"max": 0.7, "fade": 0.2, "start": 1.95},
    'lapping': {"max": 4.0, "fade": 1.8, "start": 5.0},
    'rowboat': {"max": 2.6, "fade": 0.8, "start": 11.2},
    'boatbell': {"max": 2.4, "fade": 1.0},
    'surge': {"max": 3.4, "fade": 1.5, "start": 16.8},
    'lamplift': {"max": 0.8, "fade": 0.3, "start": 4.1},
    'splash': {"max": 1.0, "fade": 0.3},
    'bats': {"max": 1.2, "fade": 0.3, "start": 2.48},
    'hiss': {"max": 0.7, "fade": 0.15},
    'meow1': {"max": 1.6, "fade": 0.4, "rate": 0.86},
    'meow2': {"max": 1.4, "fade": 0.4, "rate": 0.86},
    'tiles': {"max": 1.7, "fade": 0.4, "start": 0.55},
    'zap': {"max": 0.8, "fade": 0.2},
    'freeze': {"max": 1.8, "fade": 0.6, "start": 0.57},
    'geiger': {"max": 0.12, "fade": 0.03, "start": 0.98},
    'stamp': {"max": 0.6, "fade": 0.2, "rate": 0.88},
    'laugh1': {"max": 2.6, "fade": 0.6, "verb": 1},
    'laugh2': {"max": 2.6, "fade": 0.6, "verb": 1},
    'party': {"max": 1.2, "fade": 0.5},
    'drumroll': {"max": 1.6, "fade": 0.3},
    'tick': {"max": 0.3, "fade": 0.1},
    'howl': {"max": 3.0, "fade": 1, "start": 1.95},
    'rooster': {"max": 1.8, "fade": 0.5, "verb": 1},
    'scribble': {"max": 0.4, "fade": 0.1},
    'buzzer': {"max": 0.4, "fade": 0.12, "rate": 0.6, "lp": 2600},
    'sparkle': {"max": 1.8, "fade": 0.8, "rate": 0.62, "lp": 6000, "verb": 1},
    'slide': {"max": 1.5, "fade": 0.3, "start": 0.41},
    'cork': {"max": 0.4, "fade": 0.1},
    'squeak': {"max": 0.3, "fade": 0.1, "rate": 0.5, "lp": 3800},
    'squeak2': {"max": 0.9, "fade": 0.3, "rate": 0.55, "lp": 4200},
    'boing': {"max": 1.1, "fade": 0.5},
    'bell': {"max": 2.0, "fade": 1.0, "rate": 0.7},
    'swish': {"max": 0.2, "fade": 0.05},
    'click': {"max": 0.2, "fade": 0.06},
    'press': {"max": 0.3, "fade": 0.08},
    'flick': {"max": 0.5, "fade": 0.15},
    'place': {"max": 0.5, "fade": 0.15},
    'coins1': {"max": 0.9, "fade": 0.25},
    'coins2': {"max": 0.9, "fade": 0.25},
    'bag': {"max": 0.9, "fade": 0.25},
    'payout': {"max": 2.2, "fade": 0.6},
    'crowdwin': {"max": 4.0, "fade": 1.4},
    'crowdlaugh': {"max": 3.0, "fade": 0.8},
    'woosh1': {"max": 0.8, "fade": 0.3, "rate": 0.82},
    'woosh2': {"max": 0.7, "fade": 0.25, "rate": 0.84},
    'magic': {"max": 1.8, "fade": 0.8, "rate": 0.62, "lp": 5200, "verb": 1},
    'pop1': {"max": 0.3, "fade": 0.12, "rate": 0.5, "lp": 3200},
    'pop2': {"max": 0.3, "fade": 0.12, "rate": 0.55, "lp": 3600},
    'deep': {"max": 2.2, "fade": 0.8},
    'thud': {"max": 0.7, "fade": 0.3, "rate": 0.85},
    'bigboom': {"max": 3.6, "fade": 1.6},
    'glitter': {"max": 1.4, "fade": 0.6, "rate": 0.6, "lp": 6000, "verb": 1},
    'pick1': {"max": 0.5, "fade": 0.15},
    'pick2': {"max": 0.5, "fade": 0.15},
    'pick3': {"max": 0.5, "fade": 0.15},
    'heart': {"max": 0.6, "fade": 0.2, "rate": 0.8},
    'toll': {"max": 4.0, "fade": 2.0},
    'whoosh': {"max": 1.6, "fade": 0.7},
    'subhit': {"max": 2.2, "fade": 1.1},
    'clink': {"max": 1.4, "fade": 0.6}
}
db = lambda x: 20 * np.log10(max(x, 1e-9))


def make(args):
    raw, key, cut = args
    src = next(p for e in ('.mp3', '.ogg', '.wav') if (p := raw / (cut.get('src', key) + e)).exists())
    fx = [f"asetrate={round(SR * cut.get('rate', 1))}", f'aresample={SR}'] + ([f"lowpass=f={cut['lp']}"] if 'lp' in cut else []) + (['apad=pad_dur=0.6', 'aecho=0.9:0.6:38|83|141|227:0.34|0.26|0.19|0.12'] if 'verb' in cut else [])
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src), '-af', ','.join([f'aresample={SR}'] + fx), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, np.float32).reshape(-1, 2).mean(1).astype(np.float64)
    x = x[int(cut.get('start', 0) * SR):]
    on = np.flatnonzero(np.abs(x) > np.abs(x[:int(cut['max'] * SR)]).max() * .02)
    x = x[max(0, on[0] - 60):][:int(cut['max'] * SR)].copy()
    n = min(len(x), int(cut['fade'] * SR))
    x[-n:] *= np.linspace(1, 0, n) ** 1.5
    w = int(.05 * SR)
    loud = db(np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same').max()))
    gain = LOUD - loud
    x *= 10 ** (gain / 20)
    top = 10 ** (PEAK / 20)
    x = np.where(np.abs(x) > top * .7, np.sign(x) * (top * .7 + top * .3 * np.tanh((np.abs(x) - top * .7) / (top * .3))), x)
    dst = OUT / f'{key}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a', '64k', str(dst)],
                   input=x.astype(np.float32).tobytes(), check=True)
    return key, len(x) / SR, db(np.abs(x).max()), dst.stat().st_size


def main():
    args = sys.argv[1:]
    only = args.pop(args.index('--only') + 1).split(',') if '--only' in args else None
    raw, sources = Path(args[0]), {}
    for d in [a for a in args[1:] if a != '--only']:
        for f in Path(d).glob('*-source.json'):
            j = json.loads(f.read_text(encoding='utf-8'))
            sources[j['name']] = j
    OUT.mkdir(exist_ok=True)
    with ThreadPoolExecutor(8) as pool:
        done = list(pool.map(make, [(raw, k, c) for k, c in CUTS.items() if not only or k in only]))
    lines = ['# Audio', '', 'Every recorded sound is free for commercial use with no credit required. Built with `tools/make-sfx.py`.', '',
             '| File | Source | Title | Author | Licence | Seconds | Bytes |', '| --- | --- | --- | --- | --- | ---: | ---: |']
    for k, sec, _, size in done:
        j = sources.get(CUTS[k].get('src', k))
        row = (f"[{j['site'].split(' ')[0]} {j['id']}]({j['page']})", j['title'], j['author'], j['licence'].split(' (')[0]) if j else ('[Kenney](https://kenney.nl/assets/category:Audio) casino-audio / impact-sounds', k, 'Kenney', 'CC0 1.0')
        lines.append(f"| `{k}.mp3` | {' | '.join(row)} | {sec:.2f} | {size:,} |")
    if only:
        doc = ROOT / 'AUDIO.md'
        old = [r for r in doc.read_text(encoding='utf-8').split('\n') if not any(r.startswith(f'| `{k}.mp3`') for k in only)]
        last = max(i for i, r in enumerate(old) if r.startswith('| `') and '.mp3` |' in r)
        doc.write_text('\n'.join(old[:last + 1] + lines[6:] + old[last + 1:]), encoding='utf-8', newline='\n')
        print(len(done), 'sounds added', sum(d[3] for d in done) // 1024, 'KB')
        return
    lines += ['', '## Music and cues', '', 'Original compositions, written in `tools/make-music.py` and rendered with FluidSynth and the GeneralUser GS soundfont (its licence allows commercial use of rendered music).',
              'Each game has `audio/bed.mp3` (always playing) and `audio/hot.mp3` (tension layer, same length); `audio/music.json` holds the tempo, loop length and the 0.25 s wrap at each end.',
              'Cues in `shared/sfx`: ' + ', '.join(f'`{p.name}`' for p in sorted(OUT.glob('*.mp3')) if p.stem not in CUTS) + '.', '']
    (ROOT / 'AUDIO.md').write_text('\n'.join(lines), encoding='utf-8', newline='\n')
    print(len(done), 'sounds', sum(d[3] for d in done) // 1024, 'KB, loudest peak', round(max(d[2] for d in done), 1), 'dBFS, no source record:', [k for k, *_ in done if k not in sources and not any(c.isdigit() for c in k)])


main()
