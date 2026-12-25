"""Compose and render the music that belongs to one Velvet Case script.

Usage: python tools/make-case-music.py <fluidsynth.exe> <soundfont.sf2> <raw-dir> <case-id>
"""
import importlib.util
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('mm', HERE / 'make-music.py')
mm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mm)
fs, sf, raw, case = sys.argv[1], sys.argv[2], Path(sys.argv[3]) / sys.argv[4], sys.argv[4]
raw.mkdir(parents=True, exist_ok=True)
SR = 44100


def read(p):
    with wave.open(str(p)) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
        return a.reshape(-1, w.getnchannels())


def write(name, x):
    x = np.clip(x * min(1.0, .89 / max(1e-6, np.abs(x).max())), -1, 1)
    with wave.open(str(raw / f'{name}.wav'), 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())
    print(name, round(len(x) / SR, 1), 's', flush=True)


def play(name, t, program, tail=2.5, reverb=40):
    mid, out = raw / f'{name}.mid', raw / f'{name}-r.wav'
    setup = [bytes([0xC0 | c, p]) for c, p in program.items()] + [bytes([0xB0 | c, 91, reverb]) for c in program]
    t.write(mid, 60, setup)
    subprocess.run([fs, '-ni', '-q', '-F', str(out), '-r', '44100', '-g', '0.6', str(sf), str(mid)], check=True, capture_output=True)
    x = read(out)
    mid.unlink(); out.unlink()
    return x


def fade(x, a=.01, b=.6):
    n, m = int(a * SR), int(b * SR)
    x = x.copy(); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-m:] *= np.linspace(1, 0, m)[:, None] ** 1.5
    return x


def eq(x, *filters):
    p, q = raw / 'eq-a.wav', raw / 'eq-b.wav'
    write('eq-a', x)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(p), '-af', ','.join(filters), '-ar', str(SR), str(q)], check=True)
    y = read(q); p.unlink(); q.unlink()
    return y


def lastpour():
    B = 60 / 92
    Cm, Fm, G7, Ab, Eb, Bb, Dd = (36, [51, 55, 60]), (41, [53, 56, 60]), (43, [53, 55, 59]), (44, [51, 56, 60]), (39, [51, 55, 58]), (46, [50, 53, 58]), (38, [53, 56, 59])
    chords = [Cm, Cm, Fm, G7, Ab, Eb, Dd, G7, Cm, Fm, Bb, Eb, Ab, Dd, G7, Cm]
    M = ['72:1.5 75:.5 74:1 72:1', '67:3 r:1', '68:1.5 72:.5 70:1 68:1', '71:3 r:1', '72:1 75:1 80:1.5 79:.5', '79:2 75:2', '77:1.5 74:.5 71:1 68:1', '67:3 71:1',
         '72:.5 75:.5 79:1 84:1.5 82:.5', '80:2 77:1 75:1', '74:1.5 77:.5 82:1 80:1', '79:3 r:1', '80:1.5 79:.5 75:1 72:1', '77:1 74:1 71:1 68:1', '67:1.5 71:.5 74:1 77:1', '72:4']

    def tune(first, last, hand, trip=False, bass=True, speed=1.0, soft=1.0, seed=4):
        rng, t, at, b = np.random.default_rng(seed), mm.Track(), .15, B / speed
        jit = (lambda s: float(rng.normal(0, s))) if hand else (lambda s: 0.0)
        for bar in range(first - 1, last):
            slip = 0
            low, up = chords[bar]
            if trip and bar == 8:
                t.note(0, at, b * .4, 72, 78); t.note(0, at + b * .5, b * .35, 75, 80)
                t.note(1, at, b * .5, low, 74); t.note(1, at + b, .22, 52, 88); t.note(1, at + b + .02, .2, 54, 80); t.note(0, at + b, .2, 78, 72)
                slip = b * 1.55
                at += slip
            pos = 0
            for tok in M[bar].split():
                n, d = tok.split(':'); d = float(d)
                if n != 'r' and not (slip and pos < .9):
                    t.note(0, max(.01, at + pos * b + jit(.014)), d * b * .93, int(n), (84 + jit(8)) * soft)
                pos += d
            if bass:
                for k in range(4):
                    if slip and k == 0:
                        continue
                    if k % 2 == 0:
                        root = low if k == 0 else low + 7
                        for n in (root, root + 12):
                            t.note(1, max(.01, at + k * b + jit(.012)), b * .8, n, (70 + jit(6)) * soft)
                    else:
                        for n in up:
                            t.note(1, max(.01, at + k * b + jit(.012)), b * .42, n, (56 + jit(6)) * soft)
            at += 4 * b
        return t, at
    HONKY = {0: 3, 1: 3}
    t, end = tune(7, 11, True, trip=True)
    write('tune-trip', fade(play('a', t, HONKY)[:int((end + .4) * SR)], b=1.4))
    t, end = tune(7, 12, False)
    x = play('b', t, HONKY)[:int((end + .2) * SR)]
    rng = np.random.default_rng(2)
    n = len(x); flap = rng.normal(0, 1, n) * (.5 + .5 * np.sign(np.sin(np.arange(n) / SR * 2 * np.pi * 11))) * .012
    flap = np.convolve(flap, np.ones(9) / 9, 'same')
    write('tune-dark', fade(x + flap[:, None], a=.3, b=1.6))
    t, end = tune(12, 13, True, seed=9)
    x = play('c', t, HONKY); cut = int((.15 + B * 1.0) * SR)
    write('tune-catch', fade(np.concatenate([x[:cut] * np.linspace(1, .55, cut)[:, None], np.zeros((int(B * .5 * SR), 2), np.float32), x[int((.15 + B * 2) * SR):int((end + .3) * SR)]]), b=1.2))
    t, end = tune(1, 8, True, bass=False, speed=.62, soft=.62, seed=21)
    write('music-act1', fade(eq(play('d', t, HONKY, reverb=90)[:int((end + 2) * SR)], 'lowpass=f=4200'), a=.5, b=3))
    t, end = tune(9, 16, True, speed=.66, soft=.6, seed=22)
    write('music-act2', fade(eq(play('e', t, HONKY, reverb=80)[:int((end + 2) * SR)], 'lowpass=f=4600'), a=.4, b=3))
    t = mm.Track()
    for k in range(20):
        t.note(0, .1 + k * 1.05, .9, [36, 36, 39, 36, 32][k // 2 % 5], 50 + k * 2)
        if k > 9:
            t.note(1, .1 + k * 1.05 + .52, .3, 43, 30 + k)
    write('music-vote', fade(play('f', t, {0: 32, 1: 32}, reverb=70)[:int(23 * SR)], b=2.5))
    t, end = tune(1, 16, True, speed=.8, soft=.85, seed=33)
    write('music-reveal', fade(play('g', t, HONKY, reverb=70)[:int((end + 2.5) * SR)], a=.2, b=3.5))
    t, end = tune(1, 1, True, bass=False, speed=.8)
    write('motif', fade(play('h', t, HONKY, reverb=90)[:int((end + 1.4) * SR)], b=1.4))


def goldhill():
    B = 60 / 66
    penta = {1: 57, 2: 60, 3: 62, 4: 64, 5: 67, 6: 69, 7: 72, 8: 74, 9: 76}
    phrases = ['6:1.5 7:.5 6:1 5:1', '4:3 r:1', '3:1 4:1 5:1.5 4:.5', '3:2 2:1 1:1', '3:1.5 4:.5 6:2', '7:1 6:1 5:1 4:1', '3:1 2:.5 3:.5 1:2', '1:4',
               '8:1.5 9:.5 8:1 7:1', '6:3 5:1', '4:1 5:1 7:1.5 6:.5', '5:2 4:2', '3:1.5 2:.5 1:1 2:1', '3:3 r:1', '4:.5 3:.5 2:1 1:2', '1:4']
    roots = [45, 45, 50, 45, 50, 53, 52, 45, 50, 45, 53, 52, 45, 50, 52, 45]

    def tune(first, last, pluck=True, speed=1.0, soft=1.0, seed=1, low=True):
        rng, t, at, b = np.random.default_rng(seed), mm.Track(), .15, B / speed
        for bar in range(first - 1, last):
            pos = 0
            for tok in phrases[bar].split():
                n, d = tok.split(':'); d = float(d)
                if n != 'r':
                    m, s, dur = penta[int(n)], at + pos * b + rng.normal(0, .016), d * b
                    if d >= 2 and pluck:
                        k = int(dur / .125)
                        for q in range(k):
                            t.note(0, max(.01, s + q * .125), .2, m, (62 + 14 * np.sin(np.pi * q / k) + rng.normal(0, 4)) * soft)
                    else:
                        t.note(0, max(.01, s), dur * 1.1, m, (80 + rng.normal(0, 6)) * soft)
                pos += d
            if low:
                r = roots[bar]
                for k, n in enumerate([r - 12, r, r + 7, r]):
                    t.note(1, max(.01, at + k * b + rng.normal(0, .012)), b * 1.6, n, (48 + rng.normal(0, 5)) * soft)
            at += 4 * b
        return t, at
    G = {0: 24, 1: 24}
    radio = ['highpass=f=320', 'lowpass=f=3100', 'acompressor=threshold=-20dB:ratio=4', 'tremolo=f=.6:d=.12']

    def hiss(x, amt=.004):
        return x + np.random.default_rng(8).normal(0, amt, x.shape).astype(np.float32)
    t, end = tune(1, 8, seed=3)
    write('music-act1', fade(eq(hiss(play('a', t, G, reverb=60)[:int((end + 1.5) * SR)]), *radio), a=.8, b=3))
    t, end = tune(9, 16, seed=5, soft=.9)
    write('music-act2', fade(eq(hiss(play('b', t, G, reverb=60)[:int((end + 1.5) * SR)]), *radio), a=.8, b=3))
    t = mm.Track()
    for k in range(9):
        t.note(0, .1 + k * 2.4, 2.2, [33, 33, 36, 33, 31, 33, 36, 38, 33][k], 44 + k * 3)
        t.note(1, .1 + k * 2.4 + 1.2, 1.2, [57, 60, 62, 60][k % 4], 34 + k * 2)
    write('music-vote', fade(play('c', t, {0: 43, 1: 24}, reverb=90)[:int(23 * SR)], a=.3, b=2.5))
    t, end = tune(1, 16, seed=7, speed=.95)
    write('music-reveal', fade(play('d', t, G, reverb=80)[:int((end + 2.5) * SR)], a=.3, b=3.5))
    t, end = tune(1, 1, seed=3, low=False)
    write('motif', fade(play('e', t, G, reverb=90)[:int((end + 1.4) * SR)], b=1.4))


own = HERE / 'cases' / f'{case}.music.py'
if own.exists():
    spec = importlib.util.spec_from_file_location('own', own)
    tune = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(tune)
    kit = type('Kit', (), dict(play=staticmethod(play), write=staticmethod(write), fade=staticmethod(fade), eq=staticmethod(eq), np=np, SR=SR, Track=mm.Track))
    tune.compose(kit)
else:
    {'us-lastpour': lastpour, 'tw-goldhill': goldhill}[case]()
