import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { asCard, asChannel, channelKey, createClient, mount } from "../public/kit/arena-shelf.js";
import { clockSlot, directions, enter, hop, lines, localFiles, maxHops, otherFolders, roomCard, route } from "../public/shelf/model.js";
import { packet, review } from "../scripts/arena.mjs";

const load = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const catalog = JSON.parse(load("public/shelf/catalog.json"));
const sources = JSON.parse(load("public/shelf/sources.json"));
const last = id => catalog.cards.find(card => card.id === id);
const folder = (id, extra = {}) => ({
  type: "Channel", id, slug: "c-" + id, title: "Shelf " + id, owner: { slug: "office", name: "Office" },
  state: "available", visibility: "closed", counts: { contents: 4 }, ...extra
});
const block = (id, extra = {}) => ({
  type: "Text", id, user: { name: "Contributor" }, connection: { connected_by: { name: "Curator" } },
  state: "available", visibility: "public", content: { plain: "A piece of text" }, ...extra
});
const json = (body, status = 200, headers = {}) => Response.json(body, {status, headers});

test("the starter set has traceable, local images and an explicit rights record for each", () => {
  const { cards } = catalog;
  for (const field of ["id", "image", "href"]) assert.equal(new Set(cards.map(c => c[field])).size, cards.length);
  for (const c of cards) {
    assert.ok(c.alt && c.credit && c.by && c.title && c.date && c.note, c.id);
    assert.match(c.rights, /^(?:Public domain(?: \(US\))?|CC0)$/);
    assert.equal(new URL(c.href).protocol, "https:");
    if (c.also) assert.equal(new URL(c.also).protocol, "https:");
    const asset = new URL("../public/shelf/" + c.image, import.meta.url);
    assert.ok(asset.href.startsWith(new URL("../public/", import.meta.url).href));
    const bytes = readFileSync(asset);
    assert.ok(bytes.length > 2000);
    if (c.image.endsWith(".webp")) assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
    else assert.equal(bytes.readUInt16BE(0), 0xffd8);
  }
  const unsplash = cards.filter(c => c.collection === "Unsplash");
  assert.ok(unsplash.length >= 4);
  for (const card of unsplash) {
    assert.equal(card.rights, "CC0");
    assert.equal(new URL(card.href).hostname, "commons.wikimedia.org");
    assert.match(card.also, /^https:\/\/unsplash\.com\/photos\//);
    assert.match(card.by, /.+ · Unsplash$/);
  }
  const museums = new Set(cards.filter(c => c.collection === "Museums").map(c => new URL(c.href).hostname));
  assert.ok(museums.size >= 6);
  assert.ok(sources.collections.every(c => c.prompt && c.section && c.href.startsWith("https://")));
});

test("filing pairs are reciprocal, names are unique, and every object can reach every other", () => {
  assert.equal(new Set(catalog.files.map(f => f.title)).size, catalog.files.length);
  for (const f of catalog.files) {
    assert.equal(f.pair.length, 2);
    assert.notEqual(f.pair[0], f.pair[1]);
    for (const id of f.pair) assert.ok(last(id), id);
  }
  for (const card of catalog.cards) {
    const options = localFiles(catalog, card);
    assert.equal(options.length, 3);
    assert.equal(new Set(options.map(o => o.card.id)).size, 3);
    for (const { id: goal } of catalog.cards) {
      let step = card;
      const planned = directions(catalog, step, goal);
      assert.ok(planned && planned.distance <= maxHops);
      for (let i = 0; i < planned.distance; ++i) {
        const hint = directions(catalog, step, goal);
        assert.equal(hint.distance, planned.distance - i);
        step = localFiles(catalog, step).find(f => f.title === hint.first).card;
      }
      assert.equal(step.id, goal);
    }
  }
});

test("route count matches an independent enumeration of all the shortest walks", () => {
  const results = [];
  for (const { start, goal } of catalog.assignments) {
    const path = directions(catalog, last(start), goal);
    let frontier = [last(start)];
    for (let i = 0; i < path.distance; ++i) {
      assert.ok(!frontier.includes(last(goal)));
      frontier = frontier.flatMap(card => localFiles(catalog, card).map(f => f.card));
    }
    assert.equal(frontier.filter(c => c.id === goal).length, path.ways);
    results.push([start, path.distance, path.ways]);
  }
  assert.deepEqual(results, [["socks", 3, 1], ["pup", 3, 3], ["lamp", 3, 1], ["pond", 3, 2]]);
});

test("slips retain attribution and exact sources and have a finite length", () => {
  let walk = [{ card: last("socks") }];
  const next = asCard(block(77, { title: "Next", content: { plain: "Keep this off the slip" } }));
  for (let i = 0; i < maxHops; i++) walk = hop(walk, "Library", { card: next });
  assert.throws(() => hop(walk, "Again", { card: next }), /full/);
  const slip = lines(walk);
  assert.equal(slip[0].step, "01");
  assert.equal(slip[0].url, last("socks").href);
  assert.equal(slip[1].url, "https://www.are.na/block/77");
  assert.equal(slip[1].credit, "Contributor · Filed by Curator");
  assert.doesNotMatch(JSON.stringify(slip), /Keep this/);
  assert.equal(asCard(block(1)).title, "Text 1");
});

test("address parsing accepts public URLs and the short reading-room route only on Are.na", () => {
  assert.equal(channelKey("  275  "), "275");
  assert.equal(channelKey("https://www.are.na/are-na-team/arena-influences/?view=grid#test"), "arena-influences");
  assert.equal(channelKey("https://are.na/author/name_123"), "name_123");
  assert.deepEqual(route("#arena-influences"), { mode: "read", key: "arena-influences" });
  assert.deepEqual(route("#play/a-test"), { mode: "play", key: "a-test" });
  assert.deepEqual(route("#board/275"), { mode: "board", key: "275" });
  assert.deepEqual(route("#sources/guide"), { mode: "sources", key: "guide" });
  for (const s of ["", "#", ".", "../", "_", "x/y", "x%2Fy", "https://are.na/../foo", "https://are.na/x/%2E", "https://are.na/block/12",
    "https://me@are.na/author/foo", "https://are.na.example/author/foo", "http://are.na/foo/bar", "https://are.na/foo/bar/x", "a".repeat(161)]) {
    assert.throws(() => channelKey(s), /public Are.na/);
  }
  for (const hash of ["#play/no/way", "#kit/x", "#sources/unknown", "#bad/input", "#/"]) assert.throws(() => route(hash));
});

test("channel and card validation discards removals, unknown states, unsafe links and off-site media", () => {
  assert.equal(asChannel(folder(1)).open, false);
  assert.equal(asChannel(folder(1, { visibility: "public" })).open, true);
  for (const data of [{state:"deleted"}, {visibility:"private"}, {id:0}, {id:"4"}, {slug:"../a"}, {owner:{slug:"x?y"}}]) {
    assert.equal(asChannel(folder(4, data)), null);
    assert.equal(asCard(folder(4, data)), null);
  }
  assert.equal(asCard(folder(3)).folder.href, "https://www.are.na/office/c-3");
  for (const data of [{state:"queued"}, {type:"Unknown"}, {visibility:"private"}, {id:-1}, {id:1.5}]) {
    assert.equal(asCard(block(1, data)), null);
  }
  for (const url of ["javascript:alert(1)","data:image/svg+xml,x","https://images.are.na.evil.test/x","https://example.com/a",
    "https://images.are.na:8080/x","https://user@images.are.na/x","http://images.are.na/x"]) {
    const record = asCard(block(1, { type: "Image", image: { medium: {src:url} }, source: { url: "javascript:bad" } }));
    assert.equal(record.image, "");
    assert.equal(record.source, "");
  }
  const card = asCard(block(4, {
    type: "Embed", embed: {html:"<script>x</script>"}, description:{plain:"a\u202eb", html:"<img src=x>"},
    image:{small:{src:"https://images.are.na/a.jpg"}}, source:{url:"https://example.org/ok"}
  }));
  assert.equal(card.note, "a b");
  assert.equal(card.thumb, "https://images.are.na/a.jpg");
  assert.equal(card.source, "https://example.org/ok");
  assert.ok(!JSON.stringify(card).includes("<script>"));
});

test("one bounded public read for concurrent consumers, a five-minute cache and no credentials", async () => {
  let time = 1000, count = 0;
  const client = createClient(async (url, options) => {
    ++count;
    assert.equal(url, "https://api.are.na/v3/channels/c-1");
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.deepEqual(options.headers, { Accept: "application/json" });
    assert.ok(options.signal);
    return json(folder(1));
  }, () => time);
  await Promise.all([client.channel("c-1"), client.channel("c-1")]);
  ++time;
  await client.channel("c-1");
  assert.equal(count, 1);
  time += 300000;
  await client.channel("c-1");
  assert.equal(count, 2);
});

test("client honors both Retry-After and a last remaining read, even across channels", async () => {
  let n = 0, time = 120000;
  const client = createClient(async () => {
    n++;
    if (n === 1) return json({}, 429, {"Retry-After":"17"});
    if (n === 2) return json(folder(2), 200, {"X-RateLimit-Remaining":"0", "X-RateLimit-Reset":"195"});
    return json(folder(3));
  }, () => time);
  await assert.rejects(client.channel("a"), /17 seconds/);
  await assert.rejects(client.channel("b"),e => e.status === 429);
  assert.equal(n, 1);
  time += 17000;
  await client.channel("b");
  await client.channel("b");
  await assert.rejects(client.channel("a"), /58 seconds/);
  assert.equal(n, 2);
  time = 195000;
  await client.channel("c");
  assert.equal(n, 3);
});

test("local request budget blocks a 25th lookup and admits it after a minute", async () => {
  let time = 0, count = 0;
  const client = createClient(async () => { count++; return json(folder(1)); }, () => time);
  for (let i = 1; i <= 24; i++) await client.channel(String(i));
  await assert.rejects(client.channel("25"), /60 seconds/);
  assert.equal(count, 24);
  time = 60000;
  await client.channel("25");
  assert.equal(count, 25);
});

test("missing, private and malformed replies never masquerade as a public channel", async () => {
  for (const status of [401,403,404,410]) {
    const client = createClient(async () => json({ detail: "untrusted message" }, status));
    await assert.rejects(client.channel("test"), e => e.status === status && !e.message.includes("untrusted"));
  }
  for (const response of [new Response("<html>"),json(null),json({ x: "x".repeat(2100000) }),
    new Response("{", {headers:{"content-type":"application/json"}})]) {
    await assert.rejects(createClient(async () => response).channel("test"),e => e.status === 422);
  }
  const bad = createClient(async () => json({data:[],meta:{current_page:3}}));
  await assert.rejects(bad.contents("test", 1),e => e.status === 422);
  await assert.rejects(bad.contents("test", 0));
  await assert.rejects(bad.contents("test", 1, 25));
  await assert.rejects(createClient(async () => { throw new Error("connection lost"); }).channel("x"),e => e.status === 0);
});

test("clock minutes select absolute slots, survive count changes and never silently skip a hidden slot", async () => {
  assert.equal(clockSlot(0, 0), null);
  assert.deepEqual(clockSlot(12*60000 - 1, 13), { index:11, page:1, offset:11, seconds:1 });
  assert.deepEqual(clockSlot(12*60000, 13), { index:12, page:2, offset:0, seconds:60 });
  assert.equal(clockSlot(13*60000, 13).index, 0);
  const calls = [];
  const client = createClient(async url => {
    const page = Number(new URL(url).searchParams.get("page"));
    calls.push(page);
    return json({ data: page === 2 ? [block(18)] : [block(1,{visibility:"private"}), block(2)], meta:{total_count:13,current_page:page} });
  });
  const channel = asChannel(folder(4));
  const room = await roomCard(client, channel, 12*60000);
  assert.deepEqual(calls, [1,2]);
  assert.equal(room.card.id, 18);
  assert.equal(room.folder.size, 13);
  await assert.rejects(roomCard(client, channel, 0), /unavailable/);
  assert.equal((await roomCard(client, channel, 60000)).card.id, 2);
  await assert.rejects(roomCard(createClient(async () => json({ data:[] })), channel, 0), /no cards/);
});

test("public hops exclude duplicate, current and dead-end folders and bypass only one unreadable page", async () => {
  const requests = [];
  const client = createClient(async url => {
    const { pathname, searchParams } = new URL(url);
    requests.push(pathname);
    if (pathname.endsWith("connections")) {
      return json({ data:[folder(1),folder(2),folder(2),folder(3,{counts:{contents:1}}),folder(4,{visibility:"private"})] });
    }
    return json(searchParams.get("page") === "1" ?
      { data:[block(5),block(6,{state:"deleted"})],meta:{next_page:2,total_count:14} } :
      { data:[block(7)], meta:{total_count:14} });
  });
  const current = asChannel(folder(1)), bridge = asCard(block(5));
  const result = await otherFolders(client, current, bridge);
  assert.deepEqual(result.items.map(item => item.id), [2]);
  const into = await enter(client, result.items[0], bridge);
  assert.equal(into.page.number, 2);
  assert.equal(into.card.id, 7);
  const nested = await otherFolders(client, current, asCard(folder(9,{counts:{contents:1}})));
  assert.deepEqual(nested.items.map(c => c.id), [9,2]);
  assert.deepEqual(requests, ["/v3/blocks/5/connections","/v3/channels/c-2/contents","/v3/channels/c-2/contents","/v3/channels/9/connections"]);
  await assert.rejects(enter(createClient(async () => json({data:[]})), current), /no cards/);
});

test("the widget renders text nodes, limits output, and only falls back on outages with an exact public match",async t => {
  class Element {
    constructor(tag) {
      this.tag = tag;
      this.dataset = {};
      this.children = [];
      this.textContent = "";
      this.classList = new Set();
      this.classList.contains = name => this.classList.has(name);
    }
    querySelector() { return null; }
    setAttribute(k,v) { this[k] = v; }
    removeAttribute(k) { delete this[k]; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    get text() { return this.textContent + this.children.map(el=>el.text).join(" "); }
    set innerHTML(_) { assert.fail("HTML injection"); }
  }
  const saved = { date:"2026-12-25",channel:folder(1),data:[block(6,{title:"<img onerror=bad>"}),block(10,{title:"Second"})] };
  const original = globalThis.document;
  t.after(() => { if (!original) delete globalThis.document; else globalThis.document = original; });
  globalThis.document = {createElement:tag=>new Element(tag),getElementById:id=>id==="archive"?{textContent:JSON.stringify(saved)}:null};
  const host = new Element("div");
  host.dataset = {channel:"c-1", limit:"1", snapshot:"archive"};
  const fail = status => ({ channel:async()=>{ throw Object.assign(Error("Unavailable"), {status}); } });
  await mount(host,fail(503));
  assert.match(host.text,/Saved copy · 2026-12-25/);
  assert.match(host.text,/<img onerror=bad>/);
  assert.doesNotMatch(host.text,/Second/);
  assert.equal(host.children[0].rel, "noopener noreferrer");
  assert.equal(host["aria-busy"],undefined);
  for (const code of [401,403,404,410,422]) {
    await mount(host,fail(code));
    assert.doesNotMatch(host.text,/Saved copy|onerror/);
  }
  host.dataset.channel="c-2";
  await mount(host,fail(429));
  assert.doesNotMatch(host.text,/Saved copy/);
  host.dataset.channel="1";
  saved.date="2026-02-30";
  await mount(host,fail(0));
  assert.doesNotMatch(host.text,/Saved copy/);
  saved.date="2026-02-28";
  saved.channel.visibility="private";
  await mount(host,fail(0));
  assert.doesNotMatch(host.text,/Saved copy/);
  saved.channel.visibility="closed";
  await mount(host,fail(0));
  assert.match(host.text,/Saved copy/);
  host.dataset.limit="1000";
  await mount(host,{channel:async()=>asChannel(folder(1)), contents:async(key,page,limit)=>{
    assert.deepEqual([key,page,limit],["c-1",1,24]);return {items:[]};
  }});
  assert.match(host.text,/No public cards/);
  assert.doesNotMatch(host.text,/Saved copy/);
});

test("only the companion board invites submissions, and the editorial packet is made of credited citations", () => {
  const draft = packet(sources);
  assert.equal(draft.status,"draft");
  const [board, ...lists] = draft.channels;
  assert.equal(board.proposal.visibility,"public");
  assert.equal(board.blocks.length,0);
  assert.equal(lists.length,sources.shelves.length);
  for (const shelf of lists) {
    assert.equal(shelf.proposal.visibility,"closed");
    assert.match(shelf.proposal.description,/bots/);
    for (const entry of shelf.blocks) {
      assert.ok(entry.silent);
      assert.ok(entry.value.startsWith(entry.title+" — "));
      assert.ok(entry.value.includes(entry.metadata.office_source));
      assert.ok(!entry.value.startsWith("https:"));
      assert.doesNotMatch(entry.value,/desks\.csv/);
      if (shelf.channel===null) assert.ok(!("channels" in entry));
    }
  }
  assert.match(review(draft),/No channel has been created/);
  assert.doesNotMatch(load("scripts/arena.mjs"),/\bfetch\(|process\.env|Authorization:/);
  const copy=structuredClone(sources);
  const shelf=copy.shelves[0];
  shelf.channel=55;
  shelf.links.push(shelf.links[0]);
  const items=packet(copy).channels[1].blocks;
  assert.equal(items.length,lists[0].blocks.length);
  assert.deepEqual(items[0].channels,[{id:55}]);
  shelf.channel=0;
  assert.throws(()=>packet(copy),/channel ID/);
  shelf.channel=null;
  for(const href of ["http://bad.example/a","https://test.test/photo.jpg","https://username@example.org/","https://example.org/?key=1"]){
    shelf.links[0].href=href;
    assert.throws(()=>packet(copy),/public source/);
  }
});

test("no untrusted markup, third-party embeds, background analytics, or browser-side publishing", () => {
  const js=["kit/arena-shelf.js","shelf/room.js","shelf/model.js","shelf/slip.js","shelf/desk.js"].map(p=>load("public/"+p)).join("\n");
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write|localStorage|sessionStorage|access_token|Authorization:|sendBeacon|new WebSocket|XMLHttpRequest|\.eval\(/i);
  const html=load("public/shelf/index.html");
  assert.doesNotMatch(html,/<iframe|<script[^>]+src="https?:|<img[^>]+src="https?:/i);
  assert.match(html,/name="referrer" content="no-referrer"/);
  const rule = load("public/_headers").match(/\/shelf\/\*\s+Content-Security-Policy: ([^\n]+)/)[1];
  assert.equal(html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)[1], rule.split("; frame-ancestors")[0]);
  assert.match(rule,/script-src 'self';/);
  assert.match(rule,/img-src 'self' https:\/\/images\.are\.na;/);
  assert.match(rule,/connect-src 'self' https:\/\/api\.are\.na;/);
  assert.doesNotMatch(rule,/unsafe-|data:|\*/);
  for (const set of ["UNSEEN","VISITS_SKIP"]) {
    const definition=load("scripts/build.mjs").split("const "+set+" = ")[1].split(");")[0];
    assert.ok(definition.includes('"shelf"'));
  }
});

test("the portable edition has both source files, a valid inline module, local credits and all 16 pictures", async () => {
  const { portable } = await import("../scripts/arena-portable.mjs");
  const { spawnSync } = await import("node:child_process");
  const { createHash } = await import("node:crypto");
  const html = portable();
  assert.equal(html.match(/http-equiv="Content-Security-Policy"/g).length,1);
  const code = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const check = spawnSync(process.execPath, ["--check","--input-type=module"], { input:code, encoding:"utf8" });
  assert.equal(check.status,0,check.stderr);
  for (const content of [code, css]) {
    const digest = createHash("sha256").update(content).digest("base64");
    assert.ok(html.includes("'sha256-" + digest + "'"));
  }
  assert.ok(!html.match(/(?:href|src)="\.\.\//));
  assert.ok(!html.includes("file:///"));
  const data = id => JSON.parse(html.split('id="file-' + id + '.json">')[1].split("</script>")[0]);
  assert.deepEqual(data("sources"), sources);
  const records = data("catalog").cards;
  assert.equal(records.length,catalog.cards.length);
  assert.ok(records.every(card=>/^data:image\/(jpeg|webp);base64,/.test(card.image)));
  assert.ok(html.includes('download="fonts.txt"'));
  assert.doesNotMatch(html,/<body data-entrance=/);
  assert.match(portable({games:true}),/<body data-entrance="games">/);
});
