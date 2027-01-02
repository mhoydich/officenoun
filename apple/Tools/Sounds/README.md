# Where the sounds come from

Nothing here was recorded and nothing was downloaded. Every sound in the apps is worked out from numbers: something's hit, rubbed or blown, and all of it's heard in one small building at night. There are no sounds in this folder, only what makes them.

- `put.sh` makes them all again and puts them where the apps look for them. `put.sh house` does one folder. It needs Python 3 with numpy and scipy.
- `building.py` is the building, and `ear.py` does the measuring, so nobody has to guess how loud a thing is. Everybody uses both.
- `house` is what the apps share: the lamp, the doors, paper, the magazine going home, the time clock, feet, the owl, the coin and the air. `museum` is a tune for every kind of picture. `television` is the race, the bells and the quiz, and `band` is the jam. Each has a `make.py`, which says what everything in there is and checks it when it's made.
- `choices.json` is for changing your mind. Where there's more than one go at a sound, its word says which of them is in the apps. Change the word and run `put.sh`. Two people who hadn't heard them before picked the ones that are in now.
- The words: `lamp` is `a`, a brass switch, `h`, a short lever, or `k`, a porcelain one that you turn. `door` is `b`, `e`, `g` or `m`. `paper` is `d`, or `g`, which is hardly there, and `fold` is one of those, or `m`, a calmer `d`, or `h`, which is folded up in somebody's hands. `run` is `f`, hard ground, or `g`, ground that gives. A tune is `now`, or it's how it `was`.
- What you feel in your hand goes with what you hear. If you change the lamp, the paper or the fold, the phone's tests say which bumps in `Phone/Touch.swift` aren't on a knock any more, and where the knocks are now.
- The rest of the magazine's own sounds are made next door, by `Paper.swift`, `LeavesFrontSounds.swift` and `LeavesBackSounds.swift` in `Tools`. How to run each of them is written at the top of it.
- The glass (`glass-…`) and `nothing.wav`, a quarter of a second of nothing, aren't made here. They're as they always were.
