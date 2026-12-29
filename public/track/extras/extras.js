// Pictures, cards, emojis and paper for one horse. All of it is drawn here, in the browser.
(() => {
  const $ = id => document.getElementById(id);
  const T = window.TRACK, H = window.HORSES, { land } = T, FILES = window.FILES, choices = window.CHOICES;
  const own = document.body.dataset.id === "yours";
  const INK = "#0b1533", CREAM = "#fff0cd", GOLD = "#ffbd32", PAPER = "#fff5da";
  let id = Number(document.body.dataset.id), home = "/track/horse/" + (id + 1) + "/", key = "track.extras.v1." + id;
  if (own) {
    window.addEventListener("hashchange", () => location.reload());
    const choice = choices.read(location.hash, true);
    if (!choice) { $("loading").textContent = "This link is missing part of the horse. Try making one at the desk."; return; }
    const n = choices.match(choice);
    if (n >= 0) return location.replace("/track/horse/" + (n + 1) + "/extras/");
    id = H.push(choices.horse(choice)) - 1;
    home = choices.path(choice); key = "track.extras.v1." + choices.params(choice);
    $("name").textContent = choice.name;
    $("stall").href = home;
    document.title = choice.name + " · Extras · Office Noun";
  }
  const horse = H[id], number = own ? "practice" : "№ " + String(id + 1).padStart(3, "0");
  const by = horse.from ? "brought by " + horse.from : horse.hue;
  const plain = horse.name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slug = plain || "horse-" + (own ? "practice" : id + 1);
  const say = words => { $("said").textContent = words; };

  // ---- drawing -----------------------------------------------------------------------------------------------------
  const paper = (w, h) => { const a = document.createElement("canvas"); a.width = w; a.height = h; return a; };
  const rect = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  function pixel(c, x, y, z, rows, colors) {
    rows.forEach((row, j) => [...row].forEach((k, i) => { if (colors[k]) rect(c, x + i*z, y + j*z, z, z, colors[k]); }));
  }
  function words(c, text, x, y, px, color, most, align = "center", weight = 700) {
    do c.font = weight + " " + px + "px Jost, Futura, sans-serif"; while (c.measureText(text).width > most && --px > 12);
    c.fillStyle = color; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillText(text, x, y, most);
  }
  function random(seed) {
    return () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  // Twelve views. The hour picks the sky; the seed moves the trees, the clouds and the horse's feet.
  const VIEWS = [
    { key: "early", name: "First light", hour: 6.8, note: "Up before the coffee." },
    { key: "gallop", name: "Morning gallop", hour: 8.4, run: true, note: "All four feet off the ground, some of the time." },
    { key: "haze", name: "Marine layer", hour: 10, fx: "haze", note: "It burns off by noon. They say that every day." },
    { key: "noon", name: "Close up", hour: 12.5, z: 17, x: 975, y: 985, note: "Asked for its good side. They’re both good." },
    { key: "plane", name: "On approach", hour: 14, fx: "plane", note: "It looks up every time." },
    { key: "far", name: "Down the far end", hour: 15.2, z: 5, x: 690, y: 800, note: "You can wave. It might be waving." },
    { key: "rain", name: "Four drops of rain", hour: 13, fx: "rain", note: "Everybody drove home slowly." },
    { key: "gulls", name: "Somebody had chips", hour: 15.9, fx: "gulls", note: "The gulls heard about it first." },
    { key: "sunset", name: "Quarter to five", hour: 16.75, note: "Everyone on the beach has the same photo." },
    { key: "last", name: "Last lap", hour: 17.05, run: true, note: "Home’s that way." },
    { key: "night", name: "After hours", hour: 21, fx: "night", note: "The lights are off. It knows the way." },
    { key: "gold", name: "The gold one", hour: 12, fx: "gold", run: true, note: "Turns up about once in every 24." }
  ];
  function view(c, v, seed, size = 1000) {
    const r = random(seed), hz = v.key === "far" ? 560 : 500, scroll = Math.floor(r() * 900);
    const ms = Date.UTC(2026, 11, 24, 8) + v.hour * 36e5, L = { ...land.light(ms) };
    if (v.fx === "night") Object.assign(L, { sky: ["#091a4d","#0b2561","#0e327f","#14419a","#1b4cad","#2758b5","#356bca","#477bd1"], turf: ["#286342","#316e47"], moon: null });
    if (v.fx === "haze") Object.assign(L, { sky: ["#b9c3cc","#c2cbd2","#cad2d8","#d2d9dd","#dadfe2","#e1e5e6","#e7eaea","#edefed"], sun: null, sea: "#a9b9c4", hill: "#c6ced4", near: "#b2bec5" });
    if (v.fx === "rain") Object.assign(L, { sky: ["#5d6c86","#687791","#74839b","#8190a6","#8f9db1","#9eabbc","#adb8c6","#bcc6d0"], sun: null, sea: "#5e738c", turf: ["#4a8c5c","#428153"] });
    if (v.fx === "gold") Object.assign(L, { sky: ["#f0a21c","#f4ad27","#f8b833","#fbc443","#fdcf57","#fedb70","#ffe58c","#ffeeaa"], sun: null, sea: "#e59a1c", hill: "#dd8f1a", near: "#c97a12", palm: "#a85f0c", turf: ["#e9ad33","#dd9f26"], cloud: "#fff3c4", lawn: "#c98718" });
    c.save(); c.scale(size / 1000, size / 1000);
    c.save(); c.scale(1000 / T.W, 1);
    land.outside(c, { light: L, ms, t: r() * 90 }, 60 + r() * 60, null, hz);
    c.restore();
    if (v.fx === "night") { const x = 700 + r() * 200; disc(c, x, 120, 48, "#fff1b1"); disc(c, x - 16, 112, 9, "#f0dc92"); disc(c, x + 14, 134, 6, "#f0dc92"); }
    if (v.fx === "gold") for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillStyle = "#fff6c738"; c.beginPath(); c.moveTo(500, hz); c.lineTo(500 + 1500 * Math.cos(a), hz + 1500 * Math.sin(a)); c.lineTo(500 + 1500 * Math.cos(a + .22), hz + 1500 * Math.sin(a + .22)); c.fill(); }
    for (let i = 0; i < 6; i++) land.palm(c, i * 190 - 20 + r() * 110, hz + 10, 130 + r() * 190, -20 + r() * 40, L.palm);
    if (v.fx === "plane") pixel(c, 130 + r() * 420, 60 + r() * 60, 8, ["w.................", "ww................", "rww...............", "rrwwwwwwwwwwwwww..", ".wwwbwbwbwbwbwbbw.", "..wwwwwwwwwwwwwwww", "......gggg........", ".....gggg.........", "....ggg..........."], { w: "#fffdf4", r: "#ff5f3f", b: "#33488f", g: "#b9c5dc" });
    c.save(); c.translate(0, hz); c.scale(1, (1000 - hz) / 378); c.translate(0, -262);
    land.grass(c, { light: L, ms, t: 0 }, scroll); land.rail(c, L, scroll, 299, 26, 102, .84);
    c.restore();
    const z = v.z || (v.run ? 14 : 15), x = v.x || (v.run ? 890 : 880), y = v.y || 880;
    if (v.fx === "gulls") for (let i = 0; i < 4; i++) pixel(c, 90 + i*225 + r()*90, 50 + r() * 70, 6, ["##......##", "..##..##..", "....##...."], { "#": "#fff9e9" });
    if (v.fx === "haze") for (let i = 0; i < 5; i++) rect(c, 0, hz - 200 + i*70, 1000, 46, "#f2f4f240");
    land.shade(c, v.run ? x : x + z*4, y + 3, z);
    T.horse(c, id, v.run ? "run" : "stand", r(), x, y, z);
    if (v.run) for (let i = 0; i < 7; i++) rect(c, 40 + r()*150, y - 12 - r()*70, 12, 12, L.turf[i % 2]);
    if (v.fx === "gulls") pixel(c, 110, 868, 7, ["...www..", "oowbww..", "..wwwwgg", "..wwwwwg", "...www..", "...o.o.."], { w: "#fff9e9", o: "#ff9a2b", b: INK, g: "#9fb0c8" });
    if (v.fx === "rain") for (let i = 0; i < 70; i++) rect(c, r()*1000, r()*1000, 4, 26, "#dfeaff9c");
    if (v.fx === "gold") for (let i = 0; i < 16; i++) { const a = r()*960, b = r()*620; rect(c, a+7, b, 7, 21, "#fffbe4"); rect(c, a, b+7, 21, 7, "#fffbe4"); }
    c.restore();
  }
  function card(v, seed) {
    const a = paper(900, 1260), c = a.getContext("2d"), gold = v.key === "gold";
    rect(c, 0, 0, 900, 1260, gold ? "#8a5208" : INK); rect(c, 24, 24, 852, 1212, gold ? GOLD : horse.body); rect(c, 40, 40, 820, 1180, PAPER);
    words(c, number, 66, 98, 34, INK, 300, "left"); words(c, VIEWS.indexOf(v) + 1 + " of " + VIEWS.length, 834, 98, 34, INK, 300, "right");
    const art = paper(1000, 1000); view(art.getContext("2d"), v, seed); c.imageSmoothingEnabled = true; c.drawImage(art, 60, 122, 780, 780);
    words(c, horse.name, 450, 988, 78, INK, 770); words(c, v.name + ". " + v.note, 450, 1048, 34, "#33456f", 770, "center", 500);
    rect(c, 66, 1080, 768, 3, "#d9c79c");
    words(c, horse.hue + " · " + by, 450, 1132, 32, INK, 770, "center", 500); words(c, "Office Noun · El Segundo · CC0", 450, 1182, 26, "#5b6789", 770, "center", 500);
    return a;
  }

  // ---- saving ------------------------------------------------------------------------------------------------------
  const blob = canvas => new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(Error("no picture")), "image/png"));
  async function save(data, name, type) {
    const file = new File([data], name, { type });
    if (type !== "application/zip" && matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    say("Saved " + name + ".");
  }
  const tried = job => async () => { try { await job(); } catch { say("That didn’t save. Try once more."); } };

  // ---- pictures and cards --------------------------------------------------------------------------------------------
  let found = {}, now;
  const read = () => {
    try {
      const all = JSON.parse(localStorage.getItem(key)) || {};
      for (const v of VIEWS) if (Number.isInteger(all[v.key])) found[v.key] = all[v.key];
    } catch { /* An empty album is fine. */ }
  };
  const keep = () => { try { localStorage.setItem(key, JSON.stringify(found)); } catch { $("kept").textContent = "This tab can’t save your cards, so they’ll go when you leave."; } };
  function deal() {
    const gold = VIEWS[VIEWS.length - 1];
    if (Math.random() < 1 / 24) return gold;
    const pick = () => { const rest = VIEWS.filter(v => v !== gold && v !== now?.v); return rest[Math.floor(Math.random() * rest.length)]; };
    const first = pick();
    return found[first.key] === undefined ? first : pick();
  }
  function show(v, seed, fresh) {
    now = { v, seed };
    view($("picture").getContext("2d"), v, seed);
    $("picture").setAttribute("aria-label", horse.name + ". " + v.name + ".");
    $("caption").textContent = v.name + ". " + v.note;
    if (fresh) {
      const first = found[v.key] === undefined;
      if (first) { found[v.key] = seed; keep(); album(); }
      const n = Object.keys(found).length;
      say(n === VIEWS.length && first ? "That’s all twelve. Nothing happens. You just have them." : first ? "New card: " + v.name + "." : "You’ve got that card. The picture’s new.");
    }
  }
  function album() {
    $("tally").textContent = Object.keys(found).length + " of " + VIEWS.length;
    $("album").replaceChildren(...VIEWS.map((v, i) => {
      const li = document.createElement("li");
      if (found[v.key] === undefined) {
        li.className = "blank"; const n = document.createElement("b"); n.textContent = i + 1; const t = document.createElement("span"); t.textContent = "Not yet"; li.append(n, t); return li;
      }
      const b = document.createElement("button"), a = paper(300, 300), t = document.createElement("span");
      view(a.getContext("2d"), v, found[v.key], 300); a.setAttribute("aria-hidden", "true"); t.textContent = v.name;
      b.append(a, t); b.onclick = () => { show(v, found[v.key]); say(v.name + " is up top. Save it from there."); $("picture").scrollIntoView({ block: "center" }); };
      li.append(b); if (v.key === "gold") li.className = "gold"; return li;
    }));
  }

  // ---- emojis --------------------------------------------------------------------------------------------------------
  // Slack takes a square up to 128 KB. These are 128 across, two dots to a square, on nothing.
  const heart = [".rr.rr.", "rrrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."];
  const BADGES = {
    yes: [[".......g", "......gg", "g....gg.", "gg..gg..", ".gggg...", "..gg...."], { g: "#2fc46b" }],
    no: [["rr...rr", ".rr.rr.", "..rrr..", "..rrr..", ".rr.rr.", "rr...rr"], { r: "#f2413b" }],
    love: [heart, { r: "#ff4763" }],
    coffee: [["..s..s..", ".s..s...", "wwwwww..", "wwwwwwww", "wwwwww.w", "wwwwwwww", ".wwww..."], { w: "#d8683a", s: "#a08c74" }],
    first: [["bb...bb", ".bb.bb.", ".ggggg.", "gggwggg", "ggwwggg", "gggwggg", "gggwggg", ".ggggg."], { b: "#3f73e0", g: "#f2a81c", w: "#0b1533" }]
  };
  const EMOJI = [["", "Standing by"], ["gallop", "On my way"], ["hop", "Good news"], ["yes", "Yes"], ["no", "No"], ["love", "Love it"], ["coffee", "Back in a bit"], ["first", "First"]];
  function emoji(kind, f = 0) {
    const a = paper(128, 128), c = a.getContext("2d", { willReadFrequently: true });
    if (kind === "gallop") T.horse(c, id, "run", (f + .5) / 8, 118, 126, 2);
    else {
      const up = kind === "hop" ? [0, 4, 8, 10, 10, 8, 4, 0][f] : 0;
      T.horse(c, id, "stand", 0, 116, 126 - up, 2, 0, up);
      if (kind === "hop") ["#ff5f3f", "#ffbd32", "#3f73e0", "#2fc46b", "#ff8fb0"].forEach((color, i) => { const y = (i*29 + f*8) % 64; rect(c, i % 2 ? 102 + i*4 : i*9, y & ~1, 6, 6, color); });
      if (BADGES[kind]) pixel(c, 128 - Math.max(...BADGES[kind][0].map(row => row.length))*4, 4, 4, ...BADGES[kind]);
    }
    return a;
  }
  const moving = kind => kind === "gallop" || kind === "hop";
  async function emojiFile(kind) {
    const name = slug + (kind ? "-" + kind : "") + (moving(kind) ? ".gif" : ".png");
    if (!moving(kind)) return { name, type: "image/png", data: new Uint8Array(await (await blob(emoji(kind))).arrayBuffer()) };
    const frames = Array.from({ length: 8 }, (_, f) => emoji(kind, f).getContext("2d").getImageData(0, 0, 128, 128));
    return { name, type: "image/gif", data: FILES.gif(frames, 128, 128, kind === "gallop" ? 7 : 9) };
  }
  async function emojis() {
    const files = await Promise.all(EMOJI.map(([kind]) => emojiFile(kind)));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    $("emojis").replaceChildren(...files.map((file, i) => {
      const li = document.createElement("li"), b = document.createElement("button"), code = document.createElement("code"), t = document.createElement("span"), pics = document.createElement("div");
      const url = still && moving(EMOJI[i][0]) ? emoji(EMOJI[i][0]).toDataURL() : URL.createObjectURL(new Blob([file.data], { type: file.type }));
      for (const size of [96, 24]) { const img = new Image(size, size); img.src = url; img.alt = ""; pics.append(img); }
      code.textContent = ":" + file.name.replace(/\.\w+$/, "") + ":"; t.textContent = EMOJI[i][1];
      b.append(pics, t, code); b.setAttribute("aria-label", "Save " + file.name); b.onclick = tried(() => save(file.data, file.name, file.type));
      li.append(b); return li;
    }));
    $("zip").onclick = tried(() => save(FILES.zip(files), slug + "-emojis.zip", "application/zip"));
  }

  // ---- paper ---------------------------------------------------------------------------------------------------------
  // A letter page at 200 dots an inch. It fits A4 with a little more at the top and bottom.
  const PW = 1700, PH = 2200;
  const sheet = () => { const a = paper(PW, PH), c = a.getContext("2d"); rect(c, 0, 0, PW, PH, "#ffffff"); return [a, c]; };
  // Where one colour meets another there's a line. That's the whole trick.
  function outline(c, x, y, z, line) {
    const a = paper(64, 64), g = a.getContext("2d", { willReadFrequently: true });
    T.horse(g, id, "stand", 0, 58, 60, 1);
    const d = g.getImageData(0, 0, 64, 64).data, at = (i, j) => { const k = (j*64 + i)*4; return i < 0 || j < 0 || i > 63 || j > 63 || d[k+3] < 40 ? -1 : d[k] << 16 | d[k+1] << 8 | d[k+2]; };
    for (let j = 0; j <= 64; j++) for (let i = 0; i <= 64; i++) {
      const me = at(i, j);
      if (me >= 0) rect(c, x + i*z, y + j*z, z, z, "#ffffff");
    }
    for (let j = 0; j <= 64; j++) for (let i = 0; i <= 64; i++) {
      const me = at(i, j);
      if (me !== at(i-1, j)) rect(c, x + i*z - line/2, y + j*z - line/2, line, z + line, "#111111");
      if (me !== at(i, j-1)) rect(c, x + i*z - line/2, y + j*z - line/2, z + line, line, "#111111");
    }
  }
  const foot = c => words(c, "officenoun.xyz/track · CC0, so copy it for the whole class", PW/2, 2120, 30, "#444444", 1400, "center", 500);
  const PRINT = {
    color: () => {
      const [a, c] = sheet();
      words(c, horse.name, PW/2, 220, 130, "#111111", 1440); words(c, "Color it any way you like. It’s had worse.", PW/2, 290, 44, "#444444", 1400, "center", 500);
      c.strokeStyle = "#111111"; c.lineWidth = 7; c.strokeRect(130, 360, 1440, 1560);
      c.save(); c.beginPath(); c.rect(134, 364, 1432, 1552); c.clip();
      c.beginPath(); c.arc(1320, 590, 110, 0, Math.PI*2); c.stroke();
      for (const [x, y] of [[190, 560], [930, 520]]) { c.beginPath(); c.moveTo(x, y); c.arc(x+55, y, 55, Math.PI, 0); c.arc(x+180, y, 70, Math.PI, 0); c.closePath(); c.stroke(); }
      for (const y of [1170, 1215]) { c.beginPath(); c.moveTo(130, y); c.lineTo(1570, y); c.stroke(); }
      for (let x = 190; x < 1570; x += 230) c.strokeRect(x, 1215, 26, 120);
      for (let i = 0; i < 16; i++) { const x = 170 + (i*389) % 1340, y = 1760 + (i*57) % 130; c.beginPath(); c.moveTo(x, y); c.lineTo(x+9, y-32); c.lineTo(x+18, y); c.stroke(); }
      outline(c, 130, 420, 22, 7);
      c.restore();
      words(c, "Colored by", 150, 2020, 44, "#111111", 400, "left", 500); rect(c, 380, 2020, 1180, 4, "#111111"); foot(c);
      return a;
    },
    sign: () => {
      const [a, c] = sheet();
      rect(c, 100, 100, 1500, 1940, "#b67b1f"); rect(c, 125, 125, 1450, 1890, "#e6ac40");
      for (const [x, y] of [[190, 190], [1510, 190], [190, 1950], [1510, 1950]]) disc(c, x, y, 22, "#935f16");
      const art = paper(1000, 1000); view(art.getContext("2d"), VIEWS[8], 7 + id); c.imageSmoothingEnabled = true; c.drawImage(art, 250, 250, 1200, 1200);
      words(c, horse.name, PW/2, 1650, 170, "#3b2214", 1320); words(c, by, PW/2, 1740, 60, "#3b2214", 1300);
      words(c, "Please knock. It’ll come when it’s ready.", PW/2, 1870, 54, "#3b2214", 1300, "center", 500); foot(c);
      return a;
    },
    stickers: () => {
      const [a, c] = sheet();
      words(c, horse.name + ", nine times", PW/2, 170, 80, "#111111", 1400);
      const order = ["early", "gallop", "plane", "noon", "rain", "gulls", "sunset", "last", "night"];
      order.forEach((k, i) => {
        const v = VIEWS.find(o => o.key === k), x = 360 + i%3*490, y = 460 + Math.floor(i/3)*590, art = paper(1000, 1000);
        view(art.getContext("2d"), v, 31*i + id);
        c.save(); c.beginPath(); c.arc(x, y, 215, 0, Math.PI*2); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(art, x-215, y-215, 430, 430); c.restore();
        c.lineWidth = 3; c.setLineDash([10, 9]); c.strokeStyle = "#888888"; c.beginPath(); c.arc(x, y, 230, 0, Math.PI*2); c.stroke(); c.setLineDash([]);
        words(c, v.name, x, y+290, 34, "#444444", 440, "center", 500);
      });
      foot(c);
      return a;
    },
    stand: () => {
      const [a, c] = sheet();
      const face = () => {
        rect(c, 150, 1100, 1400, 720, "#cfe3ff"); rect(c, 150, 1560, 1400, 260, "#5cad64"); rect(c, 150, 1552, 1400, 10, "#ffffff");
        land.shade(c, 960, 1705, 11); T.horse(c, id, "stand", 0, 930, 1700, 11);
        rect(c, 150, 1730, 1400, 90, "#e6ac40"); words(c, horse.name, PW/2, 1797, 62, "#3b2214", 1300);
      };
      face();
      c.save(); c.translate(PW, 2200); c.rotate(Math.PI); face(); c.restore();
      rect(c, 150, 1820, 1400, 130, "#f1f1f1"); words(c, "Glue this strip under the other side", PW/2, 1897, 38, "#555555", 1300, "center", 500);
      c.strokeStyle = "#777777"; c.lineWidth = 4; c.strokeRect(150, 380, 1400, 1570);
      c.setLineDash([18, 14]); for (const y of [1100, 1820]) { c.beginPath(); c.moveTo(150, y); c.lineTo(1550, y); c.stroke(); } c.setLineDash([]);
      words(c, "Stands on a desk", PW/2, 210, 80, "#111111", 1400); words(c, "Cut round the outside. Fold away from you on both dashed lines. Glue.", PW/2, 290, 40, "#444444", 1400, "center", 500); foot(c);
      return a;
    }
  };
  async function print(kind) {
    const img = new Image(); img.alt = ""; const url = URL.createObjectURL(await blob(PRINT[kind]())); img.src = url;
    await img.decode();
    $("paper").replaceChildren(img);
    window.print();
  }

  window.EXTRAS = { VIEWS, view, card, emojiFile, EMOJI, PRINT };
  T.ready.then(async () => {
    read(); album();
    show(deal(), Math.floor(Math.random() * 1e9), true);
    $("loading").hidden = true; $("all").hidden = false;
    $("again").onclick = () => show(deal(), Math.floor(Math.random() * 1e9), true);
    $("save-picture").onclick = tried(async () => save(await blob($("picture")), slug + "-" + now.v.key + ".png", "image/png"));
    $("save-card").onclick = tried(async () => save(await blob(card(now.v, now.seed)), slug + "-card-" + now.v.key + ".png", "image/png"));
    for (const li of document.querySelectorAll("[data-print]")) {
      const kind = li.dataset.print, full = PRINT[kind](), small = li.querySelector("canvas"), c = small.getContext("2d");
      c.imageSmoothingQuality = "high"; c.drawImage(full, 0, 0, small.width, small.height);
      const [go, png] = li.querySelectorAll("button");
      go.onclick = tried(() => print(kind)); png.onclick = tried(async () => save(await blob(PRINT[kind]()), slug + "-" + kind + ".png", "image/png"));
    }
    await emojis();
  }).catch(() => { $("loading").hidden = false; $("loading").textContent = "The track couldn’t load. Reload to try again."; });
})();
