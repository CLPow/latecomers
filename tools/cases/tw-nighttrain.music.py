MEL = ['69:1.5 70:.5 69:1 65:1', '64:3 r:1', '62:1 64:.5 65:.5 70:2', '69:3 r:1', '74:1.5 70:.5 69:1 65:1', '64:1 65:1 62:2', '57:1 62:1 64:1.5 65:.5', '64:3 r:1',
       '74:1 76:1 77:1.5 76:.5', '74:3 r:1', '70:1 74:1 76:1 74:1', '69:3 r:1', '77:1.5 76:.5 74:1 70:1', '69:1 65:1 64:2', '62:1 64:1 69:1 65:.5 64:.5', '62:4']
CHORD = {'Dm': (38, [57, 60, 65]), 'A': (33, [55, 61, 64]), 'Bb': (34, [57, 62, 65]), 'Gm': (31, [58, 62, 65]), 'F': (41, [57, 60, 64]), 'Em': (40, [55, 58, 62])}
BARS = ['Dm', 'A', 'Bb', 'F', 'Bb', 'Dm', 'Gm', 'A', 'Dm', 'Gm', 'Em', 'F', 'Bb', 'A', 'Gm', 'Dm']


def compose(m):
    np, SR = m.np, m.SR

    def notes(first, last):
        for bar in range(first - 1, last):
            pos = 0
            for tok in MEL[bar].split():
                n, d = tok.split(':')
                if n != 'r':
                    yield (bar - first + 1) * 4 + pos, float(d), int(n)
                pos += float(d)

    def lead(t, ch, rows, b, vel, rng, shift=0, late=.02):
        for p, d, n in rows:
            t.note(ch, max(.01, .2 + p * b + rng.normal(late, .015)), d * b * 1.02, n + shift, vel + rng.normal(0, 5))

    def rails(t, ch, bars, b, lo, vel, rng, flip=False):
        for bar in range(bars):
            root = CHORD[BARS[(bar if not flip else bars - 1 - bar) % 16]][0] + lo
            for h in (0, 2):
                s = .2 + (bar * 4 + h) * b
                pair = [(0, .5, vel), (.24, .9, vel * .74)] if not flip else [(0, .22, vel * .6), (.24, 1.1, vel)]
                for o, d, v in pair:
                    t.note(ch, s + o * b + rng.normal(0, .006), d * b, root + (7 if h and bar % 2 else 0), v + rng.normal(0, 3))

    def comp(t, ch, bars, b, vel, rng, step=4, spread=.03):
        for bar in range(bars):
            up = CHORD[BARS[bar % 16]][1]
            for h in range(0, 4, step):
                for i, n in enumerate(up):
                    t.note(ch, .2 + (bar * 4 + h + (.5 if h else 0)) * b + i * spread + abs(rng.normal(0, .01)), step * b * .9, n, vel + rng.normal(0, 4))

    def bend(t, ch, at, x):
        v = int(np.clip(8192 + x * 4096, 0, 16383))
        t.ev.append((max(0, at), .5, bytes([0xE0 | ch, v & 127, v >> 7])))

    def bow(t, ch, rows, b, vel, rng):
        for p, d, n in rows:
            s, l = .25 + p * b + rng.normal(0, .02), d * b
            t.note(ch, s, l * 1.0, n, vel + rng.normal(0, 4))
            k = int(l / .02)
            for q in range(k):
                u = q * .02
                scoop = -.55 * np.exp(-u / .05) if d >= 1 else 0
                vib = .22 * np.clip((u - .28) / .35, 0, 1) * np.sin(2 * np.pi * 5.4 * u)
                bend(t, ch, s + u, scoop + vib)
                t.ev.append((s + u, .6, bytes([0xB0 | ch, 11, int(62 + 52 * np.sin(np.pi * min(1, (u + .1) / (l + .2))) ** .7)])))

    def pad_add(a, b, at=0, g=1.0):
        n = max(len(a), at + len(b))
        out = np.zeros((n, 2), np.float32)
        out[:len(a)] += a
        out[at:at + len(b)] += b * g
        return out

    b = 60 / 66
    rng, t = np.random.default_rng(3), m.Track()
    lead(t, 0, list(notes(1, 16)), b, 56, rng)
    comp(t, 1, 16, b, 34, rng)
    rails(t, 2, 16, b, 0, 50, rng)
    x = m.play('a', t, {0: 4, 1: 4, 2: 32}, reverb=80)
    m.write('music-act1', m.fade(m.eq(x[:int((.2 + 64 * b + 2.5) * SR)], 'lowpass=f=3600', 'highpass=f=38'), a=.4, b=3.5))

    b = 60 / 72
    rng, t = np.random.default_rng(5), m.Track()
    rows = list(notes(9, 16))
    lead(t, 0, rows, b, 68, rng, -12)
    lead(t, 0, [(p + 32, d, n) for p, d, n in notes(1, 8)], b, 66, rng)
    for bar in range(16):
        up = CHORD[BARS[(bar + 8) % 16]][1]
        for i, n in enumerate([up[0], up[1], up[2], up[1], up[0] - 0, up[2]]):
            t.note(1, .2 + (bar * 4 + 1 + i * .5) * b + rng.normal(0, .012), b * .9, n, 34 + rng.normal(0, 4))
        root = CHORD[BARS[(bar + 8) % 16]][0]
        for h, r in ((0, root), (2, root + 7 if bar % 2 else root), (3.5, root)):
            t.note(2, .2 + (bar * 4 + h) * b + rng.normal(0, .01), b * (1.4 if h < 3 else .4), r, 56 if h < 3 else 40)
        for h in range(4):
            t.note(9, .2 + (bar * 4 + h) * b, .3, 38 if h % 2 else 40, 26 + 8 * (h % 2))
            t.note(9, .2 + (bar * 4 + h + .24) * b, .2, 42, 18)
    x = m.play('b', t, {0: 24, 1: 4, 2: 32, 9: 40}, reverb=60)
    m.write('music-act2', m.fade(m.eq(x[:int((.2 + 64 * b + 2.2) * SR)], 'lowpass=f=6000', 'highpass=f=38'), a=.3, b=3))

    b = 1.0
    rng, t, u = np.random.default_rng(7), m.Track(), m.Track()
    fwd = list(notes(1, 14))
    back = [(56 - p - d, d, n) for p, d, n in fwd][::-1]
    for p, d, n in back:
        t.note(0, .2 + p * b, d * b * 1.05, n - 24, 58 + p * .35)
    for bar in range(14):
        root, up = CHORD[BARS[13 - bar]]
        t.note(1, .2 + bar * 4 * b, 3.9 * b, root, 50 + bar)
        if bar % 2:
            t.note(2, .2 + (bar * 4 + 2) * b, 2.4 * b, up[2] + 24, 26 + bar)
    rails(u, 0, 14, b, 12, 60, rng)
    x = m.play('c', t, {0: 42, 1: 43, 2: 48}, reverb=95)
    n = int((.2 + 56 * b) * SR)
    y = m.play('d', u, {0: 32}, reverb=30)[:n][::-1]
    x = pad_add(x[:n + int(2.5 * SR)], m.fade(y, a=.05, b=.05), 0, .7)
    m.write('music-act3', m.fade(m.eq(x, 'lowpass=f=4200', 'highpass=f=34'), a=.8, b=3))

    b = 60 / 58
    t = m.Track()
    t.note(0, .1, 22, 50, 46)
    t.note(0, 8.4, 14, 57, 40)
    t.note(0, 14.6, 8, 58, 36)
    for k in range(21):
        t.note(1, .1 + k * b, .3, 36, 46 + k * 2)
        t.note(1, .1 + k * b + .27, .3, 36, 34 + k * 1.6)
    x = m.play('e', t, {0: 20, 1: 116}, reverb=60)
    v = m.Track()
    for k in range(int(22 * 5)):
        v.note(9, .1 + k * .2, .05, 37, 30 if k % 2 else 38)
    y = m.eq(m.play('f', v, {9: 40}, reverb=5), 'highpass=f=2400')
    n = int(23 * SR)
    m.write('music-vote', m.fade(pad_add(m.eq(x[:n], 'lowpass=f=1500'), y[:n], 0, .35), a=.3, b=2.5))

    b = 60 / 54
    rng, t, e = np.random.default_rng(9), m.Track(), m.Track()
    for bar in range(16):
        root, up = CHORD[BARS[bar]]
        seq = [root + 12, up[0], up[1], up[2]] if bar < 8 else [root, up[0], up[1], up[2]]
        for i, n in enumerate(seq + [up[1], up[0]]):
            t.note(0, .2 + (bar * 4 + i * .66) * b + rng.normal(0, .012), b * 2, n, 40 + (bar > 7) * 6 + rng.normal(0, 3))
        if bar > 7:
            t.note(1, .2 + bar * 4 * b, 2 * b, root, 54)
            t.note(1, .2 + (bar * 4 + 2) * b, 1.8 * b, root + 7, 46)
            t.note(3, .2 + (bar * 4 + 1) * b, 3 * b, up[1] + 12, 30)
            for h in (1, 3):
                t.note(9, .2 + (bar * 4 + h) * b, .3, 40, 22)
    bow(e, 0, list(notes(1, 16)), b, 84, rng)
    end = int((.2 + 64 * b + 3) * SR)
    x = m.play('g', t, {0: 0, 1: 32, 3: 4, 9: 40}, reverb=85)[:end]
    y = m.eq(m.play('h', e, {0: 40}, reverb=95), 'highpass=f=240', 'equalizer=f=1150:t=q:w=1.4:g=5', 'equalizer=f=2700:t=q:w=1.2:g=3', 'lowpass=f=5600')[:end]
    m.write('music-reveal', m.fade(pad_add(x, y, 0, .8), a=.2, b=3.5))

    b = 60 / 58
    rng, t = np.random.default_rng(3), m.Track()
    lead(t, 0, list(notes(1, 2)), b, 62, rng)
    rails(t, 1, 2, b, 0, 48, rng)
    x = m.play('i', t, {0: 4, 1: 32}, reverb=90)
    m.write('motif', m.fade(m.eq(x[:int((.2 + 7 * b + 2) * SR)], 'lowpass=f=4000'), b=2))
