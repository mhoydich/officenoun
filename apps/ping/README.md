# Ping on phones

Ping is one button that sends a signal. The web one is at [public/ping](../../public/ping) and the apps follow it.
[public/ping/vectors.json](../../public/ping/vectors.json) holds the rules as worked examples, and every version has to give the same answers: the page, the iPhone app in `ios/` and the Android app in `android/`.

## Ping 1

Four plates, and the four inks along the bottom to get between them.

| Plate | What it does | What the phone adds to the web one |
| --- | --- | --- |
| 01 Ping | Press the circle. A ring goes out, it sounds, and the desk says a line. Hold it for a long one. | You feel it. Siri, Shortcuts and the Action button can send one on an iPhone, and a shortcut on the icon can on Android. |
| 02 Later | In 5 minutes, 20 minutes, an hour, or tomorrow at 9, with a few words if you like. | A real notification, with the app shut. One touch puts it in the calendar, on the calendar's own page. |
| 03 Lamp | A word flashed in Morse. | Light, sound and touch together. |
| 04 Send | A name and a few words packed into a link. | The share sheet. Paste a link somebody sent and it opens here. |

The day's Office Noun stands at the foot of plate 01, small and pale, and it's inked while a ping is out. It's the same Noun the front page has that day. [STYLE.md](STYLE.md) says how it's printed.

There's no account, no server and nothing to buy. The app's own code asks the internet for nothing, and the Android app has no permission to. Today's count and the name you last used are in the app's settings. Pings asked for later are the phone's own notifications.

One thing does go out, and it's the phone's doing: when a ping's link is put in a message, iOS may load officenoun.xyz/ping to show a preview, and so may whatever app the link is sent with on either phone. The name and the words ride after the `#`, so they aren't part of what it asks for.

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

## Android

```sh
cd apps/ping/android
Tools/wrapper.sh                 # makes gradlew, which isn't checked in. Android Studio doesn't need it.
./gradlew :core:test             # the rules, against vectors.json
./gradlew :app:assembleDebug     # app/build/outputs/apk/debug/app-debug.apk
Tools/emulator.sh emulator.log   # an emulated Pixel 6 on Android 14, with no window
adb install -r app/build/outputs/apk/debug/app-debug.apk
python3 Tools/walk.py pictures   # the whole walk, about half an hour. Add "quick" for the first two minutes of it.
```

- `core` is the rules in plain Kotlin, with no Android in it. `app` is the screens, the sound, the touch and the later pings, in Jetpack Compose. There's nothing in it but AndroidX, and no Material: the look is Ping's own.
- The look is drawn, not shipped: `Poster.kt` has the same numbers as `public/ping/draw.js`. Sizes are in sp, so the lettering grows with the size people have chosen. There are no font or sound files.
- It asks the phone for three things: notifications, the motor, and to be told when the phone restarts, so later pings can be set again. There's no internet permission. `Tools/check-apk.sh` reads the finished app, where a library could have added one, and fails the build if it asks for anything else.
- What it keeps is left out of Android's backups and out of phone-to-phone copies, so "kept on this phone" stays true.
- **A later ping isn't exact on Android.** Ping doesn't ask for exact alarms. Android has two permissions for them: one is meant for alarm clocks and calendars, and the other has to be switched on by the person, under Alarms & reminders, and starts switched off on Android 14 and later. So each ping gets two ordinary alarms, and whichever comes first rings it: one with the shortest window Android allows, which is ten minutes at most, and one that Android lets through while the phone is resting. Neither is ever early. Android's documentation says the first comes inside its window and the second inside an hour, and promises neither once the phone is resting or saving battery. On the emulator, a ping asked for in five minutes came 57, 226 and 227 seconds late, the last with the phone made to rest. While Ping is open it keeps time itself and rings on the second. Asking for exact alarms would close the gap, and that's a decision for Mike, because it changes what the app asks of people and of Google. The rules are Android's own, in [Schedule alarms](https://developer.android.com/training/scheduling/alarms) and [exact alarms are denied by default](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms).
- `Tools/walk.py` runs the app on an emulator the way a person would, over adb, and reads the screen the way TalkBack does. It presses and holds, asks for a later ping, flashes a word, makes a link and opens one. Then it shuts the app and waits for the later ping to arrive, once with the screen off and once with the phone made to rest. Last, it restarts the phone and looks for the waiting ping's alarms. It keeps a picture of each step, and prints what a screen reader is given on each plate.
- `gradlew` and its jar aren't checked in, so there's no binary here to take on trust. `Tools/wrapper.sh` makes them, and the Gradle that builds is the one pinned in `gradle/wrapper/gradle-wrapper.properties`.
- [Ping for Android](../../.github/workflows/ping-android.yml) runs all of it on every push to a `ping/` branch. It also makes the build that would ship, which has everything it doesn't use taken out, and opens and presses that one on an emulator too. It's signed there with a key that's thrown away, and nothing in the workflow can sign for a store.
- Android 8 or later. Portrait on phones, always on cream paper.

## From here to Google Play

Nothing here has been started. It's the list as far as it's known, for whoever holds the account.

1. **Package name** `xyz.officenoun.ping`. It's permanent after the first upload.
2. **A person, signed in at Google:** a Play Console account, the app record, the Data safety form (nothing collected, nothing shared), the content rating and the target audience.
3. **Signing.** The workflow builds a debug app only. A release needs an upload key that a person makes and keeps, and it never goes in this repository.
4. **The listing.** [store/listing](store/listing) is written for Apple. Google wants a short description, a full one, a feature graphic and phone pictures, and none of those are written yet.
5. **The age question.** The iPhone app asks Apple's Declared Age Range where a law wants it. Google's counterpart is the Play Age Signals API, which is a Google Play library and not AndroidX, so it isn't in this build. Whether Ping needs it is undecided.
6. **On a real phone first:** the sound, the feel, and how late a ping runs on a phone that's been lying still. Some makers' phones stop apps they think aren't being used, and only a real one shows that.

## From here to the App Store

It follows the two apps that went before it: Office Noun (`apple/` on the `apple/testflight` branch, and its `Release/AppStore.md`) and Pray (its own repository, `docs/Store.md`). Neither has been through review yet, so this is their route as far as sending.

1. **Bundle ID** `xyz.officenoun.ping`. It's permanent after the first upload.
2. **A person, signed in at Apple:** make the app record, tick Declared Age Range for the bundle ID, answer App Privacy ("Data Not Collected") and the EU trader question.
3. **Signing and TestFlight.** Office Noun's release workflow signs on GitHub with a key kept in the `testflight` environment, which only `apple/testflight` can use. Ping needs its own branch added to that environment, or Pray's way: sign on the Mac with `testflight.mjs`. Neither is set up for Ping yet.
4. **The listing** is in [store/listing](store/listing). Nothing is sent to Apple's reviewers without a person's yes.
5. **On a real phone first:** the sound, the feel, a notification arriving with the app shut, the calendar page, and the long press. None of that can be tried from a build machine.

## What comes after

Ping 2 connects your own channels: email, calendar, GitHub. Ping 3 is people pinging each other. Ping 4 is the network, where you choose which of your channels are public. The plan is Mike's, and the room for it is #ping on the Loom.
