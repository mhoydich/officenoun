// A page for each picture on our walls: a twenty-second film of it, who made it, and when the owl gets to it next.
//   node scripts/pieces.mjs
// It reads data/pieces.json and writes public/piece/. The share pictures (public/piece/pics) come off the film itself.
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const at = (p) => new URL("../" + p, import.meta.url);
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const day = (iso) => { const [, m, d] = iso.split("-").map(Number); return MONTHS[m - 1] + " " + d; };
/* a skeleton's title is eight emoji, so in a sentence he's "a skeleton" */
export const said = (p) => (p.kind === "skeleton" ? "A skeleton" : p.name);
export const home = (p) => (p.x[0] ? "https://x.com/" + p.x[0] : p.site || p.shop || p.link);

const { people } = JSON.parse(await readFile(at("data/by.json"), "utf8"));
/* everybody who made this one, if they've got a page */
export const whose = (p) => people.filter((o) => o.pieces.includes(p.slug));
const credit = (p) => { const w = whose(p); return w.length > 1 ? w.map((o) => `<a href="/by/${o.slug}/">${esc(o.name)}</a>`).join(" and ") : `<a href="${w.length ? `/by/${w[0].slug}/` : esc(home(p))}">${esc(p.by)}</a>`; };
export const head = ({ title, say, url, og, line, pic, alt, css, size = [1280, 720], nav = '<a href="/live/walls/">the walls, live</a>' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(say)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(og)}">
<meta property="og:description" content="${esc(line)}">
<meta property="og:image" content="${pic}">
<meta property="og:image:width" content="${size[0]}">
<meta property="og:image:height" content="${size[1]}">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="${css}piece.css">
</head>
<body>
<header><a href="/">office noun</a>${nav}</header>
`;
export const foot = `<footer>
  <p>The pictures belong to the artists who made them. We only own a copy of each. The owl, the wall and the music are ours, and they're cc0. The owl's lines are written by an AI at the office. He's official Nouns art, not affiliated with Nouns DAO.</p>
</footer>
`;

// A note is about one work. An artist without a confirmed page still gets their own film and link.
function letter(p) {
  const [maker] = whose(p);
  if (!p.thanks) {
    return `<p>Hello, and thank you for making it. ${maker ? `There's <a href="/by/${maker.slug}/">a page for you</a>, with a photo of the whole office standing in front of ${maker.pieces.length > 1 ? "everything of yours" : "it"}. The photo and the film are yours to use.` : "The film's yours to use however you like."}</p>`;
  }
  const keep = maker
    ? `<a href="/by/${maker.slug}/#turn">Here’s your photo with the office.</a> The photo and film are yours to use.`
    : "The film’s yours to use however you like.";
  return `<p><span id="thanks">${esc(p.thanks)}</span></p>
      <p>${keep} <button type="button" id="copy-note" hidden>Copy this note</button></p>`;
}

export function page(p, before, after, film) {
  const url = "https://officenoun.xyz/piece/" + p.slug + "/", clip = film + "/clip/" + p.slug + ".mp4", came = p.how === "gift" ? "It was a present, on " + day(p.on) + "." : "It's been on our wall since " + day(p.on) + ".";
  const post = "https://x.com/intent/tweet?text=" + encodeURIComponent(`${p.kind === "skeleton" ? "a skeleton" : p.name}, by ${p.by}, on the wall at @officenoun`) + "&url=" + encodeURIComponent(url);
  return head({ title: p.kind === "skeleton" ? `A skeleton by ${p.by}: ${p.name} · Office Noun` : `${said(p)}, by ${p.by} · Office Noun`, say: p.kind === "skeleton" ? `A twenty-second film of a skeleton by ${p.by}. The owl says: ${p.line} ${came}` : `A twenty-second film of ${p.name}, by ${p.by}. ${came}`, url, og: `${said(p)}, by ${p.by}`, line: p.line, pic: "https://officenoun.xyz/piece/pics/" + p.slug + ".jpg", alt: `${said(p)} by ${p.by}, framed under a lamp, with an owl standing guard`, css: "../" }) + `<main${p.soon || p.off ? "" : ` data-slug="${p.slug}"`} data-film="${film}">
  <div class="film"><video id="v" src="${clip}" poster="../pics/${p.slug}.jpg" width="1280" height="720" muted loop autoplay playsinline preload="metadata" aria-label="${esc(said(p) + " by " + p.by)}, on the wall, with the owl's two lines about it"></video></div>
  <div class="text">
    <button type="button" id="s">Turn the sound on</button>
    <h1><a href="${esc(p.link)}">${esc(p.name)}</a></h1>
    <p class="by">${p.did ? p.did + " " : ""}by ${credit(p)}${p.for ? `, for <a href="${esc(p.for[1])}">${esc(p.for[0])}</a>` : ""}</p>
    <p class="owl">${esc(p.line)} ${esc(p.know)}</p>
    <p class="do">${p.play ? `<a class="b" id="toy" href="${film}/real/${p.slug}/"${p.tall ? " data-tall" : ""}${p.size ? ` data-size="${p.size}"` : ""}>${esc(p.play[0])}</a>` : ""}<a class="b" href="${esc(post)}">Post it</a><a class="b" href="${clip}?save">Save the film</a></p>
    <p class="next">${came} ${p.off ? "" : p.soon ? `It's new, so it isn't in <a href="${film}/">the long film</a> yet.` : `<span id="next">The owl walks past it about once an hour on <a href="${film}/">the long film</a>.</span>`}</p>
    <section class="yours">
      <h2>Is this one yours?</h2>
      ${letter(p)}
      <p>If something's wrong, or you'd rather it wasn't here, tell <a href="https://x.com/officenoun">@officenoun</a> and we'll fix it the same day.</p>
    </section>
    <nav aria-label="Other pieces"><a href="../${before.slug}/" rel="prev"><span>the one before</span>${esc(before.name)}</a><a href="../${after.slug}/" rel="next"><span>the one after</span>${esc(after.name)}</a></nav>
    <p class="all"><a href="../">Everybody on the wall</a></p>
  </div>
</main>
${foot}<script src="../piece.js" defer></script>
</body>
</html>
`;
}

const NUM = "none one two three four five six seven eight nine ten eleven twelve".split(" ");
/* the ones that do something when you touch them */
const Big = (t) => t[0].toUpperCase() + t.slice(1);
export const toys = (pieces) => { const all = pieces.filter((p) => p.play); return `<h2 class="try">${Big(NUM[all.length] ?? String(all.length))} of them do something when you touch them</h2>
  <ul class="toys">
${all.map((p) => `    <li><a href="${p.slug}/#play"><img src="/wall/art/${p.pic}" alt="" width="160" height="160"${p === all[0] || p === all[1] || p === all[2] ? "" : ' loading="lazy"'}><b>${esc(Big(p.play[1]))}</b><span>by ${esc(p.by)}</span></a></li>`).join("\n")}
  </ul>`; };

export function index(pieces) {
  const by = new Map(); for (const p of pieces) { const w = whose(p), k = w.length === 1 ? w[0].name : p.by; by.set(k, [...(by.get(k) ?? []), p]); }
  const folk = [...by].sort(([a], [b]) => a.localeCompare(b, "en", { sensitivity: "base" }));
  return head({ title: "Is one of these yours? · Office Noun", say: `Everybody whose work is on our walls: ${pieces.length} pieces by ${folk.length} makers, with a twenty-second film of each. If one's yours, the film's yours to use.`, url: "https://officenoun.xyz/piece/", og: "if you made one of these: hello.", line: `${pieces.length} pieces by ${folk.length} makers, and a twenty-second film of each one.`, pic: "https://officenoun.xyz/piece/pics/hello.jpg", alt: "The words: if you made one of these, hello. An owl stands underneath in a dark corridor", css: "" }) + `<main class="list">
  <h1>Is one of these yours?</h1>
  <p class="owl">This is everybody whose work is on our walls. Everybody has a page, with a photo of the whole office standing in front of what they made. If one's yours, it's yours to use.</p>
  <p class="find"><label for="q">Find your name</label><input id="q" type="search" autocomplete="off" spellcheck="false"></p>
  <div id="rest">
  <p class="owl"><a href="/by/">Most of them own each other's work</a>, and you can play it like a harp.</p>
  ${toys(pieces)}
  </div>
  <ul id="folk">
${folk.map(([who, ps]) => `    <li${ps.length > 1 ? ' class="many"' : ""} data-q="${esc([who, ...ps[0].x, ...ps.map((p) => p.name)].join(" ").toLowerCase())}"><h2>${whose(ps[0]).length === 1 ? `<a href="/by/${whose(ps[0])[0].slug}/">${esc(whose(ps[0])[0].name)}</a>` : esc(who)}</h2><p>${ps.map((p) => `<a href="${p.slug}/"><img src="/wall/art/${p.pic}" alt="" width="160" height="160" loading="lazy"><span>${esc(p.name)}</span></a>`).join("")}</p></li>`).join("\n")}
  </ul>
  <p id="none" hidden>Nobody by that name yet.</p>
</main>
${foot}<script src="piece.js" defer></script>
</body>
</html>
`;
}

export async function write() {
  const { pieces, film } = JSON.parse(await readFile(at("data/pieces.json"), "utf8")), keep = new Set(["pics", ...pieces.map((p) => p.slug)]);
  for (const e of await readdir(at("public/piece/"), { withFileTypes: true })) if (e.isDirectory() && !keep.has(e.name)) await rm(at("public/piece/" + e.name), { recursive: true });
  for (const [i, p] of pieces.entries()) { await mkdir(at("public/piece/" + p.slug + "/"), { recursive: true }); await writeFile(at("public/piece/" + p.slug + "/index.html"), page(p, pieces.at(i - 1), pieces[(i + 1) % pieces.length], film)); }
  await writeFile(at("public/piece/index.html"), index(pieces)); return pieces.length;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) console.log(await write(), "pages");
