"""The parting ballad of the teahouse, G pentatonic leaning on E, the chord the ferry whistle sounds."""
TUNE = ['76:1.5 74:.5 71:1 74:1', '69:2 71:.5 69:.5 67:1', '64:1 67:1 69:1.5 71:.5', '69:3 r:1',
        '71:1 74:1 76:1.5 79:.5', '76:1 74:.5 71:.5 69:2', '67:1.5 69:.5 71:1 67:1', '64:3 r:1',
        '79:1.5 81:.5 79:1 76:1', '74:2 76:.5 74:.5 71:1', '69:1 71:1 74:1.5 71:.5', '69:3 r:1',
        '76:1 74:1 71:1.5 69:.5', '67:1 69:1 71:2', '74:.75 71:.25 69:.5 67:.5 64:1 62:1', '64:4']
ROOTS = [40, 45, 40, 38, 43, 45, 43, 40, 48, 43, 45, 38, 40, 43, 45, 40]
SANXIAN, KOTO, BASS, CELLO, CONTRA, STRINGS, HORN, ERHU, DRUMS = 106, 107, 32, 42, 43, 48, 60, 110, 9
BLOCK_HI, BLOCK_LO, SWISH, BRUSH = 76, 77, 40, 38


def notes(bar):
    at = 0
    for tok in TUNE[bar - 1].split():
        n, d = tok.split(':')
        if n != 'r':
            yield at, float(d), int(n)
        at += float(d)


def compose(m):
    np = m.np

    def human(seed):
        r = np.random.default_rng(seed)
        return lambda s: float(r.normal(0, s))

    def pan(x, p):
        a = (p + 1) * np.pi / 4
        return x.mean(1)[:, None] * np.array([np.cos(a), np.sin(a)], np.float32) * 1.3

    def mix(*xs):
        out = np.zeros((max(map(len, xs)), 2), np.float32)
        for x in xs:
            out[:len(x)] += x
        return out

    def done(name, x, end, a=.3, b=3):
        m.write(name, m.fade(x[:int(end * m.SR)], a=a, b=b))

    def roll(t, ch, at, length, n, vel, h):
        k = max(3, int(length / .105))
        for i in range(k):
            t.note(ch, max(.01, at + i * length / k + h(.006)), .16, n, vel * (.62 + .38 * np.sin(np.pi * (i + .5) / k)) + h(4))

    def pipa(t, bars, at, b, h, soft=1.0, tremolo=True, up=0):
        for i, bar in enumerate(bars):
            for s, d, n in notes(bar):
                on = at + (i * 4 + s) * b + h(.018)
                if tremolo and d >= 2:
                    t.note(0, max(.01, on), .3, n + up, 84 * soft)
                    roll(t, 0, on + .22, d * b * .8 - .22, n + up, 62 * soft, h)
                else:
                    t.note(0, max(.01, on), d * b * 1.2, n + up, (80 + h(6)) * soft)
                    t.note(1, max(.01, on + .012), d * b * 1.2, n + up, (44 + h(4)) * soft)

    def act1():
        b, h = 1.0, human(31)
        a, c = m.Track(), m.Track()
        phrase = {1: 1, 3: 2, 6: 3, 7: 4, 10: 7, 12: 15, 13: 16}
        for bar in range(14):
            at = .2 + bar * 4 * b
            if bar in phrase:
                for s, d, n in notes(phrase[bar]):
                    a.note(0, at + s * b + h(.025), d * b * 1.4, n - 12, 74 + h(6))
            elif bar % 2 == 0:
                a.note(0, at + 2.5 * b, 1.5, 52, 48)
                a.note(0, at + 2.5 * b + .16, 1.8, 59, 42)
            if bar % 2 == 0:
                c.note(0, at, 7.4 * b, [40, 40, 38, 43, 40, 45, 40][bar // 2], 46 + h(3))
        x = m.play('a', a, {0: SANXIAN}, reverb=95)
        y = m.eq(m.play('c', c, {0: CELLO}, reverb=80), 'lowpass=f=1400')
        done('music-act1', m.eq(mix(x * 1.2, y * .5), 'lowpass=f=5200'), 59, .4, 3.5)

    def act2():
        b, h = 60 / 72, human(32)
        e, r = m.Track(), m.Track()
        held = {2: [(0, 3.6, 71)], 3: [(0, 1.8, 69), (2, 1.8, 67)], 4: [(0, 3.7, 64)], 6: [(0, 2.6, 74), (3, .9, 71)], 7: [(0, 3.6, 70)], 8: [(0, 3.7, 69)],
                10: [(0, 1.8, 76), (2, 1.8, 74)], 11: [(0, 2.8, 71), (3, .9, 70)], 12: [(0, 3.6, 69)], 13: [(0, 1.8, 67), (2, 1.8, 70)], 14: [(0, 3.8, 64)]}
        roots = [40, 40, 40, 45, 40, 40, 43, 36, 45, 40, 48, 43, 45, 47, 40, 40]
        for bar, low in enumerate(roots):
            at = .2 + bar * 4 * b
            low -= 12 if low > 45 else 0
            nxt = roots[min(bar + 1, 15)]
            nxt -= 12 if nxt > 45 else 0
            for k, n in enumerate([low, low + 7, low + 10, nxt + (1 if bar % 2 else -1)]):
                r.note(0, at + k * b + h(.012), b * .86, n, 62 + h(5) - 6 * (k % 2))
                r.note(DRUMS, at + k * b + h(.008), b * .9, SWISH, 34 + 8 * (k % 2) + h(3))
            r.note(DRUMS, at + 3.66 * b, .1, BRUSH, 28 + h(3))
            for s, d, n in held.get(bar, []):
                e.note(0, at + s * b + .04 + h(.02), d * b, n, 66 + h(4))
        x = m.eq(m.play('e', e, {0: ERHU}, reverb=100), 'highpass=f=300', 'lowpass=f=2300', 'vibrato=f=5.2:d=.12')
        y = m.play('r', r, {0: BASS, DRUMS: 40}, reverb=50)
        done('music-act2', mix(x * .62, y), .2 + 64 * b + 1.6, .3, 3)

    def act3():
        b, h = 60 / 84, human(33)
        west, east, low = m.Track(), m.Track(), m.Track()
        calls = [(4, 8, 71), (14, 17, 71), (24, 26.5, 71), (32, 34, 67), (40, 41.5, 71), (48, 49, 74), (55, 55.6, 71), (62, 62, 71)]
        for w, e, n in calls:
            west.note(0, .2 + w * b, 3.2 * b, n - 12, 70)
            east.note(0, .2 + e * b, 3.2 * b, n - 12, 70)
        for k in range(18):
            low.note(0, .2 + k * 4 * b, 3.96 * b, [28, 28, 31, 28, 33, 28, 34, 35, 28][k // 2], 50 + k)
        for k in range(72):
            if k % 4 == 0 or (k > 24 and k % 4 == 2) or (k > 48 and k % 4 == 3):
                low.note(DRUMS, .2 + k * b + h(.005), .2, BLOCK_LO if k % 4 else BLOCK_HI, 34 + k * .35 + h(3))
        pad = m.play('l', low, {0: CONTRA, DRUMS: 0}, reverb=80)
        w = m.eq(m.play('w', west, {0: HORN}, reverb=90), 'lowpass=f=1500')
        e = m.eq(m.play('e', east, {0: HORN}, reverb=120), 'lowpass=f=1100')
        done('music-act3', mix(pad * .9, pan(w, -.85), pan(e, .85) * .85), .2 + 72 * b + 1, .3, 3)

    def vote():
        t, h = m.Track(), human(34)
        at, gap = .3, .62
        while at < 20.6:
            t.note(DRUMS, at, .2, BLOCK_LO, 62 + h(3))
            at, gap = at + gap, gap * 1.075
        t.note(0, .1, 21.6, 88, 58)
        done('music-vote', m.play('v', t, {0: STRINGS, DRUMS: 0}, reverb=95), 23, .3, 2.6)

    def reveal():
        b, h = 60 / 66, human(35)
        p, c = m.Track(), m.Track()
        lines = {4: (15, 0), 5: (16, 0), 12: (13, 0), 13: (14, 0), 14: (15, 0), 15: (16, 0)}
        for bar in range(4):
            for s, d, n in notes([1, 2, 15, 16][bar]):
                c.note(0, .2 + (bar * 4 + s) * b + h(.02), d * b * .98, n - 24 if n > 70 else n - 12, 72 + h(4))
        pipa(p, [15, 16], .2 + 16 * b, b, h, .8)
        pipa(p, [5, 6, 9, 10, 11, 12, 13, 14, 15, 16], .2 + 24 * b, b, h, .95)
        roots = [40, 40, 45, 40, 45, 40, 43, 45, 48, 43, 45, 38, 40, 43, 38, 43]
        for bar in range(4, 16):
            low = roots[bar]
            c.note(1, .2 + bar * 4 * b + h(.02), 3.9 * b, low, 50 + h(3))
            c.note(1, .2 + (bar * 4 + 2) * b + h(.02), 1.9 * b, low + (16 if bar == 15 else 7), 42 + h(3))
        x = m.play('p', p, {0: SANXIAN, 1: KOTO}, reverb=80)
        y = m.eq(m.play('c', c, {0: CELLO, 1: CELLO}, reverb=80), 'lowpass=f=2600')
        done('music-reveal', mix(m.eq(x, 'highpass=f=180', 'lowpass=f=6500'), y * .9), .2 + 64 * b + 2.4, .3, 3.5)

    def motif():
        t, h = m.Track(), human(36)
        pipa(t, [15, 16], .1, 60 / 66, h, 1.0)
        done('motif', m.play('m', t, {0: SANXIAN, 1: KOTO}, reverb=60), 8.4, .01, 1.6)

    act1(); act2(); act3(); vote(); reveal(); motif()
