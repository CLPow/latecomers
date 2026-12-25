"""The last verse of the lamp play: moon lute, opera fiddle and one drum. Written in D, sounding in D sharp;
tonight's low fiddle sounds in C sharp, the pitch of the last note itself."""
VERSE = ['69:1 71:1 74:1.5 76:.5', '78:2 76:.5 74:.5 71:1', '74:1 76:.5 74:.5 71:1 69:1', '66:.5 69:2.5 r:1',
         '78:1.5 81:.5 78:1 76:1', '74:.5 76:.5 78:1 76:2', '71:1.5 74:.5 76:.5 74:.5 71:1', '69:3 r:1',
         '81:1.5 83:.5 81:1 78:1', '76:1 78:.5 81:.5 78:2', '76:.5 74:.5 71:1 73:1 71:1', '69:3 r:1',
         '71:1 74:1 76:1.5 78:.5', '76:.5 74:.5 71:1 69:1 71:1', '74:1.5 71:.5 69:.5 71:.5 76:1', '74:4']
SANXIAN, NYLON, FIDDLE, CELLO, BASS, SLOW, TREM, TAIKO, DRUMS = 106, 24, 110, 42, 43, 49, 44, 116, 9
BLOCK_HI, BLOCK_LO, CHINA = 76, 77, 52


def bar(i):
    at = 0
    for tok in VERSE[i - 1].split():
        n, d = tok.split(':')
        if n != 'r':
            yield at, float(d), int(n)
        at += float(d)


def compose(m):
    np, SR = m.np, m.SR

    class Track(m.Track):
        def note(self, ch, t, dur, n, v):
            super().note(ch, t, dur, n if ch == DRUMS else n + 1, v)

    def human(seed):
        r = np.random.default_rng(seed)
        return lambda s: float(r.normal(0, s))

    def mix(*xs):
        out = np.zeros((max(map(len, xs)), 2), np.float32)
        for x in xs:
            out[:len(x)] += x
        return out

    def place(x, at, p=0.0):
        a = (p + 1) * np.pi / 4
        x = x if x.ndim == 1 else x.mean(1)
        return np.pad(x, (int(at * SR), 0))[:, None] * np.array([np.cos(a), np.sin(a)], np.float32) * 1.4

    def hall(x, wet=.3, length=2.2, seed=5):
        r = np.random.default_rng(seed)
        n = int(length * SR)
        t = np.arange(n) / SR
        out = np.zeros((len(x) + n, 2), np.float32)
        size = 1 << int(np.ceil(np.log2(len(x) + n)))
        for c in range(2):
            ir = r.normal(0, 1, n) * np.exp(-t * 6.9 / length) * np.minimum(1, t / .012)
            ir = np.convolve(ir, np.ones(6) / 6, 'same')
            ir /= np.sqrt((ir ** 2).sum())
            out[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], size) * np.fft.rfft(ir, size), size)[:len(x) + n] * wet
        out[:len(x)] += x
        return out

    def done(name, x, end, a=.3, b=3):
        m.write(name, m.fade(x[:int(end * SR)], a=a, b=b))

    bows = {}

    def bow(n):
        if n not in bows:
            t = Track()
            t.note(0, .05, 15, n, 84)
            x = m.play(f'bow{n}', t, {0: FIDDLE}, reverb=0).mean(1)
            x = x[int(.05 * SR):int(15 * SR)]
            y = x[SR:3 * SR]
            r = np.fft.irfft(np.abs(np.fft.rfft(y, 4 * SR)) ** 2)
            lag = SR / (440 * 2 ** ((n + 1 - 69) / 12))
            span = np.arange(int(lag * .95), int(lag * 1.05) + 2)
            many = np.array([sum(r[int(round(k * q))] for k in range(1, 13)) for q in np.linspace(span[0], span[-1], 400)])
            heard = SR / np.linspace(span[0], span[-1], 400)[np.argmax(many)]
            bows[n] = x / np.sqrt((x[SR:4 * SR] ** 2).mean()), 69 + 12 * np.log2(heard / 440)
        return bows[n]

    def fiddle(line, h, low=0, soft=1.0):
        """One bow per phrase, pitch gliding from note to note like a finger on a string without a board."""
        end = max(s + d for s, d, n, v in line)
        out = np.zeros(int((end + 1) * SR), np.float32)
        phrases, cur = [], []
        for q in line:
            if cur and (q[0] - (cur[-1][0] + cur[-1][1]) > .05 or q[0] - cur[0][0] > 6):
                phrases.append(cur)
                cur = []
            cur.append(q)
        for ph in phrases + [cur]:
            t0, t1 = ph[0][0], ph[-1][0] + ph[-1][1]
            n = int((t1 - t0 + .18) * SR)
            t = np.arange(n) / SR
            pitch = np.full(n, float(ph[0][2]))
            amp = np.zeros(n)
            for i, (s, d, k, v) in enumerate(ph):
                a = s - t0
                on = t >= a
                if i:
                    glide = .07 + .03 * abs(h(1))
                    f = np.clip((t[on] - a + glide * .5) / glide, 0, 1)
                    f = f * f * (3 - 2 * f)
                    pitch[on] = ph[i - 1][2] + (k - ph[i - 1][2]) * f
                else:
                    pitch[on] = k - .9 * np.exp(-(t[on] - a) / .045)
                w = np.clip((t[on] - a - .22) / .5, 0, 1) * (1 if d > .8 else .25)
                pitch[on] += .17 * w * np.sin(2 * np.pi * (5.4 + h(.15)) * (t[on] - a))
                body = (t >= a) & (t < a + d + .2)
                u = (t[body] - a) / d
                amp[body] = v * (.72 + .28 * np.sin(np.pi * np.clip(u, 0, 1) ** .8)) * (1 - .25 * np.exp(-((t[body] - a) / .03) ** 2) * (i > 0))
            amp *= np.minimum(1, t / .07) * np.clip((t[-1] - t) / .2, 0, 1)
            k = np.ones(800) / 800
            amp = np.convolve(amp, k, 'same')
            pitch = pitch + low + 1
            base = min((63, 67, 71, 75, 79, 83), key=lambda b: abs(b - np.median(pitch)))
            x, base = bow(base - 1)
            pos = np.cumsum(2 ** ((pitch - base) / 12)) + SR * .12
            y = np.interp(pos % (len(x) - 2), np.arange(len(x)), x)
            i0 = int(t0 * SR)
            y = (y * amp * soft * .055).astype(np.float32)
            out[i0:i0 + n] += y[:len(out) - i0]
        return m.eq(np.repeat(out[:, None], 2, 1), 'highpass=f=240', 'equalizer=f=1150:t=q:w=1.2:g=4', 'equalizer=f=2700:t=q:w=1.4:g=3', 'lowpass=f=3600:p=1', 'lowpass=f=6500')

    def sung(bars, at, b, h, v=.8):
        for i, k in enumerate(bars):
            for s, d, n in bar(k):
                yield at + (i * 4 + s) * b + h(.012), d * b * (.97 if d < 2.5 else .92), n, v + h(.04)

    def lute(t, bars, at, b, h, soft=1.0, low=0, roll=True):
        for i, k in enumerate(bars):
            for s, d, n in bar(k):
                on = max(.01, at + (i * 4 + s) * b + h(.018))
                n += low
                if roll and d >= 2:
                    hits = int(d * b * .8 / .1)
                    for q in range(hits):
                        v = (54 + 26 * np.sin(np.pi * (q + .5) / hits)) * soft + h(4)
                        t.note(0, max(.01, on + q * .1 + h(.005)), .16, n, v)
                        if q % 2 == 0:
                            t.note(1, max(.01, on + q * .1), .2, n, v * .6)
                else:
                    t.note(0, on, min(d * b, 1.1), n, (82 + h(6)) * soft)
                    t.note(1, on + .004, min(d * b, 1.1), n, (58 + h(4)) * soft)

    def gong(at, n=CHINA, length=4.2):
        t = Track()
        t.note(DRUMS, .05, 4, n, 60)
        x = m.eq(m.play('gong', t, {DRUMS: 0}, tail=3, reverb=60), 'highpass=f=180', 'lowpass=f=2600')
        x = x[int(.35 * SR):int((.35 + length) * SR)].mean(1)
        u = np.linspace(0, 1, len(x))
        x = x / max(1e-6, np.abs(x).max()) * np.sin(np.pi * u) ** 1.4
        return place(x.astype(np.float32) * .16, at, -.35)

    def act1():
        b, h = 1.0, human(41)
        t, w = Track(), Track()
        lute(t, [1], .3, b, h, .95)
        lute(t, [2], 4.3 * 1.5, b, h, .85)
        lute(t, [4], 13.4, b, h, .75)
        lute(t, [7], 21.5, b, h, .9)
        lute(t, [8], 26.5, b, h, .7)
        lute(t, [13], 36, b, h, .95)
        lute(t, [14], 40.5, b, h, .8)
        lute(t, [12], 47.5, b, h, .7)
        for k, at in enumerate([11, 19.5, 31, 34, 45, 53.5]):
            w.note(DRUMS, at, .2, BLOCK_LO if k % 2 else BLOCK_HI, 44 + h(4))
        for at, n in [(11.4, 57), (19.9, 50), (31.4, 57), (45.4, 52), (53.9, 50)]:
            t.note(0, at, 2.2, n, 58)
            t.note(1, at + .01, 2.2, n, 44)
        x = m.eq(m.play('a', t, {0: SANXIAN, 1: NYLON}, reverb=70), 'highpass=f=130', 'lowpass=f=6200')
        done('music-act1', hall(mix(x, m.play('w', w, {DRUMS: 0}, reverb=90) * .55), .22), 58, .05, 3)

    def act2():
        b, h = 60 / 76, human(42)
        t, c = Track(), Track()
        order = [None, 3, None, 6, 7, None, 11, 12, None, 13, 14, None, 11, 4, None, None]
        for i, k in enumerate(order):
            if k:
                lute(t, [k], .3 + i * 4 * b, b, h, .85)
        roots = [38, 38, 35, 40, 43, 42, 40, 45, 38, 35, 43, 42, 40, 37, 38, 38]
        for i, n in enumerate(roots):
            at = .3 + i * 4 * b
            c.note(0, at, 3.97 * b, n + 12 if n < 40 else n, 52 + h(3))
            c.note(1, at + 2 * b, 1.97 * b, n + (13 if i % 4 == 2 else 7) + (12 if n < 40 else 0), 38 + h(3))
            if i % 2:
                c.note(DRUMS, at + 3 * b, .2, BLOCK_LO, 36 + h(3))
        x = m.eq(m.play('t', t, {0: SANXIAN, 1: NYLON}, reverb=70), 'highpass=f=140', 'lowpass=f=6200')
        y = m.eq(m.play('c', c, {0: CELLO, 1: CELLO, DRUMS: 0}, reverb=80), 'lowpass=f=1700')
        g = [gong(.3 + i * 4 * b) for i in (2, 5, 8, 11, 14)]
        done('music-act2', hall(mix(x, y * .75, *g), .22), .3 + 64 * b + 1.5, .3, 3)

    def act3():
        b, h = 60 / 72, human(43)
        high = list(sung([9, 10], .4 + 4 * b, b, h)) + list(sung([13, 14], .4 + 16 * b, b, h, .85))
        low = list(sung([9, 10], .4 + 32 * b, b, h, .85)) + list(sung([13, 14], .4 + 44 * b, b, h, .95)) + list(sung([15], .4 + 56 * b, b, h, 1))
        f = mix(fiddle(high, h), fiddle(low, h, -2))
        s = Track()
        for i in range(16):
            at, d = .4 + i * 4 * b, 0 if i < 7 else -2
            s.note(0, at, 3.97 * b, 86 + d, 34 + i)
            s.note(0, at, 3.97 * b, (87 if i % 4 == 3 else 81) + d, 28 + i)
            s.note(1, at, 3.97 * b, 38 + d, 46 + i)
            for k in (0, 2) if i > 7 else (0,):
                s.note(2, at + k * b, .5, 38 + d, 48 + i * 2)
        y = m.eq(m.play('s', s, {0: SLOW, 1: BASS, 2: TAIKO}, reverb=90), 'equalizer=f=320:t=q:w=1:g=-5')
        done('music-act3', mix(hall(f, .4), y * .55), .4 + 64 * b + 1, .3, 3)

    def vote():
        t, h, b = Track(), human(44), .74
        for p in range(2):
            for k, beat in enumerate((0, 5, 9, 12, 14)):
                at = .3 + (p * 15 + beat) * b
                t.note(0, at, 1.4, 33, 88 + 5 * k + 6 * p + h(2))
                t.note(1, at, 1.4, 40, 50 + 4 * k)
        t.note(2, .3, 30 * b, 64, 40)
        t.note(2, .3, 30 * b, 74, 36)
        t.note(2, .3 + 15 * b, 15 * b, 75, 34)
        done('music-vote', hall(m.eq(m.play('v', t, {0: TAIKO, 1: TAIKO, 2: SLOW}, reverb=80), 'lowpass=f=4200'), .15), 23, .02, 1.2)

    def reveal():
        b, h = 60 / 60, human(45)
        f = fiddle(list(sung([1, 2, 3, 4], .5, b, h, .7)) + list(sung(range(9, 16), .5 + 20 * b, b, h, .85)), h, -2)
        c = Track()
        plan = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59), (48, 55, 64), (41, 48, 57), (48, 55, 64), (45, 52, 60), (43, 50, 59), (45, 52, 60), (41, 48, 57), (43, 50, 57)]
        for i, (r, q, s) in enumerate(plan):
            at = .5 + i * 4 * b
            c.note(0, at, 3.97 * b, r, 50 + h(2))
            c.note(1, at, 3.98 * b, q, 44 + h(2))
            c.note(1, at, 3.98 * b, s, 42 + h(2))
        y = m.eq(m.play('r', c, {0: CELLO, 1: SLOW}, reverb=90), 'lowpass=f=2600')
        done('music-reveal', mix(hall(f, .38), y * .6), .5 + 48 * b + 2, .3, 2.6)

    def motif():
        t, h = Track(), human(46)
        lute(t, [14], .1, 60 / 72, h, 1)
        t.note(0, .1 + 4 * 60 / 72, 1.8, 74, 72)
        t.note(1, .1 + 4 * 60 / 72, 1.8, 62, 60)
        done('motif', hall(m.eq(m.play('m', t, {0: SANXIAN, 1: NYLON}, reverb=50), 'highpass=f=140'), .2), 6.2, .01, 1.4)

    act1(); act2(); act3(); vote(); reveal(); motif()
