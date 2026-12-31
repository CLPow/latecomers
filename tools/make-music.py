"""Compose and render The Latecomers's music loops.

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
MINOR = [0, 2, 3, 5, 7, 8, 10]
DORIAN = [0, 2, 3, 5, 7, 9, 10]
PIANO, EPIANO, CELESTA, VIBES = 0, 4, 8, 11
UPRIGHT, FINGER, SYNBASS = 32, 33, 38
TREM, PIZZ, HARP, TIMP, STRINGS, CHOIR = 44, 45, 46, 47, 48, 52
MUTE, BRASS, SAX, CLARI, SHAKU, WARM, SWEEP, KOTO = 59, 61, 66, 71, 77, 89, 95, 107
CELLO, BASSES, TUBULAR = 42, 43, 14
K, RIM, SN, HH, PH, OH, TAMB, SHAK, WB, LWB, TRI, CONGA, LCONGA, TOM, LTOM, CRASH, RIDE = 36, 37, 38, 42, 44, 46, 54, 70, 76, 77, 81, 63, 64, 45, 41, 49, 51
BRUSH, ROOM = 40, 8

SONGS = {
    'hub': dict(bpm=84, key=50, scale=DORIAN, swing=.3, lead=VIBES, comp=EPIANO, style='jazz', bass=UPRIGHT, line='walk', kit=BRUSH, groove='brush', pad=None,
                A=[1, 1, 4, 4, 1, 1, 5, 1], B=[4, 4, 1, 1, 2, 5, 1, 5],
                mA='..5.3-1-|....2.3-|4---6-4-|3-------|..5.8-7-|5---3---|2-3-2---|1-------', mB='6-8-6---|4---....|5-7-5---|3---....|4-6-4---|2-5-----|3-------|........'),
    'look-busy': dict(bpm=110, key=46, scale=DORIAN, swing=.3, lead=PIZZ, comp=PIANO, style='oom', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=None,
                      A=[1, 1, 4, 4, 2, 5, 1, 5], B=[4, 4, 1, 1, 2, 2, 5, 5],
                      mA='1.2.3.5.|..5.3-..|4.5.6.8.|..6.4-..|2.4.6-..|5.4.2-..|3.2.1-..|........', mB='6.6.8-..|6.4.-...|5.5.3-..|1.3.5-..|4.2.4.6.|4---....|5.7.5-..|........'),
    'lift-panic': dict(bpm=94, key=41, scale=MINOR, swing=0, lead=MUTE, comp=PIANO, style='stab', bass=FINGER, line='riff', kit=ROOM, groove='heist', pad=STRINGS,
                       A=[1, 1, 6, 6, 4, 4, 5, 5], B=[6, 6, 4, 4, 2, 2, 5, 5],
                       mA='1---3-..|5---3-..|6-8-6---|3-......|4---6-..|8---6-..|5-7-5---|........', mB='8---10--|8---6---|6---8-..|4-......|4-6-4-2-|6---....|5---7---|........'),
    'one-more-step': dict(bpm=86, key=48, scale=[0, 2, 4, 5, 7, 9, 11], swing=.16, lead=CLARI, comp=HARP, style='arp', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=WARM,
                          A=[1, 4, 1, 5, 6, 4, 5, 5], B=[4, 4, 6, 6, 2, 2, 5, 5],
                          mA='1-3-5---|6---4---|5-3-5-8-|7-------|8---6---|6-4-6---|5---7---|5-------', mB='6-8-6---|4---6---|8---10--|8-------|6-4-2---|4---6---|7-5-7---|........'),
    'who-buys-tea': dict(bpm=102, key=43, scale=DORIAN, swing=.34, lead=SAX, comp=EPIANO, style='jazz', bass=UPRIGHT, line='walk', kit=BRUSH, groove='brush', pad=None,
                         A=[1, 4, 1, 1, 2, 5, 1, 5], B=[4, 4, 1, 6, 2, 2, 5, 5],
                         mA='5.3-1-..|..4-6-4-|5-3-....|1-......|2.4.6-4-|7-5-....|3-5-1---|........', mB='8-6-4---|6-......|5-8-5---|3-......|4-6-4-2-|6-......|7-5-2---|........'),
    'snap-bell': dict(bpm=122, key=45, scale=DORIAN, swing=.12, lead=VIBES, comp=PIANO, style='stab', bass=FINGER, line='pulse', kit=ROOM, groove='heist', pad=None,
                      A=[1, 1, 4, 4, 1, 1, 5, 5], B=[4, 4, 6, 6, 2, 2, 5, 5],
                      mA='1.3.5.3.|1-..5-..|4.6.8.6.|4-......|5.5.3.1.|3-..5-..|5.7.5.2.|5-......', mB='6.8.6.4.|6-......|8.8.6.3.|6-......|4.2.4.6.|4-......|5.7.9.7.|........'),
    'made-up-facts': dict(bpm=100, key=44, scale=DORIAN, swing=.32, lead=CLARI, comp=EPIANO, style='jazz', bass=UPRIGHT, line='walk', kit=BRUSH, groove='brush', pad=None,
                          A=[1, 1, 2, 5, 1, 6, 2, 5], B=[4, 4, 1, 1, 2, 2, 5, 5],
                          mA='3-5-..6-|5---3---|4.6.4-..|2-......|3-5-8---|6---5---|4-2-4---|........', mB='6-8-..6-|4---6---|5-3-..5-|3-......|2-4-6-4-|6---8---|7-5-2---|........'),
    'draw-and-pass': dict(bpm=106, key=50, scale=[0, 2, 4, 5, 7, 9, 11], swing=.28, lead=PIZZ, comp=VIBES, style='oom', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=WARM,
                          A=[1, 6, 4, 5, 1, 6, 2, 5], B=[4, 4, 3, 3, 2, 2, 5, 5],
                          mA='1.3.5.8.|6-..5-..|4.6.8.6.|5-......|3.5.3.1.|6-..3-..|2.4.6.4.|5-......', mB='8.6.4.6.|8-......|7.5.3.5.|7-......|6.4.2.4.|6-......|5.7.9.7.|........'),
    'crazy-court': dict(bpm=92, key=43, scale=MINOR, swing=.2, lead=BRASS, comp=PIANO, style='stab', bass=UPRIGHT, line='two', kit=ROOM, groove='heist', pad=STRINGS,
                        A=[1, 1, 4, 4, 6, 6, 5, 5], B=[6, 6, 3, 3, 4, 4, 5, 5],
                        mA='1--1.3-.|5---3---|4--4.6-.|8---6---|6--5.3-.|1-......|2-4-5---|........', mB='8---6-3-|6-......|7---5-3-|5-......|6-4-6-8-|6---4---|5---7---|........'),
    'noise-mimic': dict(bpm=118, key=45, scale=DORIAN, swing=.14, lead=MUTE, comp=PIANO, style='oom', bass=FINGER, line='riff', kit=ROOM, groove='heist', pad=None,
                        A=[1, 1, 4, 4, 1, 1, 5, 5], B=[4, 4, 1, 1, 2, 2, 5, 5],
                        mA='1...5.3.|....1.3.|4...8.6.|........|5.3.1.3.|5-..8-..|7.5.2.5.|........', mB='6.6.8.6.|4-......|5.5.8.5.|3-......|4.6.4.2.|4-......|5.7.5.7.|........'),
    'one-left': dict(bpm=98, key=48, scale=MINOR, swing=.32, lead=MUTE, comp=PIANO, style='jazz', bass=UPRIGHT, line='walk', kit=BRUSH, groove='brush', pad=None,
                     A=[1, 1, 4, 1, 6, 4, 5, 1], B=[4, 1, 4, 6, 2, 5, 1, 5],
                     mA='1.3.5-3-|....1.3-|4-6-4---|3-------|6-5-3---|4---1---|2-5-2---|1-------', mB='8-6-4---|5-3-....|4-6-8---|6-------|4.6.9---|5-------|3-1-----|........'),
    'fine-tuning': dict(bpm=88, key=48, scale=DORIAN, swing=.3, lead=VIBES, comp=EPIANO, style='jazz', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=WARM,
                        A=[1, 4, 1, 4, 2, 5, 1, 5], B=[4, 4, 3, 3, 2, 2, 5, 5],
                        mA='5---7-5-|....4-6-|5-3-5---|........|4-6-8---|7---5---|3-5-----|........', mB='8---6-4-|6-------|7---5-3-|5-------|4-6-4---|2-------|5---7---|........'),
    'know-it-all': dict(bpm=112, key=46, scale=DORIAN, swing=.26, lead=MUTE, comp=PIANO, style='stab', bass=UPRIGHT, line='walk', kit=BRUSH, groove='brush', pad=None,
                        A=[1, 1, 4, 4, 2, 5, 1, 5], B=[4, 4, 1, 1, 2, 2, 5, 5],
                        mA='1.3.5-..|5.4.3-..|4.6.8-..|........|6.4.2-..|5.4.2-..|3-1-....|........', mB='8.8.6-..|4-..6-..|5.5.3-..|1-......|2.4.6.8.|7---....|5-..7-..|........'),
    'big-two': dict(bpm=92, key=45, scale=MINOR, swing=.3, lead=SAX, comp=EPIANO, style='jazz', bass=UPRIGHT, line='walk', kit=BRUSH, groove='brush', pad=None,
                    A=[1, 1, 4, 4, 6, 5, 1, 5], B=[6, 6, 4, 4, 2, 2, 5, 5],
                    mA='5---3-1-|....3-5-|6-8-6---|4-------|3---6-8-|7---5---|3-1-----|........', mB='8---6-3-|6-------|4-6-8---|6-------|4---2---|6-4-----|5---7---|........'),
    'black-ledger': dict(bpm=76, key=40, scale=MINOR, swing=.24, lead=CLARI, comp=EPIANO, style='drip', bass=UPRIGHT, line='walk', kit=BRUSH, groove='brush', pad=BASSES,
                    A=[1, 1, 4, 4, 6, 6, 5, 5], B=[6, 6, 4, 4, 2, 2, 5, 5],
                    mA='1-3---2-|1-------|4-6---5-|4-------|3---6-5-|3---1---|2-4-5---|........', mB='8-6---5-|3-------|6-4---3-|1-------|2---4-6-|4-------|5---3-2-|........'),
    'lanterns-out': dict(bpm=66, key=38, scale=MINOR, swing=.12, lead=CELLO, comp=HARP, style='drip', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=CHOIR,
                    A=[1, 1, 6, 6, 4, 4, 5, 5], B=[6, 6, 3, 3, 4, 2, 5, 5],
                    mA='1---5---|3-2-1---|..6-5-3-|1-------|4---6-5-|4-------|2---1-2-|5-------', mB='8---6---|5---3---|7-5---3-|5-------|6---4---|2-4-----|5---7---|........'),
    'loaded-favours': dict(bpm=84, key=43, scale=MINOR, swing=.32, lead=MUTE, comp=PIANO, style='jazz', bass=UPRIGHT, line='walk', kit=BRUSH, groove='brush', pad=STRINGS,
                    A=[1, 1, 6, 6, 2, 5, 1, 5], B=[4, 4, 6, 6, 2, 2, 5, 5],
                    mA='..5-6-5-|3---1---|..6-5-3-|4-------|2-4-6-4-|5---7---|5-3-1---|........', mB='4-6-8---|6---4---|6-5-3-1-|3-------|2-4-6-8-|6---4---|7---5---|........'),
    'red-eye': dict(bpm=106, key=43, scale=DORIAN, swing=.22, lead=VIBES, comp=EPIANO, style='jazz', bass=FINGER, line='two', kit=BRUSH, groove='brush', pad=SWEEP,
                    A=[1, 1, 4, 4, 1, 1, 5, 5], B=[4, 4, 6, 6, 2, 2, 5, 5],
                    mA='1-3-5---|6---5-3-|4-6-8---|6-------|5-3-1---|3---5---|2-4-5---|........', mB='6---8-6-|4-------|8-6-5---|3-------|4-2-4-6-|4-------|5---7-5-|........'),
    'wild-heart': dict(bpm=90, key=43, scale=[0, 2, 4, 5, 7, 9, 11], swing=.28, lead=KOTO, comp=VIBES, style='jazz', bass=UPRIGHT, line='walk', kit=BRUSH, groove='brush', pad=STRINGS,
                    A=[1, 6, 2, 5, 1, 6, 4, 5], B=[4, 4, 1, 1, 2, 2, 5, 5],
                    mA='5---6-5-|3-------|2---3-5-|2-------|1-2-3-5-|6---5---|6-5-3---|2-------', mB='6---8-6-|5-6-----|5---3-2-|3-------|2-3-5-6-|5-------|3-2-1---|2-------'),
    'cellar-list': dict(bpm=80, key=41, scale=DORIAN, swing=.3, lead=CLARI, comp=VIBES, style='drip', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=WARM,
                    A=[1, 1, 6, 6, 4, 4, 5, 5], B=[6, 6, 2, 2, 4, 5, 1, 1],
                    mA='5---4-3-|1-------|6---5-3-|4-------|4-5-6-5-|3---1---|2---4---|........', mB='8---7-6-|5-------|4---5-6-|2-------|6-5-4---|5---7---|3---1---|........'),
    'velvet-case': dict(bpm=72, key=44, scale=MINOR, swing=.3, lead=MUTE, comp=VIBES, style='drip', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=STRINGS,
                    A=[1, 1, 6, 6, 4, 4, 5, 5], B=[4, 4, 1, 1, 6, 2, 5, 5],
                    mA='5-----3-|4---3-1-|3-------|......3-|4---6-8-|6-------|5---4-2-|........', mB='8-----6-|4-------|5---3---|1-------|3-4-6---|4---2---|5-------|........'),
    'deal-rush': dict(bpm=104, key=45, scale=MINOR, swing=0, lead=PIZZ, comp=PIANO, style='stab', bass=FINGER, line='riff', kit=ROOM, groove='heist', pad=STRINGS,
                      A=[1, 1, 1, 1, 6, 6, 5, 5], B=[4, 4, 1, 1, 6, 4, 5, 5],
                      mA='1.1.3.1.|....5.4.|1.1.3.5.|........|6.6.8.6.|....5.3.|5.5.2-..|5---....', mB='8---6---|4-..6-..|5---3---|1-......|6-8-6---|4---6---|5-------|........'),
    'landlords': dict(bpm=76, key=46, scale=MINOR, swing=.3, lead=SAX, comp=PIANO, style='jazz', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=STRINGS,
                      A=[1, 6, 4, 5, 1, 6, 2, 5], B=[4, 1, 6, 5, 4, 1, 2, 5],
                      mA='..5-8---|6---3---|..4-6-4-|5-------|..5-10--|8---6---|4-6-4---|2-------', mB='6-8-4---|5---3---|3-6-8---|5-------|4-6-8---|10--8---|6---4---|5-------'),
    'tunnel-traitors': dict(bpm=66, key=40, scale=MINOR, swing=0, lead=CELLO, comp=HARP, style='drip', bass=BASSES, line='pedal', kit=ROOM, groove='mine', pad=WARM,
                            A=[1, 1, 6, 6, 1, 1, 4, 5], B=[4, 4, 1, 1, 6, 6, 5, 5],
                            mA='1-------|3---2---|1-------|........|5-------|4---3---|4-------|2-------', mB='6-------|4-------|5---3---|1-------|3-------|6-------|5-------|........'),
    'meowltdown': dict(bpm=74, key=41, scale=MINOR, swing=0, lead=CELESTA, comp=EPIANO, style='drip', bass=SYNBASS, line='pulse', kit=ROOM, groove='pulse', pad=SWEEP,
                       A=[1, 1, 6, 6, 1, 1, 2, 5], B=[4, 4, 6, 6, 2, 2, 5, 5],
                       mA='....8---|....7---|....8---|6-------|....10--|9---8---|....6---|5-------', mB='....6---|8-------|....6---|3-------|....4---|6-------|....5---|........'),
    'mean-meme-card-club': dict(bpm=108, key=43, scale=MINOR, swing=.34, lead=CLARI, comp=PIANO, style='oom', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=None,
                                A=[1, 1, 5, 5, 4, 1, 5, 1], B=[4, 4, 1, 1, 2, 2, 5, 5],
                                mA='1.3.5.3.|8---5-..|5.5.4.2.|5-......|4.6.8.6.|5-3-1-..|2.5.4.2.|1-......', mB='8-6-4---|6-......|5.3.5.8.|5-......|4-2-6---|4-......|5---2---|........'),
    'undercover': dict(bpm=86, key=45, scale=MINOR, swing=.3, lead=CLARI, comp=VIBES, style='drip', bass=UPRIGHT, line='walk', kit=BRUSH, groove='brush', pad=None,
                       A=[1, 1, 4, 4, 6, 6, 5, 5], B=[4, 4, 1, 1, 2, 2, 5, 5],
                       mA='1.3-5---|..4.3.1.|4-6-4---|........|6.5.3-1-|3-------|2-4-5---|........', mB='8---6-4-|6-------|5-3-1---|........|4.2.4-6-|4-------|5---7---|........'),
    'draw-and-guess': dict(bpm=104, key=48, scale=[0, 2, 4, 5, 7, 9, 11], swing=.3, lead=CLARI, comp=PIANO, style='oom', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=None,
                           A=[1, 1, 4, 4, 2, 5, 1, 5], B=[4, 4, 1, 1, 2, 2, 5, 5],
                           mA='5.3.5.8.|5---3-..|6.4.6.8.|6-......|4.6.4.2.|5.7.5.2.|3-1-....|........', mB='8.6.4-..|6-......|5.3.1-..|3-......|2.4.6.4.|2-......|5-7-5---|........'),
    'number-bomb': dict(bpm=116, key=43, scale=MINOR, swing=0, lead=PIZZ, comp=PIANO, style='stab', bass=FINGER, line='pulse', kit=ROOM, groove='heist', pad=STRINGS,
                        A=[1, 1, 1, 1, 6, 6, 5, 5], B=[4, 4, 6, 6, 4, 4, 5, 5],
                        mA='1...3.1.|....5...|1...3.5.|........|6.8.6.3.|....6...|5.2.5.7.|........', mB='4.6.8-..|6-......|6.3.6-..|8-......|4.6.4.6.|8-......|5-7-....|........'),
    'mind-meld': dict(bpm=82, key=46, scale=DORIAN, swing=.2, lead=VIBES, comp=HARP, style='arp', bass=UPRIGHT, line='two', kit=BRUSH, groove='brush', pad=WARM,
                      A=[1, 1, 4, 4, 2, 2, 5, 5], B=[4, 4, 1, 1, 6, 4, 5, 5],
                      mA='5---3---|5-8-5---|6---4---|........|4---2---|4-6-4---|5-------|........', mB='8---6---|4-6-----|5---3---|1-------|3---6---|4---6---|7---5---|........'),
    'werewolf': dict(bpm=60, key=38, scale=MINOR, swing=0, lead=CELLO, comp=HARP, style='drip', bass=BASSES, line='pedal', kit=ROOM, groove='mine', pad=CHOIR,
                     A=[1, 1, 6, 6, 4, 4, 5, 5], B=[6, 6, 4, 4, 1, 1, 5, 5],
                     mA='1-------|3---2-1-|6-------|3-------|4---6---|4-------|5---2---|5-------', mB='8-------|6-------|4---6---|4-------|5---3---|1-------|2---5---|........'),
    'truth-or-dare': dict(bpm=100, key=45, scale=MINOR, swing=.12, lead=KOTO, comp=EPIANO, style='stab', bass=FINGER, line='riff', kit=ROOM, groove='late', pad=WARM,
                        A=[1, 1, 6, 6, 4, 4, 5, 5], B=[6, 6, 4, 4, 1, 1, 5, 5],
                        mA='5.8.5.3.|....1.3.|6.8.6.3.|........|4.6.8.6.|....4.3.|5-..2-..|5-......', mB='8---6---|3-......|6---4---|1-......|5-3-5-8-|5-......|2---5---|........'),
    'mahjong': dict(bpm=68, key=50, scale=MINOR, swing=0, lead=SHAKU, comp=KOTO, style='arp', bass=BASSES, line='pedal', kit=ROOM, groove='parlour', pad=WARM,
                    A=[1, 1, 6, 6, 4, 4, 5, 1], B=[4, 4, 1, 1, 6, 6, 5, 5],
                    mA='5---8---|7---5---|6-------|3-------|4-6-8---|6---4---|5-------|........', mB='8---6---|4-------|5---3---|1-------|3-6-8---|6-------|5---2---|........'),
}
GROOVES = {
    'brush': ({RIDE: '7...6..46...6..4', PH: '....6.......6...', SN: '3.3.4.3.3.3.4.3.', K: '4.......3.......'}, {LTOM: '7.....5.7.....5.', RIM: '....7.......7..5', HH: '..5...5...5...5.'}),
    'heist': ({K: '8......5..6.....', RIM: '....7.......7...', HH: '5.3.5.3.5.3.5.34'}, {LTOM: '7..5..7.5..7..5.', SHAK: '6.4.6.4.6.4.6.4.', WB: '......5.......5.'}),
    'mine': ({LTOM: '6...............', LWB: '........4.......'}, {LTOM: '7.......5.......', K: '8...6...8...6...', WB: '....4.......4.4.'}),
    'pulse': ({K: '7.5.............', WB: '....3.......3...'}, {K: '8.6.....8.6.....', HH: '4.4.4.4.4.4.4.4.', LTOM: '..........6...6.'}),
    'late': ({K: '8.....6...7.....', RIM: '....7.......7..4', SHAK: '5.3.5.3.5.3.5.3.'}, {CONGA: '..5..6....5..6..', LCONGA: '......7.......7.', LTOM: '7.......7.......'}),
    'parlour': ({LWB: '4...............', TRI: '........2.......'}, {LTOM: '7.....4.7.......', WB: '....4.....4.....'}),
}


def degree(song, d):
    s = song['scale']
    return song['key'] + 12 * ((d - 1) // 7) + s[(d - 1) % 7]


def chord(song, d, size=3):
    notes = [degree(song, d + i) for i in (0, 2, 4, 6, 8)[:size]]
    if d == 5:
        notes[1] += 1
    return notes


def tune(song, d, deg):
    return degree(song, d) + (1 if deg == 5 and (d - 1) % 7 == 6 else 0)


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


def form_of(song):
    return [('A', 0), ('B', 0), ('A', 1)] if song['bpm'] < 80 else [('A', 0), ('A', 1), ('B', 0), ('A', 1)]


def compose(name, song, rng):
    bed, hot = Track(), Track()
    form = form_of(song)
    base, extra = GROOVES[song['groove']]
    mel = {'A': parse_melody(song['mA']), 'B': parse_melody(song['mB'])}
    sw, style, line = song['swing'], song['style'], song['line']
    into = lambda n, lo: lo + (n - lo) % 12
    for rep in range(2):
        rng = np.random.default_rng(7)
        for s, (sec, var) in enumerate(form):
            for b in range(8):
                t0 = (rep * len(form) * 8 + s * 8 + b) * 4
                at = lambda st: t0 + st / 4 + (sw / 2 if st % 4 == 2 else sw / 4 if st % 4 == 3 else 0) + rng.uniform(-.006, .012)
                deg, nxt = song[sec][b], song[sec][(b + 1) % 8]
                ch, big = chord(song, deg), chord(song, deg, 5)
                up = 12 if song['lead'] not in (CELLO,) else 12 + 12 * (song['key'] < 42)
                for i, d, ln in mel[sec][b]:
                    if var == 1 and b in (1, 5) and i < 4:
                        continue
                    n = into(tune(song, d, deg), song['key'] + up) + (12 if d > 7 else 0)
                    v = 78 + (6 if i % 4 == 0 else 0) + rng.integers(-7, 7)
                    bed.note(0, at(i * 2), ln / 2 * .96, n, v)
                    if var == 1 and ln > 2:
                        hot.note(4, at(i * 2), ln / 2, n - 12, v - 18)
                shell = [into(big[1], 52), into(big[3], 52), into(big[4], 60)]
                if style == 'jazz':
                    for st, ln in (((2, .5), (10, 1.1)) if b % 2 == 0 else ((0, 1.4), (11, .4))):
                        for n in shell:
                            bed.note(2, at(st), ln, n, 48 + rng.integers(0, 12))
                elif style == 'stab':
                    for st in ((0, 7) if b % 2 == 0 else (4, 10)):
                        for n in [into(c, 50) for c in ch]:
                            bed.note(2, at(st), .3, n, 52 + rng.integers(0, 12))
                elif style == 'oom':
                    for st in (4, 12):
                        for n in shell[:2] + [into(ch[2], 55)]:
                            bed.note(2, at(st), .3, n, 54 + rng.integers(0, 8))
                elif style == 'arp':
                    for k, st in enumerate((0, 3, 6, 8, 11, 14)):
                        bed.note(2, at(st), 1.6, [into(ch[j % 3], 50) + 12 * (j > 2) for j in (0, 2, 3, 4, 3, 2)][k], 46 + rng.integers(0, 12))
                elif style == 'drip':
                    for st in ((0, 6) if b % 2 == 0 else (3, 12)):
                        bed.note(2, at(st), 2.2, into(big[rng.integers(0, 4)], 62), 40 + rng.integers(0, 16))
                if song['pad'] is not None:
                    for n in (into(ch[0], 43), into(ch[2], 48), into(ch[1], 55)):
                        bed.note(1, t0, 4.02, n, 56)
                lo = 28 if song['bass'] in (UPRIGHT, FINGER, BASSES) else 29
                root, third, fifth = into(ch[0], lo), into(ch[1], lo + 3), into(ch[2], lo + 4)
                goal = into(chord(song, nxt)[0], lo)
                if line == 'walk':
                    step = goal + (1 if goal <= fifth else -1)
                    for q, n in enumerate((root, third if b % 2 else fifth, fifth if b % 2 else third, step)):
                        bed.note(3, at(q * 4), .92, n, 88 + rng.integers(-6, 6))
                    if b % 4 == 3:
                        bed.note(3, at(14), .3, step + 1, 66)
                elif line == 'two':
                    bed.note(3, at(0), 1.7, root, 90)
                    bed.note(3, at(8), 1.2 if b % 2 else 1.7, fifth, 82)
                    if b % 2:
                        bed.note(3, at(14), .4, goal + 1, 70)
                elif line == 'riff':
                    for st, n, ln in ((0, root, .7), (3, root, .25), (6, root + 12, .3), (8, into(big[3], lo), .4), (11, fifth, .3), (14, root, .3)):
                        bed.note(3, at(st), ln, n, 88 + rng.integers(-6, 6))
                elif line == 'pulse':
                    for st in range(0, 16, 2):
                        bed.note(3, at(st), .3, root, (84, 60, 68, 60)[st // 2 % 4])
                else:
                    bed.note(3, t0, 4.02, root + 0, 74)
                for grp, tr in ((base, bed), (extra, hot)):
                    for n, pat in grp.items():
                        for st, c in enumerate(pat):
                            if c != '.':
                                tr.note(9, at(st), .1, n, int(c) * 11 + rng.integers(-6, 6))
                for st in range(0, 16, 2):
                    hot.note(5, at(st), .3, root + (12 if root < 34 else 0), 78 if st % 8 == 0 else 58)
                for n in (into(ch[0], 48), into(ch[1], 55)):
                    hot.note(6, t0, 4.02, n, 44 + b * 5)
                if b == 7:
                    for st in (8, 10, 12, 13, 14, 15):
                        hot.note(9, at(st), .1, LTOM, 52 + st * 3)
                if b == 0:
                    hot.note(9, at(0), 1, CRASH, 46)
    prog = lambda c, p, vol, pan, rev=62: [bytes([0xB0 | c, 7, vol]), bytes([0xB0 | c, 10, pan]), bytes([0xC0 | c, p]), bytes([0xB0 | c, 91, rev])]
    setup = (prog(0, song['lead'], 92, 70, 80) + prog(1, song['pad'] if song['pad'] is not None else WARM, 60, 58, 90) + prog(2, song['comp'], 80, 44)
             + prog(3, song['bass'], 104, 64, 24) + prog(4, STRINGS, 70, 84, 80) + prog(5, SYNBASS, 66, 64, 10) + prog(6, TREM, 72, 48, 80)
             + [bytes([0xC9, song['kit']]), bytes([0xB9, 7, 92]), bytes([0xB9, 91, 50])])
    return bed, hot, setup


def clash_report(song):
    good = total = 0
    for sec in 'AB':
        for b, bar in enumerate(parse_melody(song['m' + sec])):
            pcs = {n % 12 for n in chord(song, song[sec][b], 4)}
            for i, d, ln in bar:
                if i % 4 == 0:
                    total += 1
                    good += tune(song, d, song[sec][b]) % 12 in pcs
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


roll = lambda p, ns, t, step, d, v: [(p, t + i * step, d, n, v) for i, n in enumerate(ns)]
STINGERS = {
    'turn': (1.6, [(VIBES, 0, 1.2, 62, 92), (VIBES, .11, 1.2, 69, 98), (UPRIGHT, 0, .7, 38, 104)]),
    'success': (1.5, [(PIANO, 0, 1.2, n, 78) for n in (50, 57, 65)] + [(VIBES, .09, 1.1, 76, 92)]),
    'reveal': (2.4, roll(HARP, (50, 57, 62, 65, 69, 74, 77, 81), 0, .05, 1.2, 84) + [(TREM, 0, 1.6, n, 74) for n in (50, 57)] + [(TIMP, .42, 1, 38, 106)]),
    'judge': (1.9, [(TIMP, 0, .3, 38, 108), (TIMP, .22, .3, 38, 96), (TIMP, .44, 1, 33, 118)] + [(BRASS, .44, .8, n, 72) for n in (45, 52, 57)]),
    'set': (2.4, [(BRASS, .18, 1.3, n, 88) for n in (50, 57, 62, 66)] + [(TIMP, .18, 1, 38, 115), (TIMP, 0, .2, 33, 95)] + roll(CELESTA, (74, 78, 81, 86), .3, .07, .8, 84)),
    'win': (5.2, [(BRASS, t, d, n, v) for t, d, v, ns in ((0, .5, 92, (50, 57, 65)), (.62, .5, 94, (46, 58, 62)), (1.24, .5, 98, (48, 60, 64)), (1.86, 2.4, 108, (50, 57, 62, 66))) for n in ns]
            + [(STRINGS, 1.86, 2.6, n, 92) for n in (62, 66, 69, 74)] + [(TIMP, t, .5, n, 112) for t, n in ((0, 38), (.62, 34), (1.24, 36), (1.7, 38), (1.78, 38), (1.86, 38))]
            + roll(HARP, (62, 66, 69, 74, 78, 81, 86, 90), 1.9, .06, 1.4, 80) + [('drum', 1.86, 1.5, CRASH, 104), (TUBULAR, 1.86, 2.4, 62, 84)]),
    'lose': (3.4, [(CELLO, t, d, n, 98) for t, d, n in ((0, .6, 57), (.62, .6, 53), (1.24, 1.7, 50))] + [(PIANO, 1.24, 2, n, 82) for n in (26, 38, 50, 53)] + [(TIMP, 1.24, 1.2, 38, 104)]),
    'sting': (2.2, [(TREM, 0, 1.5, n, 104) for n in (50, 56, 57)] + [(PIANO, 0, 1.6, n, 112) for n in (26, 27, 38)] + [(TIMP, 0, 1, 33, 122)]),
    'jackpot': (2.6, roll(CELESTA, [74 + (0, 4, 7, 12)[i % 4] for i in range(20)], 0, .065, .4, 82) + [(BRASS, .1, 1.7, n, 90) for n in (50, 57, 62, 66)] + [(TIMP, .1, 1, 38, 116)]),
    'call': (1.4, [(BRASS, 0, .16, n, 112) for n in (50, 57, 62)] + [(BRASS, .2, .8, n, 118) for n in (51, 58, 63)] + [(TIMP, .2, .8, 39, 122)]),
    'night': (4.6, [(TUBULAR, 0, 3, 50, 104), (TUBULAR, 1.5, 3, 50, 88)] + [(CHOIR, .5, 3.4, n, 70) for n in (45, 51, 57)] + [(BASSES, 0, 4, 26, 92)]),
    'day': (3.4, [(STRINGS, 0, 2.6, n, 66) for n in (50, 57, 64)] + [(PIANO, .3, 1.8, 69, 76), (PIANO, .9, 1.8, 65, 70), (PIANO, 1.5, 1.6, 62, 66)]),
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
        length = round(len(form_of(song)) * 32 * 60 / song['bpm'] * 44100)
        pad = round(PAD * 44100)
        good, total = clash_report(song)
        line = f'{name}: {length / 44100:.1f}s chord tones on strong beats {good}/{total}'
        for stem, tr, target in (('bed', bed, -21), ('hot', hot, -23)):
            mid, wav = work / f'{name}-{stem}.mid', work / f'{name}-{stem}.wav'
            tr.write(mid, song['bpm'], setup)
            x = render(fs, sf, mid, wav)
            x = np.pad(x, ((0, max(0, 2 * length + pad - len(x))), (0, 0)))
            loop = x[length:2 * length].copy()
            n = 2205
            fade = np.linspace(0, 1, n)[:, None]
            loop[-n:] = loop[-n:] * (1 - fade) + x[length - n:length] * fade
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


if __name__ == '__main__':
    main()
