# Office Noun for Apple devices

Watch **The Office** and **The Walls**, look up an artist in the local-time guide, save a daily Noun or take a picture lesson from the University of El Segundo.

Open [OfficeNoun.xcodeproj](OfficeNoun.xcodeproj) in Xcode, pick a shared scheme and press Run. The project includes all 36 lesson cards and the art needed to draw every daily Noun. It has no third-party runtime dependencies.

| Scheme | Destination | Minimum |
| --- | --- | --- |
| `OfficeNoun` | iPhone and iPad | iOS 17 |
| `OfficeNounTV` | Apple TV | tvOS 17 |
| `OfficeNounMac` | Mac | macOS 14 |

Use a recent Xcode with Swift 6 and the relevant platform and simulator runtime installed. A simulator needs no developer account. The identifier `xyz.officenoun.tv` is a development choice. Device distribution requires a team and a registered identifier.

## Try the iPhone app in Codex Cloud

Start a [Cloud task](https://learn.chatgpt.com/docs/cloud) with the Apple project from this branch or the extracted source archive. If native iPhone preview is available, use this prompt.

> Open the existing OfficeNoun.xcodeproj in the apple folder or at the root of the extracted archive. Use the OfficeNoun scheme for a live iPhone preview. Run the hosted tests. Start on Live TV, open The Walls, try the Artist button, then save a Noun and hold a picture lesson. If the streams are unreachable, still test the offline screens. Report the device, runtime and any missing capabilities. Leave signing, releases and website files alone.

## Using the station

- **Live TV** starts playback when you select a channel. AVKit handles transport and external playback. On The Walls, select Artist for the credit at the player's broadcast timestamp. On Apple TV, open the Artist tab in the playback controls and choose Identify this frame. A gap between works shows the next artist separately. Stream latency can put the selected frame behind the guide.
- **Guide** shows scheduled start times in the viewer's time zone. Choose the current row to watch. Select a future row to read details. Search The Walls by artist. A dated cache can cover a short outage, and expired listings disappear.
- **Nouns** rolls over at midnight in Los Angeles. The first ten portraits use the original drawings. Later days use the site's seeded layer order. Saved days stay on this device. Use Share on iPhone, iPad or Mac to send the whole portrait.
- **School** follows a shared 32-second clock. Hold or choose a lesson for as long as you like. Join class returns to the clock. With Reduce Motion or VoiceOver on, class begins on hold.
- On Apple TV, select a channel with the remote. Back closes the player or returns a section to Live TV. On Mac, Escape closes playback.

Example links include `officenoun://watch/office`, `officenoun://guide/walls`, `officenoun://day/1` and `officenoun://school/gps`. Unknown channels, future days, arbitrary media URLs and forwarded query parameters are rejected.

## Build and verify

Run in the directory containing this README. The unsigned build checks use temporary Derived Data and remove it on exit. The hosted tests use installed Xcode simulator destinations. The iOS command includes iPad when available and runs one simulator at a time.

```sh
Tools/check.sh
Tools/build-apple.sh ios --test
Tools/build-apple.sh tvos --test
Tools/build-apple.sh macos
```

For a local Mac build, the Swift 6 Command Line Tools are sufficient. The following command creates an ad hoc signed, sandboxed app in `Local/` for this Mac.

```sh
Tools/build-mac.sh
open "Local/Office Noun.app"
```

Optional checks run separately.

- `Tools/check.sh live` connects to both public broadcasts, silently checks decoded frames and looks up the credit for a frame from The Walls.
- `Tools/check.sh render` renders the production SwiftUI views into offscreen Mac windows in five sizes. The output in `Local/Previews/` is for layout review. Platform fonts, safe areas, remote focus and playback still need platform testing.
- Set `OFFICE_GUIDE` to an absolute path to a saved XMLTV file and `OFFICE_DATE` to its capture instant in ISO 8601 UTC, e.g. `2026-12-28T18:55:00Z`, to check a guide snapshot or include its listings in the renders.
- `Tools/check.sh parity /path/to/officenoun` checks the first 1,024 days against the website's JavaScript renderer using Node.js. It compares captions and every pixel.

## Source and privacy

The app requests the public [XMLTV schedule](https://officenoun.pages.dev/guide.xml) while active. It streams the two HLS channels from the Office Noun playlist on request. Selecting Artist sends only the playback timestamp as the lookup parameter to the Walls service. The schedule cache and bookmarked day numbers are local. There is no account, analytics SDK, advertising identifier or wallet integration.

The original Nouns artwork is CC0. The Office Noun clerk, gallery guard and lesson cards come from this repository. Works shown by The Walls remain with their credited artists. The app does not bundle copies of those works.

The checked-in Xcode project is generated from `project.yml` using XcodeGen 2.45.4. After changing targets or adding files, run `xcodegen generate --spec project.yml`. To intentionally refresh the bundled art from a full site checkout, use `node Tools/import-station.mjs /path/to/officenoun`, then `Tools/brand.sh` and the parity check. These tools are only needed to refresh generated files.
