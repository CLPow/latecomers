"""A slow end-blown flute air in E for the Penghu sea, in phrases of ten beats: one pass of the lamp."""
AIR = ['71:3 69:1 64:3 r:3', '67:2 69:1 74:1 71:4 r:2', '76:3 74:1 69:2 71:1 67:3', '69:1 67:1 62:2 64:4 r:2',
       '71:1 76:3 78:1 79:2 76:3', '74:2 71:2 69:4 r:2', '67:1 71:1 69:2 66:1 62:3 r:2', '64:4 59:3 64:3']
CHORDS = [(40, [59, 64, 67]), (43, [59, 62, 67]), (45, [57, 64, 67]), (38, [57, 62, 66]),
          (36, [59, 64, 67]), (47, [59, 62, 66]), (38, [57, 62, 66]), (40, [59, 64, 71])]
BELL, REED, BASS, CELLO, CONTRA, STRINGS, XIAO, LUTE, BLOCK, DRUM = 14, 20, 32, 42, 43, 48, 77, 105, 115, 116


def notes(k):
    at = 0
    for tok in AIR[k].split():
        n, d = tok.split(':')
        if n != 'r':
            yield at, float(d), int(n)
        at += float(d)


def compose(m):
    np = m.np

    def human(seed):
        r = np.random.default_rng(seed)
        return lambda s: float(r.normal(0, s))

    def done(name, t, prog, end, reverb, a=.3, b=3, *flt):
        x = m.play('c', t, prog, reverb=reverb)[:int(end * m.SR)]
        m.write(name, m.fade(m.eq(x, *flt) if flt else x, a=a, b=b))

    def flute(t, ch, at, b, k, h, vel):
        for s, d, n in notes(k):
            on = max(.02, at + s * b + h(.03))
            if d >= 3:
                t.note(ch, on, .11, n - 2 if n % 12 in (4, 9, 11) else n + 2, vel - 22)
                on += .1
            t.note(ch, on, d * b * .97, n, vel + h(4))

    def lute(t, ch, at, b, k, h, vel, low=0):
        for s, d, n in notes(k):
            on = max(.02, at + s * b + h(.015))
            if d < 3:
                t.note(ch, on, d * b * .95, n - low, vel + h(5))
                continue
            u, step = 0, .34
            while u < d * b - .25:
                t.note(ch, on + u, .5, n - low, vel * (1 if u == 0 else .5 + .22 * np.sin(np.pi * u / (d * b))) + h(3))
                u, step = u + step, max(.13, step * .84)

    def lamp(x, roots, period, vel):
        t = m.Track()
        for i, n in enumerate(roots):
            t.note(0, .02 + i * period, period * .995, n, vel)
            t.note(0, .02 + i * period, period * .995, n + 7, vel - 12)
            t.note(1, .02 + i * period, period * .995, n - 12, vel - 8)
        y = m.play('d', t, {0: CELLO, 1: CONTRA}, reverb=90)[:len(x)]
        y = np.pad(y, ((0, len(x) - len(y)), (0, 0)))
        s = np.arange(len(x)) / m.SR
        return x + y * (.12 + .88 * np.sin(np.pi * s / period) ** 4)[:, None]

    def act1():
        t, h = m.Track(), human(61)
        plan = [None, 0, 1, None, 2, 3, None]
        for i, k in enumerate(plan):
            if k is not None:
                flute(t, 0, i * 10, 1.0, k, h, 66)
        x = m.play('c', t, {0: XIAO}, reverb=110)
        x = np.pad(x, ((0, max(0, 72 * m.SR - len(x))), (0, 0)))[:72 * m.SR]
        x = lamp(x, [CHORDS[k or 0][0] for k in plan], 10, 78)
        m.write('music-act1', m.fade(m.eq(x, 'highpass=f=55', 'lowpass=f=4600'), a=.5, b=2.5))

    def act2():
        t, b, h = m.Track(), 60 / 78, human(62)
        plan = [None, 0, 1, 2, 3, None, 5, 6]
        for i, k in enumerate(plan):
            at, (low, up) = .2 + i * 10 * b, CHORDS[k or 0]
            low -= 12 if low > 43 else 0
            for s, n, v in ((0, low, 62), (3, low + 7, 46), (4, low, 54), (7, low + 7, 48), (8.5, low + 5, 40)):
                t.note(1, max(.02, at + s * b + h(.014)), b * 1.5, n, v + h(4))
            if k is None:
                for s, n in ((2, 64), (3, 67), (6, 62), (7, 64)):
                    t.note(0, at + s * b + h(.014), b * 1.4, n, 54 + h(4))
            else:
                lute(t, 0, at, b, k, h, 68)
            if i % 3 != 2:
                for q in range(13 if i % 3 == 1 else 8):
                    t.note(2, at + q * .98, .1, 74 if q % 2 else 77, 34 + h(2))
        done('music-act2', t, {0: LUTE, 1: BASS, 2: BLOCK}, .2 + 80 * b + 2, 75, .2, 3.2, 'highpass=f=45', 'lowpass=f=3900')

    def act3():
        t, b, h = m.Track(), 60 / 72, human(63)
        for i in range(8):
            at, push, (low, up) = .2 + i * 10 * b, i / 7, CHORDS[(i + 4) % 8]
            low -= 12 if low > 43 else 0
            for s, d, n in ((0, 4, low), (4, 3, low + (7 if i % 2 else 1)), (7, 3, low)):
                t.note(1, at + s * b, d * b * .99, n, 48 + 16 * push)
                t.note(1, at + s * b + .05, d * b * .98, n + 12, 34 + 16 * push)
            for s in (0, 4, 7) if i < 3 else (0, 1.5, 4, 5.5, 7, 8.5) if i < 6 else (0, 1, 2, 3, 4, 5, 6, 7, 8, 9):
                t.note(0, at + s * b + h(.006), .22, low + 12, 44 + 20 * push + h(3))
            if i in (0, 3, 5, 7):
                t.note(3, at + .02, 7, 40, 44 + 8 * push)
            if 1 <= i <= 6:
                for s, d, n in notes((i + 4) % 8):
                    t.note(2, at + s * b + h(.015), d * b * .98, n - 12, 50 + 16 * push + h(3))
        q = .4
        while q < 80 * b - 2:
            t.note(4, q, .1, 74 if round(q / .93) % 2 else 77, 46 + 18 * q / (80 * b))
            q += .93
        done('music-act3', t, {0: BASS, 1: STRINGS, 2: CELLO, 3: BELL, 4: BLOCK}, .2 + 80 * b + 2, 80, .6, 3, 'highpass=f=42', 'lowpass=f=3400')

    def vote():
        t, h = m.Track(), human(64)
        t.note(0, .1, 23, 52, 46)
        t.note(0, .1, 23, 40, 36)
        for i in range(21):
            t.note(1, 1.2 + i * .97, .1, 74 if i % 2 else 77, 44 + 1.1 * i + h(1.5))
        done('music-vote', t, {0: REED, 1: BLOCK}, 23, 60, 1.2, 1.8, 'lowpass=f=2600')

    def reveal():
        t, h, b = m.Track(), human(65), 60 / 66
        plan = [0, 1, 2, 3, 4, 5, 6, 7]
        for i, k in enumerate(plan):
            at, (low, up) = .2 + i * 10 * b, CHORDS[k]
            thin = i == 7
            if not thin:
                for q in range(20):
                    if q % 4 != 3:
                        t.note(2, at + q * b / 2 + h(.005), .08, 77 if q % 4 == 0 else 72, (50 if i < 6 else 40) + (10 if q % 4 == 0 else 0) + h(2))
                t.note(1, at, 10 * b * .995, low, 40 + 3 * i)
                for n in up if i else up[:1]:
                    t.note(1, at + .05, 10 * b * .995, n, 34 + 4 * min(i, 5))
                flute(t, 0, at, b, k, h, 66 + 2 * min(i, 5))
                if i in (4, 5):
                    for s, d, n in notes(k):
                        t.note(4, at + s * b, d * b, n - 12, 56)
            else:
                lute(t, 3, at, b * 1.08, k, h, 60)
        done('music-reveal', t, {0: XIAO, 1: STRINGS, 2: BLOCK, 3: LUTE, 4: CELLO}, .2 + 81 * b + 2.6, 100, .3, 3.4, 'highpass=f=45', 'lowpass=f=4800')

    def motif():
        t, h = m.Track(), human(66)
        flute(t, 0, .3, .8, 0, h, 68)
        x = lamp(m.play('c', t, {0: XIAO}, reverb=110)[:int(7.8 * m.SR)], [40], 7.8, 70)
        m.write('motif', m.fade(m.eq(x, 'highpass=f=55', 'lowpass=f=4600'), a=.05, b=1.8))

    act1()
    act2()
    act3()
    vote()
    reveal()
    motif()
