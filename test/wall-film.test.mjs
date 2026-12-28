// officenoun.xyz/wall/ has a film of the owl tidying up. The link has to work without the script, and the page has to say what happens for anybody who can't see it
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const at = (p) => new URL("../public/wall/" + p, import.meta.url), text = (p) => readFile(at(p), "utf8"), FILM = "https://walls-tv.officenoun.pages.dev/tidy.mp4";

test("the film's on the wall page, with a plain link and the story in words", async () => {
  const page = await text("index.html"), card = page.match(/<a id="film"[\s\S]*?<\/a>/)[0], screen = page.match(/<dialog[\s\S]*?<\/dialog>/)[0];
  assert.ok(card.includes(`href="${FILM}"`)); assert.match(card, /37 seconds/); assert.match(screen, /December 27, 2026/, "it says when it's from, because more pictures come in");
  assert.ok(screen.includes(`src="${FILM}"`)); for (const word of ["preload=\"none\"", "controls", "playsinline", "aria-describedby=\"told\""]) assert.ok(screen.includes(word), word); assert.match(screen, /id="told" hidden>In November we bought a frog/); assert.match(screen, /<button type="button" id="shut">Close<\/button>/);
  assert.ok(page.includes('<script type="module" src="film.js"></script>')); assert.ok((await stat(at("tidy.webp"))).size < 60_000);
  assert.doesNotMatch(card + screen, /\$[A-Z]|coin|token|price/i);
});

test("the shelf has six things on it, each with a small picture, and they all go somewhere", async () => {
  const shelf = (await text("index.html")).match(/<nav class="shelf"[\s\S]*?<\/nav>/)[0], all = [...shelf.matchAll(/<a (?:id="film" )?href="([^"]+)"><img src="(shelf\/[a-z]+\.webp)" width="288" height="288" alt=""><b>([^<]+)<\/b><span>([^<]+)<\/span><\/a>/g)]; assert.equal(all.length, 6); assert.equal(shelf.match(/<a /g).length, 6);
  for (const [, href, pic] of all) { assert.ok((await stat(at(pic))).size < 25_000, pic); if (href !== FILM) await stat(at(href + "index.html")); }
});

test("it opens over the page, stops when it's shut, and leaves the link alone if it can't open", async () => {
  const run = async (modal) => {
    const on = {}, calls = [], node = (id, more = {}) => ({ addEventListener: (k, f) => { on[id + ":" + k] = f; }, ...more }), video = { play: () => (calls.push("play"), Promise.reject(new Error("not yet"))), pause: () => calls.push("pause") };
    const screen = node("screen", { querySelector: () => video, close: () => { calls.push("close"); on["screen:close"](); }, ...(modal ? { showModal: () => calls.push("open") } : {}) }), all = { film: node("film"), screen, shut: node("shut") };
    globalThis.document = { getElementById: (id) => all[id] }; try { await import(at("film.js") + "?" + modal); } finally { delete globalThis.document; } return { on, calls, screen };
  };
  const { on, calls, screen } = await run(true); let stopped = 0; const e = (more = {}) => ({ preventDefault: () => stopped++, ...more });
  on["film:click"](e({ metaKey: true })); assert.deepEqual([stopped, calls.length], [0, 0], "a new tab's still a new tab");
  on["film:click"](e()); assert.deepEqual([stopped, calls], [1, ["open", "play"]]); on["shut:click"](); assert.deepEqual(calls.slice(2), ["close", "pause"]); on["screen:click"]({ target: {} }); assert.equal(calls.length, 4); on["screen:click"]({ target: screen }); assert.equal(calls.length, 6);
  assert.deepEqual((await run(false)).on, {});
});
