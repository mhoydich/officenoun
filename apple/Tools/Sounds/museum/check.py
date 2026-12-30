"""Looks for clashes. It takes every pair of notes that sound at the same time, one by one, and says which of them rub.

    rubs(notes)        notes: (starts, stops, key, how loud from 0 to 1, who). A rub's a semitone, or a semitone and an octave or two, or a major seventh.
    chord('Dm7/A')     which notes are in it

chart.py uses both: a chart's rubs(), and its off(), which is the notes that aren't in the chord they're over.
"""
NAMES = 'C C# D Eb E F F# G Ab A Bb B'.split()
def called(key): return f'{NAMES[key % 12]}{key // 12 - 1}'

def rubs(notes, least=0.12):
    out = []; notes = sorted(notes)
    for i, (a0, a1, ka, la, wa) in enumerate(notes):
        for b0, b1, kb, lb, wb in notes[i + 1:]:
            if b0 >= a1:
                if b0 > a0 + 12: break
                continue
            both = min(a1, b1) - max(a0, b0); far = abs(ka - kb)
            if both < least or min(la, lb) < 0.05: continue
            if far % 12 in (1, 11) and far < 26: out.append((round(float(b0), 2), f'{wa} {called(ka)} / {wb} {called(kb)}', far, round(float(both), 2)))
    return out

CHORDS = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), '9': (0, 4, 7, 10, 2), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), '6': (0, 4, 7, 9), 'm9': (0, 3, 7, 10, 2), '69': (0, 4, 7, 9, 2), 'maj9': (0, 4, 7, 11, 2), '7sus': (0, 5, 7, 10), '9sus': (0, 5, 7, 10, 2), '6sus': (0, 5, 7, 9)}
FLATS = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}

def chord(name):
    """The notes in it, and whatever's underneath: 'Dm7/A'."""
    top, _, low = name.partition('/'); root = top[:2] if top[1:2] in ('#', 'b') else top[:1]
    return {(FLATS[root] + i) % 12 for i in CHORDS[top[len(root):]]} | {FLATS[low or root]}
