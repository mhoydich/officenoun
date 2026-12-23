import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import * as C from "../public/commercials/commercials.js";
const at = (p) => new URL("../public/" + p, import.meta.url), text = (p) => readFileSync(at(p), "utf8"), html = text("commercials/index.html"), w = {}; new Function("window", text("billion/data.js"))(w); const D = w.OfficeStaffData;
const soup = { what: "a soup", does: "gets you through january.", link: "example.com/soup", who: "@ann" };
test("the same thing typed in always makes the same commercial, in six panels", () => {
  assert.deepEqual(C.panels(D, soup), C.panels(D, { ...soup })); assert.equal(C.panels(D, soup).length, 6);
  const seen = new Set(); for (let i = 0; i < 300; i++) { const s = C.script({ ...soup, what: "thing " + i }); seen.add(s.quote); assert.ok(C.HEADS.includes(s.head)); } assert.equal(seen.size, C.QUOTES.length, "every line gets used");
  for (const a of [soup, {}, { what: "x".repeat(400), does: "漢字".repeat(100), who: "🐸".repeat(30) }]) for (const p of C.panels(D, a)) { assert.match(p.svg, /^<svg [^>]*viewBox="0 0 320 240" role="img" aria-label="panel \d of 6/); assert.doesNotMatch(p.svg, /undefined|NaN/); }
});
test("every noun it can draw exists, and is drawn whole", () => {
  const data = D.images.heads.map(([n]) => n.toLowerCase().replace(/[-_]/g, " ")); for (const h of C.HEADS) assert.ok(data.includes(h), h);
  for (const m of C.storyboard(D, soup).matchAll(/translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/g)) { const [x, y, k] = m.slice(1).map(Number); assert.ok(x + 32 * k <= 320 && y + 32 * k <= 240, m[0]); }
});
test("nothing typed becomes markup, and only web links get through", () => {
  const all = C.storyboard(D, { what: "<script>x</script>", does: '" onload="y', link: "javascript:alert(1)", who: "<img>" }); assert.doesNotMatch(all, /<script|<img|onload="|javascript:/);
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "ftp://a.com", "https://a:b@c.com", "nodots", "a b.com", ""]) assert.equal(C.link(bad), "", bad);
  assert.equal(C.link("yoursoup.com"), "https://yoursoup.com/"); assert.equal(C.host("https://www.example.com/x?y=1"), "example.com"); assert.match(text("commercials/desk.js"), /nofollow noopener ugc/);
});
test("the wall takes people's notes, newest first, and no coins", () => {
  const m = (seq, a, more = {}) => ({ seq, id: "m" + seq, from: { name: "ann", kind: "human" }, body: C.words(C.make(a)), ...more });
  const r = C.read([m(1, soup), m(2, { ...soup, what: "a game" }), m(3, { ...soup, what: "h" }, { hidden: true }), m(4, { ...soup, what: "r" }, { from: { kind: "robot" } }), m(5, { ...soup, what: "gone" }), m(6, { ...soup, what: "moon token" }), m(7, { ...soup, what: "re" }, { parent: "m1" }), { seq: 8, id: "m8", from: { kind: "human" }, body: "hello" }, m(9, soup), null], ["m5"]);
  assert.deepEqual(r.map((x) => [x.id, x.what]), [["m9", "a soup"], ["m2", "a game"]]); assert.deepEqual(C.read(null), []); assert.equal(r[0].link, "https://example.com/soup");
  for (const c of ["my $FROG", "a memecoin", "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu"]) assert.ok(C.coiny(c), c); for (const ok of ["the Loose Change Yoga Club", "a coin purse", "$5 soup"]) assert.ok(!C.coiny(ok), ok);
});
test("three of ours, labelled, and the page says what it should", () => {
  assert.equal(C.HOUSE.length, 3); for (const h of C.HOUSE) { assert.ok(C.link(h.link)); assert.ok(!C.coiny(h.what, h.does)); } assert.match(C.HOUSE[1].note, /fan art of real froggos; the drawings belong to their artist/); assert.match(text("commercials/desk.js"), /ours: true/);
  for (const s of [/thirty seconds/, /office channel, live on x/, /computer voice/, /never message anybody first/, /not for coins or tokens/, /not affiliated with Nouns DAO/]) assert.match(html, s);
  assert.doesNotMatch(html, /\$OFFICENOUN|8eR2JE36|memecoin|pump\.fun|wallet|\bbuy it\b|!\s*</i); assert.ok(statSync(at("commercials/card.jpg")).size < 4e5);
  assert.match(readFileSync(new URL("../src/index.template.html", import.meta.url), "utf8"), /\/commercials\//); assert.match(text("upstairs/index.html"), /href="\/commercials\/"/);
});
test("the filmed ones say who made them, in every language they come in", () => {
  assert.ok(C.FILMED.length); for (const f of C.FILMED) { assert.ok(C.link(f.link)); assert.ok(!C.coiny(f.what)); assert.ok(f.who.length > 1); for (const v of f.films) { assert.match(v.src, /^https:\/\/live\.officenoun\.pages\.dev\/live\/clips\/[\w-]+\.mp4$/); assert.match(v.poster, /\/live\/cards\/[\w-]+\.jpg$/); assert.ok(v.words.length > 3 && v.name && v.lang); } }
  /* the form used to ask "who to thank", so the first person thanked somebody else. the credit's put right by hand */
  const f = C.FILMED.find((x) => x.what === "AwlwlKO"), [a] = C.read([{ seq: 5, id: f.id, from: { kind: "human" }, body: C.words(C.make({ what: "AwlwlKO", does: "tracks staking.", who: "The Tezos community and", link: f.link })) }]); assert.equal(a.who, "@zabo_Lasagesse");
  assert.match(html, /<label for="who">who made it<\/label>/); assert.doesNotMatch(html, /who to thank/);
});
test("whoever made it is thanked in the note, and never named as the sender", () => {
  const desk = readFileSync(new URL("../public/commercials/desk.js", import.meta.url), "utf8"); assert.match(desk, /from: \{ name: "a visitor", kind: "human" \}/); assert.doesNotMatch(desk, /name: a\.who/);
});
