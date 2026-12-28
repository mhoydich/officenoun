# Museum games, Misfiled and the Are.na reading room

A visitor starts with a picture of Socks at the president’s desk and a job. Get the cat to a flowering cactus. The first thing to choose is a filing label. A first visit needs no account, network service, typing or permission prompt. Each stop has a real credit, a source and a hand-written observation.

## What to try

- [Museum games](https://officenoun.xyz/shelf/games/) offers 16 games with the same 16 objects. Pick one or take the daily three-stop tour. [The JSON directory](https://officenoun.xyz/shelf/games/games.json) includes the rules, direct links and sources. The printed directory works without JavaScript. Turn it on to play.
- [Museum cards](https://officenoun.xyz/shelf/games/cards/) adds four games for the table. [Download the Letter PDF](https://officenoun.xyz/shelf/museum-cards.pdf) or print the page on Letter or A4. Each of the two sheets has eight pictures and a rule card.
- `/shelf/` has four challenges. Each local object has three connections. The shortest route to the cactus goes through Vermeer’s Milkmaid and Monet’s Water Lilies. The puppy can get milk in three different ways in three hops. Hints and route counts come from the graph. A backtrack undoes the last step. The challenge picker can recover the previous walk.
- `/shelf/#play/arena-influences` starts a free walk. Follow a public block into a different channel that contains it. Look through that folder with **Next card**. Walking into a new folder adds a line to the slip. Browsing within it changes that line. Save the PNG or copy the full credits and source links. The PNG uses type and lines only. The optional chime varies with the object, proportions and connection count when available.
- `/shelf/#read` is a clock for the starter pictures. `/shelf/#arena-influences` and `/shelf/#read/arena-influences` use the same public channel. Readers with the same time and channel order see the same slot. Pause, rejoin or follow that card into a walk. There is no room server. Clocks can differ, and an edit on Are.na can take time to reach everyone.
- `/shelf/#board` holds up to 36 notes and pins in this tab. A public pin keeps a reference, title and contributor. Closing or reloading clears it. `/shelf/#board/arena-influences` demonstrates a shared board on an existing read-only public channel. An open channel links to contributions on Are.na. No upload goes through Office Noun.
- `/shelf/#sources` opens the picture index. Filter it by museum, archive or Unsplash. `#sources/guide` has additional collection starting points. `#sources/lists` holds two paper bibliographies, a selection from Office Noun and PointCast, and two Industry Next field notes with their projects.
- `/shelf/#kit` contains a live example on demand and the files for making a shelf on another site.

## Playing the collection

| Room | Games |
| --- | --- |
| Look | Misfiled, Keyhole, Time Machine, Lost Type |
| Solve | Cut Room, Wet Paint, Night Mail, Switchboard, The Vault, Last Call |
| Memory | Double Take, Afterimage, Carbon Copy |
| Action | Pond Post, Cat Nap, In Tray |

**Play together.** Double Take and Last Call let two people share a screen. To make your own Double Take deck, pin at least three different labels on your board or open a public channel with three or more distinct labels on one page. The game uses up to six short labels already on the board. Matching does not contact Are.na. A local note never appears in a deal link or souvenir.

**Share a deal.** Each game except the original four-trail Misfiled has a reproducible deal. For example, `/shelf/#games/night-mail/788` opens the same floor in another tab. Restart repeats it. New deal changes it. The regular tour rotates at midnight UTC and includes one untimed game from each of the first three rooms. A completed round adds a stamp for this visit. The tour checks the actual deal, so practice leaves today’s card alone. Reloading clears the card, pins and stamps. Save a PNG before leaving.

**Use a keyboard.** All boards use native buttons or sliders. Night Mail also uses arrow keys. Type the letters directly in Lost Type, or use Backspace. Number keys pick the prints in The Vault and Cat Nap. Space operates the focused stack button. P pauses or resumes a timed round. Switching tabs pauses a live clock. Cat Nap has a no-clock option and In Tray has a slider. Both default to these controls with reduced motion. Sound starts off.

The game controllers, deal generator and museum directory share the same catalog. The build generates `/shelf/games/` from the shelf page and [game list](../public/shelf/editions.js). There is a separate [print and credit record](../public/shelf/catalog.json). Keep game slugs and seed behavior stable when adjusting existing games. The photo games use local museum, archive and individually credited photographs only.

## At the table

Round Trip asks for a loop through every picture using the matching file labels. It also plays on screen. The board reads the cut-out cards directly. It starts at Socks, treats a reversed loop as the same discovery and keeps the list until reload. The hint searches for the fewest moves to undo before a new loop is possible. End of the Line is a two-player strategy game. Fresh Ink asks for original labels. Art Heist tests visual memory.

Keep the card letters tied to exhibit numbers and preserve the order of the 24 files in the catalog so two copies of a deck can play together. The test walks every legal path from Socks and checks that all 13 loops can be discovered. Run it with `node --test test/museum-cards.test.mjs`.

If the printed content changes, regenerate `public/shelf/museum-cards.pdf` from the built card page in a browser. Wait for images and fonts, print in portrait at 100% on Letter with browser headers and footers off, and preserve the document links. The grid is 180 × 240 mm. Check both sheets against A4 as well. Scan the two codes from the rendered pages, one for the loop and one for the gallery. Keep the PDF under 4 MB by compressing embedded photographs if needed.

## Editorial choices

The office index is a small, manually connected graph. It never claims that our labels come from Are.na. Its 16 illustrated entries and 24 pairings live in [catalog.json](../public/shelf/catalog.json). The [reading lists](../public/shelf/sources.json) are separately maintained. Curators can change the reading without changing a puzzle.

To add a picture, keep the object record, maker or archive, date, alternative text, rights label, credit and any supporting record. File it with things the visitor can actually see or reasonably infer. Give every picture three exits. Play from both ends and run the graph checks again. Keep the original file small enough to carry in the portable edition.

The current museum objects come from [The Met](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access), [the National Gallery of Art](https://www.nga.gov/artworks/free-images-and-open-access), [the Art Institute of Chicago](https://www.artic.edu/open-access/open-access-images), [Cleveland](https://www.clevelandart.org/open-access), [the Smithsonian](https://www.si.edu/openaccess/faq) and [the Rijksmuseum](https://www.rijksmuseum.nl/en/collection). The four early Unsplash photographs have individual CC0 records on Wikimedia Commons. Check each file, including the photograph of the work. The [current Unsplash license](https://unsplash.com/license) is separate. Keep contemporary finds as outbound references unless their individual terms fit the intended use. The office’s CC0 dedication covers its code and original notes. See [font credits](../public/shelf/fonts.txt) for the three existing typefaces.

## Put a public channel on another site

Copy `arena-shelf.js`, `read-limited.js` and `arena-shelf.css` from [public/kit](../public/kit/) into one directory. Serve the page over HTTP or HTTPS with module scripts enabled. Replace the slug, link and fallback title together.

```html
<link rel="stylesheet" href="./arena-shelf.css">
<script type="module" src="./arena-shelf.js"></script>
<div data-arena-shelf data-channel="arena-influences" data-limit="6">
  <a href="https://www.are.na/are-na-team/arena-influences">Arena Influences</a>
</div>
```

The widget reads on load. It accepts a slug, numeric ID or complete channel URL. A missing limit means 12 and the range is 1–24. Allow connections to `https://api.are.na` and images from `https://images.are.na`. Public API requests omit credentials and referrers. Images are requested by the visitor’s browser. No embedded HTML, media players, analytics or API keys. Every public card links back to its record. Only the channel is requested if the initial lookup fails.

Optional offline fallback for a publisher’s own cleared records is an inline `<script type="application/json" id="backup">` beside the widget, named by `data-snapshot="backup"`. Its JSON has `date` (YYYY-MM-DD), `channel` (the v3 Channel) and `data` (a small array of matching v3 records). Serialize literal less-than signs as `\u003c` when embedding JSON. The widget must match the channel ID or slug and labels a saved copy with its date. It will use it on transport errors, rate limits or server outages. A private, missing or removed response clears the cards. Never put unreviewed contributions, private records, expiring media URLs or credentials in a snapshot. The live visitor board deliberately has no automated copy, so removed submissions are not republished from an archive.

## Launching an Office Noun channel

The office destinations start unassigned. The local game, any public channel, the reading lists and the kit work in that state.

```sh
node scripts/arena.mjs
node scripts/arena.mjs --json
```

These commands only print drafts. They never read credentials, fetch data or publish. The packet contains one prompt and four reading lists. The JSON uses the [channel](https://www.are.na/developers/explore/channel/post-channel) and [block](https://www.are.na/developers/explore/block/post-block) body fields. A citation is a short Text block with a link and credit, which keeps source files on the source site. A draft has no block destination until the numeric channel ID is assigned. The script skips local-only material and duplicate URLs within a list.

1. Check the intended bot-disclosed profile and any existing destinations. Agree on a moderator, how to report an unwanted submission and who handles removals before opening the prompt.
2. With publishing authorization, create or select the prompt channel on Are.na. Use **public** for open contributions and **closed** for collaborator-edited reading lists. Check the owner, numeric ID and visibility on the actual channel.
3. Put only verified numeric IDs into the corresponding `channel` fields in [sources.json](../public/shelf/sources.json). Run the draft command again. Review the credits and destinations. Add only missing references deliberately, one at a time, without copying other people’s files or posting to their channels.
4. Visit the public links signed out and test a removal. Revert an incorrect or unmoderated destination to `null` to remove its invitation. No social or deployment workflow is coupled to these files.

[Are.na’s developer guide](https://www.are.na/developers), [channel contents](https://www.are.na/developers/explore/channel/contents) and [block connections](https://www.are.na/developers/explore/block/connections) describe the underlying reads. The client caps a response at 2 MiB, waits at most 10 seconds, reuses up to 16 responses for five minutes, coalesces in-flight requests and starts at most 24 reads per minute per page. A rate limit pauses new reads. The clock sleeps in hidden tabs. A public walk requests one step at a time and saves no responses to disk.

## Verification and review

```sh
node --test test/arena.test.mjs test/museum-games.test.mjs test/museum-cards.test.mjs
npm run build
node --test --test-concurrency=1 test/*.test.mjs
node scripts/arena-portable.mjs > /tmp/Misfiled.html
node scripts/arena-portable.mjs --games > /tmp/Museum-Games.html
```

Open both files directly, offline. Play the three stops, try a new deal, save your stamps and revisit a source. Check the PNG, clipboard fallback, four challenges and all three source panels. Reconnect and open a public channel. Try a failed lookup while mid-trail, a pause across the minute and a public board with contributions closed. Verify phone and desktop widths, keyboard focus, no-script fallback and reduced motion. A local file shares room directions without copying the owner’s filesystem path.

For a first playtest, give someone only the opening screen. Watch whether they choose a folder, notice an unexpected connection and find a source or take a slip away. Ask which pair they would file differently. If they keep getting stuck, rewrite the confusing label first. There are no new tracking events, visitor counts or claims of measured engagement.
