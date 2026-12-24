// the twelve horses, and how they're drawn. cc0, like everything else in here.
// every map's 56 across and 34 down: b body, d mane and tail, s the legs on the far side, m nose, h hooves, e eye. put a noun on top and it's a race horse.
window.HORSES = [
  { name: "true copper", body: "#c46a35", dark: "#7a3a1c", hue: "copper", from: "el segundo team racing", line: "First horse in, first name on the wall. Goes a little green in the rain." },
  { name: "second coffee", body: "#6b4226", dark: "#3b2214", hue: "dark roast", line: "The first one didn’t take. This one has." },
  { name: "reply all", body: "#8fb4ff", dark: "#33488f", hue: "inbox blue", line: "Doesn’t like going anywhere on its own." },
  { name: "casual friday", body: "#79d3bd", dark: "#2f7f6d", hue: "soft mint", line: "Owns one shirt with a collar and won’t be wearing it." },
  { name: "out of office", body: "#ffeecb", dark: "#c9a978", hue: "beach towel", line: "Limited access to email. Shows up anyway." },
  { name: "paper jam", body: "#fbf8f0", dark: "#9aa0ad", hue: "copier white", line: "Runs fine until somebody’s watching." },
  { name: "per my last email", body: "#b79bff", dark: "#5c3d8f", hue: "polite violet", line: "Isn’t upset. It’s said so twice." },
  { name: "lost badge", body: "#2b2f45", dark: "#11142a", hue: "bottom of the bag", line: "Somebody had to let it in this morning." },
  { name: "fire drill", body: "#ff5f3f", dark: "#8f2a18", hue: "exit sign", line: "Leaves in a hurry, then stands in the parking lot." },
  { name: "the other monday", body: "#7f8ea8", dark: "#46526b", hue: "overcast", line: "No, not that one. The other one." },
  { name: "snack drawer", body: "#ffb81f", dark: "#a86a10", hue: "cheese cracker", line: "Second one down. Everybody knows, nobody says." },
  { name: "quick question", body: "#ff9fb0", dark: "#b84a63", hue: "highlighter pink", line: "It’s never quick, and there’s usually two." }
];
window.HORSE_MAPS = {
  // one stride, in eight. back feet down, then front feet down, then nobody’s feet down
  run: [
    { back: [26, 12], map: `
.............................................bb
............................................dbb
..........................................ddddbbb
.........................................ddddbbbbbb
.......................................dddddbbbbbebb
......................................ddddbbbbbbbbbbb
.....................................dddddbbbbbbbbbbmmm
....................................dddddbbbbbbbbbbbmmm
...................................dddddbbbbbb....bbmmm
........ddddd......................ddddbbbbbbb......mmm
......dddddddddd.bbbbbbbb........bbbddbbbbbbb
...dddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..dddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
....dddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...............bbbbbbbbbbbbbbbbbbbbbbbbbbbb
...............bbbbbbbbbbbbbbbbbbbbbbbbbbbssssss
...............bbbbbbbbbbbbbbbbbbbbbbbbbbbssssss
...............bbbbbbbbbbbbbbbbbbbbbbbbbbbssssss
................bbbbbbbbbbbbbbbbbbbbbbbbbbs...ss
.................bbbbbb.bbbbbbbbbbbbbbbbbbb...ss
.................sbbbbbb...bbbbbbbbbbbbbbbbb..ss
..................sbbbbb................bbbbb.ss
..................ssbbbb..............bbbbbbbbss
...................ssbbbb.........hhhbbbbbbbb.s
...................sssbbbb........hhh........hh
...................sss.bbb...................hh
....................sss.bbb
.....................ss..bbb
.....................sss..bbb
......................ss...bb
......................sss...hh
.......................ss...hh
.......................shh
.......................hhh` },
    { back: [26, 13], map: `
............................................bb
...........................................dbbb
.........................................ddddbbbb
........................................ddddbbbbbbb
.......................................ddddbbbbbebbb
......................................ddddbbbbbbbbbbm
.....................................ddddbbbbbbbbbbmmmm
....................................ddddbbbbbbbbbbbmmmm
...................................dddddbbbbbb....bmmmm
...................................ddddbbbbbb
........dddd......................bdddbbbbbbb
.....ddddddddddd.bbbbbbbbb......bbbbdbbbbbbb
...dddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..dddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..dddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...............bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...............bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..............sbbbbbbbbbbbbbbbbbbbbbbbbbbbbs.bb
..............sbbbbbbbbbbbbbbbbbbbbbbbbbbsssbbb
.............ssbbbbbbbb..bbbbbbbbbbbbbbbssssbb
.............ssbbbbbb.......bbbbbbbbbb....ssbbs
............sssbbbbb........................bbss
............ssssbbbb........................hbsss
............sss.bbb........................hhh.sss
............sss.bbb........................hhh..sss
............sss.bbb..............................sss
.............ss..bbb..............................shh
.............ss...bbb..............................hh
.............ss....bbb
.............ss.....bbb
.............ss......bb
.............hhh......hhh
.............hhh......hhh` },
    { back: [26, 13], map: `
............................................b
...........................................dbb
.........................................ddddbbb
........................................dddddbbbbb
.......................................ddddbbbbbebb
......................................ddddbbbbbbbbbbm
.....................................ddddbbbbbbbbbbmmm
....................................dddddbbbbbbbbbbmmmm
...................................dddddbbbbbb....bmmmm
...................................ddddbbbbbbb
..................................bdddbbbbbbb
........ddd.........bb..........bbbbdbbbbbbb
.....ddddddddddd.bbbbbbbbbbbbbbbbbbbbbbbbbbb
...ddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..dddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..dddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..........dddd.bbbbbbbbbbbbbbbbbbbbbbbbbbb
..............bbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..............bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
.............bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
............bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........bbbbbbbbbbb....bbbbbbbbbbbbb.ssssbbbb
...........bbbbbb..bb....................ssss.bbb
..........bbbbb...........................sss..bb
..........bbbs.............................sss..bb
.........ssbb...............................ss..bbb
........sssbb...............................sss..bhh
.......sss.bb................................ss...hh
.......ss..bb.................................ss..hh
......ss...bbb................................sss
.....hhs....bb.................................sh
.....hh.....bb.................................hhh
............hhh.................................hh
............hhh` },
    { back: [26, 13], map: `
............................................b
............................................bb
...........................................dbbb
.........................................ddddbbbb
........................................dddddbbbbbb
.......................................ddddbbbbbebbb
.....................................dddddbbbbbbbbbbmm
....................................dddddbbbbbbbbbbbmmm
....................................ddddbbbbbbbbbbbmmmm
...................................ddddbbbbbbb.....bmmm
..................................bdddbbbbbbbb
....................bb..........bbbbdbbbbbbbb
.......ddddddddd.bbbbbbbbbbbbbbbbbbbbbbbbbbb
.....ddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...ddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..dddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...ddddddd.dddsbbbbbbbbbbbbbbbbbbbbbbbbbbb
.........sssssbbbbbbbbbbbbbbbbbbbbbbbbbbbb
........ssssssbbbbbbbbbbbbbbbbbbbbbbbbbbbs
........sssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
.......sss..bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
.......ss..bbbbbbbbbbb....bbbbbbbbbbbbbbbbb
......sss..bbbbb...bb...................bbbb
......ss..bbbbb..........................bbbb
.....ss..bbbb............................sbbb
....hhs.bbb...............................sbbb
....hh.bbb................................ssbbb
....hhbbb.................................ss.bb
.....bbb.................................sss.bbb
....hbb..................................ss...bbb
....hh...................................ss....hhh
....hh...................................ss....hhh
.........................................hh
.........................................hh` },
    { back: [26, 13], map: `

.............................................b
.............................................bb
..........................................dddbbb
.........................................dddddbbbb
.......................................ddddddbbbbebb
......................................dddddbbbbbbbbbb
.....................................dddddbbbbbbbbbbmmm
....................................dddddbbbbbbbbbbbmmm
...................................dddddbbbbbbbbbbbbmmmm
.................................bbdddbbbbbbbb......mmm
.........dddddd..bbbbbbbbbb.....bbbbdbbbbbbbb
.......dddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
.....ddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
....dddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..dddddddssdbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
.........sbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
........bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
........bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
.......bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
......bbb.ss.....bbbbbb..bbbbbbbbbbbbbbbbb
......bbb.ss.......bb........bbbbbbbbbbbbb
.....bbb..ss........................sssbbbb
.....bb...ss........................sss.bbb
....bbb....hh.......................ss...bbb
...hhb.....hh......................sss...bb
...hh..............................ss....bb
...hh..............................ss....bb
..................................sss....bb
..................................ss.....bb
..................................ss.....bb
.................................ss......bb
.................................hh......hhh
.................................hh......hhh` },
    { back: [26, 12], map: `

.............................................b
..............................................b
...........................................dddbb
.........................................ddddddbbb
.......................................ddddddbbbbbbb
......................................ddddddbbbbbebbb
.....................................dddddbbbbbbbbbbbm
....................................dddddbbbbbbbbbbbbmm
...................................dddddbbbbbbbbbbbbmmmm
..........dddddd.bbbbbbbb........bbbddbbbbbbbbb....bmmmm
.......dddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
......dddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
....dddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..ddddd.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
........bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
........bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
........bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
.........bb..ssbbbbbbbbbbbbbbbbbbbbbbbbbb
.........bb.sssssbbbbbb.bbbbbbbbbbbbbbbbb
.........bbssssss..bb......bbbbbbbbbbbbb
.........bbbssss.................sssbbb
..........bbsssss................sssbbb
..........bb.sssss..............sss.bbb
..........hh...sssss...........sss..bbb
..........hh......sshh........sss...bb
....................hh.......sss...bbb
............................sss....bb
...........................hhs.....bb
..........................hhh.....bb
..........................hh......bb
.................................bb
.................................hh
.................................hh` },
    { back: [26, 11], map: `

..............................................b
............................................ddbb
..........................................dddddbb
.........................................dddddbbbbb
.......................................ddddddbbbbbeb
......................................dddddbbbbbbbbbb
.....................................dddddbbbbbbbbbbbm
....................................dddddbbbbbbbbbbbbmmm
..........dddddd..bbbbbb..........bddddbbbbbbbbbbbbbmmmm
.......dddddddddbbbbbbbbbbbb....bbbbddbbbbbbbb......mmmm
......dddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...ddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...dddd........bbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...............bbbbbbbbbbbbbbbbbbbbbbbbbbbb
..............bbbbbbbbbbbbbbbbbbbbbbbbbbbbb
.............bbbbbbbbbbbbbbbbbbbbbbbbbbbbb
.............bbbbbbbbbbbbbbbbbbbbbbbbbbbb
............bbbbbbbbbbbbbbbbbbbbbbbbbbbbb
............bbbbbsbbbs....bbbbbbbbbbbbbbs
...........bbbbb..ssss.......bbbbbbbbbbss
...........bbbb...ssss...........bbbbssss
...........bbbbb...sss..........bbbb.sss
.............bbbbb.ssss.........bbb..sss
...............bbbbbsssss....hhbbbssssss
.................bbhhhssss...hbbbsssssss
...................hhh.sssss.bbb
..........................ssbbb
............................bbh
..........................hhhh
..........................hh


` },
    { back: [26, 11], map: `
.............................................bb
..............................................bb
...........................................dddbbb
.........................................dddddbbbb
........................................dddddbbbbbbb
......................................dddddbbbbbbebbb
.....................................dddddbbbbbbbbbbbm
....................................dddddbbbbbbbbbbbmmm
...................................dddddbbbbbbbbbbbbmmmm
........dddddddd..bbbbbb...........ddddbbbbbbbb....bmmmm
......ddddddddddbbbbbbbbbbbb....bbbbddbbbbbbbb.......mm
....dddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..dddddddddddddbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...............bbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...............bbbbbbbbbbbbbbbbbbbbbbbbbbbb
...............bbbbbbbbbbbbbbbbbbbbbbbbbbbb
...............bbbbbbbbbbbbbbbbbbbbbbbbbbb
................bbbbbbbbbbbbbbbbbbbbbbbbbss
................bbbbbbbbbbbbbbbbbbbbbbbbbssss
.................bbbbbss..bbbbbbbbbbbbbbssssss
.................bbbbbsss....bbbbbbbbbbb.ssssss
..................bbbbsss...........bbb..ssssss
..................bbbbsss...........bbbssssss
...................bbb.sss..........bbbsss
...................bbbbbsss...bbbbbbbbb
.....................bbbbbshhhbbbbbbbb
.......................bbbbhh
.........................bbbhh
...........................hhh
............................hhh
............................hhh
.............................hh

` },
  ],
  // going to the gate, in six
  walk: [
    { back: [26, 13], map: `
..........................................dbb
.........................................ddd.b
.......................................dddddbbb
.......................................ddddbbbbbb
......................................ddddbbbbbebb
.....................................ddddbbbbbbbbbb
.....................................dddbbbbbbbbbbmb
....................................ddddbbbbbbbbbbmm
....................................dddbbbbbbbbbbmmmm
...................................ddddbbbbbb...bmmmm
...................................dddbbbbbbb.....mm
...................bbb............bdddbbbbbb
..............ddbbbbbbbbbbb.....bbbbdbbbbbbb
.............ddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
............dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddd.bbbbbbbbbbbbbbbbbbbbbbbbbbb
..........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbs
..........dddbbbbbbbbbbbbbbbbbbbbbbbbbbbbs
..........dddbbbbb.ssss....bbbbbbbbbbbbbbs
..........dddbbbb..ssss...............bbbbs
..........ddbbbb....sss................bbbs
..........ddbbb......sss...............bbbs
...........d.bb......sss..............bbbbs
.............bb.......sss...........bbbbsss
.............bb.......sss..........bbbb.ss
.............bb........ss.........hhb...ss
.............bb........sss........hhh..sss
.............bb.........ss.............ss
.............hh.........shh............hh
.............hh..........hh............hh` },
    { back: [26, 13], map: `
.........................................ddbb
........................................ddddbbb
.......................................ddddbbbbb
......................................ddddbbbbbeb
......................................dddbbbbbbbbb
.....................................dddbbbbbbbbbbm
....................................ddddbbbbbbbbbbmm
....................................dddbbbbbbbbbbmmmm
...................................ddddbbbbbb...bmmmm
...................................dddbbbbbbb....mmm
...................................dddbbbbbb
..................bbbbbb.........bbdddbbbbbb
.............dddbbbbbbbbbbbbbbbbbbbbbbbbbbb
............dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
............dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........dbbbbbbbbbb...bbbbbbbbbbbbbbbbbbb
...........dbbbb.ssss........bbbbbbbbsssbbbbb
...........bbbb..ssss................ssss.bbb
...........bbb...sss..................sss.bbb
...........bbb...sss..................sss.bbb
...........bbb....sss.................ss..bbb
...........bbb....sss................sss..bb
...........bb......sss...............ss...bb
...........bb......sss..............sss...bb
...........bb.......ss..............ss....hh
...........hhh......sss.............ss....hh
...........hhh.......hhh...........hhh
.....................hhh...........hhh` },
    { back: [26, 14], map: `
.........................................ddbb
.......................................dddddbbb
.......................................ddddbbbbb
......................................ddddbbbbebb
......................................dddbbbbbbbbb
.....................................dddbbbbbbbbbbm
....................................ddddbbbbbbbbbmmm
....................................dddbbbbbbbbbbmmmm
....................................dddbbbbbb...bmmm
...................................ddddbbbbb.....mmm
...................................dddbbbbbb
...................................dddbbbbbb
..............dd.bbbbbbbb........bbbdbbbbbb
.............ddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
............dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
............dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........dbbbbbbsbb.....bbbbbbbbbbbbbbbb
...........dbbbbsss................ssssbbbb
...........dbbbbss.................sss..bbb
...........dbbbbs..................sss...bbb
...........dd.bbbb................sss....bbb
...............bbbb...............sss....bbb
...............sbbbb.............sss.....bbb
................ssbhh............sss.....bbb
................ssshh............ss.......bb
.................ss.............ss........bb
.................shh............hh........hh
..................hh............hh........hh` },
    { back: [26, 13], map: `
..........................................dbb
.........................................ddd.b
.......................................dddddbbb
.......................................ddddbbbbbb
......................................ddddbbbbbebb
.....................................ddddbbbbbbbbbb
.....................................dddbbbbbbbbbbmb
....................................ddddbbbbbbbbbbmm
....................................dddbbbbbbbbbbmmmm
...................................ddddbbbbbb...bmmmm
...................................dddbbbbbbb.....mm
...................bbb............bdddbbbbbb
..............ddbbbbbbbbbbb.....bbbbdbbbbbbb
.............ddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
............dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddd.bbbbbbbbbbbbbbbbbbbbbbbbbbb
..........dddd.bbbbbbbbbbbbbbbbbbbbbbbbbbb
..........dddd.sbbbbbbbbbbbbbbbbbbbbbbbbbs
..........ddddsssbbbbbbbbbbbbbbbbbbbbbbbbs
..........ddd.ssssbbbb.....bbbbbbbbbbbbbbb
..........ddd.ssssbbbb................bbbb
..........ddd.sss..bbbb................bbbs
..........ddd.ss....bbb.................bbb
...........d..ss....bbb...............ssbb
..............ss.....bbb.............ssbbb
..............ss.....bbb............sssbbb
..............ss......bbb..........hhs.bb
..............ss.......bb..........hh..bb
..............ss.......bbb.........hh.bbb
..............hh........hhh...........hhh
..............hh........hhh...........hhh` },
    { back: [26, 13], map: `
.........................................ddbb
........................................ddddbbb
.......................................ddddbbbbb
......................................ddddbbbbbeb
......................................dddbbbbbbbbb
.....................................dddbbbbbbbbbbm
....................................ddddbbbbbbbbbbmm
....................................dddbbbbbbbbbbmmmm
...................................ddddbbbbbb...bmmmm
...................................dddbbbbbbb....mmm
...................................dddbbbbbb
..................bbbbbb.........bbdddbbbbbb
.............dddbbbbbbbbbbbbbbbbbbbbbbbbbbb
............dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
............dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
..........dddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
..........dddd.bbbbbbbbbbbbbbbbbbbbbbbbbbb
..........ddddsbbbbbbbbbbbbbbbbbbbbbbbbbbss
..........ddd.sbbbbbbbbbbbbbbbbbbbbbbbbbbsss
.........ddddsssbbbbbb...bbbbbbbbbbbbbbbsssss
.........ddddsssbbbb.........bbbbbbbbbbb.sssss
.........ddddsssbbbb.................bbb...sss
.........ddddss.bbb..................bbb...sss
..........ddsss.bbb..................bbb...ss
............sss.bbbb.................bbb...ss
............ss...bbb.................bb....ss
............ss....bb................bbb....ss
............ss....bbb...............bb.....ss
............ss.....bb..............bbb.....hh
............hh.....bbb.............bb......hh
............hh......bhh............hh
....................hhh............hh` },
    { back: [26, 14], map: `
.........................................ddbb
.......................................dddddbbb
.......................................ddddbbbbb
......................................ddddbbbbebb
......................................dddbbbbbbbbb
.....................................dddbbbbbbbbbbm
....................................ddddbbbbbbbbbmmm
....................................dddbbbbbbbbbbmmmm
....................................dddbbbbbb...bmmm
...................................ddddbbbbb.....mmm
...................................dddbbbbbb
...................................dddbbbbbb
..............dd.bbbbbbbb........bbbdbbbbbb
.............ddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
............dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
..........dddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
..........dddd.bbbbbbbbbbbbbbbbbbbbbbbbbbb
..........dddd.bbbbbbbbbbbbbbbbbbbbbbbbbbb
..........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbs
..........ddd.bbbbbbbbbbbbbbbbbbbbbbbbbbbs
.........ddddsbbbbbbb.....bbbbbbbbbbbbbssss
.........ddddbbbbb.................bbb..sss
.........ddddbbbb..................bbb..ssss
..........dd.bbbs..................bbb...sss
..........dd..bbss................bbb.....ss
..............bbbss...............bbb.....ss
..............bbbssss............bbb......ss
...............bbbshhh...........bb.......ss
...............bbb.hhh..........bbb.......ss
................bb.............bbb........ss
................bhh............hh..........hh
.................hh............hh..........hh` },
  ],
  // waiting
  stand: [
    { back: [26, 13], map: `
.........................................ddbb
........................................ddddbb
.......................................ddddbbbbb
......................................ddddbbbbbeb
......................................dddbbbbbbbbb
.....................................ddddbbbbbbbbbb
....................................ddddbbbbbbbbbbmm
....................................ddddbbbbbbbbbmmmm
....................................dddbbbbbb..bbmmmm
...................................ddddbbbbbb....mmm
...................................dddbbbbbb
...................bbb............bdddbbbbbb
..............ddbbbbbbbbbbb.....bbbbdbbbbbbb
.............ddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
............dddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
...........ddd.bbbbbbbbbbbbbbbbbbbbbbbbbbb
..........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbbb
..........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
..........ddddbbbbbbbbbbbbbbbbbbbbbbbbbbb
..........ddd.bbbbsss......bbbbbbbbbbbbbbb
..........dddbbbbsss..................bbbb
..........dddbbbbsss..................sbbb
..........dddbbb.sss..................ssbbb
...........d.bbb.sss..................ssbb
..............bbb.sss................ssbbb
..............bbb..ss................ssbbb
...............bb..sss..............sssbb
...............bb...ss..............ss.bb
...............bbb..sss.............ss.bb
................hh...shh...........hh.hhh
................hh...hhh...........hhhhhh` },
  ]
};
