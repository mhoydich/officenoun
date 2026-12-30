const storageKey = "officenoun.603.v1";
let persistent = true;
const book = Array(6).fill(null);
function loadBook() {
  try {
    for (let n = 0; n < 6; n++) {
      const a = readCode(localStorage.getItem(storageKey + "." + n));
      if (a && a[0] === n) book[n] = a;
    }
  } catch {
    persistent = false;
  }
}
loadBook();
const count = () => book.filter(Boolean).length;
let design = readCode(location.hash.slice(1)) || book[0] || defaults(0);
const art = byId("front"),
  press = byId("press"),
  drawer = byId("drawer"),
  strip = byId("strip");
let expanded = "",
  audioCtx,
  sound = false,
  exporting = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function announce(msg) {
  byId("message").textContent = msg;
}
function saved() {
  return book[design[0]] && codeFor(book[design[0]]) === codeFor(design);
}
function audio(n, stamp = false) {
  if (!sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    const start = audioCtx.currentTime;
    function note(f, t, len, vel, sweep) {
      const b = audioCtx.createOscillator(),
        a = audioCtx.createGain();
      b.type = "sine";
      b.frequency.setValueAtTime(f, t);
      if (sweep) b.frequency.exponentialRampToValueAtTime(sweep, t + len * 0.59);
      a.gain.setValueAtTime(0.0001, t);
      a.gain.exponentialRampToValueAtTime(vel, t + 0.006);
      a.gain.exponentialRampToValueAtTime(0.0001, t + len);
      b.connect(a);
      a.connect(audioCtx.destination);
      b.start(t);
      b.stop(t + len + 0.01);
    }
    if (stamp) {
      note(245, start, 0.11, 0.23, 60);
      note(1320, start + 0.054, 0.045, 0.05, 390);
    }
    const tune = [
      [0, 7, 12],
      [2, 9, 14],
      [4, 12, 16],
      [7, 4, 9],
      [9, 7, 2],
      [12, 7, 0],
    ][n];
    tune.forEach((j, k) => {
      const f = 330 * 2 ** (j / 12),
        t = start + (stamp ? 0.12 : 0) + k * 0.14;
      note(f, t, 0.82, 0.075);
      note(f * 2.01, t, 0.27, 0.018);
    });
  } catch {
    sound = false;
    byId("sound").setAttribute("aria-pressed", "false");
    announce("Sound is unavailable in this browser.");
  }
}
function wiggle(el, keys, duration = 255) {
  if (!reduced.matches && el.animate)
    el.animate(
      keys.map((transform) => ({ transform })),
      { duration, easing: "ease-out" },
    );
}
function dieIcon(target, entry, isLizard = false) {
  const c = target.getContext("2d");
  c.clearRect(0, 0, 120, 120);
  c.save();
  c.scale(0.15, 0.15);
  c.fillStyle = isLizard ? "#be3821" : getComputedStyle(document.body).color;
  c.fill(new Path2D(entry[2]), "evenodd");
  c.restore();
}
function thumb(n) {
  const el = strip.children[n],
    spec = book[n] || defaults(n),
    done = Boolean(book[n]);
  printStamp(el.querySelector("canvas"), spec, done, false);
  el.classList.toggle("done", done);
  el.setAttribute(
    "aria-label",
    route[n].name + ", " + route[n].time + (done ? ", stamped" : ", uncollected"),
  );
  el.title = route[n].name;
}
let revision = 0;
function update() {
  revision++;
  announce("");
  byId("bookStatus").replaceChildren();
  byId("shareURL").hidden = true;
  byId("offline").hidden = location.protocol === "file:";
  const [n, f, l] = design,
    s = route[n],
    hit = saved(),
    all = count() === 6;
  printStamp(art, design, !!hit);
  [...strip.children].forEach((el, j) => el.setAttribute("aria-current", String(j === n)));
  byId("station").textContent = "No. " + two(n + 1) + " / " + s.name;
  byId("progress").textContent = count() + " / 6 stamped";
  byId("who").textContent = "Froggo #" + frogs[f][0];
  byId("whose").textContent = l ? inspectors[l][1] : "Tezzardz #1188";
  dieIcon(byId("traveller").querySelector("canvas"), frogs[f]);
  dieIcon(byId("inspector").querySelector("canvas"), inspectors[l], true);
  byId("story").textContent = s.note;
  const act = hit
    ? all
      ? "Save full sheet"
      : "Next stop →"
    : book[n]
      ? "Replace this stamp"
      : "Stamp passport";
  byId("act").textContent = act;
  press.querySelector("svg").style.display = hit ? "none" : "block";
  const desc =
    s.name +
    " at " +
    s.time +
    " with Froggos #" +
    frogs[f][0] +
    " and " +
    (l ? "a Tezzardz " + inspectors[l][1] + " tribute" : "Tezzardz #1188");
  byId("art").setAttribute("aria-label", desc + ". " + act);
  byId("art").title = act;
  byId("full").hidden = !all || Boolean(hit);
  byId("reward").hidden = !all;
  if (all && byId("train").dataset.car !== book.map(codeFor).join(" ")) {
    byId("train").dataset.car = book.map(codeFor).join(" ");
    const train = byId("train"),
      tc = train.getContext("2d");
    tc.clearRect(0, 0, train.width, train.height);
    tc.save();
    tc.scale(0.82, 0.82);
    tc.translate(17, 14);
    drawCar(tc, book);
    tc.restore();
  }
  byId("hint").textContent = !persistent
    ? "Temporary session. Save a PNG to keep a copy."
    : hit
      ? all
        ? "All six aboard. The full sheet includes your souvenir ticket."
        : "Stamped. Pick any station or ride to the next open stop."
      : book[n]
        ? "There’s one spot per station. Tap its thumbnail to return to your saved stamp."
        : count() === 0
          ? "Pick any stop. Collect all six for a souvenir train ticket."
          : "Collect all six to make your own souvenir sheet.";
  byId("privacy").textContent = persistent
    ? "Your passport stays in this browser."
    : "This session can’t keep stamps after you close it.";
  byId("creditLine").textContent =
    "Station drawings after " +
    s.artist +
    ". Portraits from the Office Noun stamp pad. " +
    (l
      ? "The " + inspectors[l][1].toLowerCase() + " postmark is a Tezzardz tribute."
      : "The island shirt is based on Tezzardz #1188.");
  byId("code").textContent = codeFor(design);
}
function visit(spec, feedback = "") {
  hide(false);
  design = spec.slice();
  if (location.protocol === "https:" || location.protocol === "http:") {
    try {
      history.replaceState(null, "", "#" + codeFor(design));
    } catch {}
  }
  update();
  announce(feedback);
  audio(spec[0]);
  wiggle(art, ["translateX(6px) rotate(.35deg)", "none"]);
}
function submit() {
  if (exporting) return;
  hide(false);
  const n = design[0];
  if (saved()) {
    if (count() === 6) return download(true);
    let k = (n + 1) % 6;
    while (book[k]) k = (k + 1) % 6;
    visit(defaults(k), route[k].name + " · " + route[k].time);
    return;
  }
  book[n] = design.slice();
  try {
    localStorage.setItem(storageKey + "." + n, codeFor(design));
  } catch {
    persistent = false;
  }
  thumb(n);
  update();
  audio(n, true);
  wiggle(art, ["scale(1.01)", "scale(.977) rotate(-.6deg)", "scale(1.006)", "none"], 330);
  wiggle(strip.children[n], ["scale(.8)", "scale(1.11)", "none"], 390);
  announce((count() === 6 ? "Round trip complete. " : route[n].name + " stamped. ") + codeFor(design));
}
function hide(focus = true) {
  if (!expanded) return;
  const trigger = byId(expanded);
  trigger.setAttribute("aria-expanded", "false");
  expanded = "";
  drawer.hidden = true;
  if (focus) trigger.focus({ preventScroll: false });
}
function creditLinks() {
  const [n, f, l] = design,
    s = route[n],
    orig = byId("originals");
  orig.replaceChildren();
  for (const [label, who, href, key, entry] of [
    [s.place + " " + s.id + " · " + s.name, s.artist, s.source, "b" + s.id, null],
    ["Froggos #" + frogs[f][0], "lucas", frogs[f][3], "f" + frogs[f][0], frogs[f]],
    [
      l ? "Tezzardz tribute" : "Tezzardz #1188",
      "George Goodwin",
      inspectors[l][3],
      l ? "" : "t",
      inspectors[l],
    ],
  ]) {
    const el = document.createElement("a");
    el.href = href;
    el.target = "_blank";
    el.rel = "noreferrer noopener";
    const panel = canvas(320, 320);
    panel.setAttribute("aria-hidden", "true");
    el.append(panel);
    const ctx = panel.getContext("2d");
    if (pictures[key]) {
      const pic = new Image();
      pic.onload = () => {
        const k = 320 / Math.max(pic.naturalHeight, pic.naturalWidth);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          pic,
          (320 - pic.naturalWidth * k) / 2,
          (320 - pic.naturalHeight * k) / 2,
          pic.naturalWidth * k,
          pic.naturalHeight * k,
        );
      };
      pic.src = "data:image/webp;base64," + pictures[key];
    } else if (entry) {
      ctx.scale(0.4, 0.4);
      ctx.fillStyle = getComputedStyle(document.body).color;
      ctx.fill(new Path2D(entry[2]), "evenodd");
    } else {
      ctx.translate(0, 16);
      ctx.scale(0.64, 0.64);
      s.id < 100 ? drawShop(ctx, s.id, s.p) : drawTurf(ctx, s.id, s.p);
    }
    const by = document.createElement("span");
    by.textContent = who + (pictures[key] ? "" : " · stamp drawing");
    const title = document.createElement("strong");
    title.textContent = label + " ↗";
    el.append(title, by);
    orig.append(el);
  }
}
function openPanel(id) {
  const same = expanded === id;
  hide(false);
  if (same) return;
  expanded = id;
  byId(id).setAttribute("aria-expanded", "true");
  drawer.hidden = false;
  const liz = id === "inspector",
    isPicker = liz || id === "traveller";
  byId("fold").hidden = id !== "paper";
  byId("credits").hidden = id !== "sources";
  byId("share").hidden = id !== "shareToggle";
  byId("chooser").hidden = !isPicker;
  byId("heading").textContent = {
    paper: "One sheet, eight pages",
    traveller: "Who’s on board?",
    inspector: "Choose a postmark",
    sources: "From the collection",
    shareToggle: "Pass it on",
  }[id];
  if (isPicker) {
    const entries = liz ? inspectors : frogs,
      k = liz ? 2 : 1;
    byId("chooseHelp").textContent = liz
      ? "The island shirt comes from George Goodwin’s Tezzardz #1188. The other five are tributes."
      : "Eighteen Froggos by lucas. Each number takes a different seat.";
    const list = byId("options");
    list.replaceChildren();
    entries.forEach((entry, j) => {
      const b = document.createElement("button"),
        img = canvas(120, 120);
      b.className = "option";
      b.setAttribute("aria-pressed", String(j === design[k]));
      dieIcon(img, entry, liz);
      b.append(img, entry[0] ? "#" + entry[0] : entry[1]);
      b.title = entry[1];
      b.onclick = () => {
        const next = design.slice();
        next[k] = j;
        visit(next);
        byId(id).focus();
      };
      list.append(b);
    });
  } else if (id === "sources") creditLinks();
  else {
    byId("reply").textContent = "";
    byId("ticket").value = "";
    byId("shareURL").hidden = true;
  }
  byId("heading").focus({ preventScroll: true });
  drawer.scrollIntoView({ block: "nearest", behavior: reduced.matches ? "instant" : "smooth" });
}
function drawCar(c, specs) {
  const { rect: r, circle: o, line: l, text: t, box: b, mono: m, local } = tools(c);
  const ink = "#153547",
    paper = "#fff4db",
    signal = "#e94b31";

  b(0, 0, 2496, 440, 25, paper, ink, 6);
  r(35, 37, 2426, 10, signal);
  r(34, 63, 1840, 315, ink);
  r(34, 312, 1840, 37, signal);
  for (let j = 0; j < 6; j++) {
    const x = 63 + 303 * j,
      p = route[j].p;
    c.save();
    c.beginPath();
    c.roundRect(x, 91, 265, 205, 18);
    c.clip();
    r(x, 91, 265, 205, p.sky);
    c.drawImage(portrait(frogs[specs[j][1]], ink, paper), x + 14, 95, 240, 240);
    c.restore();
    m(codeFor(specs[j]), x + 132, 340, 27, paper, 244, "center");
    o(x + 57, 377, 23, ink);
    o(x + 199, 377, 23, ink);
    o(x + 57, 377, 10, paper);
    o(x + 199, 377, 10, paper);
  }
  c.save();
  c.setLineDash([16, 13]);
  l(1920, 10, 1920, 431, 4, ink);
  c.restore();
  t("ROUND TRIP", 2208, 171, 92, ink, 493, "center");
  m("DREAM STREET TO TURF", 2208, 228, 34, ink, 500, "center");
  for (let j = 0; j < 6; j++) {
    o(2020 + 75 * j, 291, 23, signal);
    o(2020 + 75 * j, 291, 12, paper);
  }
  m("SOUVENIR    /    06 OF 06", 2208, 375, 32, ink, 489, "center");
}
function makeSheet(specs) {
  const out = canvas(2700, 3430),
    c = out.getContext("2d"),
    { rect: r, circle: o, line: l, text: t, box: b, mono: m, local } = tools(c);
  const ink = "#153547",
    paper = "#fff4db",
    signal = "#e94b31";
  r(0, 0, 2700, 3430, "#ece4d0");
  r(89, 89, 2522, 6, ink);
  noggles(c, 122, 155, 15, signal, paper);
  t("THE 6:03", 390, 279, 156, ink, 840);
  m("OFFICE NOUN    /    01 JAN 2027", 2588, 192, 46, ink, 1220, "right", 4);
  m("ASTRA 6.3    +    THE COMPLETE LINE", 2588, 268, 43, ink, 1260, "right", 2);
  specs.forEach((spec, k) => {
    const x = 102 + (k % 2) * 1296,
      y = 349 + Math.floor(k / 2) * 831;
    const print = canvas(1200, 780);
    printStamp(print, spec, true);
    c.save();
    c.shadowColor = "#53291d35";
    c.shadowBlur = 12;
    c.shadowOffsetY = 7;
    c.drawImage(print, x, y);
    c.restore();
  });
  // A souvenir car assembled from the actual passengers on the six tickets.
  local(102, 2880, 1, () => drawCar(c, specs));
  return out;
}
async function download(full = false) {
  if (exporting || (full && count() !== 6)) return;
  const requested = revision;
  exporting = true;
  try {
    const spec = design.slice(),
      specs = book.slice();
    announce(full ? "Printing your sheet…" : "Printing your stamp…");
    const target = full ? makeSheet(specs) : canvas(2400, 1560);
    if (!full) printStamp(target, spec, true);
    const link = document.createElement("a");
    link.download = full ? "The-603-2027.png" : codeFor(spec) + ".png";
    const data = await new Promise((resolve, reject) =>
      target.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG unavailable"))), "image/png"),
    );
    if (requested !== revision) return;
    const url = URL.createObjectURL(data);
    link.href = url;
    link.textContent = "Open " + link.download;
    link.target = "_blank";
    link.rel = "noopener";
    announce("PNG ready. ");
    byId("message").append(link);
    link.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      if (link.isConnected) link.parentNode.replaceChildren();
    }, 120000);
  } catch {
    if (requested === revision)
      announce("The print didn’t save. Try the single stamp in a new browser tab.");
  } finally {
    exporting = false;
  }
}
async function boot() {
  press.disabled = true;
  byId("art").disabled = true;

  try {
    await document.fonts.load("600 64px Oswald");
  } catch {}
  for (let n = 0; n < 6; n++) {
    const b = document.createElement("button"),
      img = canvas(300, 195),
      tag = document.createElement("span");
    b.className = "stop";
    tag.className = "tag";
    tag.textContent = two(n + 1);
    img.setAttribute("aria-hidden", "true");
    b.append(img, tag);
    b.onclick = () => visit(book[n] || defaults(n));
    strip.append(b);
    thumb(n);
  }
  strip.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const k =
      e.key === "Home" ? 0 : e.key === "End" ? 5 : (design[0] + (e.key === "ArrowRight" ? 1 : 5)) % 6;
    strip.children[k].focus();
    strip.children[k].click();
  });
  press.onclick = submit;
  byId("art").onclick = submit;
  for (let id of ["inspector", "traveller", "shareToggle", "sources"])
    byId(id).onclick = () => openPanel(id);
  byId("close").onclick = () => hide();
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && expanded) hide();
  });
  byId("png").onclick = () => download(false);
  byId("full").onclick = () => download(true);
  window.addEventListener("hashchange", () => {
    const choice = readCode(location.hash.slice(1));
    if (choice) visit(choice, "Opened " + codeFor(choice) + ".");
  });
  for (const id of ["copy", "copyLink"])
    byId(id).onclick = async () => {
      const isLink = id === "copyLink",
        value = isLink ? linkFor(design) : codeFor(design),
        target = byId(isLink ? "shareURL" : "code");
      byId("shareURL").hidden = true;
      try {
        await navigator.clipboard.writeText(value);
        byId("reply").textContent = isLink ? "Link copied." : "Code copied.";
      } catch {
        if (isLink) {
          target.textContent = value;
          target.href = value;
          target.hidden = false;
        }
        const sel = getSelection();
        sel.removeAllRanges();
        sel.selectAllChildren(target);
        byId("reply").textContent = "Selected. Use Copy to take it with you.";
      }
    };
  byId("redeem").onsubmit = (e) => {
    e.preventDefault();
    const choice = fromMessage(byId("ticket").value);
    if (!choice) {
      byId("reply").textContent = "That code isn’t on this line. Try ON27-01-119-A.";
      return;
    }
    visit(choice, "Opened " + codeFor(choice) + ".");
    press.focus();
  };
  byId("sound").onclick = () => {
    sound = !sound;
    byId("sound").setAttribute("aria-pressed", String(sound));
    if (sound) audio(design[0]);
    else if (audioCtx) audioCtx.suspend().catch(() => {});
  };
  window.addEventListener("storage", (e) => {
    if (e.key && !e.key.startsWith(storageKey + ".")) return;
    book.fill(null);
    loadBook();
    for (let j = 0; j < 6; j++) thumb(j);
    update();
  });
  update();
  press.disabled = false;
  byId("art").disabled = false;
}
boot();
// The vector master holds type, imposition, fold marks and the two covers.
// Lay the six selected impressions into its windows in reading order.
async function pocketPDF(choices) {
  const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;
  const pdf = await PDFDocument.load("{{master}}");
  const page = pdf.getPage(0),
    font = await pdf.embedFont(StandardFonts.CourierBold);
  for (let n = 0; n < 6; n++) {
    const stamp = canvas(1200, 780);
    printStamp(stamp, choices[n], true);
    // Flatten the clear stock behind the perforations for the print press.
    const c = stamp.getContext("2d");
    c.globalCompositeOperation = "destination-over";
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 1200, 780);
    const img = await pdf.embedJpg(stamp.toDataURL("image/jpeg", 0.94));
    const sign = n < 4 ? -1 : 1,
      x = n < 4 ? (4 - n) * 198 : (n - 4) * 198,
      y = n < 4 ? 612 : 0,
      rotate = degrees(n < 4 ? 180 : 0);
    page.drawImage(img, { x: x + sign * 22, y: y + sign * 134, width: 154, height: 100.1, rotate });
    page.drawText(codeFor(choices[n]), {
      x: x + sign * 28,
      y: y + sign * 30,
      font,
      size: 8,
      rotate,
      color: rgb(1, 0.95, 0.83),
    });
  }
  return pdf.save();
}
byId("paper").hidden = false;
byId("paper").onclick = () => openPanel("paper");
byId("booklet").onclick = async () => {
  const make = byId("booklet"),
    result = byId("bookStatus");
  const requested = revision,
    choices = bookletChoices(design, book);
  make.disabled = true;
  result.textContent = "Setting six stamps…";
  try {
    const bytes = await pocketPDF(choices);
    if (requested !== revision) return;
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "The-603-pocket.pdf";
    link.textContent = "Open the PDF";
    link.target = "_blank";
    link.rel = "noopener";
    result.textContent = "One sheet ready. ";
    result.append(link);
    link.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      if (link.isConnected) link.parentNode.replaceChildren();
    }, 120000);
  } catch {
    if (requested === revision)
      result.textContent = "The booklet didn’t print. Try the PNG or reload the file.";
  } finally {
    make.disabled = false;
  }
};
