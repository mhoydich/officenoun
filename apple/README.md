# Office Noun for Apple devices

On iPhone it's a museum at night. It opens in the dark, an owl finds the switch, and he walks you round by the clock. On Apple TV and Mac it's the station: two live channels, a guide, a new Noun every day and 36 picture lessons.

Open [OfficeNoun.xcodeproj](OfficeNoun.xcodeproj) in Xcode, pick a shared scheme and press Run. Everything it needs to start is in the project, and there's no third-party code in the app.

| Scheme | Destination | Minimum | Made from |
| --- | --- | --- | --- |
| `OfficeNoun` | iPhone, with a widget | iOS 17 | `Phone`, `Core`, two files of `App` |
| `OfficeNounTV` | Apple TV | tvOS 17 | `App`, `Core`, six files of `Phone` |
| `OfficeNounMac` | Mac | macOS 14 | `App`, `Core`, six files of `Phone` |

Use Xcode 26 with the simulator you want installed. A simulator needs no developer account. A real device needs an Apple Developer team.

## The museum (iPhone)

- **The room.** One picture at a time, under its own lamp. Swipe to walk, tap the picture to step closer, pinch to step closer still, tap the lamp to turn it off, tap the wall for a note.
- **The owl.** He does the same rounds as the television channel, a minute behind it, so everybody who's in with him is at the same picture, even on a phone with its clock wrong. He tells you how things work one at a time, as they happen, and only ever once. Tap him for the map. Wander off and there's a way back to him.
- **You.** Somebody new every day from midnight in Los Angeles, the same for everybody. Tap yourself for a visitor's pass you can send. The widget shows who it is today.
- **The way in.** Come back after five minutes or more and you're clocked in: a time card with whoever you are today on it, the stamp, and one line about what's on. It's over in three seconds, a touch makes it quicker, and the museum's opening up behind it all the while. If a link sent you there isn't one. The very first time there isn't one either, because that's when the owl finds the switch.
- **The doors.** He waits eight seconds at every door, and there's a sign to read while he does: what the next room's called, a square for each picture in it, and who made some of them. On the hour it says so, and at midnight it says somebody new's clocked in.
- **The front desk.** Pull down, or touch **desk**, and you've taken one step back. The room you were in is on one of the night guard's screens, still going. Next to it is what's on television, and under that who's clocked in today, the office paper, and the rest of the building with the front off: colleagues, the lecture hall, the films and the track. It's all happening now, and one touch takes you to any of it. `officenoun://desk` goes there, and `walls`, `office`, `paper`, `colleagues`, `lecture`, `films` and `track` go straight to one thing on it.
- **Being rung.** There's a bell by today's card, and by anything that isn't on every day. Nobody's asked about notifications until they've touched one. The phone works them out by itself, a week at a time, so if you stop coming by it stops ringing.
- **The television.** Only in our own version. Turn the phone on its side. It has Picture in Picture and AirPlay.
- **Lying down.** The store's version hasn't got a television, so when you turn the phone on its side it's the room that lies down: the picture, what he's saying about it, and the two of you. Touch the wall for the sound. That's in `Lying`.
- **The gift shop.** It's on the way out, at the foot of the map. It has one coin in it, which isn't for sale. Flick it when you can't decide.
- **The magazine.** It's on the rack by the way out, and it's free. The winter issue is sixteen pages about work and money, and there's something to play with in every story. It turns like paper: take it by an edge, flick it, or touch a story on the cover and it riffles there.
- **After hours.** The moon opens four games for people in the same room, and three of them only need one phone. In **don't wake the owl** it stands on a shelf and you creep up on him. **Air field** is air hockey in the dark: it lies flat between two of you, and the puck's the only lamp. In **new here** you hold it to your forehead and everybody else acts out who you are. **Look up** is your half of the games on the television, and it wants a phone each. Yours is a drum for your horse, a run of glass to play, a desk bell to ring or four plates to press, lit in the colour the television gave you. Nobody needs the app to join in: the square on the television opens the same thing in any phone's browser.
- **Sound and touch.** Every sound moves the light, though never on a picture: those stay as they were made. Anything you do yourself you can feel. It keeps quiet for the ring switch unless you ask it not to. Reduce Motion, Dim Flashing Lights, VoiceOver and larger type all work.
- **Links.** `officenoun://you`, `map`, `cards`, `shop`, `hours`, `tv`, `magazine`, and one for each game: `owl`, `field`, `here` and `up`. `magazine/9` opens it at page 9. `join`, with a room's letters and its number after that, goes straight in, and it's what the square on the television says when the television hasn't got a side door. Anything else opens the front door.

There are two versions. In our own the rooms are the office's collection: they come from the same public files as officenoun.xyz and are kept on the phone, so they're there without a signal. Those pictures aren't in this repository. They belong to the artists, hang whole with the name beside them, and are never put next to a coin.

The store's version has walls of its own: four rooms of sixteen old pictures that belong to everybody. They're in the app, in `Resources/Walls`, so there's nothing to download. `walls.json` has what he says about each, where the real one is, and the colour of its wall. Up close there's a link to the museum's page. It hasn't got a television, because the channel's a film of the other walls: the second screen on the desk shows where the owl is, and touching it takes you to him. `Lobby.everything` is the one line that decides which version it is.

Where things are: `Core` knows the rules and nothing about the screen. In `Phone`, `Museum` says what happened, `Senses` decides what that sounds, feels and looks like, `Room` and `Wall` draw it, and `Air` is the light. `Welcome` is what he tells you on your first few pictures. `Sounds` has the tunes and the air in the room, and `Band` plays everything short, for the museum, the games and the magazine. Every one of those has a name in `Small`. `Coin` paints the coin and `Flip` decides which way it lands. `LookUp` is your half of the television's games: `Part` works out what your phone's for from the last thing the television said, `Usher` gets you in and keeps the light in step, and `Cable` is all he knows about what's on the other end. `Issue` is what's in the magazine and `PageTurner` turns it: you touch the real page, and `Paper` paints a picture of it while it's in the air. `Fold` and `Turning`, in `Core`, know how paper bends and falls.

Round the front, `Lobby` knows what the desk knows, and asks an `Exchange` to do the ringing. `StepBack` is the step back, and its `Counter` works out where everything goes, for any phone and any size of type. `FrontDesk` is the desk, `Telly` its screens, and `Building` the rooms under them. `ClockIn` is the card on the way in, `Signpost` the sign in a doorway, `Newspaper` the paper and `Trackside` the track. What any of them say is worked out in `Core`: `TimeCard`, `Placard`, `Brief`, `Errand` and `Calls`.

The coin has two versions. The one for the store has the owl on it and says nothing about any other kind of coin. With `OFFICE_COIN` set, which it is in Debug, it's the office's own, with its address. [Release/AppStore.md](Release/AppStore.md) says who can have that one.

The television goes with it. In the store's version nothing rings about either channel or asks what's on, `officenoun://office` is the desk, and `tv` and `walls` are the room.

## The station (Apple TV and Mac)

- **Live TV** plays **01 Office** and **02 Walls**, with a sleep timer, a way back to live, and reconnection when a stream stalls. On The Walls, **Artist** looks up who made the picture that's on. On Mac there's a menu bar companion, a window that floats on top, and keyboard shortcuts (`⌘1–4`, `⇧⌘1–2`, `⌘K`, `⌘M`, `⌘I`, `⌘R`, `⌘,`, `Space`, `Escape`).
- **Guide** lists what's on in your own time zone, with a filter for artists and one-minute reminders on Mac. A dated copy covers outages.
- **Nouns** has one for every day since the office opened. Search them, keep the ones you like and save a portrait.
- **School** has the 36 lessons, on a shared 32-second clock or at your own pace.
- **After hours** is four games for everybody in the room, and you play them with your phones. For the ones that haven't got the app, the television has a side door: a very small web server that gives a phone's browser one page, the app's own drawings and a seat. It's only for phones on the same Wi-Fi, it needs no internet, and it's only open while the room is.
- **Links** go to `officenoun://watch/office`, `guide/walls`, `day/1`, `school/gps`, `saved` and `settings`. Unknown channels, days that haven't happened and other people's media addresses are turned away.

What the games sound like is all on one page, `HouseSounds` in `App`: which files, and how loud. They're in `Resources/Station/Sounds`, and so is `Feel.json`, which is how the building plays when it's by itself. `HouseBand` decides what's heard, when, and from which side. The iPhone app leaves that folder out.

## Build and verify

Run these in the folder this README is in. They build without signing, in a temporary folder that's removed afterwards. The iPhone tests run inside the finished app, and then real taps walk round the museum that's open tonight, so they need the internet.

```sh
Tools/check.sh
Tools/build-apple.sh ios --test
Tools/build-apple.sh tvos --test
Tools/build-apple.sh macos
```

For a local Mac build, the Swift 6 Command Line Tools are sufficient. The following commands create an ad hoc signed, sandboxed app and compressed DMG installer in `Local/` for this Mac.

```sh
Tools/build-mac.sh
Tools/build-dmg.sh
open "Local/Office Noun.app"
```

Optional checks and release helpers run separately.

- `Tools/check.sh live` connects to both public broadcasts, silently checks decoded frames and looks up the credit for a frame from The Walls.
- `Tools/check.sh render` draws the station's screens into Mac windows nobody sees, in five sizes (`Local/Previews/`).
- `Tools/check.sh screenshots` makes App Store pictures of the station for Apple TV (`1920×1080`) and Mac (`2560×1600`) in `Local/AppStore-Screenshots/`. The iPhone and iPad ones it makes are of the old app, so don't use them.
- `Tools/Flashes.swift` says whether a film's safe to look at: whether too much of it goes light and dark too often. Run it on anything new that moves before it goes on the walls. How is at the top of the file.
- `Tools/publish-apple.sh ios|tvos|macos [--upload]` makes a release archive, and with `--upload` signs it and sends it to TestFlight. `Tools/connect.mjs` asks App Store Connect whether the account is ready and waits until testers can install a build. [Release/AppStore.md](Release/AppStore.md) has the steps.
- Set `OFFICE_GUIDE` to an absolute path to a saved XMLTV file and `OFFICE_DATE` to its capture instant in ISO 8601 UTC, e.g. `2026-12-28T18:55:00Z`, to check a guide snapshot or include its listings in the renders.
- `Tools/check.sh parity /path/to/officenoun` checks the first 1,024 days against the website's JavaScript renderer using Node.js. It compares captions and every pixel.

## Source and privacy

The store's iPhone app asks our own site, officenoun.xyz, for the office paper, the films and the time. Our own version asks it and walls-tv.officenoun.pages.dev for the list of rooms, the pictures, the owl's timetable and what's on as well, plays the channel's stream when you turn the phone on its side, and asks live.officenoun.pages.dev for channel one. At the track it asks [drand](https://drand.love), a public source of random numbers, for the one that decides the race, which is how it's the same race for everybody. When you send a postcard, iOS fetches the page at elsegundo.xyz that goes with it, to show what you're sending. That's all it asks the internet for. Being rung is between you and your phone: nothing about it's sent anywhere, and we can't tell who's asked. **Look up** talks to a television on your own Wi-Fi, once you've asked it to look for one or pointed the camera at the square on it. It tells the television your name there, your Noun and what your hands are doing, and none of that goes any further. A browser at the side door tells it the same, and gets everything it needs from the television. The TV and Mac apps ask for the public [XMLTV schedule](https://officenoun.pages.dev/guide.xml) and play the two streams, and **Artist** sends only the moment you're watching. There's no account, no analytics, no advertising identifier and no wallet. What you've kept stays on the device.

The Nouns artwork is CC0. The clerk, the owl's coat and the lesson cards come from this repository. The lettering is Jost, under the SIL Open Font License, and the licence is in the app. The sounds are ours as well. All of them are worked out from numbers and none of them was recorded, and the scripts that make them, all but the glass, are in [Tools/Sounds](Tools/Sounds/README.md). Works in the office's collection belong to the artists named beside them. The old pictures in the app are out of copyright, and each has a link to the museum that looks after it.

The checked-in Xcode project is generated from `project.yml` using XcodeGen 2.45.4. After changing targets or adding files, run `xcodegen generate --spec project.yml`. To intentionally refresh the bundled art from a full site checkout, use `node Tools/import-station.mjs /path/to/officenoun`, then `Tools/brand.sh` and the parity check. The people in **New Here** are picked and named by hand in `Tools/heads.mjs`. `node Tools/heads.mjs /path/to/officenoun/public/stamps/nouns-all.js sheet.html` writes `Resources/Phone/Heads.json` again, and a sheet to look at them on. `Tools/Sounds/put.sh` makes the sounds again. These tools are only needed to refresh generated files.
