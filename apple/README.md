# Office Noun for Apple devices

Watch **The Office** and **The Walls**, look up an artist in the local-time guide, save a daily Noun or take a picture lesson from the University of El Segundo.

Open [OfficeNoun.xcodeproj](OfficeNoun.xcodeproj) in Xcode, pick a shared scheme and press Run. The project includes all 36 lesson cards and the art needed to draw every daily Noun. It has no third-party runtime dependencies.

| Scheme | Destination | Minimum |
| --- | --- | --- |
| `OfficeNoun` | iPhone and iPad | iOS 17 |
| `OfficeNounTV` | Apple TV | tvOS 17 |
| `OfficeNounMac` | Mac | macOS 14 |

Use a recent Xcode with Swift 6 and the relevant platform and simulator runtime installed. A simulator needs no developer account. Installing on a device needs an Apple Developer team. The identifier `xyz.officenoun.tv` becomes permanent with the first upload to App Store Connect.

## Try the iPhone app in Codex Cloud

Start a [Cloud task](https://learn.chatgpt.com/docs/cloud) with the Apple project from this branch or the extracted source archive. If native iPhone preview is available, use this prompt.

> Open the existing OfficeNoun.xcodeproj in the apple folder or at the root of the extracted archive. Use the OfficeNoun scheme for a live iPhone preview. Run the hosted tests. Start on Live TV, open The Walls, try the Artist button, then save a Noun and hold a picture lesson. If the streams are unreachable, still test the offline screens. Report the device, runtime and any missing capabilities. Leave signing, releases and website files alone.

## Using the station

- **Live TV** starts playback when you select a channel. AVKit handles transport, Picture in Picture (iOS/iPadOS), AirPlay and Now Playing system controls. Flip directly between **01 Office** and **02 Walls** inside the player, set a **Sleep Timer** (`15 / 30 / 60 min` or end of programme), jump back to the live edge if behind, mute, or rely on graceful auto-reconnect on stalls. On **The Walls**, choose **Artist** (or enable opt-in **Auto-ID**) to identify the work at the player's broadcast timestamp, copy the credit, or open the artwork page. On Apple TV, swipe down to open **Artist** (The Walls) or **Up Next** (both channels, with Sleep Timer). On Mac, use the **Menu Bar** companion, **Float on Top** pin button, and keyboard shortcuts (`⌘1–4`, `⇧⌘1–2`, `⌘K`, `⌘M`, `⌘I`, `⌘R`, `⌘,`, `Space`, `Escape`). The Office rooftop sky shifts softly with El Segundo's time of day.
- **Guide** groups listings into **On now**, **Coming up**, **Later today**, and **Tomorrow** in your local time zone (with optional El Segundo Pacific time inside expanded details). Filter **The Walls** with tappable artist chips, search programmes or artists, jump back to On now, share listings, and schedule local 1-minute **Remind me** notifications (iOS, iPadOS, macOS). A dated cache covers outages and expires automatically.
- **Nouns** rolls over at midnight in Los Angeles with a live countdown. Swipe the portrait left/right to browse, shuffle for a random colleague, search by day/department/trait, filter by **All**, **Saved**, **Originals (1–10)** or department chips, and export crisp **collector card PNG** or **portrait PNG** files via Share or Copy Image. Saved days stay on this device.
- **School** follows a shared 32-second projector clock across **Look**, **Story**, and **Try it** phases. Hold or choose any lesson, mark lessons **Completed** with progress tracking and **Next unread**, filter/search the 36 cards, tap a card to zoom full screen, or share a lesson. With Reduce Motion or VoiceOver on, class begins on hold.
- **Shortcuts & Links**: Includes Siri / App Intents (`WatchChannelIntent`, `OpenTodaysNounIntent`, `OpenGuideIntent`) and strict `officenoun://` deep links: `officenoun://watch/office`, `officenoun://guide/walls`, `officenoun://day/1`, `officenoun://school/gps`, `officenoun://saved`, and `officenoun://settings`. Unknown channels, future days, arbitrary media URLs and forwarded query parameters are rejected.
- **Settings**: Tap the gear icon for Playback, Display & Time, local Reminder status, live Guide Cache stats & clearing, Reset local saves confirmation, privacy info, and Copy Diagnostics.

## Build and verify

Run in the directory containing this README. The unsigned build checks use temporary Derived Data and remove it on exit. The hosted tests use installed Xcode simulator destinations. The iOS command includes iPad when available and runs one simulator at a time.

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
- `Tools/check.sh render` renders the production SwiftUI views into offscreen Mac windows in five sizes (`Local/Previews/`).
- `Tools/check.sh screenshots` generates exact App Store Connect display-size PNG screenshots for 6.9" iPhone (`1320×2868`), 13" iPad (`2064×2752`), Apple TV (`1920×1080`), and macOS (`2560×1600`) in `Local/AppStore-Screenshots/`.
- `Tools/publish-apple.sh ios|tvos|macos [--upload]` makes a release archive, and with `--upload` signs it and sends it to TestFlight. `Tools/connect.mjs` asks App Store Connect whether the account is ready and waits until testers can install a build. [Release/AppStore.md](Release/AppStore.md) has the steps.
- Set `OFFICE_GUIDE` to an absolute path to a saved XMLTV file and `OFFICE_DATE` to its capture instant in ISO 8601 UTC, e.g. `2026-12-28T18:55:00Z`, to check a guide snapshot or include its listings in the renders.
- `Tools/check.sh parity /path/to/officenoun` checks the first 1,024 days against the website's JavaScript renderer using Node.js. It compares captions and every pixel.

## Source and privacy

The app requests the public [XMLTV schedule](https://officenoun.pages.dev/guide.xml) while active. It streams the two HLS channels from the Office Noun playlist on request. Selecting Artist sends only the playback timestamp as the lookup parameter to the Walls service. The schedule cache and bookmarked day numbers are local. There is no account, analytics SDK, advertising identifier or wallet integration.

The original Nouns artwork is CC0. The Office Noun clerk, gallery guard and lesson cards come from this repository. Works shown by The Walls remain with their credited artists. The app does not bundle copies of those works.

The checked-in Xcode project is generated from `project.yml` using XcodeGen 2.45.4. After changing targets or adding files, run `xcodegen generate --spec project.yml`. To intentionally refresh the bundled art from a full site checkout, use `node Tools/import-station.mjs /path/to/officenoun`, then `Tools/brand.sh` and the parity check. The people in **New Here** are picked and named by hand in `Tools/heads.mjs`. `node Tools/heads.mjs /path/to/officenoun/public/stamps/nouns-all.js sheet.html` writes `Resources/Phone/Heads.json` again, and a sheet to look at them on. These tools are only needed to refresh generated files.
