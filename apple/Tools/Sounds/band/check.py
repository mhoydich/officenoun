"""Looks for clashes. It takes every pair of notes that sound at the same time, one by one, and says which of them rub.

    rubs(notes)        notes: (starts, stops, key, how loud from 0 to 1, who). A rub's a semitone, or a semitone and an octave or two, or a major seventh.
    chord('Dm7/A')     which notes are in it

chart.py uses these for its rubs(), and for off() (notes that are not in the chord they are over). jam.py does too.
"""
NAMES = 'C C# D Eb E F F# G Ab A Bb B'.split()
def called(key): return f'{NAMES[key % 12]}{key // 12 - 1}'

def rubs(notes, least=0.12, ignore=()):
    out = []; notes = sorted(notes)
    for i, (a0, a1, ka, la, wa) in enumerate(notes):
        for b0, b1, kb, lb, wb in notes[i + 1:]:
            if b0 >= a1: 
                if b0 > a0 + 12: break
                continue
            both = min(a1, b1) - max(a0, b0); far = abs(ka - kb)
            if both < least or min(la, lb) < 0.05: continue
            if far % 12 in (1, 11) and far < 26 and (wa, wb) not in ignore: out.append((round(float(b0), 2), f'{wa} {called(ka)} / {wb} {called(kb)}', far, round(float(both), 2)))
    return out

CHORDS = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), '6': (0, 4, 7, 9), 'm6': (0, 3, 7, 9), '9': (0, 4, 7, 10, 2), 'm9': (0, 3, 7, 10, 2), '69': (0, 4, 7, 9, 2),
          'maj9': (0, 4, 7, 11, 2), 'dim': (0, 3, 6), 'dim7': (0, 3, 6, 9), 'm7b5': (0, 3, 6, 10), 'sus': (0, 5, 7), 'sus2': (0, 2, 7), '7sus': (0, 5, 7, 10), '9sus': (0, 5, 7, 10, 2), 'add9': (0, 4, 7, 2), 'madd9': (0, 3, 7, 2),
          'aug': (0, 4, 8), '7b9': (0, 4, 7, 10, 1), '13': (0, 4, 7, 10, 9), '7#5': (0, 4, 8, 10), '5': (0, 7), '6sus': (0, 5, 7, 9), 'maj7#11': (0, 4, 7, 11, 6), 'mmaj7': (0, 3, 7, 11), 'm11': (0, 3, 7, 10, 5), '#11': (0, 4, 7, 11, 6), 'maj13': (0, 4, 7, 11, 9)}
FLATS = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11, 'Fb': 4}

def chord(name):
    """'Dm7/A' gives the bass's pitch class, and the set of them all."""
    top, _, low = name.partition('/'); root = top[:2] if top[1:2] in ('#', 'b') else top[:1]; kind = top[len(root):]; r = FLATS[root]
    notes = {(r + i) % 12 for i in CHORDS[kind]}; bass = FLATS[low] if low else r
    return bass, notes | {bass}, [(r + i) % 12 for i in CHORDS[kind]]
