"""A slow mountain song in A minor for pedal steel, steel-string guitar and cello. It only finds C major at the end."""
TUNE = ['69:3 67:1', '64:2.5 r:.5 62:1', '64:1.5 67:.5 72:2', '71:3 r:1',
        '69:2 72:1 74:1', '76:2.5 74:.5 72:1', '71:1.5 67:.5 69:2', '69:3 r:1',
        '72:3 71:1', '67:2.5 r:.5 64:1', '65:1.5 69:.5 74:2', '72:3 r:1',
        '76:2 74:1 72:1', '74:1.5 72:.5 69:2', '67:1.5 69:.5 71:1 74:1', '72:4']
AM, EM, C, G, F, DM = (45, 52, 57, 60, 64), (40, 52, 55, 59, 64), (48, 52, 55, 60, 64), (43, 50, 55, 59, 62), (41, 53, 57, 60, 65), (50, 57, 62, 65, 69)
CHORDS = [AM, EM, C, G, F, C, G, AM, F, C, DM, F, C, DM, G, C]
STEELSTRING, CLEAN, HARMONICS, MUTED, BASS, FRETLESS, CELLO, CONTRA, REED, TAIKO = 25, 27, 31, 28, 32, 35, 42, 43, 20, 116


def notes(bar):
    at = 0
    for tok in TUNE[bar - 1].split():
        n, d = tok.split(':')
        if n != 'r':
            yield at, float(d), int(n)
        at += float(d)


def compose(m):
    np, SR = m.np, m.SR

    def human(seed):
        r = np.random.default_rng(seed)
        return lambda s: float(r.normal(0, s))

    def mix(*xs):
        out = np.zeros((max(map(len, xs)), 2), np.float32)
        for x in xs:
            out[:len(x)] += x
        return out

    def done(name, x, end, a=.3, b=3):
        m.write(name, m.fade(x[:int(end * SR)], a=a, b=b))

    def hall(x, wet=.3, secs=2.8, seed=5):
        r = np.random.default_rng(seed)
        n = int(secs * SR)
        ir = r.normal(0, 1, (n, 2)) * np.exp(-np.arange(n) / SR * 6.9 / secs)[:, None]
        k = np.ones(14) / 14
        ir = np.stack([np.convolve(ir[:, c], k, 'same') for c in (0, 1)], 1)
        ir[:int(.02 * SR)] = 0
        ir /= np.sqrt((ir ** 2).sum(0))
        size = 1 << int(np.ceil(np.log2(len(x) + n)))
        y = np.fft.irfft(np.fft.rfft(x, size, axis=0) * np.fft.rfft(ir, size, axis=0), size, axis=0)[:len(x) + n]
        out = y.astype(np.float32) * wet
        out[:len(x)] += x
        return out

    def steel(ns, tag, slide=2.0):
        """ns: (start, length, midi, velocity, semitones slid from). A picked string, swelled by the volume pedal and bent into pitch by the bar."""
        t, slot = m.Track(), 7.0
        for i, (_, d, n, v, _s) in enumerate(ns):
            t.note(0, .05 + i * slot, min(d + 1.2, 6.2), n, v)
        x = m.play(tag, t, {0: CLEAN}, reverb=0)
        total = max(s + d for s, d, *_ in ns) + 3.2
        out = np.zeros((int(total * SR), 2), np.float32)
        for i, (s, d, n, v, frm) in enumerate(ns):
            seg = x[int((.05 + i * slot) * SR):int((i + 1) * slot * SR)].mean(1)
            L = min(int((d + 1.4) * SR), len(seg) - 10)
            tt = np.arange(L) / SR
            bend = -(frm or 0) * np.clip(1 - tt / .34, 0, 1) ** 1.6
            vib = .16 * np.clip((tt - .7) / .8, 0, 1) * np.sin(2 * np.pi * 5.1 * tt)
            pos = np.cumsum(2 ** ((bend + vib) / 12))
            y = np.interp(np.clip(pos, 0, len(seg) - 1), np.arange(len(seg)), seg)
            env = np.clip(tt / .16, 0, 1) ** .8 * (1 + 1.3 * np.clip(tt / max(d, .8), 0, 1)) * np.clip((d + 1.3 - tt) / 1.3, 0, 1) ** 1.5
            k = int(s * SR)
            y = (y * env)[:len(out) - k]
            out[k:k + len(y), 0] += y * .96
            out[k:k + len(y), 1] += y * 1.04
        return hall(m.eq(out, 'highpass=f=170', 'lowpass=f=4200', 'equalizer=f=900:t=q:w=1:g=2'), .42)

    def pick(t, chord, at, b, h, vel=62, holes=()):
        for k, i in enumerate([0, 3, 1, 4, 0, 2, 1, 3]):
            if k in holes:
                continue
            t.note(0, max(.01, at + k * b / 2 + h(.012)), b * (1.7 if i == 0 else 1.2), chord[i], vel + (10 if i == 0 else 0) + h(5))

    def act1():
        h, c = human(11), m.Track()
        for k, n in enumerate([33, 28, 33, 31, 33, 29, 28, 33]):
            c.note(0, .2 + k * 7.4, 7.9, n, 58 + h(3))
            c.note(1, 1.6 + k * 7.4, 6.2, n + (19 if k % 3 else 12), 34 + h(3))
        low = m.eq(m.play('c', c, {0: CONTRA, 1: CELLO}, reverb=90), 'lowpass=f=1100')
        calls = [(3.2, 4.6, 69, 78, 2), (18.2, 3.2, 69, 74, 2), (21.6, 1.2, 67, 66, 0), (22.8, 4.2, 64, 72, 1), (36.2, 3.0, 64, 70, 0), (39.4, 4.4, 72, 74, 2), (52.2, 4.6, 69, 66, 2)]
        done('music-act1', mix(low * .8, steel(calls, 's') * .75), 61, .8, 4)

    def act2():
        b, h = 60 / 84, human(12)
        g, r = m.Track(), m.Track()
        prog = [AM, AM, EM, AM, DM, AM, F, EM, AM, AM, C, G, DM, F, EM, AM, AM, EM, F, EM, AM]
        for i, ch in enumerate(prog):
            at = .2 + i * 4 * b
            pick(g, ch, at, b, h, 60, () if i % 4 != 3 else (5, 7))
            low = ch[0] - 12 if ch[0] > 40 else ch[0]
            for k, n in ((0, low), (2, low + 7), (3.5, prog[min(i + 1, len(prog) - 1)][0] - 12 + (1 if i % 2 else -1))):
                if n >= 28:
                    r.note(0, at + k * b + h(.01), b * .5, n, 66 + h(5))
        for bar, s, n, d in [(4, 0, 69, 1.5), (4, 1.5, 65, .5), (5, 0, 64, 3), (6, 2, 69, 1), (6, 3, 67, 1), (7, 0, 68, 3), (10, 0, 67, 1.5), (10, 1.5, 72, 2), (11, 0, 71, 3),
                             (13, 0, 72, 1), (13, 1, 69, 2), (14, 0, 68, 3.5), (17, 0, 71, 2), (17, 2, 67, 1.5), (18, 0, 69, 3), (19, 0, 68, 3), (20, 0, 69, 4)]:
            g.note(1, .2 + (bar * 4 + s) * b + h(.015), d * b * 1.2, n, 78 + h(5))
        x = m.play('g', g, {0: STEELSTRING, 1: STEELSTRING}, reverb=55)
        y = m.eq(m.play('r', r, {0: BASS}, reverb=20), 'lowpass=f=900')
        done('music-act2', mix(m.eq(x, 'lowpass=f=6500'), y * .75), .2 + 84 * b + 1.8, .2, 3)

    def act3():
        b, h = 60 / 66, human(13)
        g, d, o = m.Track(), m.Track(), m.Track()
        for i in range(16):
            at = .2 + i * 4 * b
            v = 50 + i * 1.8
            for k in (0, 2) if i < 11 else (0, 1, 2, 3):
                d.note(0, at + k * b + h(.006), .5, 36, v + 16 + h(2))
                d.note(0, at + (k + .33) * b + h(.006), .4, 33, v + h(2))
        for i, ch in enumerate([(45, 52), (45, 53), (45, 52), (44, 52), (45, 52), (45, 53), (41, 53), (40, 52)]):
            for n in ch:
                o.note(0, .2 + i * 8 * b, 8.05 * b, n, 46 + i * 3)
            if i > 3:
                o.note(0, .2 + (i * 8 + 4) * b, 4 * b, 64 if i % 2 else 65, 32 + i * 2)
        broken = {1: [(0, 57), (.5, 60), (1, 64), (1.5, 69)], 3: [(0, 57), (.5, 60), (1, 63)], 5: [(1, 69), (2.5, 67)], 6: [(0, 64)], 7: [(0, 53), (.5, 57), (1, 60), (1.5, 65)],
                  9: [(0, 57), (.5, 60), (1, 64), (1.5, 69), (2, 68)], 10: [(2, 68), (3, 69)], 11: [(0, 52), (.5, 56), (1, 59)], 12: [(1, 76), (2.5, 74)], 13: [(0, 71), (1, 68), (2.5, 65)],
                  14: [(0, 57), (.5, 60), (1, 64), (1.5, 69), (2, 72), (2.5, 71)], 15: [(0, 68), (2, 64)]}
        for i, ns in broken.items():
            for s, n in ns:
                g.note(0, .2 + (i * 4 + s) * b + h(.012), 1.1 * b, n, 80 + h(5))
        x = m.play('g', g, {0: STEELSTRING}, reverb=70)
        y = m.eq(m.play('d', d, {0: TAIKO}, reverb=60), 'lowpass=f=420')
        z = m.eq(m.play('o', o, {0: REED}, reverb=60), 'lowpass=f=1500')
        done('music-act3', mix(x, y * .95, z * .42), .2 + 64 * b + 1.2, .4, 3)

    def vote():
        t, h = m.Track(), human(14)
        for k in range(20):
            t.note(0, .15 + k, 1.6, 69, 66 + k * .8 + h(3))
            if k % 4 == 0:
                t.note(1, .15 + k, 3.8, [33, 33, 29, 28, 28][k // 4], 64 + k)
        done('music-vote', m.play('v', t, {0: HARMONICS, 1: BASS}, reverb=100), 22.5, .02, 2.4)

    def reveal():
        b, h = 60 / 62, human(15)
        c, g = m.Track(), m.Track()
        s = []
        for bar in range(1, 17):
            at = .3 + (bar - 1) * 4 * b
            for q, d, n in notes(bar):
                if bar <= 8 or bar in (11, 12, 15, 16):
                    s.append((at + q * b, d * b, n, 76, 2 if q == 0 and d >= 2 else 0))
                if bar > 4:
                    c.note(0, at + q * b + h(.02), d * b * 1.02, n - 12, 66 + h(3) if bar > 8 else 50)
            low = CHORDS[bar - 1][0]
            c.note(1, at + h(.02), 4 * b, low - 12 if low >= 45 else low, 52 + h(3))
            if bar > 4:
                pick(g, CHORDS[bar - 1], at, b, h, 46 + (bar > 12) * 6, (6, 7) if bar == 16 else ())
        x = steel(s, 's')
        y = m.eq(m.play('c', c, {0: CELLO, 1: CONTRA}, reverb=80), 'lowpass=f=2600')
        z = m.eq(m.play('g', g, {0: STEELSTRING}, reverb=60), 'lowpass=f=5200')
        done('music-reveal', mix(x * .8, y * .75, z * .6), .3 + 64 * b + 3, .3, 4)

    def motif():
        done('motif', steel([(.1 + s * .95 + (i * 3.8), d * .95, n, 78, 2 if d > 2 else 0) for i in (0, 1) for s, d, n in notes(i + 1)], 'm'), 8.6, .01, 1.8)

    act1(); act2(); act3(); vote(); reveal(); motif()
