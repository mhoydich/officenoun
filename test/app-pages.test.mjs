import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { inflateSync } from "node:zlib";
import { CARD, LAYERS, OWL, PAINT, dots } from "../scripts/app-card.mjs";

// The pages the iPhone app needs: what it is, help, what it keeps, and the way back in after PointCast.

const open = (file, how = "utf8") => readFile(new URL(`../${file}`, import.meta.url), how);
const [app, signed, support, privacy] = await Promise.all(["app", "app/signed-in", "support", "privacy"].map((page) => open(`public/${page}/index.html`)));

/** The words somebody reads, without the markup. */
const seen = (html) => html.slice(Math.max(0, html.indexOf("<body>"))).replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, " ").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
const scriptIn = (html) => /<script>([\s\S]*?)<\/script>/.exec(html)[1];
const appPart = privacy.slice(privacy.indexOf('<h2 id="app">'), privacy.indexOf("<h2>when you use this website</h2>"));

// ---- the way back in ----

const code = "Zk3_-".repeat(9).slice(0, 43), state = "0a1b2c3d4e5f".repeat(4);
const worked = `?pc_state=${state}&pc_code=${code}`, saidNo = `?pc_state=${state}&pc_error=denied`;

/** Somebody turns up at the door. The page can only reach what's handed to it here, and anything else throws. */
function arrive(search, { framed = false } = {}) {
  const did = [], on = {}, timers = [], window = {};
  const listen = (name, tell) => { on[name] = tell; };
  const go = { hidden: true, addEventListener: listen, removeAttribute: (name) => { delete go[name]; } };
  const part = { what: {}, how: {}, go };
  let now = 1_800_000_000_000;
  window.top = framed ? {} : window;
  vm.runInNewContext(scriptIn(signed), {
    window, URLSearchParams, Date: { now: () => now },
    location: { search, pathname: "/app/signed-in/", replace: (to) => did.push(`went ${to}`) },
    history: { replaceState: (_, title, to) => did.push(`cleaned ${to}`) },
    document: { getElementById: (id) => part[id], addEventListener: listen },
    addEventListener: listen, setTimeout: (tell, wait) => timers.push({ tell, wait })
  });
  return {
    did, on, timers, go, part,
    later: (ms) => { now += ms; },
    /** Whether pressing the button would take you anywhere. */
    press: () => { let goes = true; on.click({ preventDefault: () => { goes = false; } }); return goes; }
  };
}

test("somebody who signed in goes straight back to the app, and their code's out of the address first", () => {
  for (const search of [worked, `?pc_code=${code}&pc_state=${state}`]) {
    const { did, go, part, press } = arrive(search), link = `officenoun://signed-in?pc_code=${code}&pc_state=${state}`;
    assert.deepEqual(did, ["cleaned /app/signed-in/", `went ${link}`]);
    assert.equal(go.href, link, "the button goes to the same place");
    assert.equal(go.hidden, false);
    assert.equal(press(), true);
    assert.equal(part.what.textContent, "that worked.");
    assert.match(part.how.textContent, /if it doesn’t, press this\.$/);
  }
});

test("somebody who said no goes back too, and is told nothing was shared", () => {
  const { did, go, part } = arrive(saidNo), link = `officenoun://signed-in?pc_error=denied&pc_state=${state}`;
  assert.deepEqual(did, ["cleaned /app/signed-in/", `went ${link}`]);
  assert.equal(go.href, link);
  assert.equal(go.hidden, false);
  assert.equal(part.what.textContent, "no harm done.");
  assert.match(part.how.textContent, /nothing was shared/);
});

test("anything that isn't exactly PointCast's answer stays here, and still comes out of the address", () => {
  const odd = [
    "", "?", "?hello", "?pc_code", "?pc_state", `?pc_code=${code}`, `?pc_state=${state}`, "?pc_error=denied",
    // the wrong length
    `?pc_code=&pc_state=${state}`, `?pc_code=${code}&pc_state=`, `?pc_code=${"a".repeat(31)}&pc_state=${state}`, `?pc_code=${"a".repeat(65)}&pc_state=${state}`,
    `?pc_code=${code}&pc_state=${"a".repeat(31)}`, `?pc_code=${code}&pc_state=${"a".repeat(65)}`, `?pc_error=denied&pc_state=${"a".repeat(5000)}`,
    // letters that don't belong
    ...["%20", "+", "%0A", "%00", ".", "/", "=", "%26", "%23", "%25", "%3Cb%3E", "%C3%A9", "%EF%BC%91"].flatMap((x) => [`?pc_code=${code}${x}&pc_state=${state}`, `?pc_code=${x}${code}&pc_state=${state}`, saidNo.replace(state, state + x)]),
    `?pc_code=%3Cscript%3Ealert(1)%3C%2Fscript%3Eaaaaaaaaaa&pc_state=${state}`, `?pc_code=javascript:alert(1)aaaaaaaaaaaaaaaa&pc_state=${state}`,
    // an error it doesn't have
    ...["", "Denied", "denied%20", "access_denied", "expired", "%3Cb%3Eno%3C%2Fb%3E"].map((x) => `?pc_error=${x}&pc_state=${state}`),
    // two answers, the same thing twice, or something extra
    `${worked}&pc_error=denied`, `${worked}&pc_error=`, `${worked}&pc_code=${code}`, `${saidNo}&pc_error=denied`, `${saidNo}&pc_state=${state}`,
    `?pc_code=${code}&pc_code=${code}`, `?pc_state=${state}&pc_state=${state}`, `${worked}&next=https://example.org/`, `${worked}&=`,
    // nearly the right names
    `?PC_CODE=${code}&PC_STATE=${state}`, `?pc_code[]=${code}&pc_state=${state}`, `?code=${code}&state=${state}`, `?pc%5Fcodes=${code}&pc_state=${state}`
  ];
  for (const search of odd) {
    const { did, go, part, on, timers } = arrive(search);
    assert.deepEqual(did, ["cleaned /app/signed-in/"], search);
    assert.deepEqual([go.hidden, go.href, part.what.textContent, part.how.textContent], [true, undefined, undefined, undefined], search);
    assert.deepEqual([Object.keys(on), timers.length], [[], 0], search);
  }
});

test("inside somebody else's page it doesn't go anywhere", () => {
  for (const search of [worked, saidNo]) {
    const { did, go } = arrive(search, { framed: true });
    assert.deepEqual(did, ["cleaned /app/signed-in/"]);
    assert.equal(go.hidden, true);
  }
});

test("a code lasts two minutes, and the button goes when it does", () => {
  const ways = { click: (door) => door.press(), visibilitychange: (door) => door.on.visibilitychange(), pageshow: (door) => door.on.pageshow(), waiting: (door) => door.timers[0].tell() };
  for (const [name, notice] of Object.entries(ways)) {
    const door = arrive(worked);
    door.later(119_999);
    notice(door);
    assert.equal(door.go.hidden, false, name);
    door.later(1);
    notice(door);
    assert.deepEqual([door.go.hidden, door.go.href, door.press()], [true, undefined, false], name);
    assert.equal(door.part.what.textContent, "that took too long.");
    assert.equal(door.did.length, 2, "and it doesn't try again by itself");
  }
  assert.ok(arrive(worked).timers[0].wait >= 120_000);

  const door = arrive(saidNo);
  door.later(86_400_000);
  door.timers[0].tell();
  assert.equal(door.press(), true, "no is still no tomorrow");
});

/** The policy's in the page, because GitHub won't send one, so it has to match the page letter for letter. */
function strict(html) {
  const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(html);
  for (const tag of ["script", "style"]) {
    const [inside, ...others] = [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "g"))].map((found) => found[1]);
    const hash = `'sha256-${createHash("sha256").update(inside).digest("base64")}'`;
    assert.equal(others.length, 0, `one ${tag} and no more`);
    assert.ok(policy[1].includes(`${tag}-src ${hash};`), `the ${tag} has changed, so its line in the policy is now ${tag}-src ${hash}`);
  }
  assert.equal(policy[1].replace(/'sha256-[^']+'/g, "#"), "default-src 'none'; script-src #; style-src #; img-src data:; base-uri 'none'; form-action 'none'");
  assert.ok(policy.index < html.search(/<(?:style|script|link|title)\b/), "a policy only covers what comes after it");
  assert.match(html, /<meta name="referrer" content="no-referrer">/);
  assert.match(html, /<meta name="robots" content="noindex/);
  assert.deepEqual([...html.matchAll(/\b(?:src|href|action|data)="([^"]*)"/g)].map((found) => found[1]), ["data:,", "/", "/app/"], "two links, and nothing to fetch");
  assert.doesNotMatch(html.replace(scriptIn(html), ""), /\s(?:style|on[a-z]+)=/, "the policy would block these");
}

test("the way back asks for nothing, counts nobody and says so in its policy", async () => {
  strict(signed);
  assert.doesNotMatch(scriptIn(signed), /fetch|XMLHttp|sendBeacon|WebSocket|import|Storage|indexedDB|cookie|innerHTML|insertAdjacent|\.write|eval|postMessage|console|https?:/);
  const rules = /^\/app\/signed-in\/\*\r?\n((?:[ \t]+.+\r?\n)+)/m.exec(await open("public/_headers"))[1];
  assert.match(rules, /Content-Security-Policy: frame-ancestors 'none'/);
  assert.match(rules, /Referrer-Policy: no-referrer/);
  // Whatever the build adds to other pages, it mustn't add here.
  try { strict(await open("dist/app/signed-in/index.html")); } catch (error) { if (error.code !== "ENOENT") throw error; }
});

test("somebody who lands on the way back by accident is told what it is, with or without javascript", () => {
  assert.match(signed, /<h1 id="what">this is a doorway\.<\/h1>/);
  assert.match(seen(signed), /it’s the way back into our iphone app, for somebody who’s just signed in\. .* if you didn’t, there’s nothing to do here\./);
  assert.match(signed, /<noscript><p>it needs javascript to take you back\.<\/p><\/noscript>/);
  assert.match(signed, /<a class="go" id="go" hidden>back to the app<\/a>/);
});

// ---- the app's own page ----

test("the app's page is dark until you touch the lamp, and the lamp doesn't need javascript", () => {
  assert.match(app, /<body>\s*<input type="checkbox"(?:(?! checked)[^>])* id="lamp"(?:(?! checked)[^>])*>\s*<div class="room">/, "the switch comes just before the room, and it's off");
  assert.match(app, /#lamp:checked~\.room\{--on:1;/);
  assert.match(app, /<label class="hint" for="lamp"><span id="hint">touch the lamp\.<\/span><\/label>/, "all of the dark is the switch");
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
  assert.deepEqual(drawn(rule(signed, ".owl{")), painted(OWL));

  for (const html of [app, signed]) {
    assert.doesNotMatch(html, /<(?:img|picture|video|iframe|canvas|svg)\b/);
    const fetched = [...html.matchAll(/url\(([^)]*)\)/g)].map((found) => found[1]).filter((place) => !place.startsWith("data:image/png;base64,") && !place.startsWith("#"));
    for (const place of fetched) assert.match(place, /^\/lights\/jost-latin-[57]00-normal\.woff2$/);
  }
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
  assert.ok(words.includes("in the app, tap the owl, and scroll to the top of his map. help and privacy are there. if your letters are set very big, they’re at the bottom."));
  assert.deepEqual([...support.matchAll(/<h2>([^<]*)<\/h2>/g)].map((found) => found[1]), ["if it stays dark", "if the channel won’t play", "if there’s no sound", "the widget", "to start again", "if one of the pictures is yours"]);
  assert.match(words, /if it stays dark it needs a signal the first time, to fetch the pictures\. after that it opens with the ones it has\./);
  // With the ring switch on silent the app has to guess, and a wrong guess takes one more press.
  assert.match(words, /ring switch .* press the little speaker in the room, or turn the volume up\. if the speaker gets a line through it, press it once more\./);
  assert.match(words, /tap the screen, press the x to go back to the room/, "the x hides after a few seconds");
  assert.match(words, /to start again delete the app and install it again\./);
  assert.match(words, /if one’s yours and you’d rather it wasn’t there, write to us and it comes down the same day\./);
});

test("the privacy page has a part for the app, and it says what the app does", () => {
  const words = seen(appPart);
  assert.match(privacy, /<a href="#app">your part’s further down\.<\/a>/, "the app opens the top of the page");
  for (const line of [
    "there’s nothing to sign in to. it has no ads and no trackers in it.",
    "by itself it talks to two places: officenoun.xyz, which is this website, and walls-tv.officenoun.pages.dev, which is our tv station.",
    "a picture or a postcard goes as a link, and your phone fetches the page first, to show you what you’re sending. a picture’s page is on this website. a postcard’s is on elsegundo.xyz, which is ours too.",
    "if the one it has is over ten minutes old",
    "github keeps the internet addresses of people who visit, for security",
    "the live channel comes from the tv station, which is on cloudflare",
    "when one comes off our walls, another goes up in its place, and your phone deletes its copy the next time it gets the list",
    "it remembers two things: whether you want the sound on, and that the owl has said hello",
    "it feels which way you’re holding the phone, so it can lean the room a little",
    "it notices how loud you’ve got it, and if you’re plugged in or saving the battery. none of that leaves your phone",
    "we don’t keep the scores",
    "a yes lets the app add pictures, and the pass is the only one it adds. it can’t see the ones you’ve got.",
    "links open in your browser, or in the app they belong to",
    "the widget works by itself on your phone",
    "if you’ve agreed to share with app makers, apple also tells us how often it’s opened and when it crashes",
    "if you’re trying it early through testflight, apple shows us more",
    "the crash reports come to us too",
    "which company it’s with, which time zone it’s in and how full the battery is",
    "if you email hello@officenoun.xyz for help, or about anything else, we have your address and what you wrote",
    "ask us to delete them and we will"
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
  files.push(new URL("../apple/Core/Gallery.swift", import.meta.url));
  const places = new Set((await Promise.all(files.map((file) => readFile(file, "utf8")))).flatMap((code) => [...code.matchAll(/"https?:\/\/([^/"\\]+)/g)].map((found) => found[1])));
  assert.ok(places.size > 1);
  for (const place of places) assert.ok(seen(appPart).includes(place), `the app goes to ${place}, and the privacy page doesn't say so`);
});

test("with big letters, nothing long gets pushed off the side", async () => {
  // The email address and the tv station's are the longest words on these pages. A phone at 150% has room for about half of one.
  assert.match(await open("public/privacy/paper.css"), /p,li\{[^}]*overflow-wrap:anywhere/);
  for (const page of [support, privacy]) assert.match(page, /<link rel="stylesheet" href="(?:\/privacy\/)?paper\.css">/);
  assert.match(signed, /main\{width:100%;/);
});

test("the app's pages lead to each other, and nowhere that isn't there", async () => {
  const links = (html) => [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((found) => found[1]);
  assert.deepEqual([...new Set(links(support))].sort(), ["/", "/app/", "/privacy/#app", "mailto:hello@officenoun.xyz"]);
  for (const to of [app, signed, support, appPart].flatMap(links)) {
    if (to === "/" || to === "mailto:hello@officenoun.xyz") continue;
    const [place, id] = to.split("#"), there = await open(`public${place}index.html`);
    assert.ok(!id || there.includes(`<h2 id="${id}">`), to);
  }
});

test("nobody's counting on the app's pages, and the dock stays off them", async () => {
  const quiet = JSON.parse(`[${/const UNSEEN = new Set\(\[([\s\S]*?)\]\)/.exec(await open("scripts/build.mjs"))[1]}]`);
  for (const page of ["app", "support", "privacy"]) assert.ok(quiet.includes(page), page);
  for (const html of [app, signed, support]) assert.doesNotMatch(html, /<script[^>]+src=|visits\.js|office-presence/);
});

test("they sound like the office", () => {
  const spoken = [...scriptIn(signed).matchAll(/say\(([^;]*)\);/g), ...scriptIn(app).matchAll(/lines = \[(.*)\]/g)].map((found) => found[1]).join(" ");
  assert.match(spoken, /that worked/);
  assert.match(spoken, /who did that/);
  for (const [name, words] of Object.entries({ app: seen(app), signed: seen(signed), support: seen(support), privacy: seen(appPart), spoken })) {
    assert.equal(words, words.toLowerCase(), name);
    assert.doesNotMatch(words, /[!\u2014\u2013]|seamless|simply|effortless|unlock|elevate/, name);
    assert.doesNotMatch(words, /coin|token|\$/, name);
  }
  assert.doesNotMatch(seen(privacy), /[\u2014\u2013]/);
  for (const html of [app, signed, support, privacy]) for (const [address] of html.replace(/base64,[^)]*/g, "").matchAll(/[\w.+-]+@[\w-]+\.\w+/g)) assert.equal(address, "hello@officenoun.xyz");
});
