// A page for each person on our walls: everything of theirs we have, a photo of the office standing in front of it, who else
// here owns something they made, and where they started.
//   node scripts/by.mjs
// It reads data/by.json, data/pieces.json, data/art-notes.json and public/live/walls/art.json, and writes public/by/.
// It writes public/going-once/people.json too, so whoever's on our wall gets a room when they hold an auction.
import { access, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { day, esc, foot, head, said } from "./pieces.mjs";
const at = (p) => new URL("../" + p, import.meta.url), json = async (p) => JSON.parse(await readFile(at(p), "utf8"));
const N = "none one two three four five six seven eight nine ten eleven twelve".split(" "), count = (n) => N[n] ?? String(n), big = (s) => s[0].toUpperCase() + s.slice(1);
const MONTHS = "January February March April May June July August September October November December".split(" ");
export const month = (iso) => MONTHS[Number(iso.slice(5, 7)) - 1] + " " + iso.slice(0, 4);
/* a sentence that ends in a name, when the name might end in a full stop already */
const stop = (s) => (s.endsWith(".") ? s : s + ".");
const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
/* who's in the photo. most of them are what they look like */
const AKA = { owl: "the owl", unicorn: "a unicorn", "bigfoot-yeti": "a yeti", "baseball-gameball": "a baseball", "bubble-speech": "a speech bubble", bubblegum: "some bubblegum", "burger-dollarmenu": "a burger", "chart-bars": "a bar chart", chefhat: "a chef's hat", chips: "some chips", coffeebean: "a coffee bean", "console-handheld": "a game console", cordlessphone: "a cordless phone", "cotton-candy": "some cotton candy", cottonball: "a cotton ball", "crt-bsod": "an old monitor", "diamond-blue": "a diamond", dictionary: "a dictionary", dino: "a dinosaur", dna: "some dna", ducky: "a rubber duck", earth: "the earth", faberge: "a fabergé egg", "factory-dark": "a factory", "film-strip": "a strip of film", fir: "a fir tree", firehydrant: "a fire hydrant", garlic: "some garlic", "glasses-big": "a big pair of glasses", goldcoin: "a gold coin", hair: "somebody's hair", highheel: "a high heel", "horse-deepfried": "a horse, deep fried", hotdog: "a hot dog", jupiter: "jupiter", ketchup: "the ketchup", lint: "some lint", moon: "the moon", "mountain-snowcap": "a mountain", mustard: "the mustard", noodles: "some noodles", "pencil-tip": "a pencil", piggybank: "a piggy bank", pirateship: "a pirate ship", queencrown: "a queen's crown", rangefinder: "a camera", rgb: "red, green and blue", saguaro: "a cactus", "sand-castle": "a sandcastle", saturn: "saturn", "shrimp-tempura": "a tempura shrimp", "star-sparkles": "a star", sunset: "the sunset", "taco-classic": "a taco", thumbsup: "a thumb", "toiletpaper-full": "a toilet roll", "toothbrush-fresh": "a toothbrush", treasurechest: "a treasure chest", turing: "a turing machine", void: "the void", wallsafe: "a safe", washingmachine: "a washing machine", blackhole: "a black hole", cassettetape: "a cassette", "green-snake": "a snake", abstract: "something abstract", "lightning-bolt": "a lightning bolt" };
export const called = (h) => AKA[h] ?? (/^[aeiou]/.test(h) ? "an " : "a ") + h.replaceAll("-", " ");
/* whose auctions get a room at officenoun.xyz/going-once: everybody on our wall who sells on Tezos */
export const sellers = (people) => JSON.stringify({ people: people.filter((p) => /^(tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}$/.test(p.wallet || "")).map((p) => ({ name: p.name, wallet: p.wallet })) }, null, 0).replaceAll("},{", "},\n{") + "\n";
const copy = (c, t) => (c.slice(3, 11) + "-" + t.slice(0, 16)).toLowerCase() + ".webp";

/** Everything the pages need, joined up. */
export async function gather() {
  const [{ people, moved = {} }, { pieces, film }, notes, art] = await Promise.all(["data/by.json", "data/pieces.json", "data/art-notes.json", "public/live/walls/art.json"].map(json));
  const small = new Map(); for (const d of ["by/small", "live/walls/small"]) for (const f of await readdir(at("public/" + d + "/"))) small.set(f, "/" + d + "/" + f); const bySlug = new Map(pieces.map((p) => [p.slug, p])), noted = new Map(notes.pieces.map((p) => [p.c + "/" + p.t, p])), live = new Map(art.pieces.map((p) => [p.c + "/" + p.t, p]));
  const seat = art.people.map((r) => people.find((p) => p.wallet && r.w.includes(p.wallet)) ?? null);
  // somebody who came after that list was read brings a shelf of their own: their first, their newest, who they own something by (has) and who owns something of theirs (by). it's left alone once the list has them
  const late = people.filter((p) => p.shelf && !seat.includes(p)), who = (slugs) => slugs.map((s) => people.find((p) => p.slug === s)).filter(Boolean);
  return { film, moved, people: people.map((p) => {
    const mine = p.pieces.map((s) => bySlug.get(s)), i = seat.indexOf(p), r = art.people[i] ?? (late.includes(p) ? p.shelf : undefined), maker = noted.get(mine[0].c + "/" + mine[0].t).by.map((b) => notes.makers[b]).find((m) => (m.x ?? null) === p.x) ?? {};
    const ours = new Set(mine.map((q) => q.c + "/" + q.t)), seen = new Set(ours), works = [];
    const add = (c, t, name, when) => { const k = c + "/" + t; if (seen.has(k) || !small.has(copy(c, t))) return; seen.add(k); works.push({ link: "https://objkt.com/tokens/" + k, pic: small.get(copy(c, t)), name, when }); };
    if (r?.first) add(r.first.c, r.first.t, r.first.name, p.began ?? "the first, " + month(r.first.at));
    if (r?.last) add(r.last.c, r.last.t, r.last.name, "the newest, " + month(r.last.at)); const newest = works.at(-1)?.when.startsWith("the newest") ? works.pop() : null;
    for (const m of p.more ?? []) add(m.c, m.t, m.name, "");
    if (!p.more) for (const m of maker.more ?? []) { const [, c, t] = /tokens\/(KT1\w+)\/(\d+)$/.exec(m.link) ?? []; if (c && !(newest && newest.link.endsWith(c + "/" + t))) add(c, t, m.name, ""); }
    if (newest) works.push(newest);
    return { ...p, mine, works, site: maker.site ?? null, shop: mine[0].shop ?? null, words: p.words ?? mine.map((q) => live.get(q.c + "/" + q.t)?.words).find(Boolean) ?? null,
      owners: [...(i < 0 ? who(r?.by ?? []) : art.people.flatMap((o, j) => (o.has.includes(i) && seat[j] && seat[j] !== p ? [seat[j]] : []))), ...late.filter((q) => q !== p && q.shelf.has.includes(p.slug))],
      owns: [...(i < 0 ? who(r?.has ?? []) : r.has.map((j) => seat[j]).filter((o) => o && o !== p)), ...late.filter((q) => q !== p && q.shelf.by.includes(p.slug))] };
  }), face: new Map(people.map((p) => [p.slug, bySlug.get(p.pieces[0])])) };
}

/** Who's joined to who, and an order to stand in that keeps the threads short, so people who own each other's work end up near each other. */
export async function threads(all) {
  const has = new Map(all.people.map((p) => [p.slug, new Set(p.owns.map((o) => o.slug))])), joined = all.people.filter((p) => p.owns.length || p.owners.length), ix = new Map(joined.map((p, i) => [p.slug, i])), n = joined.length, pairs = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = joined[i].slug, b = joined[j].slug, w = (has.get(a).has(b) ? 1 : 0) | (has.get(b).has(a) ? 2 : 0); if (w) pairs.push([i, j, w]); }
  const spot = Array.from({ length: n }, (_, i) => i), of = Array.from({ length: n }, () => []); for (const [i, j] of pairs) { of[i].push(j); of[j].push(i); }
  let seed = 20261227; const roll = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff), far = (a, b) => { const d = Math.abs(a - b); return Math.min(d, n - d) ** 1.4; };
  const cost = (i, at, j, bt) => of[i].reduce((s, k) => s + far(at, k === j ? bt : spot[k]), 0);
  for (let k = 0, N = 240000; k < N; k++) { const i = Math.floor(roll() * n), j = Math.floor(roll() * n); if (i === j) continue; const d = cost(i, spot[j], j, spot[i]) + cost(j, spot[i], i, spot[j]) - cost(i, spot[i], j, spot[j]) - cost(j, spot[j], i, spot[i]); if (d < 0 || roll() < Math.exp(-d / (26 * (1 - k / N) ** 2 + .01))) [spot[i], spot[j]] = [spot[j], spot[i]]; }
  const order = joined.map((p, i) => [spot[i], p]).sort((a, b) => a[0] - b[0]).map(([, p]) => p);
  return { people: order.map((p) => ({ slug: p.slug, name: p.name, pic: p.mine[0].pic, at: p.at, ...(p.x ? { tell: tell(p) } : {}) })), links: pairs.map(([i, j, w]) => (spot[i] < spot[j] ? [spot[i], spot[j], w] : [spot[j], spot[i], ((w & 1) << 1) | (w >> 1)])).sort((a, b) => a[0] - b[0] || a[1] - b[1]) };
}
const wheel = (p, spin) => `<div class="ring"${p ? ` data-who="${p.slug}"` : ""}${spin ? " data-spin" : ""}><canvas aria-hidden="true"></canvas><div class="rim" role="slider" tabindex="0" aria-label="Go round everybody on our walls"></div><div class="hub"><a href="${p ? `/by/${p.slug}/` : "/piece/"}"><img${p ? ` src="/wall/art/${p.mine[0].pic}" data-src="${p.mine[0].pic}"` : ""} alt=""><b>${p ? esc(p.name) : ""}</b></a></div></div>`;
export function door(web, all) {
  const n = web.people.length, both = web.links.filter((l) => l[2] === 3).length, names = [...web.people].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  return head({ title: "They own each other's work · Office Noun", say: `${n} of the people on our walls own something by somebody else on them. Run a finger round the ring and see who.`, url: "https://officenoun.xyz/by/", og: "they own each other's work", line: `${n} artists on our walls, joined up by who owns whose. every thread's a string, so you can play it.`, pic: "https://officenoun.xyz/by/pics/ring.jpg", alt: "A ring of small framed pictures, one for each artist on our walls, with a glowing thread between any two where one owns something by the other", css: "/piece/", size: [1600, 900], nav: '<a href="/piece/">everybody here</a>' }) + `<main class="web">
  <h1>They own each other's work</h1>
  <p class="owl">We didn't know this when we bought their pictures. ${n} of the people on our walls are joined up. A thread means one of them owns something the other one made, and for ${both} pairs it goes both ways.</p>
  <p class="owl">Run your finger round the edge.</p>
  ${wheel(null, true)}
  <div class="tools"><a class="b" data-tell hidden>Tell them</a><button type="button" data-strings aria-pressed="false">Turn the strings on</button><label for="who">Find somebody <select id="who">${names.map((p) => `<option value="${p.slug}">${esc(p.name)}</option>`).join("")}</select></label></div>
  <div class="words" aria-live="polite"></div>
  <p class="next">Every thread's a string. The long ones are low and the short ones are high. Tap the picture in the middle for that person's page.</p>
  <p class="next">Most of them don't know about this yet. If you know one, tell them. The button writes the post and tags them, and it goes from your own account.</p>
  <p class="all"><a href="/piece/">Everybody on the walls</a> · <a href="/live/walls/">the walls, live</a></p>
  <noscript><p class="owl">The ring needs javascript. <a href="/piece/">Everybody's page is here</a>, and it says who owns whose.</p></noscript>
</main>
${foot}<script type="module" src="ring.js"></script>
</body>
</html>
`;
}
/* a long name gets smaller, so it isn't cut in the middle under a small picture */
const fit = (name) => { const n = Math.max(...name.split(/[\s_-]+/).map((w) => [...w].length)); return n > 11 ? ` style="--n:${n}"` : ""; };
const faces = (who, face) => `<ul class="faces">${who.map((o) => `<li><a href="../${o.slug}/"><img src="/wall/art/${face.get(o.slug).pic}" alt="" width="96" height="96" loading="lazy"><span${fit(o.name)}>${esc(o.name).replaceAll("_", "_<wbr>")}</span></a></li>`).join("")}</ul>`;
const crew = (p) => p.slug === "tez-dozen";
/** What "Tell eloy" writes. A person sends it from their own account, so a tag's fine. It opens with words, because a post that opens with a tag is hidden from most people. */
export const tell = (p) => (p.x ? `${p.hi} ${crew(p) ? "there's a staff photo." : `the whole office had its photo taken with ${p.mine.length > 1 || p.hi.endsWith("are up.") ? "them" : p.hi.endsWith("he's up.") ? "him" : "it"}.`} @${p.x}` : null);
const write_ = (words, url) => "https://x.com/intent/tweet?text=" + encodeURIComponent(words) + "&url=" + encodeURIComponent(url);
export function sheet(p, { film, face }) {
  const n = p.mine.length, url = `https://officenoun.xyz/by/${p.slug}/`, pic = `https://officenoun.xyz/by/pics/${p.slug}.jpg`, me = esc(p.name), since = p.mine.map((q) => q.on).sort()[0], gift = p.mine.every((q) => q.how === "gift");
  const long = n > 1, reel = film + (long ? "/by/" : "/clip/") + (long ? p.slug : p.pieces[0]) + ".mp4", secs = Math.min(n, 7) * 20, many = n > 7, late = p.mine.filter((q) => q.soon).length;
  const have = n === 1 ? `One picture on our wall. ${gift ? "It was a present, on" : "It's been there since"} ${day(since)}.` : `${big(count(n))} pictures on our walls. ${gift ? "They were presents." : `The first one went up on ${day(since)}.`}`;
  const tag = p.x ? "@" + p.x : p.name, post = "https://x.com/intent/tweet?text=" + encodeURIComponent(`${n === 1 ? (p.mine[0].kind === "skeleton" ? "a skeleton" : p.mine[0].name) : count(n) + " pictures"} by ${tag}, on the wall at @officenoun`) + "&url=" + encodeURIComponent(url);
  const links = [p.x && [`https://x.com/${p.x}`, "@" + p.x], p.site && [p.site, "their own site"], p.shop && [p.shop, p.all ?? "everything they've made"], ...(p.also ?? [])].filter(Boolean);
  const inIt = `Left to right: ${list(p.row.map(called))}.`;
  return head({ title: `${p.name}, on the walls at the office · Office Noun`, say: `${p.name}: ${n === 1 ? "a picture" : count(n) + " pictures"} on our walls, a film, and a photo of everybody at the office standing in front of ${n === 1 ? "it" : "them"}.`, url, og: p.hi, line: `the whole office, in front of ${n === 1 ? "a picture" : count(n) + " pictures"} by ${stop(p.name)}`, pic, alt: `A photo with a white edge. ${n === 1 ? said(p.mine[0]) : big(count(n)) + " pictures"} by ${p.name} on the wall, with a row of whole Nouns standing in front. Written underneath: ${p.hi}`, css: "/piece/", size: [1600, 900], nav: '<a href="/piece/">everybody here</a>' }) + `<main class="who" data-film="${film}"${long || p.mine[0].soon ? "" : ` data-slug="${p.pieces[0]}"`}>
  <div class="film"><video id="v" src="${reel}" poster="/piece/pics/${p.pieces[0]}.jpg" width="1280" height="720" muted loop autoplay playsinline preload="metadata" aria-label="${n === 1 ? esc(said(p.mine[0])) : "Pictures"} by ${me}, on the wall, with the owl's lines about ${n === 1 ? "it" : "each one"}"></video></div>
  <div class="text">
    <h1 style="--m:${Math.max(6, ...p.name.split(/[\s-]+/).map((w) => [...w].length))}">${me}</h1>
${p.words ? `    <p class="said">“${esc(p.words)}”</p>\n` : ""}    <p class="by">${have}</p>
    <p class="links">${links.map(([u, t]) => `<a href="${esc(u)}">${esc(t)}</a>`).join("")}<a href="#you">${crew(p) ? "we made these" : "that's me"}</a></p>
    <p class="do">${p.x ? `<a class="b" href="${esc(write_(tell(p), url))}">Tell ${me}</a>` : `<a class="b" href="${esc(post)}">Post it</a>`}<button type="button" id="s">Turn the sound on</button><a class="b" data-keep="film" href="${reel}?save"${long ? ` download="${p.slug}, on the wall.mp4"` : ""}>Save the film</a><a class="b" data-keep="photo" href="../pics/${p.slug}.jpg" download="${p.slug}, at the office.jpg">Save the photo</a></p>
    <figure class="print"><button type="button" id="turn" aria-pressed="false" aria-label="Turn the photo over"><img src="../pics/${p.slug}.jpg" width="1600" height="900" alt="${esc(`${n === 1 ? said(p.mine[0]) : big(count(n)) + " pictures"} by ${p.name} on the wall, with a row of whole Nouns standing in front. Written underneath: ${p.hi}`)}"><span class="back" id="back"><span>${esc(inIt[0].toLowerCase() + inIt.slice(1))}</span><span>${esc(p.ps ?? "the owl's the one who works nights.")}</span></span></button><figcaption>The office, with ${n === 1 ? "the picture" : many ? "all of them" : `the ${count(n)} pictures`}. ${p.ps ? "Turn it over. We left a note." : "Tap it to see who's who."}</figcaption></figure>
    <section class="mine"${n > 2 ? ' data-many' : ""}>
      <h2>${n === 1 ? "What the owl says about it" : crew(p) ? "Who's here" : "What the owl says about them"}</h2>
      ${p.mine.map((q) => `<article><a href="/piece/${q.slug}/"><img src="/wall/art/${q.pic}" alt="${esc(said(q))}" loading="lazy"></a><div><h3><a href="/piece/${q.slug}/">${esc(q.name)}</a></h3><p>${esc(q.line)}${n > 6 ? "" : " " + esc(q.know)}</p>${q.play ? `<p><a href="/piece/${q.slug}/#play">${esc(q.play[0])}</a></p>` : ""}</div></article>`).join("\n      ")}
${many ? `      <p class="next">The film has seven of them in it, because that's as long as X will take.</p>\n` : late ? `      <p class="next">${n === 1 ? "It's new, so it isn't" : late === 1 ? "One of them's new, so it isn't" : "Some of them are new, so they aren't"} in <a href="${film}/">the long film</a> yet.</p>\n` : `      <p class="next" id="next">The owl walks past ${n === 1 ? "it" : "each one"} about once an hour on <a href="${film}/">the long film</a>.</p>\n`}    </section>
${p.owners.length || p.owns.length ? `    <section class="joined">\n      <h2>${me} and everybody else here</h2>\n      <p>A thread means one of them owns something the other one made. Run your finger round the edge.</p>\n      ${wheel(p)}\n      <p class="tools"><button type="button" data-strings aria-pressed="false">Turn the strings on</button></p>\n    </section>\n` : ""}${p.owners.length ? `    <section>\n      <h2>${p.owners.length === 1 ? "Somebody else on these walls owns" : big(count(p.owners.length)) + " other people on these walls own"} something by ${me}</h2>\n      ${faces(p.owners, face)}\n    </section>\n` : ""}${p.owns.length ? `    <section>\n      <h2>And ${me} owns something by ${p.owns.length === 1 ? "this one" : "these " + count(p.owns.length)}</h2>\n      ${faces(p.owns, face)}\n${p.aside ? `      <p class="next">${esc(p.aside)}</p>\n` : ""}    </section>\n`.replace("And ", p.owners.length ? "And " : "") : ""}${p.works.length > 1 ? `    <section>\n      <h2>${p.works[0].when.startsWith("the first") && p.works.at(-1).when.startsWith("the newest") ? "From the first one to the newest" : `More by ${me}`}</h2>\n      <ul class="works">${p.works.map((w) => `<li><a href="${esc(w.link)}"><img src="${w.pic}" alt="" loading="lazy"><span>${esc(w.name)}</span></a>${w.when ? `<small>${esc(w.when)}</small>` : ""}</li>`).join("")}</ul>\n    </section>\n` : ""}    <section class="yours" id="you">
      <h2>${crew(p) ? "If you made these" : `If you're ${me}`}</h2>
      <p>Hello, and thank you. The film and the photo are yours. <a href="${esc(post)}">Post them</a>, print them, put them on your own site, and you don't have to mention us.</p>
      <p>We post what we've collected on X too, always whole, with your name and a link to it. If you'd rather we didn't, tell us and it comes down.</p>
      <p>If something's wrong, or there's a link you'd like here, or you'd rather not have a page at all, tell <a href="https://x.com/officenoun">@officenoun</a> and it's done the same day.</p>
    </section>
    <p class="all"><a href="/piece/">Everybody on the walls</a></p>
  </div>
</main>
${foot}<script src="/piece/piece.js" defer></script>${p.owners.length || p.owns.length ? '\n<script type="module" src="/by/ring.js"></script>' : ""}
</body>
</html>
`;
}
/** An address that used to be somebody's page. It goes to where they are now. */
export const gone = (to, all) => { const p = all.people.find((q) => q.slug === to); return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.name)}, on the walls at the office · Office Noun</title>
<link rel="canonical" href="https://officenoun.xyz/by/${to}/">
<meta http-equiv="refresh" content="0; url=../${to}/">
<meta property="og:title" content="${esc(p.hi)}">
<meta property="og:image" content="https://officenoun.xyz/by/pics/${to}.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/piece/piece.css">
</head>
<body><main class="text"><p class="owl"><a href="../${to}/">${esc(p.name)}'s page is over here.</a></p></main></body>
</html>
`; };
export async function write() {
  const all = await gather(), keep = new Set(["pics", "small", ...Object.keys(all.moved), ...all.people.map((p) => p.slug)]); await mkdir(at("public/by/"), { recursive: true });
  for (const e of await readdir(at("public/by/"), { withFileTypes: true })) if (e.isDirectory() && !keep.has(e.name)) await rm(at("public/by/" + e.name), { recursive: true });
  for (const p of all.people) { await access(at(`public/by/pics/${p.slug}.jpg`)); await mkdir(at(`public/by/${p.slug}/`), { recursive: true }); await writeFile(at(`public/by/${p.slug}/index.html`), sheet(p, all)); }
  for (const [from, to] of Object.entries(all.moved)) { await mkdir(at(`public/by/${from}/`), { recursive: true }); await writeFile(at(`public/by/${from}/index.html`), gone(to, all)); }
  const web = await threads(all); await writeFile(at("public/by/ring.json"), JSON.stringify(web) + "\n"); await writeFile(at("public/by/index.html"), door(web, all)); await writeFile(at("public/going-once/people.json"), sellers((await json("data/by.json")).people)); return all.people.length;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) console.log(await write(), "people");
