"""The waltz of the letter scene, D minor, and what the night makes of it."""
TUNE = ['77:2 69:1', '76:1 74:1 70:1', '74:2 67:1', '73:3', '76:2 69:1', '77:1.5 76:.5 74:1', '79:1 76:1 70:1', '69:3',
        '81:2 77:1', '79:1 77:1 72:1', '77:2 74:1', '76:3', '74:1 77:1 81:1', '79:2 76:1', '74:1.5 73:.5 69:1', '74:3']
CHORDS = [(38, [57, 62, 65]), (46, [57, 62, 65]), (43, [58, 62, 65]), (45, [55, 61, 64]), (38, [57, 60, 65]), (46, [58, 62, 65]), (40, [58, 62, 67]), (45, [55, 61, 64]),
          (41, [57, 60, 65]), (38, [57, 60, 65]), (43, [58, 62, 65]), (48, [58, 62, 64]), (46, [57, 62, 65]), (40, [58, 62, 67]), (45, [55, 61, 67]), (38, [57, 62, 65])]
PIANO, VIBES, BASS, CELLO, CONTRA, STRINGS, TRUMPET, CLARINET, DRUMS = 0, 11, 32, 42, 43, 49, 59, 71, 9


def notes(bar):
    at = 0
    for tok in TUNE[bar - 1].split():
        n, d = tok.split(':')
        yield at, float(d), int(n)
        at += float(d)


def compose(m):
    np = m.np

    def human(seed):
        r = np.random.default_rng(seed)
        return lambda s: float(r.normal(0, s))

    def done(name, t, prog, end, reverb, a=.3, b=3, *flt):
        x = m.play('p', t, prog, reverb=reverb)[:int(end * m.SR)]
        m.write(name, m.fade(m.eq(x, *flt) if flt else x, a=a, b=b))

    def act1():
        t, b, h = m.Track(), 60 / 72, human(11)
        phrase = {3: (1, 0), 4: (2, 0), 6: (3, 1), 7: (4, 0), 10: (5, 0), 11: (6, 0), 13: (7, 1), 14: (8, 0)}
        roots = [38, 38, 38, 46, 43, 43, 45, 45, 38, 38, 46, 46, 40, 45, 38, 38]
        for bar in range(16):
            at = .2 + bar * 4 * b
            r = roots[bar] - (12 if roots[bar] > 43 else 0)
            t.note(1, at + h(.01), b * 1.8, r, 66 + h(4))
            t.note(1, at + 2 * b + h(.012), b * (.9 if bar % 2 else 1.7), r + 7, 58 + h(4))
            if bar % 2:
                t.note(1, at + 3.66 * b, b * .3, r + 6, 50 + h(4))
            for k in range(4):
                t.note(DRUMS, at + k * b + h(.008), b * .9, 40, 40 + (8 if k % 2 else 0) + h(4))
                if k % 2:
                    t.note(DRUMS, at + (k + .66) * b + h(.008), .1, 38, 28 + h(4))
            if bar in phrase:
                src, late = phrase[bar]
                for s, d, n in notes(src):
                    t.note(0, at + (s + late + .1) * b + h(.02), d * b * .92, n - 5 if n > 78 else n, 58 + h(5))
        done('music-act1', t, {0: TRUMPET, 1: BASS, DRUMS: 40}, .2 + 64 * b + 2, 85, .4, 3, 'lowpass=f=6500')

    def act2():
        t, b, h = m.Track(), 60 / 66, human(12)
        for bar in range(20):
            at, k = .2 + bar * 3 * b, (bar - 2) % 16
            low, up = CHORDS[k] if 2 <= bar < 18 else CHORDS[0]
            t.note(2, at, 3 * b * .97, low - (12 if low > 40 else 0), 50 + 6 * np.sin(np.pi * bar / 20) + h(2))
            if bar % 2 == 0 or bar > 9:
                for i, n in enumerate(up):
                    t.note(1, at + b + i * .07 + h(.01), b * 2.4, n + (12 if i == 0 else 0), 40 + h(4))
            if 2 <= bar < 18 and bar not in (9, 17):
                for s, d, n in notes(k + 1):
                    t.note(0, at + s * b + h(.02), d * b * .98, n - 12, 62 + h(4))
        done('music-act2', t, {0: CLARINET, 1: VIBES, 2: CONTRA}, .2 + 60 * b + 2.2, 90, .6, 3.4, 'lowpass=f=7000')

    def act3():
        t, b, h = m.Track(), 60 / 84, human(13)
        walk = [38, 41, 44, 45, 38, 41, 46, 45]
        for bar in range(20):
            at, push = .2 + bar * 4 * b, bar / 20
            for k in range(8):
                if k in (0, 3, 6) or (bar > 7 and k == 5) or (bar > 13 and k in (2, 7)):
                    t.note(1, at + k * b / 2 + h(.008), b * .45, walk[(bar * 3 + k) % 8], 60 + 16 * push + h(4))
            for k in range(8 if bar > 9 else 4):
                step = b / 2 if bar > 9 else b
                t.note(DRUMS, at + k * step + h(.004), .08, 37, (34 if k % 2 else 44) + 12 * push + h(3))
            if bar >= 2 and bar % 2 == 0:
                src = [1, 2, 3, 4, 5, 6, 7, 8, 7][(bar - 2) // 2]
                for s, d, n in notes(src):
                    t.note(0, at + s * b + h(.01), d * b * .9, n - 24, 60 + 18 * push + h(4))
                    if bar > 11:
                        t.note(0, at + s * b + h(.01), d * b * .9, n - 12, 48 + 16 * push + h(4))
            if bar >= 3 and bar % 4 == 3:
                for n in (45, 51, 55):
                    t.note(0, at + 2.5 * b, b * 1.4, n, 44 + 20 * push)
        done('music-act3', t, {0: PIANO, 1: BASS, DRUMS: 32}, .2 + 80 * b + 1.8, 60, .2, 2.6)

    def vote():
        t, h = m.Track(), human(14)
        t.note(1, .1, 22, 26, 74)
        t.note(1, .1, 22, 38, 50)
        t.note(2, 8, 14, 45, 34)
        t.note(2, 14, 8, 46, 34)
        at, k = 2.0, 0
        while at < 21.3:
            p = (at - 2) / 19.3
            t.note(DRUMS, at, .05, 38, 12 + 44 * p ** 1.3 + 5 * (k % 2) + h(2.5))
            at += .068 - .012 * p + h(.003)
            k += 1
        done('music-vote', t, {1: CONTRA, 2: CELLO, DRUMS: 48}, 23, 80, .4, 1.6, 'lowpass=f=6000')

    def waltz(name, first, last, speed, full, seed):
        t, h, at = m.Track(), human(seed), .25
        for bar in range(first, last + 1):
            b = 60 / speed * (1.0 + (.05 if bar % 4 == 0 else 0) + (.22 if bar == last and full else .1 if bar == last - 1 and full else 0))
            low, up = CHORDS[bar - 1]
            t.note(1, at + h(.012), b * 2.9, low, 50 + h(4))
            if low > 40:
                t.note(1, at + h(.012), b * 2.9, low - 12, 34 + h(3))
            for k in (1, 2):
                for n in up:
                    t.note(1, at + k * b + h(.014), b * (.9 if k == 1 else 1.0), n, 34 + h(4))
            lift = 12 if full and bar in (13, 14) else 0
            for s, d, n in notes(bar):
                horn = full and bar in (9, 10, 11, 12)
                if not horn:
                    t.note(0, at + s * b + .02 + h(.018), d * b * .98, n, 66 + h(5))
                if horn:
                    t.note(2, at + s * b + h(.02), d * b * .96, n, 52 + h(4))
                if lift:
                    t.note(0, at + s * b + .05, d * b * .9, n - 12, 40)
            if full and bar >= 5:
                v = 30 + 2.2 * (bar - 5) if bar < 14 else 48 - 6 * (bar - 14)
                for n in (up[0], up[1], up[2] + (12 if bar >= 9 else 0)):
                    t.note(3, at, b * 2.96, n, v)
            at += 3 * b
        done(name, t, {0: PIANO, 1: PIANO, 2: TRUMPET, 3: STRINGS}, at + (3 if full else 1.6), 85, .02, 3.2 if full else 1.4)

    act1()
    act2()
    act3()
    vote()
    waltz('music-reveal', 1, 16, 58, True, 15)
    waltz('motif', 1, 2, 63, False, 16)
