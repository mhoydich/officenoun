import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, readdir } from "node:fs/promises";
import { inflateSync } from "node:zlib";
import { CARD, LAYERS, OWL, PAINT, dots } from "../scripts/app-card.mjs";

// The pages the iPhone app needs: what it is, help, and what it keeps.

const open = (file, how = "utf8") => readFile(new URL(`../${file}`, import.meta.url), how);
const [app, support, privacy] = await Promise.all(["app", "support", "privacy"].map((page) => open(`public/${page}/index.html`)));

/** The words somebody reads, without the markup. */
const seen = (html) => html.slice(Math.max(0, html.indexOf("<body>"))).replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, " ").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
const scriptIn = (html) => /<script>([\s\S]*?)<\/script>/.exec(html)[1];
const appPart = privacy.slice(privacy.indexOf('<h2 id="app">'), privacy.indexOf("<h2>when you use this website</h2>"));

// ---- the app's own page ----

test("the app's page is dark until you touch the lamp, and the lamp doesn't need javascript", () => {
  assert.match(app, /<body>\s*<input type="checkbox"(?:(?! checked)[^>])* id="lamp"(?:(?! checked)[^>])*>\s*<div class="room">/, "the switch comes just before the room, and it's off");
  assert.match(app, /#lamp:checked~\.room\{--on:1;/);
  assert.match(app, /<label class="hint" for="lamp"><span id="hint" aria-hidden="true">touch the lamp\.<\/span><\/label>/, "all of the dark is the switch");
  assert.match(app, /\.room\{[^}]*--on:0;/);
  assert.match(app, /@media \(prefers-reduced-motion:reduce\)\{\.room,#lamp:checked~\.room,#lamp:checked~\.room \.owl,\.owl \.lids\{animation:none;transition:none\}\}/, "everything that moves is on that list");
  assert.equal([...app.matchAll(/animation:(?!none)/g)].length, 3, "if something else moves now, it has to go on the list too");
});

test("turn the lamp off and he puts it back on, and says something about it", () => {
  const timers = new Map(), classes = new Set(), said = { textContent: "" };
  let turned, last = 0;
  const lamp = { checked: true, addEventListener: (_, tell) => { turned = tell; } };
  const room = { classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) } };
  const run = () => { const [[id, tell]] = timers; timers.delete(id); tell(); };
  vm.runInNewContext(scriptIn(app), {
    document: { getElementById: () => lamp, querySelector: (which) => (which === ".room" ? room : said) },
    setTimeout: (tell) => { timers.set(++last, tell); return last; }, clearTimeout: (id) => timers.delete(id)
  });
  turned();
  assert.equal(timers.size, 0, "he doesn't mind you turning it on");
  for (const line of ["who did that.", "again.", "that’s my job.", "i can do this all night.", "who did that."]) {
    lamp.checked = false;
    turned();
    assert.deepEqual([said.textContent, classes.size, timers.size], ["", 0, 1], "it's dark for a moment first");
    run();
    assert.deepEqual([lamp.checked, said.textContent, [...classes]], [true, line, ["talking"]]);
    run();
    assert.deepEqual([said.textContent, classes.size, timers.size], ["", 0, 0], "and then the words come back");
  }
});

test("the app's page says it's on its way and doesn't offer what you can't have yet", () => {
  assert.match(seen(app), /it’s on its way\. you can’t get it yet\./);
  assert.doesNotMatch(app.replace(/base64,[^)]*/g, ""), /apps\.apple\.com|itunes|testflight|app store|download|pre-?order|waitlist|notify me|coming soon/i);
  assert.doesNotMatch(seen(app), /\d|january|february|spring|summer|next (?:week|month|year)/i, "no date");
  assert.deepEqual([...app.matchAll(/<a [^>]*href="([^"]+)"/g)].map((found) => found[1]), ["/", "/support/", "/privacy/#app"]);
});

/** What a PNG looks like. Its bytes depend on which zlib packed it, so these compare what you'd see. */
function picture(file) {
  const parts = {};
  for (let at = 8, size; at < file.length; at += size + 12) {
    size = file.readUInt32BE(at);
    const name = file.toString("latin1", at + 4, at + 8);
    parts[name] = Buffer.concat([parts[name] ?? Buffer.alloc(0), file.subarray(at + 8, at + 8 + size)]);
  }
  const [width, height] = [0, 4].map((at) => parts.IHDR.readUInt32BE(at)), [bits, kind] = parts.IHDR.subarray(8);
  const line = Math.ceil((width * bits * (kind === 2 ? 3 : 1)) / 8) + 1, raw = inflateSync(parts.IDAT);
  const rows = Array.from({ length: height }, (_, y) => raw.subarray(y * line, (y + 1) * line));
  assert.ok(rows.every((row) => row[0] === 0), "somebody's packed it another way, so run node scripts/app-card.mjs");
  return { width, height, kind, colors: parts.PLTE, out: Buffer.concat(rows.map((row) => row.subarray(1))) };
}

test("he's the same owl everywhere, square for square, and nobody else's picture is on the page", () => {
  assert.deepEqual([OWL.length, ...new Set(OWL.map((row) => row.length))], [32, 32]);
  const drawn = (css) => {
    const { width, height, colors, out } = picture(Buffer.from(/base64,([^)]+)\)/.exec(css)[1], "base64"));
    assert.deepEqual([width, height], [32, 32]);
    return Array.from({ length: 32 }, (_, y) => Array.from({ length: 32 }, (_, x) => {
      const paint = (out[y * 16 + (x >> 1)] >> (x % 2 ? 0 : 4)) & 15;
      return paint ? `#${colors.toString("hex", paint * 3, paint * 3 + 3)}` : "";
    }));
  };
  const painted = (rows) => rows.map((row) => [...row].map((letter) => PAINT[letter] ?? ""));
  const rule = (html, start) => html.slice(html.indexOf(start), html.indexOf("}", html.indexOf(start)));
  for (const [name, rows] of Object.entries(LAYERS)) assert.deepEqual(drawn(rule(app, `.owl .${name}{`)), painted(rows), `${name}: node scripts/app-card.mjs prints it`);
  assert.deepEqual(drawn(rule(app, ".owl .shade{")), painted(OWL));

  assert.doesNotMatch(app, /<(?:img|picture|video|iframe|canvas|svg)\b/);
  const fetched = [...app.matchAll(/url\(([^)]*)\)/g)].map((found) => found[1]).filter((place) => !place.startsWith("data:image/png;base64,") && !place.startsWith("#"));
  for (const place of fetched) assert.match(place, /^\/lights\/jost-latin-[57]00-normal\.woff2$/);
});

test("a link to the app's page has a picture, and it's the one the script draws", async () => {
  const tag = (name) => new RegExp(`<meta property="${name}" content="([^"]*)">`).exec(app)?.[1];
  assert.equal(tag("og:image"), "https://officenoun.xyz/app/card.png");
  assert.deepEqual([tag("og:image:width"), tag("og:image:height")], ["1200", "630"]);
  assert.match(tag("og:image:alt"), /owl/);
  assert.match(support, /<meta property="og:image" content="https:\/\/officenoun\.xyz\/app\/card\.png">/);

  const file = await open("public/app/card.png", null), { width, height, kind, out } = picture(file), want = dots();
  assert.ok(file.length < 200_000, `${file.length} bytes`);
  assert.deepEqual([width, height, kind], [CARD.width, CARD.height, 2]);
  assert.deepEqual([CARD.width, CARD.height, out.length], [1200, 630, want.length]);
  assert.equal(out.findIndex((level, i) => Math.abs(level - want[i]) > 2), -1, "the drawing's changed, so run node scripts/app-card.mjs");
});

// ---- help, and what it keeps ----

test("the help page answers what people will ask, and has somewhere to write to", () => {
  const words = seen(support);
  assert.match(support, /<p class="short">write to us at <a href="mailto:hello@officenoun\.xyz">hello@officenoun\.xyz<\/a>\./, "before anything else");
  assert.ok(words.includes("in the app, tap the owl. help and privacy are at the bottom of his map."));
  assert.deepEqual([...support.matchAll(/<h2>([^<]*)<\/h2>/g)].map((found) => found[1]), ["if it goes dark", "if there’s no sound", "if nothing happens when you turn the phone", "if the films or the paper won’t come", "to get back to where you were", "if a bell never rings", "the widget", "to start again", "if you know better about a picture", "if you’ve got the office’s own copy"]);
  assert.match(words, /if it goes dark the lamp over the picture’s a switch, so touch it\./);
  assert.match(words, /the pictures don’t, because they came with the app\./);
  // With the ring switch on silent the app has to guess, and a wrong guess takes one more press.
  assert.match(words, /on silent, or you’ve got music on, .* press the little speaker in the room\. if it gets a line through it, press it once more\./);
  assert.match(words, /to start again delete the app and install it again\./);
  assert.match(words, /write to us and we’ll put it right in the next version\./, "they're built in, so it can't be the same day");
});

test("what's only in the office's own copy is kept together at the end", () => {
  const start = support.indexOf("<h2>if you’ve got the office’s own copy</h2>"), all = seen(support.slice(0, start)), ours = seen(`<body>${support.slice(start)}`);
  assert.ok(start > 0);
  assert.doesNotMatch(all, /television|channel|local network|look up|signal the first time/, "most people haven't got one of those");
  assert.match(ours, /it needs a signal the first time\. after that it opens with the ones it has\./);
  assert.match(ours, /tap the screen, press the x to go back to the room/, "the x hides after a few seconds");
  assert.match(ours, /find office noun and turn on local network\./);
  assert.match(ours, /if one’s yours and you’d rather it wasn’t there, write to us and it comes down the same day\./);

  const later = appPart.indexOf("<h3>the office’s own copy</h3>"), first = seen(`<body>${appPart.slice(0, later)}`);
  assert.ok(later > 0);
  assert.doesNotMatch(first, /television|channel|pages\.dev|cloudflare(?!\.com)|fourth/);
});

test("the privacy page has a part for the app, and it says what the app does", () => {
  const words = seen(appPart);
  assert.match(privacy, /<a href="#app">your part’s further down\.<\/a>/, "the app opens the top of the page");
  for (const line of [
    "there’s nothing to sign in to. it has no ads and no trackers in it.",
    "when you open a postcard share sheet, your phone may fetch elsegundo.xyz/university for a preview before you choose a recipient.",
    "to avoid this preview request, don't open a postcard share sheet.",
    "the pictures come with it. it talks to this website, officenoun.xyz. at the track it asks somebody else as well, and that’s further down.",
    "it asks this website what time it is, and for the office paper if the one it has is over twenty minutes old. at the front desk it asks for the list of films and their posters, and a film comes when you start it.",
    "it has our two tv stations in it, walls-tv.officenoun.pages.dev and live.officenoun.pages.dev, and it asks them what’s on. they’re on cloudflare.",
    "while you’re there, your phone asks drand.sh for it, or drand.cloudflare.com. they can see your internet address, and that this app wanted a number.",
    "the first time you touch a bell, your phone asks if we can send you notifications. it makes them itself, a week at a time. they don’t come from us, and we can’t tell who’s asked for what. touch the bell again and it stops.",
    "have a law that says an app has to ask your phone roughly how old you are. so it asks the phone if you’re in one. if you are, apple’s own question can come up, once, or your phone answers by itself. it’s the same museum whatever the answer is, so the app drops it and we never see it. all it remembers is that it asked.",
    "it tells the television the name you picked, which noun you are and what your fingers are doing, and that stays in the room",
    "one of the pictures, a postcard or the magazine goes as a link, and your phone fetches the page first, to show you what you’re sending. a picture’s page belongs to the museum that has the real one. a postcard’s is on elsegundo.xyz, which is ours too, and the magazine’s is here.",
    "if the one it has is over ten minutes old",
    "github keeps the internet addresses of people who visit, for security",
    "when one comes off our walls, another goes up in its place, and your phone deletes its copy the next time it gets the list",
    "it remembers a few things: whether you want the sound on, what the owl’s already told you, when you were last in and how many times you’ve been, which bells you’ve touched, and which characters you’ve had that day in new here, the forehead game. in the magazine it’s the days you’ve crossed off and whatever you drew on page thirteen. they’re on your phone and we can’t see them.",
    "your phone remembers who you were and which television it was, for next time",
    "it feels which way you’re holding the phone, so it can lean the room a little",
    "it notices how loud you’ve got it, and if you’re plugged in or saving the battery. none of that leaves your phone",
    "we don’t keep the scores",
    "a yes lets the app add pictures, and passes are the only ones it adds. it can’t see the ones you’ve got.",
    "links open in your browser, or in the app they belong to",
    "the widget works by itself on your phone",
    "if you’ve agreed to share with app makers, apple also tells us how often it’s opened and when it crashes",
    "if you’re trying it early through testflight, apple shows us more",
    "the crash reports come to us too",
    "which company it’s with, which time zone it’s in and how full the battery is",
    "if you email hello@officenoun.xyz for help, or about anything else, we have your address and what you wrote",
    "we only use this to mend the app, and keep it until you ask us to delete it. we’ve got an ai, made by anthropic, and it reads all of that too",
    "the ai may read that as well. we use them to answer you, and keep them until you ask us to delete them"
  ]) assert.ok(words.includes(line), line);
  assert.match(seen(privacy), /tell @officenoun, or write to hello@officenoun\.xyz, and it comes down/);
});

test("every address in the app is on the privacy page", async (t) => {
  const folders = ["Phone", "Widget"].map((name) => new URL(`../apple/${name}/`, import.meta.url));
  let files;
  try { files = (await Promise.all(folders.map(async (folder) => (await readdir(folder)).filter((name) => name.endsWith(".swift")).map((name) => new URL(name, folder))))).flat(); } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return t.skip("the app isn't in this branch");
  }
  // Everything the phone's half fetches is written down in these. The guide in Channel.swift is only for the television.
  files.push(...["Gallery", "Bulletin", "Wire", "Films", "Track"].map((name) => new URL(`../apple/Core/${name}.swift`, import.meta.url)));
  const places = new Set((await Promise.all(files.map((file) => readFile(file, "utf8")))).flatMap((code) => [...code.matchAll(/"https?:\/\/([^/"\\]+)/g)].map((found) => found[1])));
  assert.ok(places.size > 1);
  for (const place of places) assert.ok(seen(appPart).includes(place), `the app goes to ${place}, and the privacy page doesn't say so`);
});

test("with big letters, nothing long gets pushed off the side", async () => {
  // The email address and the tv station's are the longest words on these pages. A phone at 150% has room for about half of one.
  assert.match(await open("public/privacy/paper.css"), /p,li\{[^}]*overflow-wrap:anywhere/);
  for (const page of [support, privacy]) assert.match(page, /<link rel="stylesheet" href="(?:\/privacy\/)?paper\.css">/);
});

test("the app's pages lead to each other, and nowhere that isn't there", async () => {
  const links = (html) => [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((found) => found[1]);
  assert.deepEqual([...new Set(links(support))].sort(), ["/", "/app/", "/privacy/#app", "mailto:hello@officenoun.xyz"]);
  for (const to of [app, support, appPart].flatMap(links)) {
    if (to === "/" || to === "mailto:hello@officenoun.xyz") continue;
    const [place, id] = to.split("#"), there = await open(`public${place}index.html`);
    assert.ok(!id || there.includes(`<h2 id="${id}">`), to);
  }
});

test("nobody's counting on the app's pages, and the dock stays off them", async () => {
  const quiet = JSON.parse(`[${/const UNSEEN = new Set\(\[([\s\S]*?)\]\)/.exec(await open("scripts/build.mjs"))[1]}]`);
  for (const page of ["app", "support", "privacy"]) assert.ok(quiet.includes(page), page);
  for (const html of [app, support]) assert.doesNotMatch(html, /<script[^>]+src=|visits\.js|office-presence/);
});

test("they sound like the office", () => {
  const spoken = /lines = \[(.*)\]/.exec(scriptIn(app))[1];
  assert.match(spoken, /who did that/);
  for (const [name, words] of Object.entries({ app: seen(app), support: seen(support), privacy: seen(appPart), spoken })) {
    assert.equal(words, words.toLowerCase(), name);
    assert.doesNotMatch(words, /[!\u2014\u2013]|seamless|simply|effortless|unlock|elevate/, name);
    assert.doesNotMatch(words, /coin|token|\$/, name);
  }
  assert.doesNotMatch(seen(privacy), /[\u2014\u2013]/);
  for (const html of [app, support, privacy]) for (const [address] of html.replace(/base64,[^)]*/g, "").matchAll(/[\w.+-]+@[\w-]+\.\w+/g)) assert.equal(address, "hello@officenoun.xyz");
});
