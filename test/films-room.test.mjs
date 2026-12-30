import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { weigh } from "../scripts/page-weight.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const filmsDir = path.join(root, "public", "films");
const catalog = JSON.parse(readFileSync(path.join(filmsDir, "films.json"), "utf8"));

test("screening room lists all 12 films with valid clips, posters, chapters, credits and <25 MiB Pages budget", () => {
  assert.equal(catalog.films.length, 12);
  const programs = new Set(catalog.films.map(f => f.program));
  assert.deepEqual([...programs].sort(), ["booster", "meditation", "nocturne", "story", "sun", "trip"]);

  for (const film of catalog.films) {
    const mp4 = path.join(filmsDir, film.src);
    const poster = path.join(filmsDir, film.poster);
    const sz = statSync(mp4).size;
    assert.ok(sz > 1_000_000 && sz < 24 * 1024 * 1024, `${film.id} size ${sz} outside web budget`);
    assert.ok(statSync(poster).size > 5_000, `${film.id} poster missing or empty`);
    assert.ok(film.chapters.length >= 3, `${film.id} needs chapters`);
    assert.ok(film.credits.length >= 1, `${film.id} needs provenance credits`);
    for (const c of film.credits) assert.match(c.href, /^https:\/\//);

    const fnPath = path.join(root, "functions", "films", film.src + ".js");
    const fnSrc = readFileSync(fnPath, "utf8");
    assert.ok(fnSrc.includes(String(sz)), `${fnPath} byte length must match ${sz}`);
  }
});

test("screening room HTML keeps first-load page weight light and exposes media-src CSP", () => {
  const html = readFileSync(path.join(filmsDir, "index.html"), "utf8");
  assert.match(html, /media-src 'self'/);
  assert.match(html, /preload="none"/);
  const w = weigh("films/index.html", path.join(root, "public"));
  assert.deepEqual(w.missing, []);
  assert.ok(w.bytes < 600_000, `films/index.html first load ${w.bytes} bytes should stay under 600 KB`);
});
