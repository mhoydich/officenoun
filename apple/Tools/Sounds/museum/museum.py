"""The museum's tunes: little pieces for when you're looking at a picture in the dark.

One function for each, called after its kind of picture. The band's part is in it, written the way chart.py says, and so's the joke. That's the tune as it was when it was chosen.
Under it is what's been changed since, one note at a time, with the reason. The rest of the tune doesn't notice: see change() in chart.py.
Nothing's in here that isn't an instrument. The lamp goes out nineteen and a half seconds after a tune starts, so its last note's struck by seventeen and a half at the very latest, and rings.
A phone's little speaker has nothing under 250 Hz, so the tune's always above that, and whoever's underneath has something you can hear.
"""
from chart import Chart

TUNES, MENDS, MENDED = {}, {}, {}
def tune(name):
    def keep(f): TUNES[name] = f; return f
    return keep
def mend(name, how):
    """`how` is what's different about it, in a line."""
    def keep(f): MENDS[name], MENDED[name] = f, how; return f
    return keep


# ================================================================ frogs

@tune('frog')
def frog():
    """He hops. He sees a fly. He goes home. One big jump, and then he walks back."""
    c = Chart('frog', 102, swing=0.60, glass='F G A C D', about='A frog hops along to a bass, sees a fly, jumps for it, and goes home.', phrases=(1, 3, 5, 7), sway=0.05, loose=8,
              chords='F6 | F6 | Bb6 | F6 | Gm7:4 C9sus:4 | C9sus:4 Bb6:4 | C9sus:4 F6:4', pauses={(7, 4): 0.06, (8, 0): 1.4}, stretch=[(1, 1.0), (7, 1.0), (7.5, 1.16), (8, 1.25)])
    c.part('rosewood', """{.48} - C4o F4 - - C4o A4 -     | - C4o C5*2 -*4             | - D4o D5 C5 - F4o Bb4 -  | A4 G4 F4*2 -*4 |
                          {.38} G4*3 A4 Bb4*4 | C5*3 {.42} C5o {.50} F5*4 | {.44} - D5 C5 A4 F4*4""", bus='frog')
    c.part('bass', """{.58} F2*3 - C3*3 - | F2*4 {.42} A2*4 | {.58} Bb2*3 - F2*3 - | F2*4 {.40} A2*4 | {.48} G2*4 C3*4 | C3*4 Bb2*4 | C3*4 F2*4""", lamp=0.3)
    c.part('piano', """{.36} -*2 F3+A3+D4*6 | -*2 F3+A3+D4*3 C4*3 | -*2 F3+Bb3+D4*6 | -*2 F3+A3+C4*3 D4*3 | -*2 F3+Bb3+D4*2 -*2 F3+Bb3+D4*2 | {.32} F3+Bb3+D4*4 {.38} F3+Bb3+D4+F4*4 | {.34} F3+Bb3+D4*4 F3+A3+D4*4/""", lamp=0.3, pedal=True, sing=2.3)
    c.part('kalimba', "-*8 | -*8 | -*8 | -*8 | {.24} -*4 E5+F5*4t | E5+F5*2t -*6 | -*8", gap=0.105, lamp=0.2)                              # the fly
    c.part('glass', "-*8 | -*8 | -*8 | -*8 | -*8 | -*8 | -*5.4 {.40} F5*.9 {.34} A5*1.7", lamp=0.8)
    c.mix(frog=-2, bass=-8.5, piano=-9, kalimba=-19, glass=-13)
    return c.meant('E5 F5')

@mend('frog', "the two bells after the last chord have gone: he's home, and that's that. The heavy chord in the middle's lighter")
def frog_goes_home(c):
    c.change('glass', out=True)                                                                         # by the time they rang there was nothing else left
    c.change('piano', 5, (2, 6), 'F3', out=True).change('piano', 5, (2, 6), quieter=3).change('bass', 5, 0, quieter=2)


@tune('frog-2')
def choir_practice():
    """Choir practice. The piano gives them the chord, and up they go: a big one, a middling one and a small one, and then everybody a step higher. At the top the small one isn't ready. They wait. Everybody lands on the last one, and so does he, a moment later."""
    c = Chart('frog-2', 80, swing=0.62, glass='F G A C D', phrases=(1, 3, 5, 6), sway=0.045, loose=9, about='Three sizes of frog at choir practice, going up a step at a time, and waiting for the small one.',
              chords='F6 | Gm7 | Am7 | Bbmaj7 | C9sus | F6', pauses={(6, 0): 0.30, (7, 0): 1.0}, stretch=[(1, 1.0), (5, 1.0), (6, 1.06), (6.3, 1.0)])
    c.part('piano', """{.42} F3+A3+C4*5/ {.32} C4+F4*3 | {.42} G3+Bb3+D4*5/ {.32} D4+G4*3 | {.42} A3+C4+E4*5/ {.32} E4+A4*3 | {.42} Bb3+D4+F4*5/ {.32} D4+F4*3 | {.40} Bb3+D4+G4*4/ {.34} Bb3+D4+F4*2 {.30} Bb3+D4+G4*2 | {.37} F3+A3+C4*8/""", lamp=0.4, pedal=True, sing=2.4, spread=0.05)
    c.part('rosewood', """{.50} - C4o F4 -*5 | - D4o G4 -*5 | - E4o A4 -*5 | - F4o Bb4 -*5 | - F4o C5 -*5 | -*8""", seat=(1.8, 2.3), bus='the big one')
    c.part('guitar', """{.50} -*3 F4o A4 -*3 | -*3 G4o Bb4 -*3 | -*3 A4o C5 -*3 | -*3 Bb4o D5 -*3 | -*3 Bb4o D5 -*3 | -*8""", seat=(3.6, 2.4), sing=1.8, bus='the middling one')
    c.part('kalimba', """{.46} -*5 A4o C5 - | -*5 Bb4o D5 - | -*5 C5o E5 - | -*5 {.36} D5o -*2 | -*8 | -*1.5 {.28} F5*6.5""", seat=(5.2, 2.1), bus='the small one')
    c.part('vibes', "-*8 | -*8 | -*8 | -*8 | -*8 | {.32} A4+C5*8", lamp=0.0)
    c.part('vibes', "{.36} -*6 C5*2 | -*6 D5*2 | -*6 E5*2 | -*8 | -*8 | -*1.5 {.34} F5*6.5", bus='and somebody helping him', seat=(5.0, 2.3), lamp=0.0, legato=1.05)
    c.part('bass', """{.46} F2*8 | G2*8 | A2*8 | Bb2*8 | C3*8 | F2*8""", lamp=0.2, sing=1.7)
    c.mix(the_big_one=-4, the_middling_one=-5, the_small_one=-6.5, piano=-6.5, bass=-12, vibes=-12, and_somebody_helping_him=-10)
    return c

@mend('frog-2', "the third time up, the small one can't wait and pushes in before the middling one. The two high notes in the bar after are softer, and at the end he comes in late on a low note, in among the others")
def the_small_one(c):
    c.change('the small one', 3, later=-0.73).change('and somebody helping him', 3, later=-0.73).change('the middling one', 3, later=0.73)      # three bars the same were one too many
    c.change('the middling one', 4, 4, quieter=4).change('the small one', 4, 5, quieter=5)
    c.change('the small one', 6, down=12, quieter=3).change('and somebody helping him', 6, down=12, quieter=3)      # it was a chime up on its own. Now it's the last of the chord


@tune('frog-3')
def the_prince():
    """He's sure he's a prince. So he dances like one, by himself, in the dark, very politely. He only forgets once."""
    c = Chart('frog-3', 92, bar=6, glass='Bb C D F G', phrases=(1, 5, 8), sway=0.05, loose=8, about='A small slow court dance, very polite, with a hop in it.',
              chords='Bb6 | Gm7 | Ebmaj7 | F9sus | Dm7 | Eb6:4 Cm7:2 | F9sus | Bb6', pauses={(5, 0): 0.05, (9, 0): 1.7}, stretch=[(1, 1.0), (7, 1.0), (8, 1.18), (8.3, 1.05)])
    c.part('guitar', """{.52} F4*2 Bb4*3 C5 | D5*3 C5 Bb4*2 | G4*2 C5*3 D5 | C5*2 A4*3 F4o | {.50} F5*2 D5*3 C5 | Eb5*2 C5*2 G4*2 | {.46} F4*2 C5*3 A4 | {.44} Bb4*6""", sing=1.8)
    c.part('piano', """{.42} Bb2*2 F3+D4*4 | G2*2 F3+Bb3*4 | Eb3*2 G3+Bb3*4 | F3*2 G3+Eb4*4 | D3*2 A3+F4*4 | Eb3*2 G3+C4*2 C3+Eb4*2 | F2*2 Eb3+Bb3*4 | {.40} Bb2+F3+D4*6/""", lamp=0.3, pedal=True, sing=2.4, spread=0.05)
    c.part('bass', """{.5} Bb2*6 | G2*6 | Eb2*6 | F2*6 | D2*6 | Eb2*4 C2*2 | F2*6 | Bb1*6""", lamp=0.2, sing=1.6)
    c.part('glass', "-*6 | -*6 | -*6 | -*6 | {.36} F5*2 -*4 | -*6 | -*6 | -*3 {.34} D5*1 F5~*2", lamp=0.7)
    c.mix(guitar=-2, piano=-6.5, bass=-13, glass=-12)
    return c.meant('A4 Bb4')

@mend('frog-3', "the same tune, on a marimba with a soft mallet instead of a guitar, so that there's a frog in it. The piano under it rings for longer. The last note before the middle rings too, and carries it over the join. And the two bells at the end have turned into one small hop")
def the_frog_was_showing(c):
    c.about = 'A small slow court dance on a soft marimba, very polite, with a hop at the end of it.'
    c.give('guitar', 'rosewood', rings=True).change('guitar', 7, 5, long=0.42)                          # that A's damped, or it'd ring on into the last chord
    c.change('piano', (1, 2, 3, 4, 5, 6, 7), sing=4.0)                                                  # a guitar holds a note, and a marimba doesn't, so the piano fills in between
    c.wait(5, 0, -0.05).change('guitar', 5, (2, 5), quieter=-2)                                         # it sank here, just where it ought to turn round
    c.change('glass', 8, out=True).part('rosewood', "-*3 {.18} F4o Bb4*2", start=8, bus='guitar')


# ================================================================ cats

@tune('cat')
def cat():
    """She walks along a shelf. There's a glass on it. She looks at you, and pushes it a bit. It's the same note three times, with a chord under each one, and every time it's nearer the edge."""
    c = Chart('cat', 104, swing=0.64, glass='A C D E G', about="A cat goes along a shelf on tiptoe, pushes a glass nearer and nearer to the edge, and walks on.",
              chords='Am | Am/G# | Am7/G | D9/F# | Fmaj7 | Fmaj7:6 E7:2 | Am | Am', pauses={(6, 6): 0.24, (7, 0): 0.30})
    c.part('bass', """{.62} A2' -*3 E3' -*3 | G#2' -*3 E3' -*3 | G2' -*3 E3' -*3 | F#2' -*3 C3' - D3' - | F2*4 -*4 | {.42} -*2 F2*4 E2*2 | {.55} A2' -*3 E3' -*3 | A2*8""")
    c.part('guitar', """{.58} -*2 D#5', E5*2 C5' A4' - | -*2 D#5', E5*2 B4' G#4' - | -*2 D#5', E5*2 C5' A4' G4' | F#4*2 A4' C5*2 E5', D5*2 | {.45} A4+C5*4 -*4 | -*8 | {.52} -*2 D#5', E5*2 C5' A4' - | {.42} A3+C4+E4+G4*8/""", ring='held')
    c.part('rosewood', """{.4} -*7 E4 | -*7 E4 | -*8 | -*6 A4 G4 | -*8 | -*8 | -*7 E4 | -*8""", lamp=0.4)
    c.part('vibes', "-*8 | -*8 | -*8 | -*8 | -*4 {.40} E5*4 | -*2 E5*4 {.46} E5*2 | -*8 | -*8", seat=(4.6, 1.9), legato=1.5)
    c.part('glass', "-*8 | -*8 | -*8 | -*8 | -*4 {.40} E5 -*3 | -*2 E5 -*3 {.46} E5 - | -*8 | -*8", seat=(4.6, 1.9), lamp=0.0)
    c.part('piano', "-*8 | -*8 | -*8 | -*8 | {.36} F3+C4*4 {.40} F3+A3+C4*4/ | -*8 | -*8 | -*8", lamp=0.3, spread=0.05, legato=1.45, sing=2.8, bus='piano')       # it rings on until the next push
    c.part('piano', "-*8 | -*8 | -*8 | -*8 | -*8 | -*2 {.40} F3+A3+B3*4/ {.44} E3+G#3+D4*2/ | -*8 | -*8", lamp=0.3, spread=0.05, legato=1.0, sing=2.8, bus='piano')
    c.mix(guitar=-2.5, bass=-6, rosewood=-13, vibes=-9, glass=-13, piano=-8)
    return c.meant('G#2', 'G#4', 'G4 G#', 'D#5 E5', 'E5 F3', 'F3 E5', 'F2 E5', 'C4 B3', 'E5 F2', 'D#5', 'B3')

@mend('cat', "the bass is let ring a little, so it's less of a cartoon. When she sets off again there's a soft chord under her instead of nothing, and she goes more quietly. And then she stops, with one paw in the air")
def paw_in_the_air(c):
    c.about = "A cat goes along a shelf on tiptoe, pushes a glass nearer and nearer to the edge, sets off again, and stops with one paw in the air."
    c.change('bass', (1, 2, 3, 4, 7), long=0.5, quieter=2).change('bass', 6, 2, quieter=1.5, sing=2.2)                      # the low F had gone before the chord had
    c.part('piano', "{.42} A3+C4*8/", start=7, bus='piano', lamp=0.3, spread=0.05, legato=1.9, sing=2.8)       # everything used to stop dead here
    c.change('guitar', 7, (2, 3), quieter=4).change('guitar', 7, 5, quieter=4, long=0.9)
    c.change('guitar', 7, 6, out=True).change('rosewood', 7, out=True).change('guitar', 8, out=True).change('bass', 8, out=True)


@tune('cat-2')
def cat_2():
    """She's asleep on you. You stop stroking her, and everything stops. You'd better go on, then. She used to purr, and she's stopped."""
    c = Chart('cat-2', 88, bar=6, glass='F G A C D', about='A small waltz on a felt piano with a cat asleep on your lap. Your hand stops, and then it goes on.',
              chords='F6 | Dm7 | Gm7 | C9sus | F6/A | Bb6 | Gm7:3 C9sus:3 | F6', pauses={(6, 4): 1.25}, stretch=[(1, 1.0), (7, 1.0), (8, 1.22)], loose=5)
    c.part('piano', """{.50} C5*3 A4*2 G4 | D5*2 C5 A4*3 | Bb4*3 G4*2 F4 | C5*2 Bb4 G4*3 | A4*2 C5*2 F5>*2 | D5*3 - {.42} C5 Bb4 | A4 Bb4 G4*2 A4 G4 | F4*6""", legato=1.08)
    c.part('piano', """{.33} F3*2 C4*2 F4*2 | D3*2 A3+F4*2 A3+C4*2 | G3*2 D4+F4*2 D4*2 | C3*2 Bb3+F4*2 Bb3+D4*2 | A2*2 C4+F4*2 C4+D4*2 | Bb2*2 D4+F4*2 - - | G2*2 D4*1 C3*2 Bb3+D4 | F2+C3*2/ A3 C4 D4*2""", bus='left hand', lamp=0.35, legato=1.1)
    c.gone('purr', '1*3.4 2*2.6 | 1*3.4 2*2.6 | 1*3.4 2*2.6 | 1*3.4 2*2.6 | 1*3.4 2*2.6 | 1*3 -*3 | -*2 1*3 - | 2*2.4 {.5} 1*3.6')
    c.part('thumb', "-*6 | -*6 | -*6 | -*6 | -*6 | -*6 | -*6 | -*3 {.3} A5 C6 -")
    return c.mix(piano=-2, left_hand=-8, thumb=-12)


@tune('cat-3')
def only_her_tail():
    """She's sitting with her back to you. Nothing moves but her tail. It's the bass. Every now and then the very end of it flicks."""
    c = Chart('cat-3', 69, glass='F Ab Bb C Eb', phrases=(1, 3, 5), sway=0.045, loose=9, about="A cat sits with her back to you, and only her tail moves: a slow swaying bass, and a tune with a flick at the end of it.",
              chords='Fm9 | Bbm7 | Db69:4 C7:4 | Fm9 | Fm9', stretch=[(1, 1.0), (4, 1.0), (5, 1.06)], pauses={(6, 0): 0.9})
    c.part('bass', """{.56} F2*3 C3 F2*2 C3*2 | Bb1*3 F2 Bb2*2 F2*2 | Db2*3 Ab2 C2*2 G2*2 | F2*3 C3 F2*2 C3*2 | {.50} F2*3 C3 F2*4""", lamp=0.35, sing=1.8)
    c.part('guitar', """-*2 {.52} C5*3 Db5*.5 C5*.5 Ab4*2 | -*2 Bb4*3 C5*.5 Bb4*.5 F4*2 | -*2 Ab4*2 {.48} G4*2 E4*2 | {.46} F4*6 -*2 | -*4 {.34} C5*.5 Db5*.5 C5*3""", sing=1.8)
    c.part('piano', """{.40} -*2 Ab3+C4+Eb4*4 {.30} G4*2 | {.40} -*2 Ab3+Db4*4 {.30} F3+Db4*2 | {.40} -*2 F3+Ab3+Eb4*2 E3+Bb3*4 | -*2 Ab3+C4+Eb4*4 {.30} C4+Eb4*2 | {.38} -*2 Ab3+C4+G4*6/""", lamp=0.3, pedal=True, sing=2.8, spread=0.05)
    c.part('vibes', "{.24} C4+Eb4*8 | Db4+F4*8 | Db4+F4*4 C4+E4*4 | C4+Eb4*8 | C4+Eb4*8", bus='the dark', lamp=0.0, legato=1.0, fan=2.0)
    c.part('vibes', "-*8 | -*8 | -*8 | -*4 {.30} G4*2 Ab4*2 | {.28} C5*8", lamp=0.4, legato=1.3)
    c.mix(guitar=-2.5, bass=-7, piano=-7.5, vibes=-12, the_dark=-11)
    return c.meant('Db5', 'Db5 C5', 'C5 Db5', 'G4 Ab4', 'Ab4 G4', 'E3', 'E4', 'Ab3 G4', 'G4 Ab3')

@mend('cat-3', "the very last flick's let finish: its last note's a bit louder and goes on for longer. Nothing else is touched")
def let_her_finish(c):
    c.change('guitar', 5, 5, quieter=-2.5, sing=2.6, long=2.6)


# ================================================================ skeletons

@tune('skeleton')
def skeleton():
    """A waltz on his own ribs, and nobody's hurrying. One of them's come off, and it's the high D. The tune starts round again, and wherever there ought to be a D somebody kindly lends him one. It's a guitar's. It isn't the same. Then he finds his own."""
    c = Chart('skeleton', 134, bar=6, glass='D F G A', about="A skeleton waltzes slowly on a marimba. One bar goes missing, a guitar lends him the note, and then he finds it.", phrases=(1, 5, 9, 12), sway=0.05, loose=9,
              chords='Dm | Dm | Gm | Dm | Gm | Dm | A7sus | Dm | Dm | A7sus | Dm | Dm', pauses={(12, 0): 0.08, (13, 0): 2.2}, stretch=[(1, 1.0), (8, 1.0), (9, 1.05), (9.01, 1.0), (10, 1.0), (11, 1.12), (13, 1.15)])
    c.part('rosewood', """{.52} D5*2 F5*2 E5 D5 | A4*4 A4 A4 | Bb4*2 D5*2 C5 Bb4 | A4*6 | G4*2 Bb4*2 A4 G4 | F4*2 A4*2 D5*2 | C#5*2 E5*2 A4*2 | D5*6 |
                          {.46} -*2 F5*2 E5 - | C#5*2 E5*2 A4*2 | -*6 | {.50} D5*6""")
    c.part('guitar', """-*6 | -*6 | -*6 | -*6 | -*6 | -*6 | -*6 | -*6 | {.48} D4*4 -*1 D4 | -*6 | {.50} D4*6 | -*6""", bus='the one he borrowed', seat=(2.0, 2.2), sing=1.6)
    c.part('bass', """{.54} D2*6 | A2*6 | G2*6 | D2*6 | G2*6 | F2*6 | A2*6 | D2*6 | D2*6 | A2*6 | {.46} D2*6 | {.5} D2*6""", lamp=0.3, sing=1.6)
    c.part('piano', """{.36} -*2 F3+A3+D4*4 | -*2 F3+A3+C4*4 | -*2 G3+Bb3+D4*4 | -*2 F3+A3+D4*2 {.28} A3+D4*2 | {.36} -*2 G3+Bb3+D4*4 | -*2 F3+A3+D4*4 | -*2 G3+A3+E4*4 | -*2 F3+A3+D4*2 {.28} A3+D4*2 |
                       {.36} -*2 F3+A3*4 | -*2 G3+A3+E4*4 | -*2 F3+A3*2 {.28} F3+A3*2 | {.38} F3+A3+D4+F4*6/""", lamp=0.3, pedal=True, spread=0.06, sing=2.8)
    c.part('vibes', "-*6 | -*6 | -*6 | -*6 | -*6 | -*6 | -*6 | -*6 | -*6 | -*6 | -*6 | {.30} A4+D5*6", lamp=0.0)
    c.mix(rosewood=-2, the_one_he_borrowed=-7, bass=-8.5, piano=-8.5, vibes=-12)
    return c.meant('C#5', 'Bb3 A4', 'Bb4 A3', 'Bb4 A4', 'C#5 D5', 'D5 C#5', 'C#5 D4', 'C4', 'F3 E5')

@mend('skeleton', "the last chord's lost its middle. It was thick and cosy, and now it's a bare fifth, with his own high D on top. The leap half way through is softer")
def bare(c):
    c.change('rosewood', 7, 0, quieter=3).change('rosewood', 7, 2, quieter=5).change('rosewood', 7, 4, quieter=2)
    c.change('piano', 12, 0, 'F3 F4', out=True).change('piano', 12, quieter=4).change('vibes', out=True).change('bass', 12, quieter=2)


@tune('skeleton-2')
def bone_by_bone():
    """He's putting himself together, from the toes up. Each bone starts where the last one stopped. He gets as far as the neck and there's something missing. So he starts again, from the toes. There it is."""
    c = Chart('skeleton-2', 80, swing=0.54, glass='Eb F G Bb C', phrases=(1, 3, 4, 6), sway=0.05, loose=8, about='A tune that climbs like bones joined one to the next, stops one short of the top, and starts again.',
              chords='Cm7 | Abmaj7:4 G7:4 | Cm7/Eb | Abmaj7 | Fm9:4 G7:4 | Cm9', pauses={(3, 0): 0.10, (6, 0): 0.15, (7, 0): 0.9}, stretch=[(1, 1.0), (5.4, 1.0), (6, 1.08), (6.3, 1.0)])
    c.part('rosewood', """{.50} C4 D4 Eb4*2 Eb4 F4 G4*2 | G4 Ab4 C5*2 B4*4 | {.44} G4*2 Eb4 D4 C4*4 | {.50} C4 D4 Eb4*2 Eb4 F4 G4*2 | G4 Ab4 C5*2 {.46} B4*4 | {.50} C5*8""")
    c.part('guitar', """{.46} -*2 Eb3+Bb3*2 -*2 Eb3+Bb3*2 | -*2 Eb3+C4*2 -*2 F3+D4*2 | {.42} G3+C4*2 -*2 G3+Eb4*4 | {.46} -*2 Eb3+C4*2 -*2 Eb3+C4*2 | -*2 Ab3+Eb4*2 -*2 F3+D4*2 | {.42} Eb3+Bb3+D4+G4*8/""", lamp=0.3, pedal=True, sing=1.9, spread=0.05)
    c.part('bass', """{.54} C2*4 C3*4 | Ab2*4 G2*4 | Eb2*4 C2*4 | Ab2*4 Eb2*4 | F2*4 G2*4 | C2*8""", lamp=0.25, sing=1.6)
    c.part('vibes', "{.32} -*4 G4*4 | -*4 D5*4 | -*4 Eb4*4 | -*4 G4*4 | -*4 D5*4 | {.34} G4+Bb4*8", lamp=0.0, legato=1.1)
    c.mix(rosewood=-2, guitar=-7, bass=-9.5, vibes=-10)
    return c.meant('B4', 'B4 C5', 'C5 B4', 'Ab2 G4', 'D4 Eb4', 'Eb4 D4', 'G4 Ab4')

@mend('skeleton-2', "his tune's on bare wood now, low down. The second time round a guitar hands him the first three bones. The last one comes later than you'd think, and there's hardly anything round it")
def the_last_bone(c):
    c.about = 'A tune on bare wood that climbs like bones joined one to the next, stops one short of the top, and starts again. The last bone takes its time.'
    c.give('rosewood', 'planks', rings=True)
    c.change('rosewood', 4, (0, 1, 2), to=('guitar', 'somebody handing him bones')).mix(somebody_handing_him_bones=-6)
    c.wait(6, 0, 0.7).change('rosewood', 6, quieter=2)
    c.change('bass', 5, 4, long=1.1).change('bass', 6, quieter=4, long=0.6)                             # nothing low hangs about, before it or after
    c.change('vibes', 6, out=True).change('guitar', 6, 0, 'Bb3 D4', out=True).change('guitar', 6, quieter=3)


# ================================================================ dozens

@tune('dozen')
def dozen():
    """Twelve things put along a shelf, one at a time, a note each. Then counted again with a finger, three by three. Then there's one more, tucked in at the end."""
    c = Chart('dozen', 66, bar=6, glass='G A B D E', about='Twelve notes are put along a shelf one by one, counted again under the breath, and then there turns out to be a thirteenth.',
              chords='G6 | C69 | Em7 | D7:4 G6:2 | G6 | G69', loose=6, phrases=(1, 3, 5, 6), sway=0.05, stretch=[(1, 1.0), (5, 1.0), (5.5, 1.04), (6, 1.24), (6.2, 1.1)], pauses={(5, 1.5): 0.10, (5, 3): 0.10, (5, 4.5): 0.10, (7, 0): 1.9})
    c.part('vibes', '{.58} D4*2 G4*2 A4*2 | C5*2 E5*2 D5*2 | B4*2 G4*2 E4*2 | A4*2 F#4*2 G4*2 | -*6 | {.30} G4*6', legato=1.02)
    c.part('kalimba', '-*6 | -*6 | -*6 | -*6 | {.30} D4*.5 {.27} G4*.5 {.28} A4*.5 {.33} C5*.5 {.33} E5*.5 {.31} D5*.5 {.31} B4*.5 {.27} G4*.5 {.27} E4*.5 {.28} A4*.5 {.24} F#4*.5 {.25} G4*.5 | -*6', lamp=0.45)
    c.part('piano', """{.42} - G3 D4 - B3 - | - G3 C4 - G4 - | - B3 G4 - D4 - | - C4 D4 - B3 D4 | {.34} G3+B3*2 -*2 D4*2 | {.40} G3+B3+D4+A4*6/""", lamp=0.35, pedal=True, spread=0.05, sing=2.2)
    c.part('bass', """{.5} G2*4 -*2 | C3*4 -*2 | E2*4 -*2 | D2*4 G2*2 | G2*6 | {.44} G2*6""", lamp=0.2, sing=1.7)
    c.part('vibes', '-*6 | -*6 | -*6 | -*6 | -*6 | -*2 {.30} D5*4', bus='thirteen')
    c.mix(vibes=-2, kalimba=-7.5, piano=-8.5, bass=-10, thirteen=-10)
    return c.meant('F#4', 'B3 C5', 'B3 C3', 'C5 B4', 'F#4 G4')

@mend('dozen', "it's passed round: three notes each for a vibraphone, a guitar, a marimba and a thumb piano. They're counted again one for every three, at the same slow pace, instead of all twelve in a rush. The piano under them rings for longer. And the thirteenth turns up at the bottom, on the bass")
def passed_round(c):
    c.about = 'Twelve notes are put along a shelf by four people, three each, and counted again under the breath. Then there turns out to be a thirteenth, right at the bottom.'
    second, third, last = ('guitar', 'the second three'), ('rosewood', 'the third three'), ('kalimba', 'the last three')
    c.change('vibes', 2, to=second, sing=2.8).change('vibes', 3, to=third).change('vibes', 4, to=last)
    c.change('kalimba', 5, (0.5, 1, 2, 2.5, 3.5, 4, 5, 5.5), out=True)                                  # what's left is the first of each three, and it walks down to the last chord
    c.change('kalimba', 5, 0, quieter=2, long=1.5, to=('vibes', 'vibes')).change('kalimba', 5, 1.5, to=second, sing=2.8).change('kalimba', 5, 3, to=third).change('kalimba', 5, 4.5, to=last)
    c.change('piano', (2, 3, 4, 5), sing=5.0)                                                           # nobody else holds a note the way a vibraphone does, so the piano fills in between
    c.change('thirteen', down=24, to=('bass', 'the thirteenth'))
    c.mix(the_second_three=-5, the_third_three=-4.5, the_last_three=-4.5, the_thirteenth=-10.5)


@tune('dozen-2')
def dozen_2():
    """A roll call. The band's got twelve instruments, so everybody gets one note, in a row from left to right. Then again, twice as quick, and then all twelve at once."""
    c = Chart('dozen-2', 85, bar=8, glass='G A B D E', about='Twelve instruments with one note each, in a row, then again twice as fast, then all together.',
              chords='G6 | Em7 | Am7 | G6 | D9sus | G6 | G6', loose=5, pauses={(6, 4): 0.45})
    who = 'bass guitar piano marimba pizz reed vibes thumb bones comb glass bell'.split(); tune = 'G2 D3 B3 E4 G4 B4 A4 C5 E5 D5 B5 G5'.split(); last = 'G2 D3 B3 D4 G4 B4 D5 A4 G5 B5 D5 G5'.split()
    for i, w in enumerate(who):
        b, beat = divmod(i, 4); slow = [('-' + f'*{beat * 2} ' if beat else '') + f'{tune[i]}*2' + (f' -*{6 - beat * 2}' if beat < 3 else '') if j == b else '-*8' for j in range(3)]
        b2, step = divmod(i, 8); fast = [(f'-*{step} ' if step else '') + tune[i] + (f' -*{7 - step}' if step < 7 else '') if j == b2 else '-*8' for j in range(2)]
        fast[1] = ((f'-*{step} {tune[i]} -*{3 - step} ' if step and step < 3 else f'-*3 {tune[i]} ' if step == 3 else f'{tune[i]} -*3 ') if b2 == 1 else '-*4 ') + f'{{.28}} {last[i]}*4'
        c.part(w, '{.66} ' + ' | '.join(slow) + ' | -*8 | {.62} ' + ' | '.join(fast) + ' | -*8', seat=(1.1 + 5.0 * i / 11, 2.1 + 0.5 * abs(i - 5.5) / 5.5), lamp=0.8)
    c.part('piano', """-*8 | -*8 | -*8 | {.40} D4+G4*2 -*2 D4+F#4*2 -*2 | -*8 | -*8 | -*8""", bus='piano a chord', seat=(2.0, 2.4), lamp=0.4)
    c.mix(piano_a_chord=-12, **{w: dict(bass=-7, guitar=-6).get(w, -4) for w in who})
    return c.meant('F#4', 'C5 B4', 'B4 C5', 'C5 B5')


# ================================================================ animals

@tune('animal')
def animal():
    """Somebody very big out for a walk, and somebody very small with him. The small one isn't on anybody's beat: off she goes, stops, has a look, waits for him. They sit down together at the end."""
    c = Chart('animal', 56, unit=4, bar=16, glass='C D E G A', about='A big slow animal and a small quick one go for a walk, and sit down together.', phrases=(1, 2, 3, 4), sway=0.06, loose=11,
              chords='C6 | F69 | Dm7:8 G9sus:8 | C6', stretch=[(1, 1.0), (3.6, 1.0), (4, 1.12), (5, 1.0)], pauses={(5, 0): 0.6})
    c.part('guitar', "{.52} E4*6 G4*2 A4*4 G4*4 | A4*6 C5*2 A4*4 G4*4 | D4*6 E4*2 G4*4 D4*4 | {.46} C4+E4+G4*16/", bus='the big one', spread=0.06, seat=(2.4, 2.3), sing=1.7)
    c.part('vibes', "{.40} E4*6 G4*2 A4*4 G4*4 | A4*6 C5*2 A4*4 G4*4 | D4*6 E4*2 G4*4 D4*4 | {.36} E4*16", bus='his shadow', seat=(2.6, 2.5), legato=1.05, lamp=0.0)
    c.part('bass', """{.62} C2*8 G2*8 | F2*8 C3*8 | D2*8 G2*8 | {.54} C2*16""", lamp=0.3, sing=1.7)
    c.part('piano', """{.34} -*4 G3+C4*4 -*4 G3+C4*4 | -*4 A3+C4*4 -*4 A3+D4*4 | -*4 A3+C4*4 -*4 F3+C4*4 | {.36} -*4 G3+C4*4 {.30} C4+G4*3 G3+E4*5/""", lamp=0.2, pedal=True, sing=2.6)
    c.part('kalimba', """-*7 {.40} E5*.8 G5*.7 A5*2.2 G5*.9 E5*1.4 -*3 | -*3 {.42} G5*.7 A5*.7 C6*2.6 -*3 A5*.8 G5*.7 A5*.8 E5*1.7 -*2 | -*7 {.36} D5*.9 E5*.8 G5*.7 A5*.7 C6*2.4 A5*1.0 -*2.5 | -*2 {.34} A5*.9 G5*1.0 E5*1.2 D5*1.5 E5*9.4""", lamp=0.6, bus='the small one', seat=(4.2, 1.9))
    return c.mix(the_big_one=-3.5, his_shadow=-8, bass=-8.5, piano=-10.5, the_small_one=-7)

@mend('animal', "the small one's calmer. She says two quiet notes where she used to say four quick ones, and the next time she doesn't go up so high")
def a_quieter_answer(c):
    c.change('the small one', 2, (10.8, 11.5), out=True).change('the small one', 2, (10, 12.3), quieter=3)
    c.change('the small one', 3, 10.1, out=True).change('the small one', 3, 12.5, down=2)


@tune('animal-2')
def fast_asleep():
    """Somebody very big, asleep. In, and out. In, and out. In... and then nothing, for much too long. And then the biggest sigh you ever heard."""
    c = Chart('animal-2', 78, bar=6, glass='E G# B C#', room='wide', phrases=(1, 3, 5, 7), sway=0.04, loose=9, about='Something very big breathes in and out in its sleep. It holds its breath, and then it sighs.',
              chords='E6 | Amaj9 | E6/G# | F#m9 | B9sus | B9sus | E69', pauses={(6, 0): 0.60, (8, 0): 1.4}, stretch=[(1, 1.0), (6, 1.0), (6.9, 1.10), (7, 1.2), (7.2, 1.0)])
    c.part('piano', """{.30} E2 {.33} B2 {.36} E3 {.39} G#3 {.42} B3 {.45} C#4 | {.40} A2+E3+B3*6/ | {.30} G#2 {.33} E3 {.36} G#3 {.39} B3 {.42} C#4 {.45} E4 | {.40} F#2+C#3+A3*6/ | {.30} B2 {.33} F#3 {.36} A3 {.39} C#4 {.43} E4 {.46} F#4 | -*6 | {.40} E2+B2+G#3+F#4*6/""", lamp=0.35, pedal=True, sing=2.0, spread=0.07)
    c.part('vibes', """-*6 | {.52} C#5*3 B4 G#4*2 | -*6 | {.50} B4*3 A4 F#4*2 | -*6 | {.54} E5*1.5 C#5*1.2 {.48} B4*1.1 {.44} G#4*1.1 {.40} F#4*1.1 | {.38} E4*6""", legato=1.15, fan=2.4)
    c.part('rosewood', """-*6 | {.40} C#4*3 B3 G#3*2 | -*6 | B3*3 A3 F#3*2 | -*6 | {.42} E4*1.5 C#4*1.2 B3*1.1 G#3*1.1 F#3*1.1 | {.36} E3*6""", lamp=0.0)
    c.part('bass', """{.46} E2*6 | A2*6 | G#2*6 | F#2*6 | B1*6 | B1*6 | E2*6""", lamp=0.2, sing=1.7)
    c.mix(vibes=-2.5, rosewood=-9, piano=-5.5, bass=-17)
    return c.meant('A2 Ab3', 'A2 Ab4')

@mend('animal-2', "the top of the sigh's softer, and there's still some of the last breath under it, so it isn't bare. There's no big chord to end on: after the sigh he starts to breathe in again, softly, and that's where we leave him")
def and_in_again(c):
    c.about = 'Something very big breathes in and out in its sleep. It holds its breath, and then it sighs, and breathes in again.'
    for step in (0, 1, 3, 4, 5): c.change('piano', 5, step, long=5.3 - 0.385 * step)                    # the foot stays down. Not the A, it's too near the G sharp that's coming
    c.change('vibes', 6, 0, quieter=4).change('vibes', 6, 1.5, quieter=5)
    c.change('piano', 7, out=True).change('bass', 7, quieter=3).change('rosewood', 7, out=True)
    c.part('piano', "{.34} E2 {.31} B2 {.28} E3 {.25} G#3 {.22} B3*2", start=7, bus='piano', lamp=0.35, pedal=True, sing=2.0)       # it's how the tune began


@tune('animal-3')
def two_owls():
    """Two owls, a long way apart. One asks. The other one answers, from the far end of the park. They get closer. The last one they do together."""
    c = Chart('animal-3', 61, glass='G A B D E', room='wide', phrases=(1, 2, 3, 4, 5), sway=0.04, loose=9, about='Two owls call to each other from a long way apart, nearer and nearer, and the last one they do together.',
              chords='Em7 | Cmaj9 | Am9:4 D9sus:4 | G69', stretch=[(1, 1.0), (4, 1.0), (4.6, 1.05), (5, 1.15)], pauses={(5, 0): 1.6})
    near, far = (3.4, 2.4), (7.6, 6.4)
    c.part('vibes', """{.54} B4*3 -*2 B4*.5 B4*.5 G4*2 | -*8 | {.48} A4*2 A4*.5 A4*.5 E4*1.5 -*3.5 | {.50} B4*3 -*2 B4*.5 B4*.5 G4*2""", seat=near, legato=1.0, fan=5.2, deep=0.36)
    c.part('glass', """-*8 | {.46} D5*3 -*2 D5*.5 D5*.5 B4*2 | -*4.5 {.44} D5*1.5 D5*.5 D5*.5 A4*1 | {.44} D5*3 -*2 D5*.5 D5*.5 B4*2""", seat=far, ring='held', legato=1.3)
    c.part('piano', """{.42} E3 B3 D4 E4 D4 B3 D4 B3 | C3 G3 B3 E4 B3 G3 B3 G3 | A2 E3 G3 C4 D3 A3 C4 E4 | G2 D3 B3 D4 B3 A3 D4*2""", lamp=0.3, pedal=True, sing=2.0)
    c.part('bass', """{.48} E2*8 | C2*8 | A1*4 D2*4 | G2*8""", lamp=0.2, sing=1.7)
    c.mix(vibes=-3, glass=-7, piano=-6, bass=-13)
    return c.meant('C3 B3')

@mend('animal-3', "when the far owl calls the second time it's softer, and each hoot's let ring instead of being cut short. The bass steps down more lightly half way through")
def further_off(c):
    c.change('glass', 3, 4.5, quieter=5).change('glass', 3, (6, 6.5), quieter=5, long=1.2).change('glass', 3, 7, quieter=5, long=1.4)
    c.change('bass', 3, 0, quieter=5).change('piano', 3, 0, quieter=3)


# ================================================================ places

@tune('place')
def place():
    """The beach with nobody on it, and a bell on a buoy that's only half awake. It was written for a vibraphone and a guitar, and a glass and a piano play it. There used to be waves, before the bell, and they've gone."""
    c = Chart('place', 49, unit=3, bar=6, glass='Db Eb F Ab Bb', room='wide', loose=6, about='An empty beach at night: a piano, slow glass, and a buoy a long way out.',
              chords='Db6 | Bbm7 | Gb69 | Ab9sus | Db6/F | Gb69:3 Ab9sus:3 | Db69')
    c.part('guitar', """{.50} Db3 Ab3 Db4 F4 Db4 Ab3 | Bb2 F3 Db4 F4 Db4 Ab3 | Gb3 Bb3 Eb4 Ab4 Eb4 Bb3 | Ab2 Gb3 Bb3 Eb4 Db4 Bb3 | F3 Ab3 Db4 F4 Db4 Ab3 | Gb3 Bb3 Eb4 Ab3 Db4 Eb4 | {.42} Db3+Ab3+Eb4+F4*6/""", lamp=0.4)
    c.part('vibes', """{.52} -*3 Ab4*3 | Db5*4 F5*2 | Eb5*3 Db5*2 Bb4 | Bb4*4 Ab4*2 | -*2 Db5 F5*3 | Eb5*2 Db5 Bb4*3 | Ab4*6""", legato=1.25)
    c.part('bass', """{.5} Db2*6 | Bb1*6 | Gb2*6 | Ab2*6 | F2*6 | Gb2*3 Ab2*3 | Db2*6""", lamp=0.2)
    c.part('bell', "-*6 | -*6 | -*6 | -*5 {.24} F5 | -*6 | -*6 | -*4 {.2} F5 -", seat=(7.8, 6.6), lamp=0.5, turn=6)
    c.mix(vibes=-2.5, guitar=-7, bass=-13, bell=-15).give('vibes', 'glass').give('guitar', 'piano').change('bell', 7, quieter=1.5, dull=5.0)
    return c.meant('F#3 F5', 'F#2 F5', 'F#3 F4')          # G flat with an F over it, which is the sea

@mend('place', "the bell after the last chord's gone, and the sea has the last word. The one half way through is further away and rounder, and the high note that comes after it's softer. Nothing else is touched")
def the_sea(c):
    c.change('bell', 7, out=True).change('bell', 4, quieter=5, dull=5.0, button=0.0).change('vibes', 5, 3, quieter=3)            # it's a desk bell, and there's no button on a buoy


@tune('place-2')
def place_2():
    """Late, in town. It's been raining, the bar's shut, and three people who work there are playing for themselves. There used to be brushes, and a gutter dripping. It's stopped."""
    c = Chart('place-2', 63, swing=0.64, glass='Eb F G Bb C', room='close', loose=7, about='A city late at night after rain: slow vibraphone, a walking bass and a piano.',
              chords='Cm7 | Fm9:4 Bb9sus:4 | Eb69 | Abmaj7:4 G7sus:4 | Cm9')
    c.part('vibes', """{.60} -*2 G4 Bb4 C5*2 - Eb5 | F5*2 Eb5 C5 Bb4*2 - G4 | Bb4*2 C5 Eb5 G5*3 F5 | Eb5*2 C5 G4 C5*2 D5 F5 | {.45} Eb5*8""", legato=1.15, fan=4.3)
    c.part('vibes', """{.36} -*8 | -*2 Ab4*2 -*2 F4*2 | -*8 | -*2 G4*2 -*2 F4*2 | G4+Bb4*8""", bus='other hand', legato=1.1, fan=4.3, lamp=0.3)
    c.part('bass', """{.66} C2*2 C3 Bb2 G2*2 Eb2*2 | F2*2 Ab2*2 Bb2*2 D3 Bb2 | Eb2*2 G2*2 Bb2*2 C3 Bb2 | Ab2*2 C3*2 G2*2 F2 G2 | {.5} C2*8""", lamp=0.25)
    c.part('piano', """{.36} -*3 Eb4+G4 -*4 | -*3 Eb4+G4 -*3 D4+F4 | -*3 G3+C4+F4 -*4 | -*3 Eb4+G4 -*2 C4+F4 - | {.32} -*2 Eb3+G3+Bb3*6/""", lamp=0.3)
    c.gone('swirl', '1*2 2*2 1*2 2*2 | 1*2 2*2 1*2 2*2 | 1*2 2*2 1*2 2*2 | 1*2 2*2 1*2 2*2 | 1*3 -*5')
    c.gone('drip', '- 1 -*4 3 - | -*3 1 -*4 | -*4 3 -*2 1 | - 1 -*5 3 | -*3 1 -*2 3 -')
    c.mix(vibes=-2.5, other_hand=-10, bass=-7, piano=-11)
    return c.meant('Ab2 G4', 'Ab4 G4', 'G4 Ab4', 'Eb5 D5', 'D5 Eb5', 'D5')


@tune('place-3')
def place_3():
    """The moon. Everything's a sixth as heavy, so a step takes ever so long to come down, and nobody's in a hurry."""
    c = Chart('place-3', 63, unit=2, bar=6, glass='Ab Bb C Eb F', room='wide', loose=5, about='The moon: slow, high, floating steps, and a long wait before each one lands.',
              chords='Ab69 | Abmaj9 | Dbmaj9 | Dbmaj9 | Fm9 | Eb9sus', pauses={(6, 4): 0.25})
    c.part('marimba', """{.55} Ab3>*1 Eb4, Bb4, -*3 | {.55} C4>*1 F4, C5, -*3 | Db4>*1 Ab4, C5, -*3 | F4> Ab4, Eb5, -*3 | {.5} F3> C4, Ab4, -*3 | {.5} Ab3> Eb4, Bb4, -*3""")
    c.part('thumb', """-*3 {.42} F5*2 Eb5 | -*3 G5*2 F5 | -*3 {.46} Ab5*2 F5 | -*3 C6*2 Bb5 | -*3 Ab5*2 F5 | -*3 {.4} Bb5*3""", lamp=0.8)
    c.part('vibes', """{.34} -*2 Ab4+C5*4 | -*2 Bb4+Eb5*4 | -*2 Ab4+C5*4 | -*2 Ab4+Eb5*4 | -*2 Ab4+C5*4 | -*2 Eb4+Bb4*4""", legato=1.2, fan=2.2, lamp=0.4)
    c.part('bass', """{.55} Ab2*6 | C3*6 | Db3*6 | Db2*6 | F2*6 | {.5} Ab2*6""", lamp=0.3)
    c.part('comb', "-*6 | -*6 | -*6 | -*6 | -*6 | -*5 {.3} Eb6", lamp=0.6)
    return c.mix(marimba=-4, thumb=-3.5, vibes=-9, bass=-10, comb=-10)


# ================================================================ things on a shelf

@tune('thing')
def thing():
    """A thing on a shelf, minding its own business. It goes round like clockwork, and once it stops to think. What ticks is two soft notes on a piece of wood, and only until it stops."""
    c = Chart('thing', 80, swing=0.52, glass='G A B D E', about='A marimba goes round like clockwork while somebody thinks out loud. Once, it stops.', phrases=(1, 3.75, 6), sway=0.045, loose=7,
              chords='Em7:4 Cmaj7:4 | G6 | D6sus | Em7 | Cmaj7:4 D6sus:4 | G69', pauses={(4, 0): 0.34, (7, 0): 1.1}, stretch=[(1, 1.0), (5.5, 1.0), (6, 1.05), (7, 1.08)])
    c.part('rosewood', """{.40} E4 B4, G4, D5 E4 G4, B4, E5, | D4 B4, G4, E5 B4, G4, D5, B4, | D4 A4, G4, E5 A4, G4, -*2 | E4 B4, G4, D5 B4, G4, D5, B4, | E4 G4, B4, E5 A4, D5 A4, E5, | {.36} D4 G4, {.28} B4 -*5""", lamp=0.45)
    c.part('rosewood', "{.34} B3o - G3o - B3o - G3o - | B3o - G3o - B3o - G3o - | B3o - G3o - B3o - -*2 | -*8 | -*8 | -*8", bus='tick and tock', seat=(5.4, 2.9), lamp=0.0)
    c.part('vibes', """-*4 {.46} G4*2 B4*2 | D5*3 E5 D5*2 B4*2 | A4*6 {.36} D4*2 | -*2 {.50} G4*2 B4*2 D5*2 | E5*3 D5 A4*2 B4*2 | {.42} G4*8""", legato=1.12)
    c.part('bass', """{.52} E2*4 C3*4 | G2*8 | D2*8 | E2*8 | C3*4 D3*4 | {.45} G2*8""", lamp=0.2, sing=1.8)
    c.part('piano', "-*8 | -*8 | -*8 | -*8 | -*8 | {.34} G3+B3+D4*8/", lamp=0.0, spread=0.05, sing=2.2)
    c.part('glass', "-*8 | -*8 | -*8 | -*8 | -*8 | -*2 {.34} B4 -*5", lamp=1.0)
    c.mix(vibes=-2.5, rosewood=-6.5, tick_and_tock=-17, bass=-10, piano=-10, glass=-13)
    return c.meant('C3 B4')

@mend('thing', "a music box has got the tune now. When it stops to think it's not for as long, and there's a soft chord under it where there was nothing. The rocking breathes at the end of each bar after that. And where there was a bell at the end it runs down: each note lower, softer and later than the last")
def it_runs_down(c):
    c.about = 'A marimba goes round like clockwork while a music box thinks out loud. Once, it stops. Then it runs down.'
    c.give('vibes', 'comb', rings=True, tick=0.08)
    c.part('piano', "-*6 {.26} D3+A3*2/", start=3, bus='piano', lamp=0.0, pedal=True, spread=0.05, sing=4.0).wait(4, 0, -0.18)      # it stopped dead here
    c.change('rosewood', 4, (4, 6, 7), out=True).change('rosewood', 5, (6, 7), out=True)
    c.change('glass', out=True).change('rosewood', 6, (1, 2), out=True).part('comb', "-*2 {.15} D4*2.4 {.08} B3*3.6", start=6, bus='vibes', tick=0.08).change('vibes', 6, 4.4, quieter=4)


@tune('thing-2')
def one_note():
    """The thing doesn't move. It's one note, and every time you hear it the chord's changed, so it's another colour. You walk round it: that's the guitar, once below, once above, and it never touches it.
    Right at the end, when you've nearly stopped looking, it moves."""
    c = Chart('thing-2', 78, bar=6, glass='D E A B', room='wide', phrases=(1, 3, 5, 7), sway=0.05, loose=8, about='One note that never moves, with another chord under it each time, and a little tune that goes round it. Then it moves.',
              chords='D69 | Bm7 | Gmaj9 | Fmaj7 | D69/F# | A9sus | D69', stretch=[(1, 1.0), (6, 1.0), (7, 1.10), (7.2, 1.0)], pauses={(8, 0): 1.3})
    c.part('glass', "{.50} A4*4 -*2 | -*6 | A4*4 -*2 | -*6 | A4*4 -*2 | -*6 | {.46} A4*4 {.31} B4~*2", ring='held', legato=1.1)
    c.part('guitar', "-*6 | {.50} F#4*2 B4 F#4*3 | -*6 | F4*2 C5 F4*3 | -*6 | {.48} G4*2 B4 E4*3 | -*6", lamp=0.8, pedal=True, sing=1.8)
    c.part('piano', """{.44} D3 A3 D4 F#4 D4 A3 | B2 F#3 A3 D4*2 A3 | G2 D3 B3 D4 F#4 D4 | F2 C3 A3 C4*2 A3 | F#2 D3 B3 D4 F#4 D4 | A2 E3 G3 B3*2 G3 | {.40} D3+A3+E4+F#4*6/""", lamp=0.35, pedal=True, sing=1.7, spread=0.06)
    c.part('bass', """{.5} D2*6 | B1*6 | G2*6 | F2*6 | F#2*6 | A1*6 | D2*6""", lamp=0.2, sing=1.6)
    c.mix(glass=-5, guitar=-3.5, piano=-7, bass=-13)
    return c.meant('G2 F#4')

@mend('thing-2', "the last time round, the low notes are lighter and there's one fewer of them. Nothing else is touched")
def thinner(c):
    c.change('bass', 6, quieter=5).change('piano', 6, (0, 1, 2), quieter=3).change('piano', 6, 5, out=True)


@tune('thing-3')
def somebody_moved_it():
    """It's always been just there. You go round again to make sure, and this time somebody's moved it. Not far: a hair. The whole band stops to look. Then it's put back."""
    c = Chart('thing-3', 70, glass='A B C# E', room='wide', phrases=(1, 3, 5), sway=0.05, loose=8, about="A tune that's played twice, and the second time its last note's been moved by a hair. Everybody stops. Then it's put back.",
              chords='A6 | F#m7:4 Bm7:4 | A6 | F#m7:4 Fmaj7:4 | A69', pauses={(5, 0): 0.36, (6, 0): 0.8}, stretch=[(1, 1.0), (4.2, 1.0), (4.5, 1.08), (5, 1.0)])
    c.part('guitar', """{.54} E4*2 A4*2 C#5*3 B4 | A4*2 F#4*2 B4*4 | E4*2 A4*2 C#5*3 B4 | A4*2 B4*2 {.46} C5*4 | {.47} C#5*8""", sing=1.8)
    c.part('piano', """{.42} A2 E3 A3 C#4 E4 C#4 A3 E3 | F#2 C#3 A3 E4 B2 F#3 A3 D4 | A2 E3 A3 C#4 E4 C#4 A3 E3 | F#2 C#3 A3 E4 {.42} F2+C3+A3+E4*4/ | {.38} A2+E3+C#4+E4*8/""", lamp=0.3, pedal=True, sing=1.9, spread=0.07)
    c.part('bass', """{.5} A2*8 | F#2*4 B2*4 | A2*8 | F#2*4 F2*4 | A2*8""", lamp=0.2, sing=1.6)
    c.part('vibes', "-*8 | -*4 {.30} D5*4 | -*8 | -*8 | -*3 {.32} E5*5", lamp=0.6)
    c.mix(guitar=-2, piano=-7, bass=-13, vibes=-10)
    return c.meant('C5', 'F2 E4', 'E4 F2')

@mend('thing-3', "the second time round it starts late. When everybody stops to look it's the note they're looking at that goes on, and not the bass. Then it's put back all by itself, and the chord settles under it. There's no bell")
def put_back(c):
    c.change('guitar', 3, 0, out=True)
    c.change('piano', 4, 4, 'F2', out=True).change('bass', 4, 4, quieter=4)                             # the low F got louder and louder while nobody was playing
    c.change('guitar', 4, 4, sing=4.0).change('piano', 4, 4, sing=4.5).wait(5, 0, -0.25)                    # or there'd be a hole where they're looking
    c.change('piano', 5, quieter=2, later=0.9, long=3.5).change('bass', 5, quieter=2, later=0.9, long=3.5).change('vibes', 5, out=True)


# ================================================================ presents

@tune('present')
def present():
    """It's not till tomorrow. Tiptoe, tiptoe. Well, just the ribbon, then. It's a music box, and it knows the tune, and it runs down one note before the end. There's a light on inside: glass, and slow warm notes underneath."""
    c = Chart('present', 95, swing=0.55, glass='G A B D E', about="Somebody tiptoes up to a present and lifts the lid, and it's a music box that glows, and runs down just before its last note.", phrases=(1, 3, 5, 7), sway=0.045, loose=7,
              chords='G6 | D9sus | G6 | Em7 | C69:4 D9sus:4 | G6:4 D9sus:4 | G6', pauses={(7, 0): 0.35, (8, 0): 0.8}, stretch=[(1, 1.0), (1.9, 0.98), (3, 0.98), (3.01, 0.86), (5, 0.90), (6, 1.10), (7, 1.36)])
    c.part('rosewood', """{.46} D4 - G4 - A4 B4 - - | -*2 E4 - {.42} A4*4 | -*8 | -*8 | -*8 | -*8 | -*8""")
    c.part('bass', """{.5} G2*4 D3*4 | D3*4 A2*4 | {.42} G2*8 | E2*8 | C3*4 D3*4 | G2*4 D3*4 | G2*8""", lamp=0.3, sing=1.6)
    c.part('piano', """{.34} -*2 G3+D4*3 B3+D4*3 | -*2 G3+D4*2 {.36} C4+E4+G4*4/ | {.32} G3+D4*8/ | E3+D4*8/ | G3+E4*4/ A3+D4*4/ | G3+D4*4/ A3+E4*4/ | {.34} G3+B3+D4*8/""", lamp=0.3, spread=0.07, pedal=True, sing=2.8)
    c.part('kalimba', """-*8 | -*8 | {.42} D5 - {.46} G5 - {.50} A5 {.52} B5 - D6, | B5 - G5 - A5 G5 - E5 | E5 - G5 - A5 B5 - A5 | B5 -*2 G5 A5 -*3 | {.46} G5*8""", lamp=1.0)
    c.part('glass', """-*8 | -*8 | {.34} D5 - {.38} G5 - {.42} A5 - - D6, | B5 -*3 A5 - - E5 | E5 -*3 A5 -*2 A5 | B5 -*3 A5 -*3 | {.40} G5 -*7""", lamp=0.0)
    c.part('vibes', """-*8 | -*8 | {.34} G4 B4 - D5*2 -*3 | E4 B4 - D5*2 -*3 | C5 E5 - C5 D5*2 -*2 | G4 - D5*2 D4 - A4*2 | {.32} G4+D5*8""", bus='the low notes', lamp=0.2, legato=1.8)
    c.mix(rosewood=-3, bass=-13, piano=-10, kalimba=-3.5, glass=-4, the_low_notes=-8.5)
    return c.meant('B4 C5', 'A5')

@mend('present', "when the lid comes up there's less sparkle: two of the quick notes have gone, and the high ones are softer and have hardly anybody up there with them")
def less_sparkle(c):
    c.change('kalimba', 3, 5, out=True).change('kalimba', 4, 5, out=True).change('glass', 3, 7, out=True)
    c.change('kalimba', 3, 2, quieter=1.5).change('kalimba', 3, (4, 7), quieter=4).change('kalimba', 4, (0, 2, 4), quieter=4)
    c.change('glass', 3, 2, quieter=3).change('glass', 3, 4, quieter=5).change('glass', 4, (0, 4), quieter=5)


@tune('present-2')
def box_in_a_box():
    """A box. Inside it there's a smaller box. Inside that there's a smaller one, and you can guess the rest. It's the same tune each time, higher and shorter, and the smallest one's a music box. And inside the last one there's a note."""
    c = Chart('present-2', 84, bar=6, glass='C D E G A', room='wide', phrases=(1, 4, 6, 7.5), sway=0.04, loose=8, about='The same little tune three times, each one smaller than the last, like boxes in a box, and in the last one there is one note.',
              chords='C6 | Am7 | D9sus | G6 | D9sus:3 G9sus:3 | C6 | G9sus | C69', pauses={(4, 0): 0.05, (6, 0): 0.05, (8, 0): 0.10, (9, 0): 1.4}, stretch=[(1, 1.0), (6.9, 1.0), (7.5, 1.10), (8, 1.0)])
    c.part('guitar', """{.54} C4*2 E4*2 G4*2 | A4*3 G4 E4*2 | D4*6 | -*6 | -*6 | -*6 | -*6 | -*6""", sing=1.9)
    c.part('vibes', """-*6 | -*6 | -*6 | {.46} G4*1.5 B4*1.5 D5*1.5 E5*1.5 | D5*1 B4*1 A4*4 | -*6 | -*6 | {.36} C5+E5*6""", legato=1.2)
    c.part('glass', """-*6 | -*6 | -*6 | -*6 | -*6 | {.40} C5 E5 G5 {.38} A5 G5 E5 | {.34} D5*3 -*3 | {.40} C5*6""")
    c.part('comb', """-*6 | -*6 | -*6 | -*6 | -*6 | {.40} C5 E5 G5 {.38} A5 G5 E5 | {.34} D5*3 -*3 | -*6""", tick=0.10, lamp=0.0)
    c.part('piano', """{.44} C3 G3 C4 E4 C4 G3 | A2 E3 A3 C4 A3 E3 | D3 A3 C4 E4 G4 E4 | {.40} G3 D4*2 B3 D4*2 | D3 A3 C4 G3 D4 F4 | {.34} C4+G4*6/ | {.32} G3+F4*3/ {.30} B3+D4*3 | {.37} C3+G3+E4+A4*6/""", lamp=0.3, pedal=True, sing=2.0, spread=0.06)
    c.part('bass', """{.52} C2*6 | A1*6 | D2*6 | {.42} G2*6 | D2*3 G2*3 | -*6 | -*6 | {.5} C2*6""", lamp=0.2, sing=1.6)
    c.mix(guitar=-3, vibes=-5, glass=-6, comb=-13, piano=-7, bass=-15)
    return c.meant('E5', 'B4')

@mend('present-2', "the smallest box is softer at the top. And what's in the last one is one note now, the way the story goes, where there was a big sweet chord")
def one_note_inside(c):
    for who in ('glass', 'comb'): c.change(who, 6, (1, 5), quieter=2).change(who, 6, (2, 3, 4), quieter=5)
    c.change('piano', 8, 0, 'G3 E4 A4', out=True).change('vibes', 8, 0, 'E5', out=True).change('glass', 8, quieter=3)
