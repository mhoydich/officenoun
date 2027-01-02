import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { weigh } from "../scripts/page-weight.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const filmsDir = path.join(root, "public", "films");
const catalog = JSON.parse(readFileSync(path.join(filmsDir, "films.json"), "utf8"));

const HOST = "https://live.officenoun.pages.dev/live/films/";

test("screening room lists all 12 films, where they live now, with posters, chapters and credits", () => {
  assert.equal(catalog.films.length, 12);
  const programs = new Set(catalog.films.map(f => f.program));
  assert.deepEqual([...programs].sort(), ["booster", "meditation", "nocturne", "story", "sun", "trip"]);

  for (const film of catalog.films) {
    /* the films themselves are on the channel's host (the live branch, public/live/films). Cloudflare won't take a file over 25 MiB */
    assert.match(film.src, /^https:\/\/live\.officenoun\.pages\.dev\/live\/films\/[\w-]+\.mp4$/);
    assert.ok(film.bytes > 1_000_000 && film.bytes < 24 * 1024 * 1024, `${film.id} size ${film.bytes} outside web budget`);
    const poster = path.join(filmsDir, film.poster);
    assert.ok(statSync(poster).size > 5_000, `${film.id} poster missing or empty`);
    assert.ok(film.chapters.length >= 3, `${film.id} needs chapters`);
    assert.ok(film.credits.length >= 1, `${film.id} needs provenance credits`);
    for (const c of film.credits) assert.match(c.href, /^https:\/\//);
  }
  assert.equal(new Set(catalog.films.map((f) => f.src)).size, 12); assert.ok(!existsSync(path.join(filmsDir, "clips")), "they moved, so the office site has room");
});

test("an old address still gets you to the film, and the button still keeps it", async () => {
  const page = readFileSync(path.join(root, "public", "404.html"), "utf8"), js = readFileSync(path.join(root, "public", "404.js"), "utf8"); assert.ok(page.includes('<script src="/404.js"></script>'));
  for (const film of catalog.films) { const name = film.src.split("/").pop(); let went = ""; new Function("location", js)({ pathname: `/films/clips/${name}`, hash: "#t=8", replace: (to) => { went = to; } }); assert.equal(went, `${film.src}#t=8`); }
  for (const pathname of ["/films/clips/", "/films/clips/../x.mp4", "/nothing/", "/films/clips/a.mp4/b"]) new Function("location", js)({ pathname, hash: "", replace: () => assert.fail(pathname) });
  const { onRequest } = await import("../functions/films/clips/[name].js"), r = onRequest({ params: { name: "four-lights.mp4" } }); assert.equal(r.status, 301); assert.equal(r.headers.get("location"), `${HOST}four-lights.mp4`);
  const html = readFileSync(path.join(filmsDir, "index.html"), "utf8"); assert.doesNotMatch(html, /"clips\/|officenoun\.xyz\/films\/clips/); assert.ok(html.includes(`${HOST}save/four-lights.mp4`)); assert.match(readFileSync(path.join(filmsDir, "films.js"), "utf8"), /replace\("\/live\/films\/", "\/live\/films\/save\/"\)/);
});

test("screening room HTML keeps first-load page weight light and exposes media-src CSP", () => {
  const html = readFileSync(path.join(filmsDir, "index.html"), "utf8");
  assert.match(html, /media-src 'self' https:\/\/live\.officenoun\.pages\.dev;/);
  assert.match(html, /preload="none"/);
  const w = weigh("films/index.html", path.join(root, "public"));
  assert.deepEqual(w.missing, []);
  assert.ok(w.bytes < 600_000, `films/index.html first load ${w.bytes} bytes should stay under 600 KB`);
});
