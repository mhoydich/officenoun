import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { weigh } from "../scripts/page-weight.mjs";

const folder = new URL("../public/live/five-doors/", import.meta.url);
const read = path => readFileSync(new URL(path, folder), "utf8");
const html = read("index.html");
const page = "https://officenoun.xyz/live/five-doors/";
const movie = "/live/clips/five-doors-full.mp4";
const film = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);

test("the replay is a separate first-party recording, playable without scripts or an automatic download", () => {
  const video = html.match(/<video [^>]*>/)[0];
  assert.match(video, /controls playsinline preload="none"/);
  assert.ok(video.includes('src="' + movie + '"'));
  assert.doesNotMatch(video, /autoplay|muted|loop/);
  assert.doesNotMatch(html + read("film.js"), /pump\.fun|rtmps?:|innerHTML|localStorage|document\.cookie/);
  assert.match(html, /We made the five coins.*hold some.*receive creator fees.*go to zero/);
  assert.ok(read("../index.html").includes('href="/live/five-doors/"'));
  assert.equal(film["@type"], "VideoObject");
  assert.equal(film.url, page);
  assert.equal(film.contentUrl, new URL(movie, page).href);
  assert.equal(film.thumbnailUrl, page + "poster.jpg");
  assert.equal(film.duration, "PT2M");
  const media = readFileSync(new URL("../clips/five-doors-full.mp4", folder));
  assert.ok(media.length < 25 * 1024 ** 2);
  assert.ok(media.indexOf("moov") > 0 && media.indexOf("moov") < media.indexOf("mdat"));
  assert.ok(media.includes("avc1") && media.includes("mp4a"));
  const budget = weigh("live/five-doors/index.html");
  assert.deepEqual(budget.missing, []);
  assert.ok(budget.bytes < 500000);
});

test("all six jumps match the film metadata, fallback links, pictures and transcript", () => {
  const links = [...html.matchAll(/<li><a href="([^"]+)"><img src="([^"]+)"[^>]*><span><small>[^<]*<\/small>([^<]+)<\/span><time datetime="PT(\d+)S">([^<]+)<\/time>/g)];
  assert.equal(links.length, 6);
  assert.equal(film.hasPart.length, 6);
  links.forEach(([, url, pic, name, seconds, time], i) => {
    const start = 20 * i;
    assert.equal(url, movie + "#t=" + start);
    assert.equal(Number(seconds), start);
    assert.equal(time, Math.floor(start / 60) + ":" + String(start % 60).padStart(2, "0"));
    assert.ok(html.includes("<h3>" + time + " <span>"));
    assert.ok(statSync(new URL(pic, folder)).size > 0);
    assert.ok(statSync(new URL(i ? "start-" + (i + 1) + ".webp" : "poster.jpg", folder)).size > 0);
    assert.deepEqual(film.hasPart[i], {
      "@type": "Clip", name, startOffset: start, endOffset: start + 20, url: page + "?t=" + start,
    });
  });
});

test("both timed text tracks reproduce every exchange from the transcript in order", () => {
  const dialogue = [...html.matchAll(/<p><span lang="zh-Hant">([^<]+)<\/span> ([^<]+)<\/p>/g)];
  assert.equal(dialogue.length, 12);
  const seconds = t => t.split(":").reduce((n, part) => n * 60 + Number(part), 0);
  for (const [lang, index] of [["zh-Hant", 1], ["en", 2]]) {
    assert.ok(html.includes('srclang="' + lang + '" src="' + lang + '.vtt"'));
    const [head, sound, ...cues] = read(lang + ".vtt").trim().split("\n\n");
    assert.equal(head, "WEBVTT");
    assert.match(sound, /00:00:00\.000 --> 00:00:03\.100/);
    assert.equal(cues.length, 12);
    cues.forEach((cue, i) => {
      const [period, text] = cue.split("\n");
      const [start, end] = period.split(" --> ").map(seconds);
      const offset = 20 * Math.floor(i / 2);
      assert.equal(text, dialogue[i][index]);
      assert.equal(start, offset + (i % 2 ? 5.8 : 3.2));
      assert.ok(Math.abs(end - offset - (i % 2 ? 10.533 : 5.8)) < 0.001);
    });
  }
});
