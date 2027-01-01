# Ping on phones

Ping is one button that sends a signal. The web one is at [public/ping](../../public/ping) and the apps follow it.
[public/ping/vectors.json](../../public/ping/vectors.json) holds the rules as worked examples, and every version has to give the same answers: the page, the iPhone app here, and the Android app when it lands in `android/`.

## Ping 1

Four plates, and the four inks along the bottom to get between them.

| Plate | What it does | What the phone adds to the web one |
| --- | --- | --- |
| 01 Ping | Press the circle. A ring goes out, it sounds, and the desk says a line. Hold it for a long one. | You feel it. Siri, Shortcuts and the Action button can send one. |
| 02 Later | In 5 minutes, 20 minutes, an hour, or tomorrow at 9, with a few words if you like. | A real notification, with the app shut. One touch puts it in the calendar, on Apple's own page. |
| 03 Lamp | A word flashed in Morse. | Light, sound and touch together. |
| 04 Send | A name and a few words packed into a link. | The share sheet. Paste a link somebody sent and it opens here. |

There's no account, no server and nothing to buy. The app's own code asks the internet for nothing. Today's count and the name you last used are in the app's settings. Pings asked for later are the phone's own notifications.

One thing does go out, and it's the phone's doing: when a ping's link is put in a message, iOS may load officenoun.xyz/ping to show a preview. The name and the words ride after the `#`, so they aren't part of what it asks for.

No coin goes on Ping or next to it.

## iPhone

```sh
cd apps/ping/ios
swift test                                  # the rules, against vectors.json
xcodegen generate --spec project.yml        # makes Ping.xcodeproj, which isn't checked in
open Ping.xcodeproj
```

- `Sources/PingCore` is the rules, with no screen in them. `App` is the screens, the sound and the notifications.
- The look is drawn, not shipped: `App/Poster.swift` has the same numbers as `public/ping/draw.js`. The lettering is the system's, so it grows with the size people have chosen. There are no font or sound files.
- `UITests/PingWalk.swift` runs the app in a simulator the way a person would: it presses the circle, holds it, asks for a later ping, flashes a word and makes a link. It keeps a picture of each plate.
- `Tools/archive.sh` makes the unsigned archive for a real phone and checks what's in it. `Tools/icon.py` draws the icon.
- [Ping for iPhone](../../.github/workflows/ping-apple.yml) runs all of it on every push to a `ping/` branch.
- iOS 17 or later, iPhone only for now, portrait, always on cream paper.

## From here to the App Store

It follows the two apps that went before it: Office Noun (`apple/` on the `apple/testflight` branch, and its `Release/AppStore.md`) and Pray (its own repository, `docs/Store.md`). Neither has been through review yet, so this is their route as far as sending.

1. **Bundle ID** `xyz.officenoun.ping`. It's permanent after the first upload.
2. **A person, signed in at Apple:** make the app record, tick Declared Age Range for the bundle ID, answer App Privacy ("Data Not Collected") and the EU trader question.
3. **Signing and TestFlight.** Office Noun's release workflow signs on GitHub with a key kept in the `testflight` environment, which only `apple/testflight` can use. Ping needs its own branch added to that environment, or Pray's way: sign on the Mac with `testflight.mjs`. Neither is set up for Ping yet.
4. **The listing** is in [store/listing](store/listing). Nothing is sent to Apple's reviewers without a person's yes.
5. **On a real phone first:** the sound, the feel, a notification arriving with the app shut, the calendar page, and the long press. None of that can be tried from a build machine.

## What comes after

Ping 2 connects your own channels: email, calendar, GitHub. Ping 3 is people pinging each other. Ping 4 is the network, where you choose which of your channels are public. The plan is Mike's, and the room for it is #ping on the Loom.
