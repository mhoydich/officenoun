# Ping: the look, and the parts

One page for anybody building a Ping, on the web, a phone, or anywhere else.

The web page is the reference. Its look is in `public/ping/ping.css` and `public/ping/draw.js`. The iPhone app follows it in `apps/ping/ios/App/Look.swift` and `Poster.swift`, and the Android app in `Look.kt` and `Poster.kt` under `apps/ping/android/app`. If this page and the code disagree, the code is right and this page needs fixing.

## The idea

A signal, printed in two inks.

Cream paper with a little grain. Pink halftone dots for what travels. A teal line screen for what you press. Black for type. Cyan is a second voice, used a little.

It should look like a cheap print that came back slightly out of register, and it should feel like one button.

## Inks

| Ink | Value | What it's for |
| --- | --- | --- |
| Paper | `#f1e9d8` | The ground, always |
| Card | `#fbf6ea` | Boxes you type in, tickets, receipts |
| Black | `#25242a` | Type, rules, the filled button |
| Pink | `#e8246f` | The rings, the count, the mark sounding now |
| Teal | `#1f7a78` | The circle you press, the lamp, "on" |
| Cyan | `#1596d6` | A short bar, a focus ring, one outline |
| Soft | `#5b5548` | Quiet reading text, small labels |
| Rule | `#cfc5ae` | Hairlines, marks still waiting |

How they're used:

- The ground is always the paper. Never pure white, and no dark mode that loses the paper. The iPhone app is fixed to the light appearance for this reason, and the Android app has no dark theme.
- Shapes are filled with halftone dots or parallel lines, not flat colour. Dots for what travels, lines for what you press. Flat colour is kept for type and the four small chips.
- Where two inks cross they darken, the way overprinted ink does (`multiply`). Every second layer sits a point or two out of register.
- Nothing glows. No gradient washes, no shadows, no rounded cards. Boxes have square corners and a 2 point black rule.

Measured against the paper:

| Ink on paper | Contrast | So |
| --- | --- | --- |
| Black | 12.7 to 1 | Any text |
| Soft | 6.1 to 1 | Any text |
| Teal | 4.2 to 1 | Large type and numerals only |
| Pink | 3.5 to 1 | Large type and numerals only |
| Cyan | 2.7 to 1 | Never type. Put black on a cyan block instead (4.7 to 1) |

## The poster

The first screen is a poster, drawn from these numbers on a sheet 1080 wide and 1350 tall:

- Centre at 540, 640. The circle you press has a radius of 150.
- Three rings of dots, from 214 to 268, 330 to 384 and 446 to 500, each fainter than the last (1, 0.8, 0.6).
- Dots sit on a grid 15 apart, tilted 0.26 radians.
- The line screen in the middle is turned 0.6 radians the other way, one line every 11.
- A press sends one ring of dots outward, the lines thicken for a third of a second, and the count in the corner goes up by one. The Noun at the foot is inked until the ring has gone. That is the whole animation.

The word PING and the count are drawn as bent lines, not typeset, so they look the same everywhere.

## The Noun at the desk

Somebody's at the desk. It's the Office Noun for the day, the same one officenoun.xyz has on its front page, and it changes at midnight in Los Angeles. Day one was 24 August 2026.

- **Whole, always.** Head, noggles and body together. Never a face, and never a pair of noggles alone.
- **Where.** At the foot of the sheet, under the cyan bar. The 32 by 32 grid starts at 81, 1234, and a square is 3 units. The desk's line starts beside it, at 184 instead of 96.
- **Pale at rest.** Four tones of the paper, light to dark: `#e9dfca`, `#ddd3bd`, `#cfc5ae`, `#b9ae96`. The noggles' frame is a tint of the pink, `#efbcc4`. A light lens is `#fbf6ea` and a dark one `#b9ae96`.
- **Inked while a ping is out.** The same four tones in black: `#e2d8c3`, `#b5ab95`, `#5b5548`, `#25242a`. The frame is the rings' pink, `#e8246f`. A light lens stays `#fbf6ea` and a dark one is `#25242a`.
- **Back to pale** over 480 ms once the ring has gone. With motion reduced it doesn't fade: it's inked for about a second, then pale.
- **Never its own colours.** Those stay on the front page. Here a red tie and a blue one are both a tone of black, and only the noggles get a colour.
- **It's pixel art.** On a phone every edge goes on a whole pixel. Nothing is smoothed.
- **A screen reader is told who it is**: "Today's Office Noun: calendar head, smoke noggles, red tie".
- **In print** (a placard, a poster, a post) there's no ping to wait for, so it's inked. One to a sheet, at the foot, beside the line.

The rules are in `public/ping/noun.js`: which day it is, and the day's Noun as 32 rows of letters (`0` to `3` for the tones, `g`, `w` and `k` for the noggles' frame and the two halves of a lens). The phones can't read the site's trait file, so `scripts/ping-nouns.mjs` writes the parts out as `NounParts.kt` and `NounParts.swift`. `vectors.json` has the office's day for 17 instants and the Noun for 19 days, and every Ping has to give the same answers.

The first ten office days were drawn by hand and have no grid, so there's no Noun at the foot for them and the line starts at the margin.

## Lettering

- **Reading text** is Jost 500 and 700 on the web, served from `/lights/`, and the system's own face in the apps, so it grows with the size people have chosen. Never smaller than 15.
- **Labels** are small, wide, letterspaced capitals, like a plate number in the corner of a print. In the apps that's the system face at its expanded width.
- **Numerals** are very large and tight, one per plate: a count, a time, a plate number. In the apps that's the system face at its compressed width.
- Fonts are never fetched from somebody else's server.

On the design boards, Bebas Neue stands in for "compressed" and Michroma for "expanded". They are stand-ins. Nothing ships with them.

## The ten parts

1. **The button.** One circle. The whole ring is the target and it is never smaller than 44 points. Press for a ping, hold half a second for a long one.
2. **The count.** Today's count, top right, and one line from the desk under the poster. Both start again each morning. No streaks and no scores.
3. **The four inks.** Navigation is the printer's colour bar: four squares for four plates (Ping, Later, Lamp, Send), with a black rule under the one you're on. Swiping works too.
4. **The ticket.** A ping asked for later: the time, huge, and a few words. It can be put in the calendar or taken off. The phone keeps it.
5. **The tape.** Morse as punched tape. Marks already sent are black, the one sounding now is pink, the rest wait in the rule colour.
6. **The channel switch.** One row for each way a ping can arrive. On is printed in lines, off is bare paper. Public is a word on the row, not a colour. (From Ping 2.)
7. **The receipt.** What arrives from somebody else. It always says a name is only a name, and it never plays by itself.
8. **Away from the app.** A countdown on the Lock Screen, today's count on the Home Screen, and one round button for Control Center, the Action button and the wrist. (After the first build.)
9. **One press.** Anything the app does is one press from the first screen.
10. **Three senses.** Every state has a light, a sound and a feel, and each works alone.

## Sound and touch

Sounds are plain sine tones made on the spot. No recordings.

| Sound | Made of |
| --- | --- |
| A ping | 880 Hz for 0.34 s, with 1320 Hz over it for 0.2 s |
| A long one | 660 Hz for 0.3 s, then 880 Hz for 0.6 s with 1320 Hz over it |
| A lamp mark | 700 Hz for the length of the mark |

The lamp's unit is 240 ms, so its fastest flash is about twice a second. The tests fail if it ever reaches three.

On iPhone a ping is a medium tap, a long one is the "success" pattern, and lamp marks are light for a dot and heavy for a dash. Sound follows the silent switch.

On Android a ping is one short buzz, a long one is two, and lamp marks are short and light for a dot, longer and firmer for a dash. Sound plays at the media volume, which is what the volume keys change while Ping is open, because that's where people on Android expect an app's own sounds to be.

## Voice

The desk answers in lower case, deadpan, with a full stop: "received." "that's one." "logged. nobody panic." The full list is in `public/ping/vectors.json` and every build uses the same lines.

Plain and friendly everywhere else. No exclamation marks, no hype.

## What every build holds to

- Targets are at least 44 points, or 48dp on Android.
- Everything still works at the largest text size, and reads aloud in a sensible order.
- Reduce Motion stills the rings, and so does Remove animations on Android. The count and the desk's line still change.
- Nothing flashes faster than twice a second. The lamp lights only the circle unless somebody asks for the whole screen.
- No sign-in, no ads, no trackers and nothing to buy in the first build.
- No coin goes on Ping or next to it.
