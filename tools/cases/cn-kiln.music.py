"""A kiln-town air in the zhi mode: low bamboo flute, damped seven-string zither and porcelain bowls.
Every cue leans on G sharp, the note the kiln master's own bowl sounds."""
AIR = ['65:2 68:1 75:3', '73:1 75:.5 73:.5 70:1 68:3', '70:2 65:1 63:3', '61:1 65:1 68:4',
       '77:2 80:1 75:3', '82:1 80:.5 77:.5 73:1 75:3', '73:1.5 70:.5 68:1 65:3', '63:1 70:1 68:4']
ROOTS = [49, 44, 46, 44, 49, 46, 41, 44]
BAMBOO, PAN, CONTRA, TAIKO = 77, 75, 43, 116


def notes(i):
    at = 0
    for tok in AIR[i].split():
        n, d = tok.split(':')
        yield at, float(d), int(n)
        at += float(d)


def compose(m):
    np, SR = m.np, m.SR

    def human(seed):
        r = np.random.default_rng(seed)
        return lambda s: float(r.normal(0, s))

    def hz(n):
        return 440 * 2 ** ((n - 69) / 12)

    class Desk:
        def __init__(self, length):
            self.x = np.zeros((int((length + 6) * SR), 2), np.float32)
            self.end = length

        def put(self, y, at, vol=1.0, pan=0.0):
            a, i = (pan + 1) * np.pi / 4, max(0, int(at * SR))
            y = y[:max(0, len(self.x) - i)]
            if y.ndim == 1:
                y = y[:, None] * np.array([np.cos(a), np.sin(a)]) * 1.4
            self.x[i:i + len(y)] += (y * vol).astype(np.float32)

    def hall(x, wet, length=2.6, seed=5):
        r = np.random.default_rng(seed)
        n = int(length * SR)
        t = np.arange(n) / SR
        out = np.zeros_like(x)
        size = 1 << int(np.ceil(np.log2(len(x) + n)))
        for c in range(2):
            ir = np.convolve(r.normal(0, 1, n) * np.exp(-t * 6.9 / length) * np.minimum(1, t / .015), np.ones(7) / 7, 'same')
            ir /= np.sqrt((ir ** 2).sum())
            out[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], size) * np.fft.rfft(ir, size), size)[:len(x)] * wet
        return x + out

    def bowl(n, length=4.0, hard=1.0, seed=1):
        r, t, f = np.random.default_rng(seed + n), np.arange(int(length * SR)) / SR, hz(n)
        y = np.zeros(len(t))
        for ratio, amp, tau in ((1, 1, 1.0), (2.36, .42 * hard, .5), (4.18, .16 * hard, .2), (6.35, .07 * hard, .08)):
            for split in (-.0007, .0009):
                if f * ratio < 14000:
                    y += .5 * amp * np.exp(-t / (tau * min(1.6, 700 / f))) * np.sin(2 * np.pi * f * ratio * (1 + split) * t + r.uniform(0, 6))
        k = int(.006 * SR)
        y[:k] += r.normal(0, .12 * hard, k) * np.linspace(1, 0, k)
        y[:60] *= np.linspace(0, 1, 60)
        y[-2000:] *= np.linspace(1, 0, 2000)
        return y

    def bowed(n, length, swell=.45, seed=1):
        r, t, f = np.random.default_rng(seed * 7 + n), np.arange(int(length * SR)) / SR, hz(n)
        slow = np.interp(t, np.arange(0, length + 1, .35), 1 + r.normal(0, .12, len(np.arange(0, length + 1, .35))))
        ph = 2 * np.pi * np.cumsum(f * (1 + .0012 * np.sin(2 * np.pi * 4.3 * t + n))) / SR
        y = np.sin(ph) + .55 * np.sin(ph * 1.0016 + 1) + .14 * np.sin(2.36 * ph) + .05 * np.sin(4.18 * ph)
        env = np.clip(t / (length * swell), 0, 1) ** 1.4 * np.clip((length - t) / (length * (1 - swell)), 0, 1) ** 1.2
        return y * env * slow

    def qin(n, length, vel=1.0, bright=1.0, damp=1.0, slide=0.0, seed=1):
        r, t = np.random.default_rng(seed * 13 + n), np.arange(int(length * SR)) / SR
        f = hz(n + slide * np.clip(1 - (t - .05) / .22, 0, 1))
        ph = 2 * np.pi * np.cumsum(f) / SR
        y = np.zeros(len(t))
        for k in range(1, 22):
            fk = hz(n) * k * np.sqrt(1 + .00006 * k * k)
            if fk > 9000:
                break
            amp = abs(np.sin(np.pi * k * .13)) / k ** (1.25 - .25 * bright)
            tau = damp * 2.6 * (110 / hz(n)) ** .35 / (1 + .16 * k + .012 * k * k)
            y += amp * np.exp(-t / tau) * np.sin(ph * fk / hz(n) + r.uniform(-.4, .4))
        k = int(.012 * SR)
        y[:k] += np.convolve(r.normal(0, .5, k), np.ones(5) / 5, 'same') * np.linspace(1, 0, k)
        y[:40] *= np.linspace(0, 1, 40)
        y[-1500:] *= np.linspace(1, 0, 1500)
        return y * vel

    def knock(f=880, seed=1):
        r, t = np.random.default_rng(seed), np.arange(int(.16 * SR)) / SR
        y = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * q * t) for q, a, d in ((1, 1, .022), (1.58, .6, .014), (2.71, .35, .007)))
        y[:90] += r.normal(0, .3, 90) * np.linspace(1, 0, 90)
        return y

    def drum(f=54, hard=1.0):
        t = np.arange(int(1.6 * SR)) / SR
        ph = 2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-t / .04))) / SR
        return (np.sin(ph) + .5 * np.sin(2.02 * ph) * np.exp(-t / .16) + .3 * hard * np.sin(3.4 * ph) * np.exp(-t / .06)) * np.exp(-t / .42)

    def flute(events, end, h, vol=1.0):
        t = m.Track()
        for at, d, n, v in events:
            on = max(.01, at + h(.02))
            if d > 1.6:
                t.note(0, max(.01, on - .085), .1, n + (2 if n % 12 not in (3, 8) else 3), v - 22)
            t.note(0, on, d * .97, n, v + h(3))
            t.note(1, on + .03, d * .94, n, v - 2 + h(3))
        x = m.eq(m.play('f', t, {0: BAMBOO, 1: PAN}, reverb=0), 'highpass=f=180', 'lowpass=f=5200')
        return x * vol

    def level(x, rms):
        e = np.sqrt((x ** 2).mean() + 1e-12)
        return x * rms / e

    def done(name, d, wet, a=.3, b=3.0, *flt):
        x = hall(d.x, wet)[:int(d.end * SR)]
        x = x * (.7 / np.abs(x).max())
        m.write(name, m.fade(m.eq(x, *flt) if flt else x, a=a, b=b))

    def act1():
        d, h, b = Desk(59), human(11), 1.02
        ev = []
        for at, i in ((3.2, 0), (15.2, 1), (29.2, 2), (41.2, 3)):
            ev += [(at + s * b, q * b, n, 66) for s, q, n in notes(i)]
        d.put(level(flute(ev, 58, h), .06), 0)
        for k, (at, n, v) in enumerate(((.3, 68, .5), (11.6, 63, .34), (12.9, 68, .26), (25.4, 68, .42), (37.4, 61, .3), (38.7, 63, .24), (49.6, 80, .3), (51.4, 68, .42))):
            d.put(bowl(n, 5, .7, k), at, v * .55, .25 * (-1) ** k)
        d.put(qin(44, 7, .16, .4), .3, 1)
        d.put(qin(49, 7, .13, .4), 25.4, 1)
        d.put(qin(44, 7, .16, .4), 51.4, 1)
        done('music-act1', d, .5, .1, 3.5, 'lowpass=f=6500')

    def act2():
        d, h, b = Desk(56), human(12), 60 / 63
        plan = [None, 4, None, 5, 2, None, 6, None, 7]
        for i, k in enumerate(plan):
            at, low = .3 + i * 6 * b, ROOTS[k] if k is not None else (44, 42, 44, 45)[i // 2 % 4]
            for s, up, v in ((0, 0, .62), (1.5, 7 if low != 41 else 5, .36), (3, 0, .5), (4, 12, .3), (5, 1 if k is None else 7 if low != 41 else 5, .32)):
                d.put(qin(low + up, 1.6, v, .5, .32, 0, i), at + s * b + h(.012), .55, -.25)
            if i % 2 == 0:
                for s, v in ((1, .5), (1.75, .42), (3.5, .5)):
                    d.put(knock(840 + h(12), i), at + s * b + h(.01), .2 * v, .5)
            if k is not None:
                for s, q, n in notes(k):
                    y = qin(n - 12, min(5, q * b * 1.5), .8 + h(.05), .9, .85, -2 if q >= 2 else 0, i)
                    d.put(y, at + s * b + h(.02), .5, .15)
                    if q >= 3:
                        for j in range(3):
                            d.put(qin(n - 12, 1.2, .4 - .09 * j, .7, .5, 1, j), at + (s + 1.25 + j * .5) * b + h(.02), .5, .15)
        for at, n in ((23.5, 74), (46.4, 79)):
            d.put(bowed(n, 6.5, .6), at, .035, -.4)
        done('music-act2', d, .28, .05, 3, 'lowpass=f=6000')

    def act3():
        d, h, r = Desk(62), human(13), np.random.default_rng(31)
        slow = [(0, 63, 9), (6, 68, 9), (12.5, 69, 10), (19, 65, 9), (25.5, 73, 9), (31.5, 74, 10), (38, 70, 9), (44, 75, 9), (49.5, 76, 11), (52, 68, 9.5)]
        for i, (at, n, q) in enumerate(slow):
            d.put(bowed(n, q, .5, i), at, .11 + .05 * at / 52, .3 * (-1) ** i)
            d.put(bowed(n - 12, q, .45, i + 20), at + .3, .07, -.3 * (-1) ** i)
        fall = [104, 99, 97, 94, 92, 87, 85, 82, 80]
        for start, count in ((3, 9), (15, 10), (27, 12), (39, 14), (48, 9)):
            at = start
            for j in range(count):
                n = fall[min(8, int(j * 9 / count) + int(r.integers(0, 2)))]
                d.put(bowl(n, 1.6, .5, j), at, .1 * (1 - .4 * j / count), float(r.uniform(-.7, .7)))
                at += .16 + .06 * j + float(r.uniform(0, .22))
        at, gap = 14.0, 5.2
        while at < 58:
            d.put(drum(52, .5), at, .22 + .3 * at / 58)
            d.put(drum(50, .3), at + .46, .14 + .2 * at / 58)
            at += gap
            gap = max(2.0, gap * .87)
        ev = [(33.5 + s * 1.05, q * 1.05, n, 58) for s, q, n in notes(2)]
        d.put(level(flute(ev, 40, h), .02), 0)
        done('music-act3', d, .5, 1.2, 2.6, 'lowpass=f=8000')

    def vote():
        d, h, at = Desk(23), human(14), .25
        d.put(level(flute([(.6, 5.6, 63, 48), (7, 5.6, 63, 56), (13.4, 4.4, 64, 62), (18, 4.4, 63, 68)], 23, h), .035), 0)
        while at < 21.6:
            p = at / 21.6
            d.put(knock(330, 3), at - .22, .07 + .1 * p, -.3)
            d.put(drum(56, .8), at, .34 + .42 * p)
            d.put(knock(210, 4), at + .015, .12 + .16 * p)
            at += 2.1 - .85 * p
        d.put(bowed(75, 9, .85), 13.2, .035, .4)
        done('music-vote', d, .32, .02, 1.4, 'lowpass=f=5000')

    def reveal():
        b, h, at = 60 / 66, human(15), .3
        d, ev = Desk(63), []
        for i in range(8):
            low, slow = ROOTS[i], b * (1.1 if i == 7 else 1.0)
            fifth = 5 if low == 41 else 7
            for s, up, v in ((0, 0, .7), (1, fifth, .4), (2, 12, .44), (3, 12 + fifth, .36), (4, 12, .32), (5, fifth, .3)):
                d.put(qin(low + up, 3.6, v + h(.03), .6, 1, 0, i), at + s * slow + h(.014), .42, -.2)
            for s, q, n in notes(i):
                ev.append((at + s * slow, q * slow, n, 74 if 3 < i < 7 else 68))
                if i > 3 and q >= 2:
                    d.put(qin(n - 12, 4, .4, .8, 1, -2, i), at + s * slow + .03, .42, .2)
            if i in (0, 4):
                d.put(bowl(68, 5, .6, i), at, .16, .3)
            at += 6 * slow + (.7 if i == 3 else .15)
        d.put(level(flute(ev, at, h), .062), 0)
        d.put(qin(44, 6, .6, .5), at, .42, -.2)
        d.put(bowl(80, 7, .8, 9), at + 1.5, .34)
        d.end = at + 8
        done('music-reveal', d, .42, .05, 2.4, 'lowpass=f=7500')

    def motif():
        d, h, b = Desk(10), human(16), 1.0
        d.put(bowl(68, 5, .7, 2), .05, .3)
        d.put(level(flute([(.9 + s * b, q * b, n, 66) for s, q, n in notes(0)], 8, h), .06), 0)
        done('motif', d, .5, .02, 1.8, 'lowpass=f=6500')

    act1()
    act2()
    act3()
    vote()
    reveal()
    motif()
