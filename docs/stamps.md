# Stamp Everything

Form 87 opens on an editable postcard. Tap to add ink or drag to print a trail. **Fresh sheet** clears the paper and **Undo** brings it back. Search for a design or open **Make** for fresh lettering, blooms, rosettes, critters, whole Nouns, monograms or butterflies. **Reverse** cuts the shape out of a block of ink.

[Desktop](stamps/desktop.jpg) · [Phone](stamps/phone.jpg) · [The night shift](stamps/night.jpg) · [Cut flowers](stamps/flowers.jpg) · [Two test browsers at one table](stamps/table.jpg)

![A desk with a blue swallow, a large pink Hello and an El Segundo postmark on an editable sheet](stamps/desktop.jpg)

## Ways to pass a sheet

- **Send to a friend** makes an editable copy. The URL fragment includes the paper, each press, any lettering and the countersignature. Anyone with that link can read them. A messaging app may shorten a long link. **Share image** sends a flat print instead.
- **Stamp together** starts a fresh sheet. Copy the invitation and leave the original tab open. Each person joins explicitly. Anyone with the invitation can participate. This is a casual table with no accounts or identity verification.
- The host orders up to 72 actions, including undos. **Undo mine** lifts the last remaining impression from this participant. Give the ink time to catch up before saving or leaving. **Keep it** puts a copy in the browser’s passport. **Send a copy** makes a paper link separate from the invitation.
- The host holds the history in memory. A brief disconnect can recover while that tab is still open. Reloading or closing that tab ends the session. Leave the table to return to your solo sheet.
- Live tables only accept the 226 fixed designs. They relay presses and cursor positions over the existing PointCast room WebSocket. They never send a user’s photo, custom words or solo paper. A private photo can be stamped locally. **Keep it** stores only a preview for photo sheets. **Save image** downloads the full print.
- The passport keeps up to 40 recent sheets on this browser, subject to browser storage limits. Use **Save all trays offline** in **About the stamp pad** before disconnecting. A live table needs a network connection.

## Portable file

Run `node scripts/stamps-portable.mjs /tmp/Stamp-Everything.html` to write a new standalone copy. Choose another filename if that file already exists. It opens directly in a browser and embeds the full collection. Solo use works offline with system fonts. The hosted page also offers paper links, countersignatures and mint tickets.

To play together before deployment, open the same file in two browser profiles. In the first, choose **Stamp together** → **Start a table** → **Copy code**. In the other, choose **Stamp together** → **Join with a code**, paste the code and choose **Join table**. Both need a connection. The code contains no local filename or paper content. Each person can keep a copy or save a PNG.

[Joining a table from the portable file](stamps/code.jpg)

## Print references

| Tray | Drawing decision | Reference on Are.na |
| --- | --- | --- |
| Stations | A train crosses the curve of the Night Mail seal. An office lamp lights one window in After Hours. | [Eki stamps](https://www.are.na/johanna-schkola/eki-stamps-h737vrs-mcg) |
| Shop marks | An eye hides a crescent. A foundry packs a letter into a block of type. | [Shopmarks and architectural stamps](https://www.are.na/david-s-lee/shopmarks-architectural-stamps) |
| Chess | Six large silhouettes on a narrow strip of board. | [Chess stamps](https://www.are.na/andrew-simon-9nh1bjhlm-g/chess-stamps) |
| Air mail | A flying fox, sea swallow and four more animals cut across ruled lines. | [Animal postage](https://www.are.na/andrew-mcquiston/form-stamps) |

The references guided composition. The pad includes no artwork pulled from those collections. Eleven original black-and-white sheets made with image generation supply 132 traced impressions. Each is a single path in an 800-unit square. The 24 shop, chess and air mail stamps are drawn in `public/stamps/editions.js`. The Butterfly maker builds a new symmetrical pair of wings from a seed.

## Notes for the next drawer

Keep the order of `StampFaces.LIB` stable. The first 76 entries are the original 70 fixed designs and six makers. Append new designs and change the display order in the drawer lists. The initial block holds the eight traced Mix designs plus the four needed only by the starter prints. The remaining cuts and two maker scripts load on demand. All three starter sheets use real impressions so their links replay the original ink, angle and wear.

The paper format is still `v2`. A trailing flag records reversed ink. A table has a separate invitation fragment and a fresh random room per sheet. One relay signal carries up to three 15-character actions. A guest requests the first missing action on arrival or reconnect. The host replays from that point, even after the relay’s short history has expired. There is no separate room service or database to deploy.

## Checks

Run from the repository root with Node 20 or later.

```sh
node --test test/stamps.test.mjs
npm run build
npm test
```

Open the built `/stamps/` at phone and desktop widths. Check the following before merging.

1. Look for the bird, ginkgo and hibiscus on **Cut flowers** before opening another tray. Pick **Make**, enter a word, reverse the ink, stamp it and reopen the saved copy.
2. Start a table from a paper link with lettering. In a second browser profile, join after the first two presses and check that the address contains only the table invitation. Stamp at both ends, undo independently, interrupt one connection and compare saved copies. Leave the table and check the original paper and address.
3. Stamp a photo. Check that the passport has a removable preview and that there is no paper link for that photo. Block local storage and check the save warning.
4. Save all trays, disconnect and reopen the pad. Check a late tray and the Butterfly maker. A missing drawing should offer a retry. Other Office Noun apps should keep their own offline caches.

The print and table screenshots came from the built page in Chromium with test data. The code dialog came from a local copy. The phone layouts were emulated.

<details>
<summary>Station sheet art prompt</summary>

```text
A single landscape 4:3 print proof for a working rubber-stamp app. Twelve original commemorative STATION STAMPS arranged on a strict imaginary grid of exactly FOUR columns by THREE rows, one equal square cell each, white gutters, NO grid lines. Each separate upright impression fits fully inside the middle 85 percent of its cell with pure white margins. Flat solid pitch black on bright white, NO gray, no shadows, no weathering. A vintage Japanese railway souvenir stamp book by way of a sunny California printshop. Confident carved cuts, surprising compositions with deep solid blacks and open white counters, big simple scenery that reads at postage size. Different silhouette for each (circles, arched tops, octagons, a ticket, scalloped edges). The scene flows right into its shaped border. Bold very legible condensed uppercase name INSIDE each stamp, integral to its composition, punctuation free. No other text, numerals, symbols or labels outside the stamps.
First row left to right: “EL SEGUNDO” low jet banking over a lifeguard tower and two palms with the setting sun, circular. “NIGHT MAIL” locomotive racing over an arched viaduct under a huge crescent moon, round top. “THE PIER” surf under a long pier with a gull in the foreground, angular. “PRINT ROOM” a sheet with a daisy coming through a big hand-cranked roller press, square.
Second row: “ARCADE” a leaping pinball among stars and two flippers, pinball arch. “BLOOM” a greenhouse dome, foliage and a giant lily. “PORT” a striped lighthouse in the beam of its own light with a tiny boat, round. “THE LOOM” shuttle weaving crossing strands in a bold abstract diamond, wide ticket.
Third row: “LAST STOP” a tram seen head on at the end of tracks with mountains, hexagon. “LUNCH” a colossal triangular sandwich and a steaming cup against a city skyline, circle. “RACE DAY” a galloping horse with a checked flag, curved frame. “AFTER HOURS” dark office building seen from the street, one illuminated window with a desk lamp, stars, dusky night arch.
The sheets are for optical tracing. Shapes must not touch their neighbors. Just twelve black stamps on white, complete outer edges. No branding.
```

</details>
