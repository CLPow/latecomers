"""A sly stoop tune in G minor that turns into the house's own birthday waltz, first in minor, then in major."""
TUNE = ['r:.5 67:.5 70:.5 74:1 73:.5 72:1', '70:1.5 67:.5 r:2', 'r:.5 72:.5 75:.5 79:1 78:.5 77:1', '74:2.5 r:1.5',
        '77:1 75:.5 72:.5 r:.5 74:.5 75:1', '74:.5 70:.5 67:2 r:1', '69:.5 72:.5 75:1 74:.5 72:.5 66:1', '67:3 r:1',
        '82:1.5 79:.5 77:1 79:1', '75:2 r:2', '80:1.5 77:.5 75:1 72:1', '74:2 r:.5 74:.5 75:.5 76:.5',
        '77:1 72:1 75:1.5 74:.5', '72:.5 70:.5 69:1 r:2', '70:.5 72:.5 74:.5 78:1.5 75:1', '67:3 r:1']
CHORDS = [(43, [58, 62, 65]), (43, [57, 60, 65]), (36, [58, 63, 67]), (43, [58, 62, 65]), (41, [57, 60, 63]), (46, [57, 62, 65]), (38, [54, 60, 63]), (43, [58, 62, 64]),
          (39, [58, 62, 67]), (36, [58, 63, 67]), (44, [54, 60, 63]), (38, [54, 60, 65]), (41, [57, 60, 63]), (46, [57, 62, 65]), (38, [54, 60, 63]), (43, [58, 62, 64])]
WALTZ = {'minor': (['67:1 70:1 74:1', '73:1 72:2', '67:1 70:1 75:1', '74:3', '74:1 77:1 79:1', '77:1 75:1 72:1', '74:1 70:1 69:1', '67:3'],
                   [(43, [58, 62, 67]), (38, [60, 63, 66]), (39, [58, 63, 67]), (46, [58, 62, 65]), (43, [58, 62, 65]), (36, [60, 63, 67]), (38, [57, 60, 66]), (43, [58, 62, 67])]),
         'major': (['67:1 71:1 74:1', '73:1 72:2', '67:1 71:1 76:1', '74:3', '74:1 78:1 79:1', '78:1 76:1 72:1', '74:1 71:1 69:1', '67:3'],
                   [(43, [59, 62, 67]), (38, [60, 64, 66]), (40, [59, 64, 67]), (43, [59, 62, 66]), (43, [59, 62, 65]), (36, [60, 64, 67]), (38, [57, 60, 66]), (43, [59, 62, 67])])}
EP, VIBES, GUITAR, BASS, CONTRA, PIZZ, STRINGS, TRUMPET, BONE, MUTE, BARI, CLARINET, DRUMS = 4, 11, 26, 32, 43, 45, 48, 56, 57, 59, 67, 71, 9
KICK, RIM, SNARE, HAT, RIDE, SHAKER, BLOCK, LOWBLOCK, CONGA, SLAP, LOWCONGA = 36, 37, 38, 42, 51, 70, 76, 77, 63, 62, 64


def notes(bar):
    at = 0
    for tok in bar.split():
        n, d = tok.split(':')
        if n != 'r':
            yield at, float(d), int(n)
        at += float(d)


def swing(s):
    return s + (.14 if abs(s % 1 - .5) < .01 else 0)


def compose(m):
    np = m.np

    def human(seed):
        r = np.random.default_rng(seed)
        return lambda s: float(r.normal(0, s))

    def done(name, t, prog, end, reverb, a=.3, b=3, *flt):
        x = m.play('l', t, prog, reverb=reverb)[:int(end * m.SR)]
        m.write(name, m.fade(m.eq(x, *flt) if flt else x, a=a, b=b))

    def say(t, ch, at, b, bar, h, vel, up=0, scoop=0, short=.92):
        for s, d, n in notes(bar):
            on = at + swing(s) * b + h(.012)
            if scoop and d >= 1:
                t.note(ch, max(.01, on - .06), .07, n + up - 1, vel - 16)
            t.note(ch, max(.01, on), d * b * short, n + up, vel + h(5))

    def act1():
        t, b, h = m.Track(), 60 / 84, human(781)
        plan = {2: 0, 3: 1, 5: 2, 6: 3, 9: 4, 10: 5, 11: 6, 12: 7, 15: 8, 16: 9, 18: 6, 19: 7}
        for bar in range(21):
            at, k = .2 + bar * 4 * b, plan.get(bar, bar % 2)
            low, up = CHORDS[k]
            r = low - 12 if low > 43 else low
            for s, n, v in ((0, r, 70), (1.5, r + 7, 54), (2, r + 10 if bar % 4 != 3 else r + 7, 60), (3.5, r + 11 if bar % 4 == 3 else r + 12, 48)):
                t.note(1, at + swing(s) * b + h(.008), b * .8, n, v + h(4))
            for q in range(4):
                t.note(DRUMS, at + q * b + h(.006), b * .9, 40, 34 + (8 if q % 2 else 0) + h(3))
                t.note(DRUMS, at + swing(q + .5) * b + h(.006), .1, SHAKER, 26 + h(3))
            for s, n, v in ((1, SLAP, 34), (3, CONGA, 40), (3.5, LOWCONGA, 44)):
                if bar > 0:
                    t.note(DRUMS, at + swing(s) * b + h(.008), .2, n, v + h(4))
            if bar % 2 and bar > 0:
                for i, n in enumerate(up):
                    t.note(2, at + swing(1.5) * b + .012 * i, b * .5, n, 40 + h(3))
            if bar in plan:
                say(t, 0, at + .03, b, TUNE[k], h, 60, 0, 1)
        done('music-act1', t, {0: MUTE, 1: PIZZ, 2: GUITAR, DRUMS: 40}, .2 + 84 * b + 1.6, 88, .4, 3, 'lowpass=f=6400')

    def act2():
        t, b, h = m.Track(), 60 / 96, human(782)
        for bar in range(26):
            at, k = .2 + bar * 4 * b, (bar - 2) % 16 if bar >= 2 else 0
            low, up = CHORDS[k]
            r = low - 12 if low > 43 else low
            for s, n, v in ((0, r, 66), (2, r + 7, 56), (3, r + 12 if bar % 2 else r + 10, 46)):
                t.note(1, at + s * b + h(.008), b * .85, n, v + h(4))
            for s in ((0, 1, 1.5, 3) if bar % 2 else (0, 1.5, 2.5, 3)):
                t.note(DRUMS, at + swing(s) * b + h(.005), .1, BLOCK if s != 3 else LOWBLOCK, 40 + h(4))
            for q in (1, 3):
                t.note(DRUMS, at + q * b, .1, 40, 34 + h(3))
            if bar < 2:
                continue
            if bar % 8 in (2, 3, 6, 7) and bar < 24:
                say(t, 2, at, b, TUNE[k], h, 62, 0, 1, .84)
                for i, n in enumerate(up):
                    t.note(0, at + swing(2.5) * b + .01 * i, b * .4, n, 42 + h(3))
            else:
                say(t, 0, at, b, TUNE[k], h, 62, 0, 0, .8)
                for i, n in enumerate(up[:2]):
                    t.note(0, at + .01 * i, b * .7, n, 38 + h(3))
        done('music-act2', t, {0: EP, 1: BASS, 2: CLARINET, DRUMS: 40}, .2 + 104 * b + 1.6, 70, .2, 3, 'lowpass=f=7000')

    def act3():
        t, b, h = m.Track(), 60 / 76, human(783)
        for bar in range(20):
            at, push, k = .2 + bar * 4 * b, bar / 20, (bar // 2 * 2 + bar % 2) % 16
            low, up = CHORDS[k]
            r = low - 12 if low > 40 else low
            t.note(1, at, b * 1.5, r, 60 + 12 * push + h(3))
            t.note(1, at + 2.5 * b, b * .9, r + (6 if bar % 4 == 3 else 7), 50 + 12 * push + h(3))
            if bar % 2 == 0:
                t.note(2, at + .05, 8 * b, r + 12, 40 + 20 * push)
                t.note(2, at + .05, 8 * b, r + (18 if bar % 8 == 6 else 19), 34 + 20 * push)
            if bar >= 12:
                t.note(2, at + 2 * b, 2 * b, up[1], 34 + 22 * push)
            if 2 <= bar < 19 and bar % 4 != 1:
                for s, d, n in notes(TUNE[k]):
                    t.note(0, at + swing(s) * b + h(.012), min(d, .8) * b, n - (12 if bar % 8 > 5 else 0), 50 + 14 * push + h(4))
        step, at, i = b * (1 + 1 / 9), .2 + 4 * b, 0
        while at < .2 + 78 * b:
            t.note(DRUMS, at + h(.004), .1, BLOCK if i % 3 else LOWBLOCK, 38 + 22 * at / (80 * b) + h(3))
            at, i = at + step, i + 1
        done('music-act3', t, {0: VIBES, 1: BASS, 2: STRINGS, DRUMS: 0}, .2 + 80 * b + 1.8, 78, .5, 2.8, 'lowpass=f=5200')

    def vote():
        t, h = m.Track(), human(784)
        for s in range(22):
            t.note(DRUMS, .3 + s, .1, BLOCK if s % 2 else LOWBLOCK, 30 + s * .7)
        for s, d, n, v in ((1, 2, 43, 66), (3.66, .3, 42, 48), (4, 2, 43, 62), (7, 1, 46, 62), (8, 2.5, 38, 68), (12, .6, 37, 56), (12.66, 2.4, 38, 66), (16, 1, 43, 70), (17, 1, 42, 70), (18, 1, 41, 74), (19, 3, 38, 80)):
            t.note(0, .3 + s + h(.01), d, n - 12 if n > 43 else n, v)
        done('music-vote', t, {0: BASS, DRUMS: 0}, 22.6, 84, .1, 1.8, 'lowpass=f=5200')

    def reveal():
        t, h, at = m.Track(), human(785), .3
        order = [('minor', i) for i in range(8)] + [('major', i) for i in range(8)] + [('major', i) for i in (4, 5, 6, 7)]
        for bar, (mode, i) in enumerate(order):
            b = 60 / 76 if bar < 8 else 60 / 90 if bar < 17 else 60 / (84 - 7 * (bar - 16))
            tune, chords = WALTZ[mode]
            low, up = chords[i]
            r = low - 12 if low > 43 else low
            beats = 3
            if bar < 8:
                if bar >= 2:
                    t.note(1, at + h(.01), b * 2.6, r, 48 + 2 * bar)
                if bar >= 4:
                    for n in up:
                        t.note(4, at + b + h(.01), b * 1.7, n, 36 + h(2))
                if bar == 7:
                    beats = 4
            else:
                last = bar == len(order) - 1
                t.note(1, at + h(.008), b * (.9 if not last else 3), r, 72 + h(3))
                for q in (1, 2):
                    if not last:
                        for n in up:
                            t.note(4, at + q * b + h(.01), b * .5, n, 50 + h(3))
                        t.note(DRUMS, at + q * b + h(.006), .2, SNARE, 34 + h(4))
                        t.note(6, at + q * b + h(.01), b * .4, up[q - 1], 50 + h(3))
                t.note(DRUMS, at, .2, KICK, 44)
                t.note(DRUMS, at + h(.005), .5, RIDE, 38 + h(3))
                t.note(2, at + .02, b * 2.9, up[2] - 12 if not last else 55, 50)
                for s, d, n in notes(tune[i]):
                    t.note(5, at + s * b + .03 + h(.012), d * b * .9, n + (3 if n % 12 in (4, 9, 11) else 4 if n % 12 in (0, 7) else 5), 46 + h(4))
                if last:
                    for n in up:
                        t.note(4, at, b * 3, n, 52)
            for s, d, n in notes(tune[i]):
                on = at + s * b + h(.02) + (.05 if bar in (2, 5) and s == 2 else 0)
                if d >= 2:
                    t.note(0, max(.01, on - .07), .08, n - 1, 50)
                t.note(0, max(.01, on), d * b * .95, n, (66 if bar < 8 else 80) + h(5))
            at += beats * b
        done('music-reveal', t, {0: TRUMPET, 1: BASS, 2: BONE, 4: EP, 5: CLARINET, 6: GUITAR, DRUMS: 40}, at + 1.8, 88, .1, 3, 'lowpass=f=6400')

    def motif():
        t, h, b = m.Track(), human(786), 60 / 84
        say(t, 0, .1, b, TUNE[0], h, 66, 0, 1)
        say(t, 0, .1 + 4 * b, b, TUNE[1], h, 58, 0, 1)
        for s, n in ((0, 43), (1.5, 50), (2, 53), (4, 43)):
            t.note(1, .1 + swing(s) * b, b * .8, n, 64)
        done('motif', t, {0: MUTE, 1: PIZZ}, .1 + 6 * b + 1.4, 92, .02, 1.4, 'lowpass=f=6000')

    act1()
    act2()
    act3()
    vote()
    reveal()
    motif()
