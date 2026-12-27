// Renders open-office race data, card previews, finish PNGs, and (optionally) the 8 MP4 films.
//   node scripts/open-race.mjs --preview
//   node scripts/open-race.mjs --encode --mp4-dir /Users/michaelhoydich/work/open-office-race-films
//   node scripts/open-race.mjs --verify --mp4-dir /Users/michaelhoydich/work/open-office-race-films
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { letters } from "../live-lib/floor/paint.js";
import { BOX, FILMS, H, W, card, run, after, AT, DIST } from "../live-lib/open/race.js";
import { encodePng } from "./png.mjs";
import { yuvToRgb, scaleRgb } from "./open-board.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GLYPHS_URL = "https://live.officenoun.pages.dev/live/r124/glyphs.bin";
const SWIFT_SRC = path.join(ROOT, "scripts/open-race-render.swift");
const SWIFT_BIN = "/tmp/open-race-render";
const DATA_JSON = "/tmp/open-race-data.json";
const NOUNS_PNG = path.join(ROOT, "public/track/nouns.png");

const PHONE_CARD_W = 195;
const PHONE_CARD_H = Math.round((H * PHONE_CARD_W) / W); // 102

const SAMPLE_JOBS = [
  "inbox",
  "taxes",
  "code",
  "invoices",
  "laundry",
  "a chapter",
  "the slides",
  "the budget",
];

async function loadTrackEnv() {
  const read = (p) => readFile(path.join(ROOT, "public/track", p), "utf8");
  const [horses, race, calls, track] = await Promise.all([
    read("horses.js"),
    read("race.js"),
    read("calls.js"),
    read("track.js"),
  ]);
  const box = vm.createContext({ window: {}, Intl, URL });
  for (const s of [horses, race, calls, track]) vm.runInContext(s, box);
  return box.window;
}

export async function exportRaceData(outPath = DATA_JSON) {
  const tw = await loadTrackEnv();
  const R = tw.RACE;
  const HORSES = tw.HORSES;
  const MAPS = tw.HORSE_MAPS;
  const { runs } = R.field(1);

  /* extract 8 horses running in race 1 */
  const horses = runs.map((id, stallIdx) => ({
    id,
    stall: stallIdx + 1,
    body: HORSES[id].body,
    dark: HORSES[id].dark,
    rider: HORSES[id].rider ?? id,
  }));

  /* extract sprite maps */
  const cleanMaps = {};
  for (const kind of ["run", "walk", "stand"]) {
    cleanMaps[kind] = MAPS[kind].map((m) => ({
      back: m.back,
      rows: m.map.split("\n").slice(1),
    }));
  }

  /* sample lighting every 5 seconds from 0 to 300s for race 1 (2:00 pm Pacific) */
  const lights = [];
  for (let s = 0; s <= 300; s += 5) {
    const st = tw.TRACK.at(R.start(1) + s * 1000, {});
    const L = st.light;
    lights.push({
      t: s,
      sky: L.sky,
      hill: L.hill,
      near: L.near,
      palm: L.palm,
      sea: L.sea,
      turf: L.turf,
      lawn: L.lawn,
      rail: L.rail,
      cloud: L.cloud,
      stars: L.stars,
      lamp: L.lamp,
      sun: L.sun,
      moon: L.moon,
    });
  }

  /* compute exact trajectories for all 8 films using live-lib/open/race.js */
  const films = FILMS.map((f) => {
    const r = run(1, f.hex);
    const th = after(r);
    const when = (dist) => {
      let t = 0;
      while (t < 90 && Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => r.pos(i, t))) < dist) t += 0.1;
      return t;
    };
    const far = when(128);
    const back = when(262);
    /* sample P[8][1041] at 0.1s steps matching STEP = 0.1, LONG = 104 */
    const steps = 1041;
    const P = [];
    for (let i = 0; i < 8; i++) {
      const row = new Array(steps);
      for (let k = 0; k < steps; k++) row[k] = Number(r.pos(i, k * 0.1).toFixed(6));
      P.push(row);
    }
    const gaps = r.order.map((i) => Number(((r.T[i] - r.first) * 5.6).toFixed(6)));
    return {
      film: f.film,
      stall: f.stall,
      seed: f.seed,
      file: f.file,
      hex: f.hex,
      order: r.order,
      T: r.T.map((v) => Number(v.toFixed(6))),
      gaps,
      first: Number(r.first.toFixed(6)),
      last: Number(r.last.toFixed(6)),
      home: Number(th.home.toFixed(6)),
      photo: Number(th.photo.toFixed(6)),
      board: Number(th.board.toFixed(6)),
      five: Number(th.five.toFixed(6)),
      far: Number(far.toFixed(6)),
      back: Number(back.toFixed(6)),
      P,
    };
  });

  const payload = {
    epoch: R.EPOCH,
    at: AT,
    dist: DIST,
    box: BOX,
    runs,
    horses,
    maps: cleanMaps,
    lights,
    films,
  };
  await writeFile(outPath, JSON.stringify(payload));
  return payload;
}

function ensureSwiftBinary() {
  execFileSync("swiftc", ["-O", "-module-cache-path", "/tmp/swift-module-cache", SWIFT_SRC, "-o", SWIFT_BIN], {
    stdio: "inherit",
  });
}

async function loadGlyphs(glyphsPath) {
  if (glyphsPath) {
    const buf = await readFile(glyphsPath);
    return letters(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  }
  try {
    const buf = await readFile("/tmp/glyphs.bin");
    return letters(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  } catch {
    const res = await fetch(GLYPHS_URL);
    if (!res.ok) throw new Error(`failed to fetch glyphs.bin: ${res.status}`);
    return letters(await res.arrayBuffer());
  }
}

export async function renderCardPreviews(outDir, glyphsPath) {
  const L = await loadGlyphs(glyphsPath);
  await mkdir(outDir, { recursive: true });
  const scenes = [
    { name: "card-gate", at: 105, which: null },
    { name: "card-mid-race", at: 148, which: 3 },
    { name: "card-finish-3", at: 200, which: 3 },
  ];
  for (const s of scenes) {
    const sheet = card(L, SAMPLE_JOBS, s.at, s.which);
    const fullRgb = yuvToRgb(sheet, W, H);
    const phoneRgb = scaleRgb(fullRgb, W, H, PHONE_CARD_W, PHONE_CARD_H);
    await Promise.all([
      writeFile(path.join(outDir, `${s.name}.png`), encodePng(W, H, fullRgb)),
      writeFile(path.join(outDir, `${s.name}-195.png`), encodePng(PHONE_CARD_W, PHONE_CARD_H, phoneRgb)),
    ]);
  }
}

function parseArgs(argv) {
  const opts = {
    preview: false,
    encode: false,
    verify: false,
    cards: false,
    mp4Dir: "/Users/michaelhoydich/work/open-office-race-films",
    pngDir: path.join(ROOT, "briefs/open-office/race"),
    glyphs: process.env.GLYPHS || null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--preview") opts.preview = true;
    else if (a === "--encode") opts.encode = true;
    else if (a === "--verify") opts.verify = true;
    else if (a === "--cards") opts.cards = true;
    else if (a === "--mp4-dir" && argv[i + 1]) opts.mp4Dir = path.resolve(argv[++i]);
    else if (a === "--png-dir" && argv[i + 1]) opts.pngDir = path.resolve(argv[++i]);
    else if (a === "--glyphs" && argv[i + 1]) opts.glyphs = path.resolve(argv[++i]);
  }
  return opts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  await exportRaceData(DATA_JSON);

  if (opts.cards || opts.preview) {
    await renderCardPreviews(opts.pngDir, opts.glyphs);
  }
  if (opts.preview) {
    ensureSwiftBinary();
    await mkdir(opts.pngDir, { recursive: true });
    execFileSync(SWIFT_BIN, ["preview", DATA_JSON, NOUNS_PNG, opts.pngDir], { stdio: "inherit" });
  }
  if (opts.encode) {
    ensureSwiftBinary();
    await mkdir(opts.mp4Dir, { recursive: true });
    await mkdir(opts.pngDir, { recursive: true });
    execFileSync(SWIFT_BIN, ["encode", DATA_JSON, NOUNS_PNG, opts.mp4Dir, opts.pngDir], { stdio: "inherit" });
  }
  if (opts.verify) {
    ensureSwiftBinary();
    execFileSync(SWIFT_BIN, ["verify", opts.mp4Dir], { stdio: "inherit" });
  }
}
