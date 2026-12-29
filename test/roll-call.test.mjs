import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { weigh } from "../scripts/page-weight.mjs";

const folder = new URL("../public/live/roll-call/", import.meta.url);
const read = path => readFileSync(new URL(path, folder), "utf8");
const html = read("index.html");
const page = "https://officenoun.xyz/live/roll-call/";
const movie = "/live/clips/roll-call.mp4";
const film = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
const STARTS = [0, 15, 35, 110, 188, 263, 340];

test("roll call is a first-party recording, playable without scripts, with nothing about the coin on the page", () => {
  const video = html.match(/<video [^>]*>/)[0];
  assert.match(video, /controls playsinline preload="none"/);
  assert.ok(video.includes('src="' + movie + '"'));
  assert.doesNotMatch(video, /autoplay|muted|loop/);
  assert.doesNotMatch(html, /pump\.fun|OFFICENOUN|creator fees|rtmps?:|innerHTML|localStorage|document\.cookie|https?:\/\/(?!officenoun\.xyz|schema\.org)/);
  assert.ok(read("../index.html").includes('href="/live/roll-call/"'));
  assert.equal(film["@type"], "VideoObject");
  assert.equal(film.url, page);
  assert.equal(film.contentUrl, new URL(movie, page).href);
  assert.equal(film.thumbnailUrl, page + "poster.jpg");
  assert.equal(film.duration, "PT6M");
  const media = readFileSync(new URL("../clips/roll-call.mp4", folder));
  assert.ok(media.length < 25 * 1024 ** 2);
  assert.ok(media.indexOf("moov") > 0 && media.indexOf("moov") < media.indexOf("mdat"));
  assert.ok(media.includes("avc1") && media.includes("mp4a"));
  const route = readFileSync(new URL("../../../functions/live/clips/roll-call.mp4.js", folder), "utf8");
  assert.equal(Number(route.match(/serveFilm\(context, ([\d_]+)\)/)[1].replaceAll("_", "")), media.length);
  const budget = weigh("live/roll-call/index.html");
  assert.deepEqual(budget.missing, []);
  assert.ok(budget.bytes < 500000);
});

test("the seven jumps match the film metadata, fallback links, pictures and transcript", () => {
  const links = [...html.matchAll(/<li><a href="([^"]+)"><img src="([^"]+)"[^>]*><span><small>([^<]*)<\/small>([^<]+)<\/span><time datetime="PT(\d+)S">([^<]+)<\/time>/g)];
  assert.equal(links.length, 7);
  assert.equal(film.hasPart.length, 7);
  links.forEach(([, url, pic, label, name, seconds, time], i) => {
    const start = STARTS[i];
    assert.equal(url, movie + "#t=" + start);
    assert.equal(Number(seconds), start);
    assert.equal(time, Math.floor(start / 60) + ":" + String(start % 60).padStart(2, "0"));
    assert.ok(html.includes("<h3>" + time + " <span>" + label + "</span></h3>"));
    assert.ok(statSync(new URL(pic, folder)).size > 0);
    assert.ok(statSync(new URL(i ? "start-" + (i + 1) + ".webp" : "poster.jpg", folder)).size > 0);
    assert.deepEqual(film.hasPart[i], { "@type": "Clip", name, startOffset: start, endOffset: STARTS[i + 1] ?? 360, url: page + "?t=" + start });
  });
});

test("every scene gives the shared player a heading and three lines, and the captions repeat them in order", () => {
  const scenes = [...html.matchAll(/<li>\s*<h3>[^<]+<span>[^<]+<\/span><\/h3>\s*<p>([^<]+)<\/p>\s*<p>([^<]+)<\/p>\s*<p class="action">([^<]+)<\/p>\s*<\/li>/g)];
  assert.equal(scenes.length, 7);
  assert.ok(html.includes('<script src="/live/five-doors/film.js" defer>') && html.includes('srclang="en" src="en.vtt"'));
  const [head, ...cues] = read("en.vtt").trim().split("\n\n");
  assert.equal(head, "WEBVTT");
  const seconds = t => t.split(":").reduce((n, part) => n * 60 + Number(part), 0);
  let last = 0;
  const said = cues.map(cue => { const [times, text] = cue.split("\n"), [a, b] = times.split(" --> ").map(seconds); assert.ok(a >= last && b > a && b <= 360, times); last = b; return text; });
  for (const [, first, second] of scenes) assert.ok(said.indexOf(second) === said.indexOf(first) + 1 && said.includes(first), first);
});
