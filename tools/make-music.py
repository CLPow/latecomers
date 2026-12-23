"""Compose and render Party Pit's music loops.

Usage: python tools/make-music.py <fluidsynth.exe> <soundfont.sf2> <work-dir> [game ... | stingers]
Writes <game>/audio/bed.mp3 (always playing) and hot.mp3 (tension layer, same length) plus music.json.
Each file is one loop with PAD seconds of wrapped audio on both sides, so the loop is seamless whatever
delay the encoder adds.
"""
import json
import re
import struct
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
PAD = 0.25
TPB = 480
MAJOR, MINOR = [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]
GLOCK, CELESTA, BOX, VIBES, MARIMBA, XYLO, DULCI = 9, 8, 10, 11, 12, 13, 15
HONKY, CLAV, ACCORD, HARMON, NYLON, PIZZ = 3, 7, 21, 22, 24, 45
UPRIGHT, FINGER, SLAP, SYNBASS, TUBA, MUTE, BRASS = 32, 33, 36, 38, 58, 59, 61
BASSOON, CLARI, FLUTE, PANFL, WHISTLE, OCARINA, BANJO, KOTO, FIDDLE, STEEL = 70, 71, 73, 75, 78, 79, 105, 107, 110, 114
K, RIM, SN, CLAP, HH, OH, TAMB, COW, SHAK, WB, LWB, TRI, SNAP, CONGA, LCONGA, TOM, CRASH = 36, 37, 38, 39, 42, 46, 54, 56, 70, 76, 77, 81, 39, 63, 64, 45, 49

SONGS = {
    'hub': dict(bpm=112, key=60, scale=MAJOR, swing=.12, lead=WHISTLE, dbl=GLOCK, comp=NYLON, bass=FINGER, hot=MARIMBA,
                A=[1, 5, 6, 4, 1, 5, 4, 5], B=[6, 3, 4, 1, 2, 5, 1, 5], groove='pop', strum=True,
                mA='5.358-5.|7.527---|6.863-6.|654.4-..|5.358-5.|9-752-..|468 64-6-|5---....',
                mB='8-6-3-6-|7-5-3---|6-8-6-4-|5-3-1---|4-6-9-8-|7-5-2---|3-5-8-5-|5---7---'),
    'one-left': dict(bpm=120, key=55, scale=MAJOR, swing=.2, lead=MARIMBA, dbl=GLOCK, comp=CLAV, bass=SLAP, hot=BRASS,
                     A=[1, 1, 4, 1, 6, 4, 5, 5], B=[4, 5, 3, 6, 2, 5, 1, 5], groove='funk',
                     mA='1.35.565|3-1.....|4.68.686|5-3.....|6.81..86|4.6.8-6-|5.7.9.75|5-......',
                     mB='8.86.4..|7.75.2..|5.53.7..|6.8.3---|4.6.9.8.|7.5.2.5.|8.5.3.1.|5.5.7.9.'),
    'deal-rush': dict(bpm=126, key=50, scale=MINOR, swing=.24, lead=VIBES, dbl=None, comp=PIZZ, bass=UPRIGHT, hot=MUTE, walk=True,
                      A=[1, 1, 4, 1, 6, 4, 5, 5], B=[4, 7, 3, 6, 2, 5, 1, 5], groove='snap',
                      mA='1.3.5-3.|5.8-5...|4.6.8-6.|5.3-1...|6.8.3-8.|4-6-8-..|5.7.9-7.|5---....',
                      mB='8-6-4...|7-9-7...|5-7-3...|6-8-6...|4-6-2...|5-7-9...|8.5.3.1.|7---5---'),
    'landlords': dict(bpm=108, key=53, scale=MAJOR, swing=.18, lead=CLARI, dbl=None, comp=HONKY, bass=TUBA, hot=BANJO, oom=True,
                      A=[1, 6, 2, 5, 1, 6, 4, 5], B=[4, 1, 5, 1, 4, 1, 2, 5], groove='rag',
                      mA='3.5.8.5.|6.8-6...|4.6.9.6.|7-5-....|3.5.8.5.|6.8.10-8.|6.4.6.8.|5---....',
                      mB='6.8.6.4.|5-3-1...|7.9.7.5.|8-5-3...|6.8.6.4.|5-8-3...|4.6.9.8.|7-5-7-..'),
    'tunnel-traitors': dict(bpm=94, key=57, scale=MINOR, swing=.16, lead=HARMON, dbl=None, comp=BANJO, bass=UPRIGHT, hot=FIDDLE,
                            A=[1, 7, 6, 7, 1, 7, 4, 5], B=[6, 7, 1, 1, 4, 1, 5, 5], groove='mine',
                            mA='1--35---|7--52---|8--63---|7-5-2---|1--35--8|9--7----|8-6-4---|5-------',
                            mB='8-6-3---|9-7-5---|8--5----|3-5-1---|6-8-4---|5-3-1---|7-9-5---|7---5---'),
    'meowltdown': dict(bpm=110, key=52, scale=MINOR, swing=.22, lead=BASSOON, dbl=PIZZ, comp=PIZZ, bass=UPRIGHT, hot=XYLO,
                       A=[1, 1, 4, 1, 6, 6, 5, 5], B=[4, 4, 1, 1, 2, 6, 5, 5], groove='sneak',
                       mA='1.3.5...|3.1.....|4.6.8...|5.3.....|8.6.3...|6.8.....|7.5.9.7.|5-......',
                       mB='4-6-8-6-|4---....|5-3-1-3-|5---....|4-6-9---|8-6-3---|5.7.9...|7.5.....'),
    'mean-meme-card-club': dict(bpm=122, key=58, scale=MAJOR, swing=.1, lead=ACCORD, dbl=None, comp=ACCORD, bass=TUBA, hot=XYLO, oom=True,
                                A=[1, 1, 5, 5, 5, 5, 1, 1], B=[4, 4, 1, 1, 2, 5, 1, 5], groove='polka',
                                mA='5.5.3.5.|8-5-3-..|5.5.2.5.|7-5-2-..|9.9.7.5.|7-9-5-..|8.5.3.5.|1---....',
                                mB='6.6.8.6.|4-6-4-..|5.5.8.5.|3-5-3-..|4.4.6.9.|7.5.2.5.|8.10.8.5.|7-5-....'),
    'hi-fan-tian': dict(bpm=128, key=55, scale=MAJOR, swing=0, lead=FLUTE, dbl=KOTO, comp=KOTO, bass=SYNBASS, hot=FIDDLE,
                        A=[1, 6, 4, 5, 1, 6, 2, 5], B=[6, 4, 1, 5, 6, 4, 5, 5], groove='party',
                        mA='5.6.8.5.|6-3-6-..|8.6.8.6.|5---2-..|5.6.8.10.|9-8-6-..|6.9.6.4.|5---....',
                        mB='8-10-8-6-|6---8---|5-8-5-3-|5---2---|8-10-8-6-|6-8-6---|5.6.7.9.|9---5---'),
    'mahjong': dict(bpm=86, key=50, scale=MAJOR, swing=.08, lead=PANFL, dbl=None, comp=KOTO, bass=NYLON, hot=DULCI,
                    A=[1, 6, 4, 5, 1, 6, 2, 5], B=[4, 1, 6, 5, 4, 1, 2, 5], groove='tea',
                    mA='5---6-8-|6---3---|8-6-4---|5-------|3---5-8-|10---8---|6-9-6---|5-------',
                    mB='6-8-6---|5-3-1---|3-6-8---|9-5-----|8-6-4---|5-8-3---|6-4-2---|5-------'),
}
GROOVES = {
    'pop': ({K: '9..7..9.........', CLAP: '....8.......8...', SHAK: '5.7.5.7.5.7.5.7.'}, {TAMB: '..6...6...6...6.', TOM: '..............78', COW: '7.....7...7.....'}),
    'funk': ({K: '9..6..9...6.....', RIM: '....8..5....8...', HH: '7.4.7.4.7.4.7.46'}, {CONGA: '..7..7....7..7.5', LCONGA: '......8.......8.', CLAP: '....9.......9...'}),
    'snap': ({K: '6.......5.......', SNAP: '....8.......8...', SHAK: '6...6.4.6...6.4.'}, {CONGA: '..6...6.7..6..6.', HH: '7.5.7.5.7.5.7.5.', RIM: '......7...7.....'}),
    'rag': ({K: '7.......7.......', WB: '....7.......7..5', HH: '..5...5...5...5.'}, {SN: '....6..4....6.44', TAMB: '7...7...7...7...'}),
    'mine': ({K: '8.......6.......', LWB: '....7.......7...', SHAK: '5.4.6.4.5.4.6.4.'}, {TOM: '8..6..8...6.8...', TRI: '....5.......5...', WB: '7.7...7.7...7.7.'}),
    'sneak': ({WB: '6.....5.....6...', SNAP: '....7.......7...', SHAK: '4...5...4...5...'}, {K: '9...9...9...9...', HH: '6.6.6.6.6.6.6.6.', LWB: '..7..7....7..7..'}),
    'polka': ({K: '8.......8.......', SN: '....5.......5...', TAMB: '....6.......6...'}, {COW: '7...7.7.7...7.7.', CLAP: '....8.......8...', HH: '..6...6...6...6.'}),
    'party': ({K: '9...9...9...9...', CLAP: '....7.......7...', HH: '..6...6...6...6.'}, {TOM: '9..7..7.9..7..77', CONGA: '..7..7....7..7..', OH: '..7...7...7...7.'}),
    'tea': ({WB: '5...........4...', SHAK: '3...4...3...4...'}, {CONGA: '6.....5...6.....', TRI: '5...............', LWB: '....5.....5.....'}),
}


def degree(song, d):
    s = song['scale']
    return song['key'] + 12 * ((d - 1) // 7) + s[(d - 1) % 7]


def chord(song, d):
    notes = [degree(song, d + i) for i in (0, 2, 4)]
    if song['scale'] is MINOR and d == 5:
        notes[1] += 1
    return notes


def parse_melody(m):
    bars = []
    for bar in m.split('|'):
        toks = re.findall(r'10|[1-9]|\.|-', bar.replace(' ', ''))
        out, i = [], 0
        for t in toks[:8]:
            if t == '-' and out:
                out[-1][2] += 1
            elif t not in '.-':
                out.append([i, int(t), 1])
            i += 1
        bars.append(out)
    return bars


class Track:
    def __init__(self):
        self.ev = []

    def note(self, ch, t, dur, n, v):
        self.ev += [(t, 1, bytes([0x90 | ch, n, max(1, min(127, int(v)))])), (t + max(.05, dur), 0, bytes([0x80 | ch, n, 0]))]

    def write(self, path, bpm, setup):
        data = b'\x00\xff\x51\x03' + struct.pack('>I', int(6e7 / bpm))[1:]
        for msg in setup:
            data += b'\x00' + msg
        last = 0
        for t, _, msg in sorted(self.ev, key=lambda e: (e[0], e[1])):
            tick = int(round(t * TPB))
            d, last = tick - last, tick
            vl = [d & 127]
            while d > 127:
                d >>= 7
                vl.append(d & 127 | 128)
            data += bytes(reversed(vl)) + msg
        data += b'\x00\xff\x2f\x00'
        path.write_bytes(b'MThd' + struct.pack('>IHHH', 6, 0, 1, TPB) + b'MTrk' + struct.pack('>I', len(data)) + data)


def compose(name, song, rng):
    bed, hot = Track(), Track()
    form = [('A', 0), ('A', 1), ('B', 0), ('A', 2)]
    base, extra = GROOVES[song['groove']]
    mel = {'A': parse_melody(song['mA']), 'B': parse_melody(song['mB'])}
    sw = song['swing']
    for rep in range(2):
        for s, (sec, var) in enumerate(form):
            for b in range(8):
                t0 = (rep * 32 + s * 8 + b) * 4
                at = lambda st16: t0 + st16 / 4 + (sw / 4 if st16 % 4 == 2 and sw else 0)
                deg = song[sec][b]
                ch = chord(song, deg)
                for i, d, ln in mel[sec][b]:
                    if var == 1 and b % 4 == 3 and i > 4:
                        continue
                    n = degree(song, d) + 12
                    v = 88 + (8 if i % 4 == 0 else 0) + rng.integers(-5, 6)
                    bed.note(0, at(i * 2), ln / 2 * .92, n, v)
                    if song['dbl'] is not None and var != 0:
                        bed.note(1, at(i * 2), ln / 2 * .8, n + 12, v - 22)
                    if var == 2 or sec == 'B':
                        hot.note(4, at(i * 2), ln / 2 * .7, n + (12 if song['hot'] in (XYLO, DULCI) else 0), v - 6)
                if song.get('strum'):
                    for st in (0, 4, 6, 10, 12, 14):
                        for k, n in enumerate(ch + [ch[0] + 12]):
                            bed.note(2, at(st) + k * .02, .4, n, 58 + (st % 8 == 4) * 12)
                elif song.get('oom'):
                    for st in (4, 12):
                        for n in ch:
                            bed.note(2, at(st), .35, n, 60)
                elif song['groove'] == 'tea':
                    for k, st in enumerate((0, 2, 4, 6, 8, 10, 12, 14)):
                        bed.note(2, at(st), .9, (ch + [ch[0] + 12])[(0, 1, 2, 3, 2, 3, 2, 1)[k]], 54 + rng.integers(0, 10))
                else:
                    for st in ((2, 6, 10, 14) if song['groove'] != 'funk' else (3, 6, 10, 11, 14)):
                        for n in ch:
                            bed.note(2, at(st), .22, n, 56 + rng.integers(0, 10))
                root = ch[0] - 24 if ch[0] >= 57 else ch[0] - 12
                fifth = ch[2] - (ch[0] - root)
                if song.get('walk'):
                    nxt = chord(song, song[sec][(b + 1) % 8])[0] - (ch[0] - root)
                    for q, n in enumerate((root, ch[1] - (ch[0] - root), fifth, nxt + (1 if nxt <= fifth else -1))):
                        bed.note(3, at(q * 4), .85, n, 92)
                elif song.get('oom'):
                    bed.note(3, at(0), .6, root, 94)
                    bed.note(3, at(8), .6, fifth, 88)
                elif song['groove'] == 'party':
                    for st in range(2, 16, 4):
                        bed.note(3, at(st), .4, root, 92)
                else:
                    for st, n, ln in ((0, root, .8), (6, root, .35), (8, fifth, .6), (14, root, .3)):
                        bed.note(3, at(st), ln, n, 92)
                for grp, tr in ((base, bed), (extra, hot)):
                    for n, pat in grp.items():
                        for st, c in enumerate(pat):
                            if c != '.':
                                tr.note(9, at(st), .1, n, int(c) * 11 + rng.integers(-5, 6))
                for st in range(0, 16, 2):
                    hot.note(5, at(st), .22, root + (12 if st % 4 else 0), 74)
                if b == 7:
                    for k, st in enumerate((12, 13, 14, 15)):
                        hot.note(9, at(st), .1, SN, 70 + k * 12)
                if b == 0:
                    hot.note(9, at(0), 1, CRASH, 62)
    prog = lambda c, p, vol, pan: [bytes([0xB0 | c, 7, vol]), bytes([0xB0 | c, 10, pan]), bytes([0xC0 | c, p]), bytes([0xB0 | c, 91, 38])]
    setup = (prog(0, song['lead'], 104, 64) + prog(1, song['dbl'] or GLOCK, 74, 88) + prog(2, song['comp'], 78, 40)
             + prog(3, song['bass'], 98, 64) + prog(4, song['hot'], 84, 84) + prog(5, SYNBASS, 62, 64) + [bytes([0xB9, 7, 88])])
    return bed, hot, setup


def clash_report(song):
    good = total = 0
    for sec in 'AB':
        for b, bar in enumerate(parse_melody(song['m' + sec])):
            pcs = {n % 12 for n in chord(song, song[sec][b])}
            for i, d, ln in bar:
                if i % 4 == 0:
                    total += 1
                    good += degree(song, d) % 12 in pcs
    return good, total


def render(fs, sf, mid, wav):
    subprocess.run([fs, '-ni', '-q', '-F', str(wav), '-r', '44100', '-g', '0.6', str(sf), str(mid)], check=True, capture_output=True)
    with wave.open(str(wav)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(np.float64) / 32768


def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)[-1])


def save(x, path):
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(44100)
        w.writeframes(pcm.tobytes())


STINGERS = {
    'turn': (1.3, [(GLOCK, 0, .3, 79, 100), (GLOCK, .12, .6, 84, 110), (MARIMBA, 0, .3, 67, 90), (MARIMBA, .12, .4, 72, 95)]),
    'success': (1.2, [(CELESTA, 0, .2, 76, 105), (CELESTA, .1, .5, 84, 110), (PIZZ, 0, .2, 64, 90), (PIZZ, .1, .3, 72, 95)]),
    'reveal': (1.8, [(BOX, i * .07, .6, n, 100) for i, n in enumerate((72, 76, 79, 84, 88))] + [(PIZZ, 0, .2, 60, 95), (PIZZ, .28, .3, 72, 100)]),
    'judge': (1.5, [(PIZZ, 0, .2, 60, 105), (PIZZ, .16, .2, 64, 100), (PIZZ, .32, .2, 67, 105), (VIBES, .48, .8, 72, 100)]),
    'set': (2.0, [(GLOCK, i * .06, .5, n, 104) for i, n in enumerate((72, 74, 76, 79, 81, 84))] + [(BRASS, .36, .5, n, 88) for n in (60, 64, 67, 72)]),
    'win': (4.2, [(BRASS, t, d, n + k, 104) for t, d, k in ((0, .16, 0), (.18, .16, 0), (.36, .16, 0), (.54, .4, 5), (.98, .2, 2), (1.2, .2, 5), (1.44, 1.6, 7)) for n in (60, 64, 67)]
            + [(GLOCK, 1.44 + i * .08, .6, n, 100) for i, n in enumerate((79, 83, 86, 91, 95, 91, 95, 98))] + [(TUBA, t, .3, n, 105) for t, n in ((0, 36), (.54, 41), (.98, 38), (1.2, 41), (1.44, 43))]
            + [('drum', t, .1, SN, 95) for t in (0, .18, .36, .54, .98, 1.2, 1.44)] + [('drum', 1.44, 1, CRASH, 100), ('drum', 1.44, .2, K, 120)]),
    'lose': (2.6, [(MUTE, t, d, n, 108) for t, d, n in ((0, .3, 67), (.36, .3, 66), (.72, .3, 65), (1.08, 1.1, 64))] + [(TUBA, t, .3, n, 95) for t, n in ((0, 48), (.36, 47), (.72, 46), (1.08, 45))]),
    'sting': (1.8, [(PIZZ, 0, .2, 48, 120), (PIZZ, 0, .2, 54, 115), (BASSOON, .18, .9, 42, 110), (XYLO, .18, .3, 66, 100), ('drum', .18, .4, TOM, 115)]),
    'jackpot': (2.2, [(GLOCK, i * .055, .3, 72 + (0, 4, 7, 12)[i % 4] + 12 * (i // 8), 100) for i in range(24)] + [('drum', i * .11, .1, TAMB, 90) for i in range(14)]),
    'call': (1.0, [(BRASS, t, .12, n, 112) for t in (0, .13) for n in (67, 71, 74)] + [(BRASS, .26, .45, n, 118) for n in (72, 76, 79)] + [('drum', .26, .2, CLAP, 120)]),
    'night': (3.4, [(BOX, t, 1, n, 84) for t, n in ((0, 72), (.4, 67), (.8, 63), (1.3, 60))] + [(FLUTE, .8, 1.6, 55, 60)]),
    'day': (2.6, [(FLUTE, t, d, n, 90) for t, d, n in ((0, .3, 67), (.3, .3, 72), (.6, .9, 76))] + [(GLOCK, .6 + i * .1, .5, n, 90) for i, n in enumerate((84, 88, 91))]),
}


def stingers(fs, sf, work):
    out = ROOT / 'shared' / 'sfx'
    out.mkdir(exist_ok=True)
    for name, (dur, notes) in STINGERS.items():
        tr, chans, setup = Track(), {}, []
        for p, t, d, n, v in notes:
            c = 9 if p == 'drum' else chans.setdefault(p, len(chans))
            tr.note(c, t * 2, d * 2, n, v)
        for p, c in chans.items():
            setup += [bytes([0xC0 | c, p]), bytes([0xB0 | c, 91, 46])]
        mid, wav = work / f's-{name}.mid', work / f's-{name}.wav'
        tr.write(mid, 120, setup)
        x = render(fs, sf, mid, wav)[:int(dur * 44100)]
        tail = min(len(x), int(.35 * 44100))
        x[-tail:] *= np.linspace(1, 0, tail)[:, None] ** 1.5
        save(x / np.abs(x).max() * .7, wav)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav), '-codec:a', 'libmp3lame', '-b:a', '64k', str(out / f'{name}.mp3')], check=True)
    print('stingers', len(STINGERS))


def main():
    fs, sf, work, *names = sys.argv[1:]
    work = Path(work)
    if names == ['stingers']:
        return stingers(fs, sf, work)
    for name in names or SONGS:
        song = SONGS[name]
        bed, hot, setup = compose(name, song, np.random.default_rng(7))
        out = ROOT / ('hub' if name == 'hub' else name) / 'audio'
        out.mkdir(exist_ok=True)
        length = round(32 * 4 * 60 / song['bpm'] * 44100)
        pad = round(PAD * 44100)
        good, total = clash_report(song)
        line = f'{name}: {length / 44100:.1f}s chord tones on strong beats {good}/{total}'
        for stem, tr, target in (('bed', bed, -20), ('hot', hot, -23)):
            mid, wav = work / f'{name}-{stem}.mid', work / f'{name}-{stem}.wav'
            tr.write(mid, song['bpm'], setup)
            x = render(fs, sf, mid, wav)
            x = np.pad(x, ((0, max(0, 2 * length + pad - len(x))), (0, 0)))
            loop = x[length:2 * length]
            y = np.concatenate([loop[-pad:], loop, loop[:pad]])
            save(y, wav)
            level, _ = lufs(wav)
            y = y * 10 ** ((target - level) / 20)
            y = np.tanh(y * 1.05) / 1.05 if np.abs(y).max() > .85 else y
            save(y, wav)
            level, peak = lufs(wav)
            seam = np.abs(np.diff(np.concatenate([loop[-2:], loop[:2]]), axis=0)).max()
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav), '-codec:a', 'libmp3lame', '-b:a', '80k' if stem == 'bed' else '64k', str(out / f'{stem}.mp3')], check=True)
            line += f' | {stem} {level:.1f} LUFS peak {peak:.1f} seam {seam:.4f} {(out / f"{stem}.mp3").stat().st_size // 1024}KB'
        (out / 'music.json').write_text(json.dumps({'bpm': song['bpm'], 'loop': round(length / 44100, 5), 'pad': PAD}) + '\n')
        print(line, flush=True)


main()
