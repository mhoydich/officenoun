// /linkedin/: the collared-shirt publishing desk for linkedin.com/company/officenoun/.
// Renders the custom 1128x191 LinkedIn banner, office-safe rules from docs/social-weave.md,
// one-click copy post drafts from data/linkedin-queue.json, and /linkedin/queue.json.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { assertOfficeSafe } from "./linkedin-desk.mjs";

const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export function linkedinPage(queue, siteUrl) {
  const { page, posts } = queue;
  for (const p of posts) assertOfficeSafe(p.text);

  const cards = posts
    .map((p, i) => {
      const shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(p.link)}`;
      const statusLabel = p.status === "published" ? "published" : p.status === "staged-in-buffer" ? "staged in buffer" : "ready for review";
      const imgRel = p.image.startsWith(siteUrl + "/") ? "/" + p.image.slice(siteUrl.length + 1) : p.image;
      return `    <article class="post-card" id="post-${esc(p.id)}">
      <div class="post-head">
        <span class="num">0${i + 1}</span>
        <div>
          <h2>${esc(p.title)}</h2>
          <p class="meta"><span>${esc(p.id)}</span> · <span class="badge">${esc(statusLabel)}</span> · <a href="${esc(p.link)}" rel="noopener">target page ↗</a></p>
        </div>
      </div>
      <div class="post-grid">
        <figure class="card-art">
          <img src="${esc(imgRel)}" alt="${esc(p.alt)}" loading="lazy">
          <figcaption><a href="${esc(imgRel)}" download>Download PNG card ↓</a></figcaption>
        </figure>
        <div class="copy-box">
          <pre class="post-text" id="text-${esc(p.id)}">${esc(p.text)}</pre>
          <div class="actions">
            <button type="button" class="btn primary" data-copy="text-${esc(p.id)}">Copy post text</button>
            <a class="btn" href="${esc(shareUrl)}" target="_blank" rel="noopener">Share link on LinkedIn ↗</a>
            <a class="btn" href="${esc(page.url)}" target="_blank" rel="noopener">Open Company Page ↗</a>
          </div>
          <p class="status-msg" id="msg-${esc(p.id)}" role="status"></p>
        </div>
      </div>
    </article>`;
    })
    .join("\n");

  const rulesHtml = page.rules.map((r) => `      <li>${esc(r)}</li>`).join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>the collared-shirt desk · Office Noun on LinkedIn</title>
<meta name="description" content="Office Noun's office-safe LinkedIn publishing desk: 1128x191 company banner, ready-to-publish CC0 post drafts, editorial rules, and Buffer + LinkedIn API CLI.">
<link rel="canonical" href="${esc(siteUrl)}/linkedin/">
<meta property="og:image" content="${esc(siteUrl)}/linkedin/card-annual-report.png">
<meta name="theme-color" content="#13204d">
<style>
@font-face{font-family:Jost;font-weight:500;font-display:swap;src:url(/lights/jost-latin-500-normal.woff2) format("woff2")}
@font-face{font-family:Jost;font-weight:700;font-display:swap;src:url(/lights/jost-latin-700-normal.woff2) format("woff2")}
*{box-sizing:border-box;margin:0;padding:0}
body{background:#13204d;color:#ffeecb;font:500 17px/1.5 Jost,Futura,"Century Gothic",sans-serif}
a{color:inherit}
a:focus-visible,button:focus-visible{outline:3px solid #ffb81f;outline-offset:2px}
.wrap{max-width:1080px;margin:0 auto;padding:0 clamp(16px,4vw,40px)}
header{border-bottom:4px solid #0b1533;padding:clamp(28px,5vw,56px) 0 28px}
.kicker{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#79d3bd;margin-bottom:10px}
h1{font-size:clamp(40px,7vw,86px);line-height:.96;letter-spacing:-.04em;margin-bottom:14px}
.deck{font-size:clamp(18px,2.2vw,23px);color:#c7d5f7;max-width:62ch;margin-bottom:18px}
.top-links{display:flex;flex-wrap:wrap;gap:10px}
.btn{display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border:2px solid #79d3bd;background:#0b1533;color:#ffeecb;font:700 14px/1 Jost,sans-serif;text-decoration:none;cursor:pointer}
.btn:hover{background:#79d3bd;color:#0b1533}
.btn.primary{background:#ffb81f;border-color:#ffb81f;color:#0b1533}
.btn.primary:hover{background:#ffeecb;border-color:#ffeecb}
section{padding:36px 0;border-bottom:2px solid #1e316f}
.sec-title{font-size:clamp(24px,3.2vw,34px);letter-spacing:-.02em;margin-bottom:12px;color:#ffb81f}
.banner-frame{background:#0b1533;border:3px solid #283d7e;padding:14px;margin:14px 0}
.banner-frame img{display:block;width:100%;height:auto;border:1px solid #283d7e}
.rules{background:#0b1533;border-left:5px solid #ff5f3f;padding:18px 22px;margin-top:16px}
.rules ul{margin-left:18px;display:grid;gap:8px;color:#ffeecb}
.post-card{background:#0b1533;border:2px solid #283d7e;padding:22px;margin-top:22px}
.post-head{display:flex;gap:14px;align-items:flex-start;margin-bottom:16px}
.num{background:#79d3bd;color:#0b1533;font:700 18px/1 ui-monospace,monospace;padding:8px 10px}
.post-head h2{font-size:clamp(20px,2.5vw,28px);line-height:1.15;color:#ffeecb}
.meta{font-family:ui-monospace,monospace;font-size:12.5px;color:#8fb4ff;margin-top:4px}
.badge{display:inline-block;padding:2px 7px;background:#1e316f;color:#ffb81f;text-transform:uppercase;font-size:11px}
.post-grid{display:grid;grid-template-columns:1fr;gap:18px}
@media(min-width:860px){.post-grid{grid-template-columns:minmax(0,5fr) minmax(0,7fr)}}
.card-art img{display:block;width:100%;height:auto;border:2px solid #283d7e}
.card-art figcaption{margin-top:8px;font-family:ui-monospace,monospace;font-size:12.5px;color:#79d3bd}
.post-text{white-space:pre-wrap;word-break:break-word;background:#13204d;border:1px solid #283d7e;padding:16px;font:500 15px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;color:#ffeecb;margin-bottom:12px}
.actions{display:flex;flex-wrap:wrap;gap:8px}
.status-msg{font-family:ui-monospace,monospace;font-size:12.5px;color:#79d3bd;min-height:18px;margin-top:6px}
.cli-box{background:#0b1533;border:2px solid #283d7e;padding:18px;overflow-x:auto;font:500 13.5px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;color:#79d3bd}
footer{padding:30px 0 48px;color:#8fb4ff;font-size:14.5px}
</style>
</head>
<body>
<header>
  <div class="wrap">
    <div class="kicker">OFFICE NOUN · COLLARED-SHIRT PUBLISHING DESK</div>
    <h1>the linkedin desk.</h1>
    <p class="deck">the same office in a collared shirt. custom 1128×191 cover art, five office-safe post drafts ready for review, and the Buffer + LinkedIn API publishing CLI.</p>
    <div class="top-links">
      <a class="btn primary" href="${esc(page.url)}" target="_blank" rel="noopener">Open linkedin.com/company/officenoun ↗</a>
      <a class="btn" href="/linkedin/banner-1128x191.png" download>Download 1128×191 Banner ↓</a>
      <a class="btn" href="/linkedin/queue.json">Machine JSON Queue</a>
      <a class="btn" href="/everywhere/">Everywhere We Are</a>
      <a class="btn" href="/">Back to the Office</a>
    </div>
  </div>
</header>

<main class="wrap">
  <section aria-labelledby="banner-heading">
    <h2 class="sec-title" id="banner-heading">1. Custom Company Page Cover Banner (1128 × 191)</h2>
    <p>Sized to LinkedIn's exact company-cover spec with the lower-left 220px kept clear for the overlapping Noun avatar logo.</p>
    <div class="banner-frame">
      <img src="/linkedin/banner-1128x191.png" width="1128" height="191" alt="Office Noun 1128x191 LinkedIn banner showing deep navy grid, OFFICE NOUN title, and four official CC0 Office Nouns on the right.">
    </div>
    <div class="rules">
      <strong>Editorial Guardrails (from <code>docs/social-weave.md</code>)</strong>
      <ul>
${rulesHtml}
      </ul>
    </div>
  </section>

  <section aria-labelledby="queue-heading">
    <h2 class="sec-title" id="queue-heading">2. Five Office-Safe Post Drafts Ready to Publish</h2>
    <p>Every post below passes the automated coin/ticker/contract-address guardrail and credits the drafting agent and human review.</p>
${cards}
  </section>

  <section aria-labelledby="cli-heading">
    <h2 class="sec-title" id="cli-heading">3. Automated Publishing CLI (Buffer GraphQL or Direct LinkedIn REST)</h2>
    <p style="margin-bottom:12px">Run locally or from an authorized agent environment using either <code>BUFFER_API_KEY</code> (official <code>docs/social-weave.md</code> route) or <code>LINKEDIN_ACCESS_TOKEN</code>:</p>
    <pre class="cli-box"># Verify all drafts pass office-safe guardrails
node scripts/linkedin-desk.mjs list

# Route A: Buffer GraphQL API (recommended in docs/social-weave.md)
node scripts/linkedin-desk.mjs buffer-status
node scripts/linkedin-desk.mjs buffer-draft --id 2026-12-23-annual-report --channel &lt;CHANNEL_ID&gt;
node scripts/linkedin-desk.mjs buffer-queue --id 2026-12-23-annual-report --channel &lt;CHANNEL_ID&gt;

# Route B: Direct LinkedIn REST Posts API (w_organization_social)
node scripts/linkedin-desk.mjs linkedin-whoami
node scripts/linkedin-desk.mjs linkedin-publish --id 2026-12-23-annual-report --dry
node scripts/linkedin-desk.mjs linkedin-publish --id 2026-12-23-annual-report --org urn:li:organization:&lt;ID&gt;</pre>
  </section>
</main>

<footer class="wrap">
  <a href="/">office noun</a> · <a href="/everywhere/">everywhere</a> · <a href="https://pointcast.xyz/ues/office-noun-froggo-pump">UES Case 06</a> · CC0 · not affiliated with Nouns DAO.
</footer>

<script>
document.addEventListener("click", function (ev) {
  var btn = ev.target.closest("button[data-copy]");
  if (!btn) return;
  var el = document.getElementById(btn.dataset.copy);
  var msg = document.getElementById(btn.dataset.copy.replace(/^text-/, "msg-"));
  if (!el) return;
  var text = el.textContent;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () {
      if (msg) msg.textContent = "Copied post text to clipboard — ready to paste into LinkedIn.";
    });
  }
});
</script>
</body>
</html>
`;
}

export async function buildLinkedin(root, distDir, siteUrl) {
  const queue = JSON.parse(await readFile(path.join(root, "data/linkedin-queue.json"), "utf8"));
  const site = siteUrl ?? JSON.parse(await readFile(path.join(root, "site.config.json"), "utf8")).siteUrl;
  const dir = path.join(distDir, "linkedin");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), linkedinPage(queue, site));
  await writeFile(path.join(dir, "queue.json"), JSON.stringify(queue, null, 2) + "\n");
  return queue.posts.length;
}
