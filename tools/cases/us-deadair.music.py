"""Radio Sola, 1961: the waltz "Lamp on the Sill", its other side, a sponsor's jingle, and a night score cut from the same three notes."""
LAMP = ['69:1.5 71:.5 76:1', '74:2 71:1', '73:1 69:1 66:1', '64:3', '66:1.5 69:.5 74:1', '73:2 69:1', '71:1 68:1 73:1', '71:3',
        '76:1.5 78:.5 81:1', '80:2 76:1', '78:1 74:1 71:1', '73:3', '74:1 73:.5 71:.5 66:1', '69:1 64:1 71:1', '68:2 71:1', '69:3']
UNDER = [(45, [57, 61, 64]), (47, [59, 62, 66]), (42, [57, 61, 66]), (40, [56, 59, 64]), (38, [57, 62, 66]), (45, [57, 61, 64]), (40, [56, 59, 64]), (40, [56, 62, 64]),
         (45, [57, 61, 64]), (40, [56, 59, 64]), (47, [59, 62, 66]), (42, [57, 61, 66]), (38, [57, 62, 66]), (45, [57, 61, 64]), (40, [56, 62, 64]), (45, [57, 61, 64])]
ROAD = ['66:1 69:1 73:1', '71:2 69:1', '68:1.5 66:.5 64:1', '66:3']
ROAD_UNDER = [(42, [57, 61, 66]), (47, [59, 62, 66]), (40, [56, 59, 64]), (42, [57, 61, 66])]
NYLON, STEEL, CLEAN, VIBES, UPRIGHT, BASS, TREMSTR, CONTRA = 24, 25, 27, 11, 3, 32, 44, 43
OOH, TRUMPET, BARI, FIDDLE, CLARINET, DRUMS = 53, 59, 67, 110, 71, 9


def parse(text):
    at = 0
    for tok in text.split():
        n, d = tok.split(':')
        if n != 'r':
            yield at, float(d), int(n)
        at += float(d)


def compose(m):
    np, SR = m.np, m.SR

    def human(seed):
        r = np.random.default_rng(seed)
        return lambda s: float(r.normal(0, s))

    def done(name, x, end, a, b, *flt):
        x = x[:int(end * SR)]
        m.write(name, m.fade(m.eq(x, *flt) if flt else x, a=a, b=b))

    def tremolo(x, hz, depth):
        k = np.arange(len(x)) / SR
        return x * (1 - depth * (.5 + .5 * np.sin(2 * np.pi * hz * k)))[:, None].astype(np.float32)

    def waltz(t, tune, under, at, b, h, lead=None, strum=0, soft=1.0, low=None):
        for bar, text in enumerate(tune):
            root, up = under[bar]
            t.note(strum, max(.01, at + h(.01)), b * 1.7, root, (66 + h(4)) * soft)
            for k in (1, 2):
                for i, n in enumerate(up):
                    t.note(strum, at + k * b + i * .016 + h(.006), b * .85, n, (46 + h(4)) * soft)
            if low is not None:
                t.note(low, at, b * 1.8, root - 12 if root > 41 else root, 56 * soft)
            if lead is not None:
                for s, d, n in parse(text):
                    on = at + s * b + h(.018)
                    if d >= 2:
                        t.note(lead, max(.01, on - .06), .07, n - 2, 48 * soft)
                    t.note(lead, max(.01, on), d * b * .98, n, (70 + h(4)) * soft)
            at += 3 * b
        return at

    def twang(t, ch, at, seq, vel, h):
        for off, n, d in seq:
            t.note(ch, max(.01, at + off + h(.01)), d, n, vel + h(3))

    def act1():
        t, g, b, h, bars = m.Track(), m.Track(), 60 / 66, human(61), 15
        roots = [45, 45, 46, 45, 45, 43, 46, 45, 41, 41, 46, 45, 45, 46, 45]
        calls = {2: [(0, 69, 1.4), (1.5, 71, .4), (2, 76, 2.6)], 4: [(1, 74, 1.3), (2.5, 72, 1.8)], 7: [(0, 69, 1.4), (1.5, 70, .4), (2, 76, 1.2), (3.2, 77, 2.4)],
                 10: [(1, 74, 1), (2, 72, .6), (2.7, 70, 2.6)], 12: [(0, 64, 1.4), (1.5, 65, .4), (2, 69, 4)]}
        for bar in range(bars):
            at, r = .2 + bar * 4 * b, roots[bar] - 12
            t.note(1, at + h(.01), b * 2.6, r, 70 + h(4))
            if bar % 2 == 0:
                t.note(1, at + 3 * b + h(.012), b * .9, r + 7, 52 + h(4))
            for k, v in ((0, 30), (1, 40), (2, 28), (3, 38)):
                t.note(DRUMS, at + k * b + h(.008), b * .9, 40, v + h(3))
            if bar % 3 == 2:
                t.note(DRUMS, at + 2.66 * b, 1.4, 51, 26)
            if bar in calls:
                for s, n, d in calls[bar]:
                    t.note(0, at + s * b + h(.02), d * b * .95, n, 56 + h(4))
            if bar in (0, 3, 6, 9, 11, 14):
                chord = {45: (57, 64, 69), 46: (58, 62, 70), 41: (57, 60, 65), 43: (55, 62, 67)}[roots[bar]]
                twang(g, 0, at + 1.0 * b, [(i * .09, n, 3.4 * b) for i, n in enumerate(chord)], 58, h)
        end = .2 + bars * 4 * b + 2.4
        x, y = m.play('p', t, {0: TRUMPET, 1: BASS, DRUMS: 40}, reverb=95), tremolo(m.play('q', g, {0: CLEAN}, reverb=105), 4.4, .75)
        n = min(len(x), len(y))
        done('music-act1', x[:n] + y[:n] * .8, end, .5, 3.4, 'lowpass=f=6200')

    def act2():
        t, b, h, bars = m.Track(), 60 / 70, human(62), 16
        roots = [38, 38, 34, 33, 38, 41, 34, 33, 31, 31, 38, 34, 39, 33, 38, 38]
        for bar in range(bars):
            at, r = .2 + bar * 4 * b, roots[bar]
            t.note(2, at + h(.01), b * 1.7, r, 72 + h(4))
            t.note(2, at + 2.5 * b + h(.01), b * .5, r + 7, 54 + h(4))
            t.note(2, at + 3 * b + h(.01), b * .9, r + (6 if bar % 4 == 3 else 5), 58 + h(4))
            for i, n in enumerate((r + 24, r + 31, r + 34, r + 38)):
                if (bar + i) % 5 != 4:
                    t.note(0, at + (.5 + i * .75) * b + h(.012), b * 2.2, n if n % 12 not in (8, 11) else n - 1, 42 + 4 * (i == 3) + h(4))
        jingle = (65, 67, 69, 72, 77)
        for bar in (2, 9):
            for i, n in enumerate(jingle):
                t.note(0, .2 + bar * 4 * b + (1 + i * .5) * b + h(.01), b * (2.5 if i == 4 else .7), n - (1 if i in (2, 4) else 0), 58 + h(3))
        bari = {4: [(0, 45, 1.4), (1.5, 46, .4), (2, 50, 1.9)], 6: [(0, 50, 1), (1, 48, .9), (2, 46, 1.9)], 11: [(0, 53, 1.4), (1.5, 52, .4), (2, 50, 1.9)], 13: [(0, 49, 1), (1, 45, 2.8)]}
        for bar, seq in bari.items():
            for s, n, d in seq:
                t.note(1, .2 + (bar * 4 + s) * b + h(.02), d * b * .96, n, 62 + h(4))
        done('music-act2', m.play('p', t, {0: VIBES, 1: BARI, 2: BASS}, reverb=85), .2 + bars * 4 * b + 2.4, .3, 3.2, 'lowpass=f=6400')

    def act3():
        t, b, h, bars = m.Track(), 60 / 76, human(63), 20
        steps = [0, 0, -2, -2, -4, -4, -6, -6, 0, -2, -4, -6, -8, -8, 0, -2, -4, -6, -8, -10]
        for bar in range(bars):
            at, s, push = .2 + bar * 4 * b, steps[bar], bar / bars
            root = 45 + s
            t.note(1, at, b * .9, root - 12 if root > 40 else root, 66 + 10 * push)
            t.note(1, at + 1.5 * b, b * .4, root if root > 40 else root + 12, 50 + 14 * push)
            t.note(1, at + 2.5 * b, b * .8, (root - 12 if root > 40 else root) + 7, 56 + 12 * push)
            for q in range(4):
                t.note(DRUMS, at + q * b, .1, 37, 34 + 18 * push + (5 if q == 0 else 0))
                if bar >= 8 and q % 2:
                    t.note(DRUMS, at + (q + .5) * b, .1, 37, 24 + 18 * push)
            for off, n, d in ((0, 69, 1.4), (1.5, 71, .4), (2, 76, 1.6)):
                t.note(0, at + off * b + h(.008), d * b, n + s, 52 + 16 * push + h(3))
                if bar >= 8:
                    t.note(0, at + off * b + h(.008), d * b, n + s - 12, 42 + 16 * push + h(3))
            if bar >= 12:
                t.note(2, at, 4 * b, 57 + s, 34 + 22 * push)
                t.note(2, at, 4 * b, 63 + s, 28 + 22 * push)
        done('music-act3', m.play('p', t, {0: 0, 1: 45, 2: TREMSTR, DRUMS: 40}, reverb=70), .2 + bars * 4 * b + 1.8, .3, 2.6, 'lowpass=f=5600')

    def vote():
        g, t, h, end = m.Track(), m.Track(), human(64), 23
        for k in range(5):
            g.note(0, .3 + k * 4, 4.4, 64, 62 + k * 5)
        for k in range(20):
            t.note(0, 1.3 + k, .5, 33, 42 + k * 1.9)
            if k >= 8:
                t.note(0, 1.3 + k + .22, .4, 33, 26 + k * 1.6)
        t.note(1, 12.3, 9.4, 40, 40)
        t.note(1, 16.3, 5.4, 41, 44)
        x, y = tremolo(m.play('p', g, {0: CLEAN}, reverb=100), 6.0, .85), m.play('q', t, {0: 47, 1: CONTRA}, reverb=70)
        k = np.arange(int(end * SR)) / SR
        hum = sum(a * np.sin(2 * np.pi * f * k + p) for f, a, p in ((60, .5, 0), (120, 1, .4), (180, .3, 1.1), (240, .35, 2), (360, .14, .7), (480, .06, 1.9)))
        hum = (hum * .012 * np.clip(k / 4, 0, 1) * (1 + .5 * k / end))[:, None].astype(np.float32)
        z = np.zeros((len(k), 2), np.float32) + hum
        for q, v in ((x, .8), (y, 1.0)):
            z[:min(len(z), len(q))] += q[:len(z)] * v
        done('music-vote', z, end, .8, 1.6, 'lowpass=f=4200')

    def reveal():
        t, h, b = m.Track(), human(65), 60 / 58
        at = waltz(t, ['r:3', 'r:3'], [UNDER[0], UNDER[0]], .2, b, h, None, 0, .8)
        at = waltz(t, LAMP[:8], UNDER[:8], at, b, h, 1, 0, .86)
        second = at
        at = waltz(t, LAMP[8:], UNDER[8:], at, b * 1.02, h, 1, 0, 1.0, 3)
        for bar, seq in ((1, [(0, 68, 2), (2, 71, 1)]), (3, [(0, 69, 2.9)]), (5, [(0, 69, 2), (2, 73, .9)]), (7, [(0, 64, 3.4)])):
            for s, n, d in seq:
                t.note(2, second + (bar * 3 + s) * b * 1.02 + h(.02), d * b * .96, n, 56 + h(3))
        for i, n in enumerate((45, 52, 57, 61, 69)):
            t.note(0, at + i * .11, 5, n, 52)
        done('music-reveal', m.play('p', t, {0: STEEL, 1: FIDDLE, 2: TRUMPET, 3: BASS}, reverb=80), at + 3.6, .1, 3, 'lowpass=f=6800')

    def motif():
        g, t, h, b = m.Track(), m.Track(), human(66), 60 / 62
        for i, n in enumerate((45, 57, 64)):
            g.note(0, .15 + i * .07, 6, n, 60)
        for s, d, n in parse(LAMP[0] + ' 74:2.6'):
            t.note(0, .9 + s * b, d * b * .97, n, 60)
        x, y = tremolo(m.play('p', g, {0: CLEAN}, reverb=100), 4.4, .7), m.play('q', t, {0: TRUMPET}, reverb=95)
        n = min(len(x), len(y))
        done('motif', x[:n] * .8 + y[:n], .9 + 5.6 * b + 1.4, .05, 1.6, 'lowpass=f=6000')

    def jingle():
        t, h, b = m.Track(), human(67), 60 / 152
        for bar, (chord, root) in enumerate([([69, 72, 77], 53), ([70, 74, 77], 53), ([69, 72, 77], 53), ([70, 72, 76], 48), ([69, 72, 77], 53)]):
            for k, v in ((0, 74), (1, 52), (1.5, 60), (2, 74 if bar < 4 else 0)):
                if v and (bar < 4 or k == 0):
                    for i, n in enumerate(chord):
                        t.note(0, .05 + (bar * 2.5 + k) * b + i * .011, b * .6, n, v + h(4))
        for i, n in enumerate((65, 67, 69, 72, 77)):
            on = .05 + [0, 1, 2.5, 3.5, 5][i] * b
            for ch, v in ((1, 92), (2, 96)):
                t.note(ch, on, b * (4.6 if i == 4 else .95), n, v)
            t.note(2, on, b * (4.6 if i == 4 else .95), n - (3 if i in (0, 1) else 5 if i == 4 else 4), 78)
            t.note(2, on, b * (4.6 if i == 4 else .95), (57, 60, 60, 64, 65)[i], 76)
        for i, n in enumerate((77, 81, 84, 89)):
            t.note(1, .05 + (10 + i * .25) * b, 1.5, n, 84)
        done('jingle-dry', m.play('p', t, {0: NYLON, 1: VIBES, 2: OOH}, reverb=25), 5.2, .005, .5)

    def records():
        t, h, b = m.Track(), human(68), .6
        for bar in range(8):
            at = .1 + bar * 3 * b
            for i, (k, n) in enumerate(((0, 45), (1, 57), (1.5, 61), (2, 64), (2.5, 61))):
                t.note(0, at + k * b, b * 1.6, n, 78 if k == 0 else 58)
            for s, d, n in parse(LAMP[0]):
                t.note(1, at + s * b, d * b * .98, n, 84)
        x = m.play('p', t, {0: STEEL, 1: FIDDLE}, reverb=20)[int(.1 * SR):]
        rate = np.concatenate([np.ones(int(2.7 * SR)), np.linspace(1, 0, int(.9 * SR)) ** 1.3, np.zeros(int(.5 * SR)),
                               .9 * np.linspace(0, 1, int(.9 * SR)) ** .7, np.full(int(3.6 * SR), .9)])
        where = np.cumsum(rate) - 1
        level = np.convolve(np.clip(rate / .5, 0, 1), np.ones(441) / 441, 'same')
        y = np.stack([np.interp(where, np.arange(len(x)), x[:, c]) for c in range(2)], 1) * level[:, None]
        done('lamp-sags', y.astype(np.float32), len(y) / SR, .01, .7)
        done('lamp-low', x, 11, .005, .2)
        t, h = m.Track(), human(69)
        waltz(t, ROAD, ROAD_UNDER, .1, 60 / 96, h, 1, 0, 1.0)
        done('road', m.play('p', t, {0: STEEL, 1: FIDDLE}, reverb=20), 8, .005, .4)
        t = m.Track()
        for i, n in enumerate((42, 49, 54, 57, 61, 66)):
            t.note(0, .02 + i * .045, 3.5, n, 82 - i * 3)
        done('breath', m.play('p', t, {0: STEEL}, reverb=20), 2.6, .002, .5)

    def band():
        t, h, b = m.Track(), human(70), 60 / 104
        chords = [(41, (57, 60, 63)), (46, (56, 62, 65)), (41, (57, 60, 65)), (48, (58, 64, 65))]
        line = ['72:1.5 69:.5 67:1 65:1', '70:1.5 68:.5 65:2', '69:1 72:1 74:1 72:1', '70:1 67:1 64:2']
        for bar in range(12):
            at, (r, up) = .1 + bar * 4 * b, chords[bar % 4]
            for k, n in enumerate((r, r + 4, r + 7, r + 9)):
                t.note(0, at + k * b, b * .9, n - 12 if n > 47 else n, 74)
            for k in (1, 3):
                for n in up:
                    t.note(1, at + k * b, b * .3, n, 52)
            for s, d, n in parse(line[bar % 4]):
                for ch, dn in ((2, 0), (2, -4), (2, -9)):
                    t.note(ch, at + s * b + h(.01), d * b * .94, n + dn, 70)
            for k in range(4):
                t.note(DRUMS, at + k * b, .3, 40, 48)
        done('band', m.play('p', t, {0: BASS, 1: 26, 2: CLARINET, DRUMS: 40}, reverb=70), 27, .3, 1.5)

    def cafe():
        t = m.Track()
        for shift, start in ((0, .05), (-2, 2.25)):
            for k, n, d in ((0, 69, .55), (.55, 71, .45), (1.0, 76, 1.05)):
                t.note(0, start + k, d, n + shift, 74)
                t.note(1, start + k + .004, d, n + shift, 34)
            t.note(0, start, 1.9, 57 + shift, 50)
        done('piano-step', m.play('p', t, {0: 0, 1: UPRIGHT}, reverb=22), 4.6, .003, .7, 'highpass=f=130', 'lowpass=f=4600', 'aecho=0.9:0.8:13|29:0.28|0.16')

    for f in (act1, act2, act3, vote, reveal, motif, jingle, records, band, cafe):
        f()
