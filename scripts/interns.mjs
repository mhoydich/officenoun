// /interns/: the intern onboarding wall and guide.
// Bakes framed whole-Noun portraits into public/interns/index.html (and dist/interns/index.html)
// so the wall reads cleanly with zero JavaScript, plus writes public/interns/card.png.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PHOTOS, composeGrid, hashHandle, normalizeHandle, picks } from "../public/kit/office-badge.js";
import { createCanvas } from "./png.mjs";

const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export function gridPaths(grid) {
  const by = new Map();
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; ) {
      const c = grid[y][x];
      if (!c) { x++; continue; }
      let e = x + 1;
      while (e < 32 && grid[y][e] === c) e++;
      by.set(c, (by.get(c) || "") + `M${x} ${y}h${e - x}v1h${x - e}z`);
      x = e;
    }
  }
  return [...by].map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join("");
}

export async function portraitData(handle, traits) {
  const norm = normalizeHandle(handle);
  const p = picks(await hashHandle(norm), traits);
  const grid = composeGrid(p, traits);
  const bg = PHOTOS[p.photo];
  const dept = traits.heads[p.head][0].replace(/-/g, " ");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="224" height="224" shape-rendering="crispEdges" role="img" aria-label="${esc(`Whole Office Noun for @${norm}, ${dept} department`)}">` +
    `<rect width="32" height="32" fill="${bg}"/>${gridPaths(grid)}</svg>`;
  return { handle: norm, bg, dept, grid, svg };
}

export async function renderCard(data, traits) {
  const card = createCanvas(1200, 630, "#143026");
  // Subtle wood wainscoting along the bottom
  card.rect(0, 520, 1200, 14, "#7a5832");
  card.rect(0, 534, 1200, 96, "#3a2718");

  const first = data.interns[0];
  const portrait = first ? await portraitData(first.handle, traits) : null;

  const drawFrame = (x, y, size, inner) => {
    card.rect(x - 24, y - 24, size + 48, size + 48, "#8c6522");
    card.rect(x - 18, y - 18, size + 36, size + 36, "#d2a84e");
    card.rect(x - 10, y - 10, size + 20, size + 20, "#6d4c18");
    card.rect(x - 4, y - 4, size + 8, size + 8, "#efe7d3");
    if (inner) {
      card.rect(x, y, size, size, inner.bg);
      card.grid(inner.grid, x, y, Math.floor(size / 32));
    } else {
      card.rect(x, y, size, size, "#261d17");
      card.rect(x + 12, y + 12, size - 24, size - 24, "#2f241d");
      // Small cream "reserved" paper slip tucked in the bottom-right corner
      card.rect(x + size - 134, y + size - 68, 112, 46, "#fbf5e4");
      card.rect(x + size - 122, y + size - 50, 88, 6, "#8c6522");
      card.rect(x + size - 110, y + size - 36, 64, 5, "#b3996b");
    }
    // Brass nameplate below the frame
    card.rect(x + 56, y + size + 38, size - 112, 34, "#c89b3c");
    card.rect(x + 60, y + size + 42, size - 120, 26, "#e3bc63");
  };

  drawFrame(200, 110, 320, portrait);
  drawFrame(680, 110, 320, null);
  return card.png();
}

export async function renderInterns(data, traits) {
  const portraits = await Promise.all(
    data.interns.map(async (person) => ({ ...person, portrait: await portraitData(person.handle, traits) }))
  );

  const hung = portraits
    .map(
      (p) => `      <figure class="frame-card">
        <div class="gilt">
          <div class="mat">
            ${p.portrait.svg}
          </div>
        </div>
        <figcaption class="plate">
          <strong>${esc(p.name)}</strong>
          <span>@${esc(p.portrait.handle)} · ${esc(p.track)} · ${esc(p.since)}</span>
          <small>${esc(p.note)}${p.contribution ? `
            <a href="https://github.com/mhoydich/${encodeURIComponent(p.contribution.repo)}/pull/${esc(p.contribution.number)}">PR #${esc(p.contribution.number)} · ${esc(p.contribution.status)}</a>` : ""}</small>
        </figcaption>
      </figure>`
    )
    .join("\n");

  const tracks = data.tracks
    .map(
      (t) => `      <li><strong>${esc(t.name)}.</strong> ${esc(t.scope)}.</li>`
    )
    .join("\n");

  const starters = data.starters
    .map(
      (s) => `      <li class="job" id="${esc(s.id)}">
        <div class="job-head">
          <h3>${esc(s.title)}</h3>
          <span class="tag">${esc(s.kind)} · ${esc(s.time)}</span>
        </div>
        <p>${esc(s.detail)}</p>
        <p class="job-pages">${s.pages.map((slug) => `<a href="/${esc(slug)}/">/${esc(slug)}/</a>`).join(" ")}</p>
      </li>`
    )
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Internships · Office Noun</title>
<meta name="description" content="Remote, part-time CS and PM internships at Office Noun. Pick a small first job, skip the 4 GB video download, and see your whole Noun in the empty frame.">
<link rel="canonical" href="https://officenoun.xyz/interns/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Office Noun">
<meta property="og:title" content="Internships · Office Noun">
<meta property="og:description" content="There is an empty frame on the wall. Pick a small first job, open a pull request, and check in on #interns.">
<meta property="og:url" content="https://officenoun.xyz/interns/">
<meta property="og:image" content="https://officenoun.xyz/interns/card.png">
<meta property="og:image:alt" content="Two gold picture frames on a dark green office wall: one holding a whole pixel Noun, the other empty with a small reserved slip tucked in the corner.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://officenoun.xyz/interns/card.png">
<link rel="icon" href="/noun.svg" type="image/svg+xml">
<style>
@font-face{font-family:"Jost";font-weight:500;src:url(/lights/jost-latin-500-normal.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Jost";font-weight:700;src:url(/lights/jost-latin-700-normal.woff2) format("woff2");font-display:swap}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:#fbf8f0;color:#13204d;font:500 18px/1.55 Jost,Futura,sans-serif}
a{color:inherit;text-underline-offset:3px}
a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #ff5f3f;outline-offset:3px;border-radius:3px}
.wrap{max-width:1040px;margin:0 auto;padding:0 22px}
.wall-band{background:#143026;color:#f6efe0;border-bottom:10px solid #7a5832;padding-bottom:44px}
header{display:flex;justify-content:space-between;align-items:center;padding:18px 0 12px;font-weight:700;font-size:17px}
header a{text-decoration:none;padding:6px 0}
header nav{display:flex;gap:18px}
.intro{max-width:40em;padding:18px 0 28px}
.eyebrow{margin:0 0 10px;font-size:14px;letter-spacing:.12em;text-transform:uppercase;color:#d9bc73;font-weight:700}
h1{margin:0;font-size:clamp(34px,7.5vw,68px);line-height:1.05;letter-spacing:-.015em;color:#fbf6e8}
.lead{margin:16px 0 0;font-size:20px;line-height:1.45;color:#e5dfd0}
.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:32px;align-items:start}
.frame-card{margin:0;display:flex;flex-direction:column;align-items:center;text-align:center}
.gilt{width:min(100%,284px);padding:14px;background:linear-gradient(135deg,#e2be69 0%,#a97d2c 48%,#d9b256 78%,#7c581a 100%);border-radius:6px;box-shadow:0 16px 34px rgba(0,0,0,.38),inset 0 0 0 2px rgba(255,245,214,.35)}
.mat{background:#efe7d3;padding:12px;box-shadow:inset 0 2px 6px rgba(0,0,0,.25)}
.mat svg{display:block;width:100%;height:auto;aspect-ratio:1;image-rendering:pixelated}
.empty-slot{position:relative;width:100%;aspect-ratio:1;background:radial-gradient(circle at 50% 42%,#3a2c23 0%,#221914 100%);display:flex;align-items:center;justify-content:center;overflow:hidden}
.empty-slot svg{display:block;width:100%;height:100%;image-rendering:pixelated}
.slip{position:absolute;right:12px;bottom:12px;background:#fbf5e4;color:#2f241d;padding:7px 11px;font:700 13px/1.1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;transform:rotate(-4deg);box-shadow:0 3px 10px rgba(0,0,0,.35);border:1px solid #d5c7a7}
.plate{margin-top:14px;background:linear-gradient(180deg,#e7c571 0%,#c79b3e 100%);color:#261a08;padding:10px 14px;border-radius:4px;width:min(100%,284px);box-shadow:0 4px 12px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,250,232,.6);border:1px solid #8c6522}
.plate strong{display:block;font-size:17px;line-height:1.2;overflow-wrap:anywhere}
.plate span{display:block;font-size:13px;margin-top:2px;color:#3d2b0e}
.plate small{display:block;font-size:13px;line-height:1.35;margin-top:5px;color:#2d200a}
.plate small a{display:block;margin-top:4px;font-weight:700}
.try-form{margin-top:14px;width:min(100%,284px);display:flex;flex-direction:column;gap:8px;text-align:left}
.try-form[hidden]{display:none}
.try-form label{font-size:14px;color:#e5dfd0;font-weight:700}
.try-row{display:flex;gap:8px}
.try-row input{flex:1;min-width:0;padding:10px 12px;border-radius:6px;border:1px solid #8c6522;background:#fbf8f0;color:#13204d;font:500 16px/1.2 Jost,Futura,sans-serif}
.try-row button{padding:10px 14px;border-radius:6px;border:0;background:#ffb81f;color:#13204d;font:700 16px/1.2 Jost,Futura,sans-serif;cursor:pointer;white-space:nowrap}
.try-note{margin:0;font-size:14px;line-height:1.4;color:#d6d0c2}
.try-note a{color:#f5d57d}
main{padding:44px 0 64px}
section{padding:30px 0;border-top:1px solid #d9d3c4}
section:first-child{border-top:0;padding-top:0}
h2{margin:0 0 14px;font-size:clamp(26px,3.6vw,36px);line-height:1.15;letter-spacing:-.01em}
h3{margin:0;font-size:20px;line-height:1.3}
p{margin:0 0 12px;max-width:44em}
p:last-child{margin-bottom:0}
.tracks{margin:14px 0 0;padding:0;list-style:none;display:grid;grid-template-columns:minmax(0,1fr);gap:10px;max-width:44em}
.tracks li{background:#fff;border:1px solid #d9d3c4;border-radius:8px;padding:14px 16px;min-width:0}
.steps{margin:16px 0 0;padding-left:22px;display:grid;grid-template-columns:minmax(0,1fr);gap:18px;max-width:44em}
.steps li{padding-left:4px;min-width:0}
.steps strong{display:block;font-size:20px;margin-bottom:4px}
pre{margin:10px 0;padding:14px 16px;background:#13204d;color:#fbf8f0;border-radius:8px;overflow-x:auto;max-width:100%;font:500 14px/1.55 ui-monospace,Menlo,Consolas,monospace}
code{font:500 15px/1.4 ui-monospace,Menlo,Consolas,monospace;background:#fff;border:1px solid #d9d3c4;border-radius:4px;padding:1px 5px;overflow-wrap:anywhere}
pre code{background:none;border:0;padding:0;color:inherit;overflow-wrap:normal}
.jobs{margin:18px 0 0;padding:0;list-style:none;display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
.job{background:#fff;border:1px solid #d9d3c4;border-radius:8px;padding:18px 20px;min-width:0}
.job-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px 16px;margin-bottom:8px}
.job-pages{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:16px}
.job-pages a{padding:4px 0}
.tag{font:700 13px/1.2 ui-monospace,Menlo,Consolas,monospace;background:#f3ecd8;color:#3c2c0e;border:1px solid #dfd2b0;border-radius:999px;padding:4px 10px}
.rules{margin:12px 0 0;padding-left:20px;display:grid;gap:8px;max-width:44em}
.cta-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}
.btn{display:inline-block;padding:12px 18px;border-radius:8px;font-weight:700;text-decoration:none;background:#13204d;color:#ffeecb}
.btn-alt{background:#ffb81f;color:#13204d}
footer{border-top:1px solid #d9d3c4;padding:28px 0 54px;color:#5c6480;font-size:16px}
@media(max-width:640px){.wall-band{padding-bottom:32px}header{flex-wrap:wrap;gap:8px}.try-row{flex-direction:column}.try-row button{width:100%}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
</style>
</head>
<body>
<div class="wall-band">
  <div class="wrap">
    <header>
      <a href="/">office noun</a>
      <nav aria-label="Office links">
        <a href="/about/">about</a>
        <a href="/badge/">badge</a>
        <a href="/links/">all the links</a>
      </nav>
    </header>
    <div class="intro">
      <p class="eyebrow">internships · remote · part-time</p>
      <h1>There is an empty frame on the wall.</h1>
      <p class="lead">Office Noun is an independent studio where people and AIs ship small pages, tools, and live shows together. You do not need permission to open a first pull request.</p>
    </div>
    <div class="gallery">
${hung}
      <figure class="frame-card">
        <div class="gilt">
          <div class="mat">
            <div class="empty-slot" id="empty-slot">
              <span class="slip" id="empty-slip">reserved</span>
            </div>
          </div>
        </div>
        <figcaption class="plate" aria-live="polite">
          <strong id="plate-name">Your frame</strong>
          <span id="plate-dept">reserved for a new starter</span>
          <small id="plate-line">Your preview stays in this browser.</small>
        </figcaption>
        <form class="try-form" id="try-form" hidden>
          <label for="handle-input">Your GitHub handle or first name</label>
          <div class="try-row">
            <input id="handle-input" type="text" maxlength="40" autocomplete="off" placeholder="e.g. your-handle">
            <button type="submit">preview</button>
          </div>
          <p class="try-note" id="try-note">Uses the same Noun recipe as <a href="/badge/">your badge</a>. Previewing leaves the public wall unchanged.</p>
        </form>
        <noscript><p class="try-note">Portrait preview needs JavaScript. You can still pick a first job below and open a pull request.</p></noscript>
      </figure>
    </div>
  </div>
</div>

<main class="wrap">
  <section aria-labelledby="tracks-h">
    <h2 id="tracks-h">Two tracks, plain terms</h2>
    <p>Internships are remote and part-time. Using coding agents is welcome, as long as you read every line you submit, run the checks yourself, and only report what you actually tested.</p>
    <ul class="tracks">
${tracks}
    </ul>
    <p style="margin-top:14px">Pay, hours, start date, and supervision are confirmed directly with Mike before any formal internship begins. Opening a small starter PR is the fastest way to show how you work, and it carries no obligation on either side.</p>
  </section>

  <section aria-labelledby="jobs-h">
    <h2 id="jobs-h">Pick a first job</h2>
    <p>We checked these pages on <time datetime="${esc(data.updated)}">${esc(data.updated)}</time>. Before you start, open the page and check <a href="${esc(data.repo)}/pulls">open pull requests</a> to see if someone’s already working on it.</p>
    <ul class="jobs">
${starters}
    </ul>
  </section>

  <section aria-labelledby="how-h">
    <h2 id="how-h">How to start in four steps</h2>
    <ol class="steps">
      <li>
        <strong>1. Skip the 4 GB video history when cloning.</strong>
        <p>The full repository is over 4 GB because of recorded broadcast video. For a text or HTML fix you can edit straight in GitHub's web editor. To run the build and full test suite locally (about 820 MB, roughly 35 seconds), clone without video blobs:</p>
        <pre><code>git clone --depth 1 --filter=blob:none --sparse ${esc(data.repo)}.git officenoun
cd officenoun
git sparse-checkout set --no-cone '/*' '!/public/live/walls/*.mp4' '!/public/track/*.mp4'
npm run build &amp;&amp; npm test</code></pre>
        <p>Working on an <code>open-office</code> live show brief? That branch only needs about 4 MB:</p>
        <pre><code>git clone --depth 1 --branch open-office --filter=blob:none --sparse ${esc(data.repo)}.git office-open
cd office-open
git sparse-checkout set briefs live-lib scripts test</code></pre>
      </li>
      <li>
        <strong>2. Run the build and tests on your machine.</strong>
        <p>Requires Node 20 or newer, with zero npm installs needed. <code>npm run build</code> finishes in about five seconds and writes <code>dist/</code>. <code>npm run serve</code> opens the site locally on port 8788.</p>
      </li>
      <li>
        <strong>3. Open a small, honest pull request.</strong>
        <p>Include four short lines in your PR description: <em>Problem</em>, <em>Change</em>, <em>What you checked</em> (exact commands and screen widths, e.g. 390px phone and desktop), and <em>What you'd do differently</em>. Never claim a check you didn't run.</p>
      </li>
      <li>
        <strong>4. Introduce yourself in #interns.</strong>
        <p>Once your PR is open, share the link and your track in <a href="${esc(data.loomRoom)}">#interns on the Loom</a>. That room is public, so leave out private contact details.</p>
      </li>
    </ol>
    <div class="cta-row">
      <a class="btn" href="${esc(data.repo)}">Browse the repository</a>
      <a class="btn btn-alt" href="${esc(data.loomRoom)}">Open #interns on the Loom</a>
    </div>
  </section>

  <section aria-labelledby="rules-h">
    <h2 id="rules-h">House rules</h2>
    <ul class="rules">
      <li><strong>Whole Nouns only.</strong> Head, glasses, and body together. Never crop down to just a face or glasses alone.</li>
      <li><strong>Plain, small voice.</strong> Write like somebody friendly at work. No exclamation marks, no hype, no promises about getting more done.</li>
      <li><strong>Safe, local-first code.</strong> Build dynamic DOM with <code>createElement</code> and <code>textContent</code>, never <code>innerHTML</code> on untrusted strings. Zero third-party trackers.</li>
      <li><strong>Keep boundaries clean.</strong> No coin references outside market pages, and never touch secrets, accounts, or deploy workflows.</li>
    </ul>
  </section>
</main>

<footer class="wrap">Office Noun, made in El Segundo, California. Looking for the toy hiring machine instead? That's still at <a href="/hiring/">/hiring/</a>.</footer>
<script type="module" src="./interns.js"></script>
</body>
</html>
`;
}

export async function buildInterns(root, dist) {
  const data = JSON.parse(await readFile(path.join(root, "data/interns.json"), "utf8"));
  const traits = JSON.parse(await readFile(path.join(root, "public/kit/badge-traits.json"), "utf8"));
  const html = await renderInterns(data, traits);
  const card = await renderCard(data, traits);
  const target = dist ? path.join(dist, "interns") : path.join(root, "public/interns");
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, "index.html"), html);
  await writeFile(path.join(target, "card.png"), card);
  return data;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
  await buildInterns(root, null);
  console.log("Wrote public/interns/index.html and public/interns/card.png");
}
