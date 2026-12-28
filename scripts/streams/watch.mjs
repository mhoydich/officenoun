// A fragment like #floor never reaches a link preview. Give the Floor its own
// HTML and card, using the same player, disclosures and controls as /live/.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const title = "The trading floor · Office Noun";
const description = "Two short films take turns on Office Noun TV. Prices and trades update during the show and can run late. We hold OFFICENOUN and receive creator fees.";
const card = `<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="https://officenoun.xyz/live/floor-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The trading floor beside a television showing five bright doors against an orange sunburst.">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">`;

export async function buildFloorWatch(dist) {
  const live = join(dist, "live");
  // The rendered Office page can already carry its own canonical URL.
  // Always start from the shared source, including on a repeated build.
  const html = await readFile(new URL("../../public/live/index.html", import.meta.url), "utf8");
  const parts = html.split("<!-- watch card -->");
  if (parts.length !== 3) throw new Error("Missing watch page card boundaries");
  // Make the initial HTML agree with the feed even before the player starts.
  const floor = (parts[0] + card + parts[2])
    .replace('id="ch-office" aria-pressed="true"', 'id="ch-office" aria-pressed="false"')
    .replace('id="ch-floor" aria-pressed="false"', 'id="ch-floor" aria-pressed="true"')
    .replace('id="tv" muted autoplay playsinline poster="poster.jpg" aria-label="The office channel"', 'id="tv" muted autoplay playsinline poster="floor-poster.png" aria-label="The trading floor"')
    .replace('id="on">On the air', 'id="on">The trading floor')
    .replace('id="next">around the clock. sound on.', 'id="next">The office’s own feed.')
    .replace('id="office-guide"', 'id="office-guide" hidden')
    .replace('id="floor-note" hidden', 'id="floor-note"')
    .replace('id="pump-page" hidden', 'id="pump-page"');
  await mkdir(join(live, "floor"), { recursive: true });
  await writeFile(join(live, "floor", "index.html"), floor);
}
