"""A slow fiddle air in E dorian for a snowed-in pass, and the two-note click that grows under it."""
AIR = ['64:1 71:2', '69:1 67:1 66:1', '67:2 64:1', '62:3', '64:1 67:1 71:1', '74:2 73:1', '71:3', 'r:3',
       '76:2 74:1', '71:1 73:1 74:1', '69:2 67:1', '66:3', '67:1 71:1 69:1', '66:2 62:1', '64:3', 'r:3']
CHORDS = [(40, [59, 64, 67]), (38, [57, 62, 66]), (40, [59, 64, 67]), (38, [57, 62, 66]), (40, [59, 64, 67]), (45, [57, 61, 64]), (43, [59, 62, 67]), (40, [59, 64, 67]),
          (45, [57, 61, 64]), (43, [59, 62, 67]), (38, [57, 62, 66]), (47, [59, 62, 66]), (40, [59, 64, 67]), (38, [57, 62, 66]), (40, [59, 64, 67]), (40, [59, 64, 71])]
REED, GUITAR, BASS, CELLO, CONTRA, PIZZ, STRINGS, BANJO, FIDDLE, FRAME = 20, 25, 32, 42, 43, 45, 48, 105, 110, 116


def notes(bar):
    at = 0
    for tok in AIR[bar].split():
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

    def fiddle(t, ch, at, b, bar, h, vel, up=0, double=False):
        for s, d, n in notes(bar):
            on = at + s * b + h(.02)
            if d >= 2:
                t.note(ch, max(.01, on - .07), .08, n + up + (2 if n % 12 in (4, 9, 11, 2) else 1), vel - 18)
            t.note(ch, max(.01, on), d * b * .99, n + up, vel + h(4))
            if double and d >= 2:
                t.note(ch, on + .03, d * b * .95, n + up - 5 if n % 12 != 7 else n + up - 3, vel - 20)

    def act1():
        t, b, h = m.Track(), 60 / 56, human(41)
        plan = [None, None, 0, 1, 2, 3, None, 4, 5, 6, 7, None, 8, 9, 10, 11, None, 12, 13, 14, None]
        for i, bar in enumerate(plan):
            at = .2 + i * 3 * b
            low, up = CHORDS[bar] if bar is not None else CHORDS[0]
            if i % 2 == 0 or (bar is not None and CHORDS[bar][0] != CHORDS[max(0, bar - 1)][0]):
                t.note(1, at, 3 * b * 1.02, low + 12, 36 + h(2))
                t.note(1, at + .04, 3 * b * 1.02, low + 19, 28 + h(2))
            if i % 4 == 1:
                t.note(2, at, 6 * b, low, 34)
            if bar is not None:
                fiddle(t, 0, at, b, bar, h, 60)
        done('music-act1', t, {0: FIDDLE, 1: REED, 2: CONTRA}, .2 + len(plan) * 3 * b + 1.6, 95, .8, 3.4, 'highpass=f=60', 'lowpass=f=5200')

    def act2():
        t, b, h = m.Track(), 60 / 76, human(42)
        for bar in range(24):
            at, k = .2 + bar * 3 * b, (bar - 2) % 16
            low, up = CHORDS[k] if bar >= 2 else CHORDS[0]
            t.note(1, at + h(.01), b * 1.7, low - (12 if low > 43 else 0), 62 + h(4))
            if bar % 2:
                t.note(1, at + 2 * b + h(.01), b * .8, low + 7 - (12 if low > 40 else 0), 50 + h(4))
            for s, n in ((1, up[0]), (1.5, up[1]), (2, up[2])):
                t.note(0, at + s * b + h(.012), b * 1.3, n, 42 + h(4))
            if bar % 2 == 0:
                t.note(3, at + 2.5 * b, .09, 76, 52 + h(3))
                t.note(3, at + 2.5 * b + .19, .09, 76 if bar % 4 else 75, 44 + h(3))
            if bar in (3, 4, 5, 6, 11, 12, 13, 14, 19, 20):
                for s, d, n in notes((bar - 2) % 16 if bar < 18 else bar - 7):
                    t.note(2, at + s * b + h(.014), d * b, n, 66 + h(5))
        done('music-act2', t, {0: GUITAR, 1: BASS, 2: GUITAR, 3: PIZZ}, .2 + 72 * b + 2, 75, .2, 3, 'lowpass=f=6800')

    def act3():
        t, b, h = m.Track(), 60 / 84, human(43)
        for bar in range(26):
            at, push, k = .2 + bar * 3 * b, bar / 26, bar % 16
            low, up = CHORDS[k]
            t.note(1, at, 3 * b, low - (12 if low > 43 else 0), 50 + 14 * push)
            t.note(1, at, 3 * b, low + (7 if bar % 4 != 3 else 6), 38 + 14 * push)
            hits = [0, 1.5] if bar < 8 else [0, 1, 1.5, 2.5] if bar < 18 else [0, .5, 1, 1.5, 2, 2.5]
            for i, s in enumerate(hits):
                t.note(0, at + s * b + h(.006), .14, low + 12 + (0 if i % 2 == 0 else 7), 50 + 14 * push + h(3))
            for q in range(1 if bar < 8 else 2 if bar < 18 else 3):
                s = (2.5, 1.0, 1.75)[q]
                t.note(3, at + s * b, .08, 76, 46 + 22 * push)
                t.note(3, at + s * b + .15, .08, 75, 40 + 22 * push)
            if 4 <= bar < 24 and bar % 4 < 3:
                for s, d, n in notes((bar - 4) % 16):
                    t.note(2, at + s * b + h(.012), d * b * .97, n - 12, 52 + 18 * push + h(3))
        done('music-act3', t, {0: BANJO, 1: STRINGS, 2: CELLO, 3: PIZZ}, .2 + 78 * b + 1.8, 70, .5, 2.6, 'lowpass=f=4800')

    def vote():
        t, h, at, k = m.Track(), human(44), 1.6, 0
        for n, v in ((40, 52), (47, 40), (52, 30)):
            t.note(0, .1, 22, n, v)
        while at < 20.5:
            v = 46 + 30 * (at / 20.5)
            t.note(1, at, .4, 45, v + h(2))
            t.note(1, at + .27, .4, 43, v - 16 + h(2))
            at += 1.12 - .22 * (at / 20.5)
            k += 1
        done('music-vote', t, {0: REED, 1: FRAME}, 22.8, 80, 1.0, 1.8, 'lowpass=f=2600')

    def reveal():
        t, h, at = m.Track(), human(45), .2
        code = [0, .25, .5, 1.0, 1.25, 1.75, 2.0, 2.25, 2.5]
        for bar in range(18):
            k = bar - 1
            b = 60 / 64 * (1.12 if bar >= 14 else 1.0)
            low, up = CHORDS[max(0, min(k, 15))]
            full = 5 <= bar < 14
            if bar < 14:
                for i, s in enumerate(code):
                    if (bar * 5 + i * 3) % 7:
                        t.note(2, at + s * b + h(.006), .07, 76 if i % 3 else 83, 40 + (10 if full else 0) + h(4))
            if bar < 15:
                t.note(1, at, 3 * b * 1.02, low, (56 if full else 40) + h(2))
            if full:
                for n in up:
                    t.note(1, at + .02, 3 * b * 1.02, n, 46 + 2 * (bar - 5))
            if 0 <= k < 15:
                fiddle(t, 0, at, b, k, h, 72 if full else 62, 0, full)
            at += 3 * b
        done('music-reveal', t, {0: FIDDLE, 1: STRINGS, 2: PIZZ}, at + 1.5, 90, .2, 3.2, 'lowpass=f=6200')

    def motif():
        t, h, b = m.Track(), human(46), 60 / 66
        t.note(1, .1, 6 * b, 52, 34)
        fiddle(t, 0, .2, b, 0, h, 64)
        fiddle(t, 0, .2 + 3 * b, b, 1, h, 58)
        done('motif', t, {0: FIDDLE, 1: REED}, .2 + 6 * b + 1.6, 95, .1, 1.6, 'lowpass=f=5200')

    act1()
    act2()
    act3()
    vote()
    reveal()
    motif()
