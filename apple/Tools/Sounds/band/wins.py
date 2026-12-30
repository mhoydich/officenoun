"""The tunes people win by, the call before a race, and a small bell for everybody who got the question right.

It's one tune in three coats: home (a horse), podium (the quiz) and tune-done (the desk bells). It goes like a gallop, and it starts by running up C D E G A C, so the desk bells could play it:

    C D E  G . A  |  C . .  A . G  |  E . G  C . . . . .        and he's home

A race's is in F, so that nothing the bells say is higher than what they say in the call, and because the call's in C and F is what a call in C is asking for.
call is First Call, the bugle call every racecourse plays before a race. The notes are the ones on Wikipedia's page of that name. It's very old, and nobody's.

A chart's name is what its dice are thrown with. Change a name and it's played differently.
swirl, past and brush are brushes on a drum, and they're turned all the way down, because they were heard as hiss. They stay in the chart: everybody throws the same dice, so without them everybody else would play differently.
"""
import math
import numpy as np
import ear
from building import at
from chart import Chart
from players import bell
from room import SR, dice, fade, secs, up_to

WIN_LOUD = -15.0        # LUFS, the loudest 0.4 s
CALL_LOUD = -18.0
TICK = 0.52             # Desk Bell Choir lights a bell every so many seconds when it's pleased, so one of the runs goes at that speed
WINS = {}
def win(name):
    def keep(f): WINS[name] = f; return f
    return keep

def chart(name, bpm, long, **how): return Chart(name, bpm, start=0.030, loose=2.5, loud=WIN_LOUD, long=long, **how)

def finish(c, loud=None, b=0.7):
    """The file. It starts when somebody does something (except the call, which starts dead on nought), and it's allowed to finish."""
    x = up_to(c.play(), loud or c.loud, ear.loud, knee=0.55); a = np.abs(x).max(1); top = a.max()
    first = max(0, int(np.argmax(a > top * 0.02)) - secs(0.0012)) if c.start > 0 else 0; c.began = first / SR
    return fade(x[first:np.nonzero(a > top * 0.0009)[0][-1] + secs(b * 0.5)], 0.0005, b)

def moments(c, who='bell'):
    """When each of them's heard, in the file (s): for whatever has to light up, or move, or wait."""
    return [round(e['at'] - c.began, 3) for e in sorted(c.events, key=lambda e: e['at']) if e['bus'].split()[0].rstrip('2') == who]


# ================================================================ podium: somebody's won the quiz

@win('podium')
def podium():
    """The tune with a hat on: a curtain of glass first, a bass that walks, and two chords from a much bigger film before it's allowed to finish."""
    c = chart('podium-a', 138, 6.2, rings_on=1.6, unit=3, bar=6, chords='C6:3 C:3 | C6:3 F69:3 | D9/F#:3 G13:3 | Ab69:3 Bb69:3 | C69 | C69', stretch=[(1, 1.0), (4, 1.0), (5, 1.15)])
    c.part('glass', '{.7} C5*.5 E5*.5 G5*.5 A5*.5 C6*.5 E6*.5 -*3 | {.8} G5*2 A5 C6*3 | A5*2 G5 E5*2 G5 | {.9} C6*3 D6*3 | {.95} E5+C6*6 | -*6', ring='held', legato=1.6)
    c.part('bell', '-*3 {.62} C6 D6 E6 | {.75} G6*2 A6 C7*3 | A6*2 G6 E6*2 G6 | {.85} C7*3 D7*3 | {.92} C7*6 | -*2 {.55} C7 -*3', ring='held', legato=1.5)
    c.part('vibes', '-*3 {.6} C5 D5 E5 | E5+G5*2 E5+A5 F5+C6*3 | E5+A5*2 D5+G5 B4+E5*2 F5+G5 | {.7} Eb5+C6*3 F5+D6*3 | {.8} G5+E6*6 | -*6', fan=5.2, legato=1.1)
    c.part('marimba', '-*3 {.5} C4 D4 E4 | {.55} C4+G4*2 C4+A4 A4+C5*3t | F#4+C5*2 G4 F4+B4*2 D5 | {.62} Ab4+C5*3t Bb4+D5*3t | {.75} E4+G4+C5+E5*6t | -*6')
    c.part('bass', '-*3 {.7} G2 A2 B2 | C3*2 A2 F2*2 A2 | F#2*2 A2 G2*2 D3 | Ab2*2 Eb3 Bb2*2 F3 | {.85} C2*6 | -*6', legato=1.0)
    c.part('piano', '-*6 | -*2 {.5} E4+G4 - - A3+D4 | -*2 E4+A3 - - F4+B3 | {.6} Ab3+C4+F4*3 Bb3+D4+G4*3 | {.7} C3+G3+D4+E4*6/ | -*6', legato=1.0)
    c.prop('swirl', '-*6 | {.5} 1*3 2*3 | 1*3 2*3 | {.62} 1*3 2*3 | -*6 | -*6', seat=(0.8, 2.1))
    c.prop('kick', '-*6 | {.6} 1 -*5 | 1 -*5 | 1 -*2 1 -*2 | {.95} 1 -*5 | -*6', seat=(0.0, 2.1))
    c.prop('keys', '-*6 | -*6 | -*6 | -*6 | {.8} 1 -*5 | -*6', seat=(1.6, 1.9))
    c.mix(bell=-5, glass=-6, vibes=-6, marimba=-6, bass=-8, piano=-9, swirl=-160, kick=-11, keys=-16)
    return c.meant('F#4', 'Eb5 D6', 'F5 E6', 'B2 C6', 'E4 F4', 'C6 B4', 'F4 E5', 'F4 E6', 'E5 F5')

@win('call')
def call():
    """All of First Call but one bar, in three seconds, for people who can't wait. It's a quarter as fast again as a bugler'd do it. It starts dead on nought and ends dead on three, whoever's playing.
    There's a soft kick on every lamp, and the small drum's on the quick notes: bells by themselves, all on one note, are a telephone."""
    c = Chart('call-b', 60, unit=18, bar=18, start=0.0, loose=1.2, loud=CALL_LOUD, long=5.2, rings_on=1.6)          # 18 steps to a second
    c.part('bell', '{.76} G6*3 G6 G6 G6 G6*3 E6*3 E6 E6 E6 E6*3 | C6*3 E6*3 C6*3 G5*6 {.6} G5 C6 E6 | {.82} G6*3 G6 G6 G6 G6*3 G6*3 E6*3 C6*3 | {.95} C6*18')
    c.part('marimba', "{.42} C5' -*2 C5' C5' C5' C5' -*2 G4' -*2 G4' G4' G4' G4' -*2 | E4' -*2 G4' -*2 E4' -*2 {.6} G4*6 -*3 | {.5} C5' -*2 C5' C5' C5' C5' -*2 {.62} G4*3 E4*3 C4*3 | {.85} C4+G4*18", early=1)
    c.part('glass', '-*18 | -*18 | -*9 {.5} G5*3 E5*3 C5*3 | {.8} C5+E5*18', early=1)
    c.prop('kick', '{.55} 1 -*17 | {.65} 1 -*8 1 -*8 | {.75} 1 -*8 1 -*8 | {.95} 1 -*17', seat=(0.0, 2.1)); c.prop('snare', '{.35} -*3 1 1, 1 -*6 1 1, 1 -*3 | -*15 {.45} 1 1, 1 | {.5} -*3 1 1, 1 -*12 | -*18', seat=(0.7, 2.0))
    return c.mix(bell=-2, marimba=-7, glass=-9, kick=-9, snare=-14)


# ================================================================ home: somebody's horse has won, in somebody's living room

@win('home')
def home():
    """The desk bells have the tune, the way they have the call, and a marimba's the horse under them. Never more than one bell at a time until they're home. Then everybody stops, and somebody can't resist one more."""
    c = chart('home-d', 126, 4.2, rings_on=1.2, unit=3, bar=6, chords='F:3 F/A:3 | Bb:3 G9/B:3 | C13:3 F:3 | F', stretch=[(1, 1.0), (2.5, 0.97), (3.5, 1.16)], pauses={(3, 3): 0.045}, people=True)
    c.part('bell', "{.72} F5 G5 A5 {.84} C6*2 {.76} D6 | {.92} F6*3 {.78} D6*2 {.70} C6 | {.74} A5*2 {.80} C6 {.95} F6*3 | -*2 {.50} F6 -*3", ring='held', legato=1.5)
    c.part('bell2', "-*6 | -*6 | -*3 {.70} C6*3 | -*6")
    c.part('marimba', "{.60} F3+C4' - {.38} C4'*.5 {.45} C4'*.5 {.58} A3+F4' - {.36} C4'*.5 {.44} C4'*.5 | {.64} Bb3+F4' - {.40} D4'*.5 {.46} D4'*.5 {.58} B3+F4' - {.34} D4'*.5 {.42} D4'*.5 | {.58} C4+E4' - {.45} G4' {.90} F3+C4+F4+A4 {.46} C4+F4*2t | -*6", early=2)
    c.part('fingered', "{.72} F2*3 {.60} A2*3 | {.72} Bb2*3 {.62} B2*3 | {.70} C3*2.5 -*.5 {.88} F2*3 | -*6", legato=0.9)
    c.prop('kick', "{.55} 1 -*5 | {.55} 4 -*5 | -*3 {.90} 2 -*2 | -*6", seat=(0.0, 2.1)); c.prop('past', "-*2 {.45} 1 -*2 {.40} 2 | -*2 {.45} 3 -*2 {.40} 4 | -*6 | -*6", seat=(0.7, 2.0)); c.prop('brush', "-*6 | -*6 | -*3 {.70} 1 -*2 | -*6", seat=(0.7, 2.0))
    return c.mix(bell=-2, bell2=-9, marimba=-7, fingered=-10, kick=-11, past=-160, brush=-160)


# ================================================================ tune-done: six desk bells, because everybody got the tune right

@win('tune-done')
def tune_done():
    """A bell a tick, each with a hand put on it when the next one goes. Somebody on the marimba nods after every one, and the bass goes down as they go up. All of them land on the last bell, and that's all."""
    c = chart('tune-done-d', 60 / TICK, 4.4, rings_on=0.6, unit=3, bar=6, chords='C6:3 G6/B:3 | Am7:3 C6/G:3 | F69:3 C69:3 | C69', people=True)
    c.part('bell', "{.68} C6*3 {.66} D6*3 | {.72} E6*3 {.70} G6*3 | {.78} A6*3 {.90} C7*3 | -*6", ring='held', legato=1.12)
    c.part('marimba', "-*2 {.44} E4+G4' -*2 {.40} D4+G4' | -*2 {.46} E4+C5' -*1.5 {.36} E4'*.5 {.44} G4' | -*2 {.52} F4+B4 {.84} E4+G4+C5+E5 {.42} G4+C5*2t | -*6", early=0)
    c.part('fingered', "{.62} C3*2 - {.58} B2*2 - | {.62} A2*2 - {.58} G2*2 - | {.66} F2*2 {.60} G2 {.85} C3*3 | -*6", legato=0.9)
    c.part('glass', "-*6 | -*6 | -*3 {.75} C5+G5*3 | -*6", ring='held', legato=1.9)
    c.prop('kick', "{.45} 1 -*5 | {.45} 4 -*5 | {.45} 1 -*2 {.80} 2 -*2 | -*6", seat=(0.0, 2.1)); c.prop('past', "-*2 {.42} 1 -*2 {.38} 2 | -*2 {.42} 3 -*2 {.38} 4 | -*2 {.45} 1 -*3 | -*6", seat=(0.7, 2.0))
    return c.mix(bell=-3, marimba=-7, fingered=-9, glass=-12, kick=-13, past=-160).meant('B4')


# ================================================================ yes: one small bell for each person who got it right

YES = (84, 86, 88, 91, 93, 96, 98, 100)      # C D E G A C D E, going up
YES_LOUD, LOUDER = -24.0, 0.2           # LUFS, and how much louder each of them is than the last (dB), because it's good news
IN_440 = 12 * math.log2(440 / 438)      # they're rung over `right`, and that's the television's, which is a hair higher than the band

def yes(i):
    """A desk bell with a hand on it before the next one goes, and you can hear the desk. (Bells by themselves, all left ringing, are a telephone.)
    Nobody's thumb is as quick as anybody else's, so if they're played evenly they still aren't even."""
    r = dice('yes', i); x = bell(YES[i] + IN_440, r.uniform(0.136, 0.164), 0.62 + 0.012 * i + r.normal(0, 0.02), r, travel=r.uniform(0.012, 0.020), desk=0.40, palm=0.05)
    return ear.level(at(x, 'near'), YES_LOUD + LOUDER * i)
