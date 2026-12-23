// /everywhere/: every place the office is, one line each in data/everywhere.json.
// Only "live" lines reach the page. A "coming" line leaves no trace in it.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const DESC = "every place office noun is, on one page.";

// three upright threads and this row's own, going over one row and under the next.
function knot(colour, row) {
  const up = (x, y = 0, h = 100) => `<rect x="${x}" y="${y}" width="12" height="${h}" fill="#ffeecb"/>`;
  const across = `<rect y="43" width="100" height="14" fill="${colour}"/>`;
  const over = [14, 44, 74].filter((_, i) => (i + row) % 2 === 0).map((x) => `<rect x="${x - 3}" y="38" width="18" height="24" fill="#13204d"/>${up(x, 38, 24)}`).join("");
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${up(14)}${up(44)}${up(74)}${across}${over}</svg>`;
}

export function everywherePage(places, siteUrl) {
  const rows = places.filter((p) => p.state === "live").map((p, i) => `    <li style="--c:${esc(p.colour)}">
      ${knot(esc(p.colour), i)}
      <a href="${esc(p.url)}" rel="me noopener"><b>${esc(p.name)}</b><span class="handle">${esc(p.handle)}</span><span class="what">${esc(p.what)}</span></a>
    </li>`).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>everywhere we are · Office Noun</title>
<meta name="description" content="${DESC}">
<link rel="canonical" href="${esc(siteUrl)}/everywhere/">
<meta name="theme-color" content="#13204d">
<link rel="alternate" type="application/rss+xml" title="the wire" href="/wire/feed.xml">
<link rel="alternate" type="application/feed+json" title="the wire" href="/wire/feed.json">
<style>
@font-face{font-family:Jost;font-weight:500;font-display:swap;src:url(/lights/jost-latin-500-normal.woff2) format("woff2")}
@font-face{font-family:Jost;font-weight:700;font-display:swap;src:url(/lights/jost-latin-700-normal.woff2) format("woff2")}
*{box-sizing:border-box;margin:0;padding:0}
body{background:#13204d;color:#ffeecb;font:500 18px/1.35 Jost,Futura,"Century Gothic",sans-serif}
a{color:inherit}
a:focus-visible{outline:4px solid #ffeecb;outline-offset:-4px}
header{display:flex;flex-wrap:wrap;align-items:flex-end;gap:16px clamp(16px,3vw,48px);padding:clamp(24px,5vw,72px) clamp(16px,4vw,56px) 28px}
header img{width:clamp(96px,14vw,200px);height:auto;border-radius:50%}
h1{font-size:clamp(44px,9vw,132px);line-height:.95;letter-spacing:-.045em;flex:1 1 12ch}
header p{flex-basis:100%;font-size:clamp(20px,2.2vw,28px);color:#ffb81f}
ul{list-style:none}
li{display:grid;grid-template-columns:clamp(56px,12vw,180px) minmax(0,1fr);border-top:4px solid #0b1533}
li svg{width:100%;height:0;min-height:100%;display:block}
li a{display:grid;grid-template-columns:minmax(0,1fr);gap:2px 32px;align-items:center;min-height:104px;padding:18px clamp(16px,3vw,40px);background:var(--c);color:#0b1533;text-decoration:none;overflow-wrap:anywhere}
li a:hover{background:#ffeecb}
b{font-size:clamp(32px,4.4vw,62px);line-height:1;letter-spacing:-.035em}
.handle{font-weight:700;text-decoration:underline;text-underline-offset:3px}
@media(min-width:900px){li a{grid-template-columns:minmax(0,5fr) minmax(0,4fr) minmax(0,4fr)}}
footer{border-top:4px solid #0b1533;padding:28px clamp(16px,4vw,56px) 48px;color:#8fb4ff}
</style>
</head>
<body>
<header>
  <img src="avatar.png" width="512" height="512" alt="The Office Noun, standing on woven threads.">
  <h1>everywhere we are.</h1>
  <p>one office, a thread to each place.</p>
</header>
<main>
  <ul>
${rows}
  </ul>
</main>
<footer><a href="/">office noun</a>. another day at the office. cc0. not affiliated with Nouns DAO.</footer>
</body>
</html>
`;
}

export async function buildEverywhere(root, publicDir, siteUrl) {
  const places = JSON.parse(await readFile(path.join(root, "data/everywhere.json"), "utf8"));
  const site = siteUrl ?? JSON.parse(await readFile(path.join(root, "site.config.json"), "utf8")).siteUrl;
  const dir = path.join(publicDir, "everywhere");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), everywherePage(places, site));
  return places.length;
}
