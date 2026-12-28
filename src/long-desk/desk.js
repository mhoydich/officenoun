/* The long desk: the greeting, the things you can press, and everybody sitting at it. CC0. */
const partOf = (h) => (h < 5 || h >= 21 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : "evening");
const HELLO = { night: "you're up late.", morning: "good morning.", afternoon: "good afternoon.", evening: "good evening." };
/* the second half of hello when nobody else is in. true ones: the office really does run all night */
const ALONE = { night: "so are we.", morning: "we've been here all night.", afternoon: "sit anywhere you like.", evening: "everybody's gone home. we live here." };
/* what today's Noun says back when you're the only one in. each is said once */
const BACK = {
  bell: ["yes?", "you rang.", "we heard you the first time."],
  lamp: ["much better.", "leave that on for the night shift."],
  coffee: ["i take mine in pixels.", "one for the night shift?"],
  plane: ["nice throw.", "that one was the budget."],
  punch: ["somebody's going to have to sweep that up.", "that was a whole week of holes."],
  copier: ["one would have been plenty.", "careful, they come out warm."],
  stamp: ["well, it's official.", "that'll need a countersignature."],
  lights: ["very funny.", "we can still see you."],
};
const REPLY_AFTER = { bell: 700, coffee: 1000, lamp: 900, plane: 2300, punch: 1900, copier: 1500, stamp: 900, lights: 1300 };
/* a Noun never gets covered, so it won't be stamped either */
const NOT_ON_ME = ["not on me.", "the wall's right there.", "still no."];
const TAGS = { bot: "bot" };
const BACK_SOON = 6000; // somebody opening another page is gone for a second or two. they keep their seat, and nobody says they left
const JUST_HERE = 30 * 6e4; // back within half an hour, and nobody says hello all over again

class LongDesk {
  constructor(root, { today, news }) {
    const q = (s) => root.querySelector(s), still = matchMedia("(prefers-reduced-motion: reduce)");
    this.root = root;
    this.today = today;
    this.news = news;
    this.dom = { boss: q(".boss"), desk: q(".desk"), portrait: q(".portrait"), layer: q(".layer"), bubble: q(".bubble"), words: q(".bubble div"), seats: q(".ld-seats"), top: q(".ld-top"), things: q(".ld-things"), tray: q(".ld-tray"), faces: q(".ld-faces"), pad: q(".pad"), aloud: q(".ld-aloud"), stampsOn: q(".ld-stamps"), count: q(".ld-count"), said: q(".ld-said"), turn: q(".ld-turn"), sound: q(".ld-sound"), fold: q(".ld-fold") };
    this.seats = new Map();
    this.timers = new Set();
    this.waves = new Map();
    this.theirs = new Map();
    this.presses = [];
    this.calm = still.matches;
    still.addEventListener?.("change", (e) => { this.calm = e.matches; });
    this.sound = new Sound();
    this.window = new OfficeWindow(q(".window"), q(".light"));
    this.behind = new Chunky(q(".behind"));
    this.chunky = new Chunky(this.dom.layer);
    this.duet = new Duet(this);
    this.stamps = new StampLayer(this, q(".stamps"));
    this.held = { k: TRAY[0], ink: 0 };
    this.boss = new Noun(today);
    this.dom.boss.append(this.boss.canvas);
    this.dom.boss.setAttribute("aria-label", `today's noun has ${this.boss.face.text}. press to hear what's new`);
    this.dom.boss.addEventListener("click", () => { this.lastAction = Date.now(); this.boss.hop(8, this.calm); this.tellNews(); });
    this.people = {
      others: (n) => this.sitting().filter((s) => s.nounId !== n).map((s) => s.nounId).sort((a, b) => a - b),
      look: (x) => this.allLook(x),
      hop: (n) => { for (const s of this.sitting()) if (n == null || s.nounId === n) s.noun.hop(9, this.calm); if (n == null) this.boss.blink(); },
    };
    this.dom.bubble.append(picture(TAILS.side, "tail side"), picture(TAILS.down, "tail down"));
    this.lights = { on: true, at: -1e4, flip: () => this.flipLights() };
    this.dom.more = q(".more-seats");
    this.dom.more.addEventListener("click", () => { this.seatPage++; this.seatThem(); });
    this.buildBar();
    this.buildTray();
    this.listen();
    this.part = partOf(new Date().getHours());
    this.measure();
    new ResizeObserver(() => this.measure()).observe(root);
  }

  get dark() { return this.part === "night" || !this.lights.on; }
  get me() { return this.seats.get("you"); }
  sitting() { return [...this.seats.values()].filter((s) => !s.going); }
  seatFor(n) { return this.sitting().find((s) => s.nounId === n); }
  /* everything that's booked for later is dropped when the room changes */
  later(ms, fn) {
    const id = setTimeout(() => { this.timers.delete(id); fn(); }, ms);
    this.timers.add(id);
    return id;
  }
  drop(id) { clearTimeout(id); this.timers.delete(id); }

  /* ---- the bar ---- */
  buildBar() {
    for (const thing of THINGS) {
      const b = el("button", "ld-thing " + thing.id), name = el("span", "", thing.long ? "" : thing.label);
      if (thing.long) name.append(el("i", "wide", thing.long), el("i", "narrow", thing.label));
      b.type = "button";
      b.title = thing.does;
      b.setAttribute("aria-label", thing.does);
      b.append(thing.icon(), name);
      b.addEventListener("click", () => this.press(thing, b));
      const key = String(BAR_KEYS.indexOf(thing.id) + 1);
      b.setAttribute("aria-keyshortcuts", key);
      b.title += " · " + key;
      const cap = el("kbd", "", key);
      cap.setAttribute("aria-hidden", "true");
      b.append(cap);
      if (thing.id === "bell") b.classList.add("active");
      this.dom.things.append(b);
      if (["bell", "lamp", "coffee"].includes(thing.id)) {
        const prop = el("button", "prop " + thing.id);
        prop.type = "button";
        prop.title = thing.does;
        prop.setAttribute("aria-label", thing.does);
        prop.append(thing.icon());
        prop.addEventListener("click", () => { if (!this.quiet) b.click(); });
        this.dom.desk.append(prop);
      }
    }
    const face = (button, art, text) => button.replaceChildren(picture(art), el("span", "", text));
    this.markSound = () => {
      const on = this.sound.on;
      face(this.dom.sound, on ? ART.soundOn : ART.soundOff, on ? "sound on" : "sound off");
      this.dom.sound.setAttribute("aria-pressed", String(on));
    };
    this.dom.sound.setAttribute("aria-label", "sound");
    this.dom.sound.setAttribute("aria-keyshortcuts", "m");
    this.dom.sound.title = "toggle sound · m";
    this.sound.unavailable = () => { this.markSound(); this.tell("sound is unavailable", 3200, true); };
    this.dom.sound.addEventListener("click", () => {
      this.sound.flip();
      this.markSound();
      if (this.sound.want && !this.sound.on) return this.sound.unavailable();
      tone(this.sound.for(true), { f: 523, dur: .42, gain: .17 });
      tone(this.sound.for(true), { f: 784, at: .09, dur: .5, gain: .15 });
    });
    this.markSound();
    this.showStamps = (on) => {
      this.stamps.show(on);
      face(this.dom.stampsOn, on ? ART.stampsOn : ART.stampsOff, on ? "stamps on" : "stamps off");
      this.dom.stampsOn.setAttribute("aria-pressed", String(on));
      if (!on) this.pickUp(false);
    };
    this.dom.stampsOn.setAttribute("aria-label", "stamps on the page");
    this.dom.stampsOn.addEventListener("click", () => this.showStamps(!this.stamps.on));
    this.showStamps(this.stamps.on);
    /* putting the desk away also keeps everything still: nobody else's things fly about or make a noise */
    const fold = (away) => {
      this.quiet = away;
      this.sound.quiet = away || this.offscreen;
      this.sound.audible();
      this.dom.desk.inert = away;
      this.dom.sound.disabled = away;
      if (away) {
        this.chunky.clear();
        this.behind.clear();
        this.yourTurn(false);
        this.duet.reset();
        this.drop(this.reply);
        this.dom.bubble.hidden = true;
        this.root.classList.remove("performing");
      }
      this.root.classList.toggle("folded", away);
      face(this.dom.fold, away ? ART.back : ART.away, away ? "get it out" : "put away");
      this.dom.fold.setAttribute("aria-label", away ? "get the desk out" : "put the desk away and silence it");
      this.dom.fold.setAttribute("aria-expanded", String(!away));
      store.set("on:desk:folded", away ? "1" : "0");
    };
    this.dom.fold.addEventListener("click", () => { this.pickUp(false); fold(!this.quiet); this.measure(); });
    fold(store.get("on:desk:folded") === "1");
    document.addEventListener("keydown", (e) => {
      if (this.offscreen || (e.target !== document.body && e.target !== this.root.getRootNode().host)) return;
      if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || e.defaultPrevented || this.root.querySelector("dialog[open]")) return;
      if (e.target.closest("input,textarea,select,[contenteditable]")) return;
      if (e.key.toLowerCase() === "m") return this.dom.sound.click();
      if (this.quiet || !/^[1-8]$/.test(e.key)) return;
      e.preventDefault();
      this.pickUp(false);
      this.dom.things.children[Number(e.key) - 1].click();
    });
  }

  /* ---- the stamp ---- */
  buildTray() {
    const { tray, faces, pad } = this.dom, tool = (cls, label) => { const b = el("button", "ld-tool " + cls); b.type = "button"; b.setAttribute("aria-label", label); return b; };
    const done = tool("done", "put the stamp down"), ink = tool("ink", "change the ink"), undo = tool("undo", "take the last one back");
    done.append(picture(ART.stamp), el("span", "", "put down"));
    undo.append(picture(ART.undo), el("span", "", "take back"));
    done.addEventListener("click", () => this.pickUp(false));
    undo.addEventListener("click", () => this.takeBack());
    ink.addEventListener("click", () => { this.held.ink = (this.held.ink + 1) % INKS.length; this.markTray(); });
    tray.prepend(done);
    tray.append(ink, undo);
    for (const k of TRAY) {
      const b = el("button", "ld-face"), name = CARVED[k].n.replace(/ post$/, " postmark").toLowerCase();
      b.type = "button";
      b.title = name;
      b.setAttribute("aria-label", `${name} stamp`);
      b.append(el("canvas"));
      // press it once to choose it. press it again and we'll find somewhere to put it, which is also how it works from a keyboard
      b.addEventListener("click", () => { if (this.held.k === k && this.holding) this.stampAt(null); else { this.held.k = k; this.markTray(); } });
      faces.append(b);
    }
    pad.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0) { this.byMouse = true; this.stampAt(e); } });
    pad.addEventListener("click", (e) => { if (this.byMouse) this.byMouse = false; else this.stampAt(e); });
    pad.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") this.ghost(e); });
    pad.addEventListener("pointerleave", () => this.ghost(null));
    this.root.addEventListener("keydown", (e) => { if (e.key === "Escape" && !this.root.querySelector("dialog[open]")) this.pickUp(false); });
  }
  markTray() {
    const { ink, k } = this.held, color = INKS[ink].light, button = this.dom.tray.querySelector(".ink"), well = el("i", "well");
    well.style.background = color;
    button.replaceChildren(well, el("span", "", INKS[ink].name));
    button.setAttribute("aria-label", "ink " + INKS[ink].name + ", press to change");
    [...this.dom.faces.children].forEach((b, i) => {
      const c = b.firstChild, art = inked(TRAY[i], color, dayOf(), 0, 96);
      c.width = c.height = 96;
      c.getContext("2d").drawImage(art, 0, 0);
      b.setAttribute("aria-pressed", String(TRAY[i] === k));
    });
    this.hover?.remove();
    this.hover = null;
  }
  pickUp(on) {
    on = Boolean(on);
    if (on === Boolean(this.holding)) return;
    this.holding = on;
    if (on && !this.stamps.on) this.showStamps(true);
    this.focusedTray = this.dom.tray.contains(this.root.getRootNode().activeElement);
    this.dom.things.hidden = on;
    this.dom.tray.hidden = this.dom.pad.hidden = !on;
    this.root.classList.toggle("stamping", on);
    if (on) { this.markTray(); this.dom.faces.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true }); this.tell("tap the wall or tap a stamp twice", 6000, true); }
    else { this.byMouse = false; this.hover?.remove(); this.hover = null; if (this.focusedTray) this.dom.things.querySelector(".stamp")?.focus({ preventScroll: true }); }
  }
  onBoss(e) {
    const r = this.boss.canvas.getBoundingClientRect(), cell = (v, from, size) => Math.floor((v - from) / size * 32);
    return this.boss.face.on(cell(e.clientX, r.left, r.width), cell(e.clientY, r.top, r.height));
  }
  ghost(e) {
    this.dom.pad.classList.toggle("no", Boolean(e && this.onBoss(e)));
    if (!e || this.onBoss(e)) { this.hover?.remove(); this.hover = null; return; }
    if (!this.hover) {
      const { k, ink } = this.held, size = this.stamps.size(k);
      this.hover = inked(k, this.stamps.color(ink), dayOf(), 0, Math.min(400, size * 2));
      this.hover.className = "ghost";
      this.hover.style.width = this.hover.style.height = size + "px";
      this.stamps.node.append(this.hover);
    }
    const r = this.root.getBoundingClientRect(), pos = this.stamps.where({ k: this.held.k, ...this.stamps.toShared(e.clientX - r.left, e.clientY - r.top) });
    this.hover.style.translate = `calc(${pos.x}px - 50%) calc(${pos.y}px - 50%)`;
  }
  stampAt(e) {
    if (e && this.onBoss(e)) {
      this.refused = (this.refused ?? -1) + 1;
      this.boss.blink(2);
      this.say(NOT_ON_ME[this.refused % NOT_ON_ME.length], 2600);
      return;
    }
    const r = this.root.getBoundingClientRect(), somewhere = anyStamp(), at = e ? { ...this.stamps.toShared(e.clientX - r.left, e.clientY - r.top), hue: 180 + Math.round((Math.random() - 0.5) * 30) } : somewhere;
    const { k, ink } = this.held, n = somewhere.more[2];
    if (!e) Object.assign(at, this.stamps.freeSpot(k));
    if (!this.press(THINGS.find((t) => t.id === "stamp"), null, { ...at, more: [k, ink, n] })) return;
    this.stamps.keep([...this.stamps.kept(), { k, ink, x: at.x, y: at.y, turn: at.hue - 180, day: dayOf() }]);
    if (this.hover && !this.calm) this.hover.animate([{ scale: 0.86, opacity: 1 }, { scale: 1, opacity: 0 }], { duration: 160 });
  }
  takeBack() {
    const p = this.stamps.takeBack("me") || this.stamps.takeBack("kept");
    if (!p) { this.tell("there's nothing of yours to take back", 3600, true); return; }
    if (p.by === "me") this.room.unstamp(p.n);
    const kept = this.stamps.kept(), i = kept.findLastIndex((q) => q.k === p.k && q.ink === p.ink && q.turn === p.turn && q.day === p.day && Math.abs(q.x - p.x) < 0.001 && Math.abs(q.y - p.y) < 0.001);
    if (i >= 0) this.stamps.keep(kept.filter((_, j) => j !== i));
    this.tell("you took one back", 3600, true);
  }
  measure() {
    const r = this.root.getBoundingClientRect();
    if (!r.width) return;
    this.w = r.width;
    this.h = r.height;
    const small = this.w < 620;
    const styles = getComputedStyle(this.root);
    const rail = parseFloat(styles.getPropertyValue("--rail"));
    this.floor = this.dom.top.getBoundingClientRect().top - r.top - parseFloat(styles.getPropertyValue("--gap"));
    const compact = this.root.classList.contains("compact"), short = this.root.classList.contains("short");
    const below = short ? 157 : compact ? (small ? 190 : 201) : (small ? 221 : 246);
    const baseline = this.h - rail - below;
    const maxWidth = Math.min(small ? (this.w - 16) / 1.38 : 352, baseline - (this.w < 800 ? 154 : 94));
    this.root.style.setProperty("--hero", Math.max(160, Math.floor(maxWidth / 32) * 32) + "px");
    this.root.style.setProperty("--ledge", baseline + "px");
    for (const c of [this.chunky, this.behind]) c.size(this.w, this.floor);
    this.shine();
    this.seatThem();
    this.stamps.redraw();
  }
  shine() {
    this.window.draw(this.part);
    this.window.shine(this.part, this.w, this.root.clientHeight - this.window.light.offsetTop);
  }
  listen() {
    this.root.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") this.follow(e.clientX); });
    const blink = () => {
      this.blinker = setTimeout(() => {
        const all = [this.boss, ...this.sitting().map((s) => s.noun)];
        if (!this.offscreen && !this.calm && !this.quiet) all[Math.floor(Math.random() * all.length)].blink();
        blink();
      }, 1400 + Math.random() * 2600);
    };
    document.addEventListener("visibilitychange", () => { clearTimeout(this.blinker); if (!document.hidden) blink(); });
    if (!document.hidden) blink();
  }

  /* ---- the stage everything plays on ---- */
  spot(n) {
    const size = this.size || 64, s = n === TODAY ? null : this.seatFor(n) || this.me;
    if (s) return { nounId: s.nounId, noun: s.noun, x: s.x, y: this.floor - size * 0.62, base: this.floor };
    const r = this.root.getBoundingClientRect(), p = this.dom.portrait.getBoundingClientRect(), top = this.dom.desk.getBoundingClientRect().top - r.top;
    return { nounId: TODAY, noun: this.boss, x: p.left - r.left + p.width / 2, y: top - p.width * 0.45, base: top };
  }
  /* what somebody at x sounds like from here */
  hear(mine, x) { return this.sound.for(mine, x / this.w * 2 - 1); }
  stage(mine, x = this.w / 2) {
    return {
      layer: this.dom.layer, back: this.behind.c.parentElement,
      warm: () => {
        if (!this.lights.on) this.setLights(true);
        this.root.classList.add("lit");
        this.drop(this.unwarm);
        this.unwarm = this.later(5500, () => this.root.classList.remove("lit"));
      },
      width: this.w, height: this.h, floor: this.floor, chunky: this.chunky, people: this.people, lights: this.lights, stamps: this.stamps,
      calm: this.calm, dark: this.dark, audio: this.hear(mine, x), today: this.today,
      later: (ms, fn) => this.later(ms, fn),
      seat: (n) => this.spot(n),
      inFront: (n) => { const s = this.spot(n); return { x: clamp(s.x + (s.x > this.w / 2 ? -1 : 1) * this.size * 0.5, 30, this.w - 30), y: this.floor }; },
      desk: () => { const s = this.spot(TODAY); return { x: s.x - this.dom.portrait.clientWidth * 0.36, y: s.base }; },
      thud: () => this.root.querySelector(".scene").animate([{ transform: "translateY(0)" }, { transform: "translateY(3px)" }, { transform: "translateY(0)" }], { duration: 120, easing: "steps(3, end)" }),
    };
  }
  allLook(x) {
    this.watching = Date.now() + 1200;
    for (const s of this.sitting()) s.noun.look(x < s.x ? "left" : "right");
    this.boss.look(x < this.w / 2 ? "left" : "right");
    clearTimeout(this.settling);
    this.settling = setTimeout(() => { for (const s of this.sitting()) s.noun.look(s.facing || "right"); this.boss.look("right"); }, 2400);
  }
  flipLights() {
    if (performance.now() - this.lights.at < 1200) return false; // never a flicker, however many people are pressing
    this.setLights(!this.lights.on);
    return true;
  }
  setLights(on) {
    if (on === this.lights.on) return;
    this.lights.on = on;
    this.lights.at = performance.now();
    this.root.classList.toggle("out", !on);
    this.drop(this.lightsBack);
    const nouns = [this.boss, ...this.sitting().map((s) => s.noun)];
    for (const n of nouns) n.lights(on);
    this.window.move(on, { calm: this.calm, ms: on ? 420 : 240 });
    if (on) { for (const n of nouns) n.blink(2); return; }
    nouns.forEach((n, i) => this.later(700 + i * 420, () => n.blink(2)));
    this.lightsBack = this.later(4800, () => this.setLights(true));
  }

  /* ---- who's in ---- */
  whoIsIn(list, already) {
    const now = new Set(list.map((p) => p.key));
    list = [...list].sort((a, b) => b.you - a.you || (a.kind === "bot") - (b.kind === "bot") || a.joinedAt - b.joinedAt);
    list.forEach((p, i) => {
      let s = this.seats.get(p.key) || this.returning(p);
      if (!s) {
        s = { ...p, node: el("li", "seat"), button: el("button"), noun: new Noun(p.nounId, "sitter"), fresh: true };
        const tag = p.you ? "you" : TAGS[p.kind];
        s.button.type = "button";
        s.button.append(s.noun.canvas);
        s.button.addEventListener("click", () => this.poke(s));
        s.node.append(s.button);
        s.tag = el("em", tag || "visit", tag || "#" + s.nounId);
        s.node.append(s.tag);
        s.noun.lights(this.lights.on);
        this.dom.seats.append(s.node);
        this.seats.set(p.key, s);
        this.label(s);
        if (!p.you && !already) this.came(s);
      }
      if (s.nounId !== p.nounId) { s.nounId = p.nounId; s.noun.is(p.nounId); if (s.tag.className === "visit") s.tag.textContent = "#" + p.nounId; this.label(s); }
      s.i = i;
      if (s.gone) { this.drop(s.gone); s.gone = null; s.node.classList.remove("gone"); }
    });
    for (const [key, s] of this.seats) {
      if (now.has(key)) continue;
      if (already) {
        this.drop(s.gone);
        s.node.remove();
        this.seats.delete(key);
        continue;
      }
      if (s.going || s.gone) continue;
      s.node.classList.add("gone");
      s.gone = this.later(BACK_SOON, () => { this.leave(s); this.countUp(); this.seatThem(true); });
    }
    this.countUp();
    this.seatThem(true);
  }
  label(s) {
    const what = s.you ? "this is you. press to be another noun" : s.kind === "bot" ? "a bot that's in the office" : "another visit. press to wave";
    s.button.title = what;
    s.button.setAttribute("aria-label", `Noun ${s.nounId}. ${what}`);
  }
  countUp() {
    const list = this.sitting().filter((p) => !p.gone);
    this.here = list.filter((p) => p.kind === "person").length;
    this.others = list.length - 1;
    const bots = list.filter((p) => p.kind === "bot").length;
    let words = this.here === 1 ? "just you" : this.here + " visits";
    if (bots) words += " + " + bots + (bots === 1 ? " bot" : " bots");
    this.root.classList.toggle("alone", !this.others);
    const state = this.root.dataset.room;
    this.dom.count.textContent = state === "out" ? "offline" : state === "joining" ? "connecting" : words;
  }
  // A packed room gets more than one row to page through. Keep each Noun whole and reachable.
  seatThem(walk = false) {
    const all = this.sitting().sort((a, b) => a.i - b.i);
    const max = Math.max(2, Math.floor((this.w - 12) / 51) - 1);
    const pages = Math.max(1, Math.ceil((all.length - 1) / max));
    this.seatPage = (this.seatPage || 0) % pages;
    const start = 1 + this.seatPage * max;
    const row = [all[0], ...all.slice(start, start + max)].filter(Boolean);
    this.dom.more.hidden = pages <= 1;
    this.dom.more.textContent = "+" + (all.length - row.length);
    this.dom.more.setAttribute("aria-label", "Show the next visitors, page " + (this.seatPage + 1) + " of " + pages);
    const maxSize = this.root.classList.contains("compact") ? 54 : this.w < 620 ? 64 : 80;
    const size = this.size = Math.min(maxSize, Math.floor((this.w - 12) / Math.max(1, row.length)) - 4);
    this.root.style.setProperty("--seat", size + "px");
    const step = Math.min(size + (this.w < 620 ? 15 : 22), (this.w - 12) / Math.max(1, row.length));
    for (const s of all) {
      const i = row.indexOf(s);
      s.node.hidden = i < 0;
      if (i < 0) { s.x = this.w - 24; continue; }
      const x = Math.round((this.w - size) / 2 + (i - (row.length - 1) / 2) * step), was = s.at;
      s.at = x;
      s.x = x + size / 2;
      s.node.style.left = x + "px";
      if (s.fresh && !this.settled) this.walk(s, s.you ? -x - size - 10 : this.w - x + 10, 0);
      else if (walk && Math.abs(was - x) > 1) this.walk(s, was - x, 0);
      s.fresh = false;
    }
  }
  walk(s, from, to) {
    if (this.quiet || this.offscreen || s.node.hidden) return;
    if (this.calm) return go(s.node, [{ opacity: from ? 0 : 1 }, { opacity: to ? 0 : 1 }], { duration: 400 });
    const far = Math.abs(to - from), ms = clamp(far * 6, 300, 1800);
    s.noun.look(to > from ? "right" : "left");
    if (to === 0) this.later(ms + 500, () => s.noun.look(s.facing || "right"));
    s.button.animate([{ transform: "translateY(0)" }, { transform: "translateY(-5px)" }, { transform: "translateY(0)" }], { duration: 220, iterations: Math.ceil(ms / 220), easing: "steps(2, end)" });
    return go(s.node, [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], { duration: ms, easing: `steps(${Math.max(3, Math.round(far / 12))}, end)` });
  }
  /* somebody who was here a moment ago, on their way from one page to another */
  returning(p) {
    const s = [...this.seats.values()].find((s) => s.gone && !s.going && s.nounId === p.nounId && s.kind === p.kind);
    if (!s) return null;
    this.seats.delete(s.key);
    s.key = p.key;
    this.seats.set(p.key, s);
    return s;
  }
  async leave(s) {
    s.going = true;
    await this.walk(s, 0, this.w - s.at + 30);
    s.node.remove();
    if (this.seats.get(s.key) === s) this.seats.delete(s.key);
  }
  came(s) {
    if (this.others <= 8) this.room?.handOver(this.stamps.prints.filter((p) => p.by === "me").slice(-6));
    if (this.quiet || this.offscreen || document.hidden) return;
    const a = this.hear(false, this.w), bot = s.kind === "bot";
    tone(a, { f: 659, dur: 0.7, gain: 0.3 });
    tone(a, { f: 523, at: 0.32, dur: 0.9, gain: 0.3 });
    this.tell(bot ? "a bot came in" : "somebody came in");
    this.arrived = (this.arrived || 0) + 1;
    if (!this.greeting && this.arrived < 3) this.say(bot ? "that one's a bot. it's allowed." : this.arrived === 1 ? "oh, somebody else is in." : "and another.");
  }

  /* ---- pressing things ---- */
  press(thing, button, held = null) {
    if (!this.me || this.quiet) return false;
    this.lastAction = Date.now();
    if (this.greeting || this.dom.words.classList.contains("news")) this.dom.bubble.hidden = true;
    for (const b of this.dom.things.children) b.classList.toggle("active", b.classList.contains(thing.id));
    if (thing.id === "stamp" && !held) { this.pickUp(true); return true; }
    const now = Date.now();
    this.presses = this.presses.filter((t) => now - t < LIMIT.within);
    if (now - (this.presses.at(-1) || 0) < LIMIT.gap || this.presses.length >= LIMIT.many) {
      if (button && !this.calm) button.animate([{ transform: "translateX(-2px)" }, { transform: "translateX(2px)" }, { transform: "none" }], { duration: 160 });
      if (this.presses.length >= LIMIT.many) this.tell("give it a second", 3600, true);
      return false;
    }
    this.presses.push(now);
    const hit = { key: "me", id: thing.id, nounId: this.me.nounId, x: Math.random(), y: Math.random(), hue: Math.floor(Math.random() * 360), mine: true, ...held };
    hit.shared = this.room.press(hit);
    this.play(hit);
    if (!this.others) this.answer(thing.id);
    return true;
  }
  /* one busy person, or one busy day, can't bury the page */
  tooMuch(key) {
    const now = Date.now(), had = (this.theirs.get(key) || []).filter((t) => now - t < LIMIT.within), all = this.theirs.get("*")?.filter((t) => now - t < 4000) || [];
    if (had.length >= 10 || now - (had.at(-1) || 0) < 200 || all.length >= 8) return true;
    this.theirs.set(key, [...had, now]).set("*", [...all, now]);
    if (this.theirs.size > 60) for (const [k, times] of this.theirs) if (now - times.at(-1) > LIMIT.within) this.theirs.delete(k);
    return false;
  }
  play(hit) {
    const thing = THINGS.find((t) => t.id === hit.id);
    if (!thing) return;
    if (document.hidden || (this.offscreen && !hit.mine)) {
      if (hit.id === "stamp") this.wall({ by: hit.key, k: hit.more[0], ink: hit.more[1], n: hit.more[2], x: hit.x, y: hit.y, turn: hit.hue - 180 });
      return;
    }
    if (hit.id === "stamp" && !this.stamps.on) {
      this.wall({ by: hit.key, k: hit.more[0], ink: hit.more[1], n: hit.more[2], x: hit.x, y: hit.y, turn: hit.hue - 180 });
      return;
    }
    const today = hit.nounId === TODAY, from = today ? null : this.seatFor(hit.nounId);
    if (!hit.mine && (this.quiet || (!today && !from) || this.tooMuch(hit.key))) { // nothing comes from somebody you can't see
      if (hit.id === "stamp") this.wall({ by: hit.key, k: hit.more[0], ink: hit.more[1], n: hit.more[2], x: hit.x, y: hit.y, turn: hit.hue - 180 });
      return;
    }
    if (hit.id === "stamp" && today) Object.assign(hit, this.stamps.freeSpot(hit.more[0]));
    thing.play(this.stage(hit.mine, this.spot(hit.nounId).x), hit);
    if (hit.id === "coffee" && !this.duet.playing) this.clearCaptionFor(3400);
    this.yourTurn(false);
    const first = this.duet.first, said = thing.saidYou && hit.mine ? thing.saidYou : thing.said;
    if (this.duet.heard(hit)) {
      this.clearCaptionFor(4750);
      const mine = hit.mine || first.mine;
      this.tell(!mine ? "those two made that" : today ? "you and today's noun made that" : "you two made that", 6000, mine);
      if (today) this.later(3200, () => this.say("we've been practising."));
      return;
    }
    const answer = !hit.mine && !today && !this.duet.playing;
    this.tell(`${hit.mine ? "you" : today ? "today's noun" : from.kind === "bot" ? "a bot" : "somebody"} ${said}${answer ? ". your turn" : ""}`, answer ? ANSWER_WITHIN : 3600, hit.mine);
    if (answer) this.yourTurn(true);
  }
  // Keep the rainbow, musical notes and coffee clear of the day plate.
  clearCaptionFor(ms) {
    this.root.classList.add("performing");
    this.drop(this.resumeCaption);
    this.resumeCaption = this.later(ms, () => this.root.classList.remove("performing"));
  }
  /* prints that were already there, or came while the desk was put away */
  wall(p) { this.stamps.add({ ...p, day: dayOf() }); }
  /* a thin line that runs out in the five seconds you've got to answer */
  yourTurn(on) {
    const line = this.dom.turn;
    line.getAnimations().forEach((a) => a.cancel());
    line.hidden = !on;
    if (on) go(line, [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: ANSWER_WITHIN, easing: this.calm ? "steps(5, end)" : "linear" }).then((ok) => { if (ok) line.hidden = true; });
  }
  /* nobody else is in, so today's Noun answers: something dry, and the second time it plays along */
  answer(id) {
    this.alone = (this.alone || 0) + 1;
    this.drop(this.reply);
    if (this.alone === 2) {
      const ids = ["bell", "stamp", "plane", "copier"].filter((v) => v !== id), back = ids[Math.floor(Math.random() * ids.length)];
      this.reply = this.later(1500, () => { if (!this.others) this.play({ key: "today", id: back, nounId: TODAY, x: Math.random(), y: Math.random(), hue: Math.floor(Math.random() * 360), mine: false, ...(back === "stamp" ? anyStamp() : {}) }); });
      return;
    }
    const n = this.said[id] || 0;
    if (n >= BACK[id].length) return;
    this.said[id] = n + 1;
    this.reply = this.later(REPLY_AFTER[id], () => this.say(BACK[id][n]));
  }

  /* ---- other people ---- */
  poke(s) {
    if (this.quiet) return;
    if (s.you) {
      let n = 11 + Math.floor(Math.random() * 990);
      while (this.seatFor(n)) n = n === 1000 ? 11 : n + 1;
      this.swap(n);
      s.noun.hop(6, this.calm);
      return;
    }
    if (s.kind === "bot") { this.say("that one's a bot. it's got work to do."); return; }
    if (s.nounId === this.me.nounId) { this.tell("same noun. tap yours to change it, then wave", 4000, true); return; }
    if (Date.now() - (this.wavedAt || 0) < 2600 || !this.room.wave(s.nounId)) return;
    this.wavedAt = Date.now();
    this.me.noun.look("right");
    if (this.highFive(this.me.nounId, s.nounId)) return;
    this.hand(this.me);
    this.tell("you waved", 3600, true);
  }
  waved({ from, to }) {
    const s = this.seatFor(from), mine = to === this.me?.nounId;
    if (!s || s.you || this.offscreen || document.hidden || this.quiet) return;
    if (this.highFive(from, to)) return;
    this.hand(s);
    s.noun.hop(6, this.calm);
    const who = s.kind === "bot" ? "a bot" : "somebody";
    this.tell(who + (mine ? " waved at you. wave back?" : " waved"), mine ? 6000 : 3600, mine);
    if (!mine) return;
    const a = this.hear(false, s.x);
    s.noun.look("left");
    tone(a, { f: 880, dur: 0.12, gain: 0.3 });
    tone(a, { f: 1175, at: 0.1, dur: 0.18, gain: 0.3 });
  }
  hand(s) {
    const h = el("i", "ld-hand", "👋"), at = (x, y, r) => `translate(calc(-50% + ${x}px), ${y}px) rotate(${r}deg)`;
    s.node.append(h);
    go(h, this.calm ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }] : [
      { transform: at(0, 6, -14), opacity: 0 }, { transform: at(0, 0, 14), opacity: 1, offset: 0.15 }, { transform: at(0, -2, -14), offset: 0.35 },
      { transform: at(0, -2, 14), offset: 0.55 }, { transform: at(0, -4, 0), opacity: 1, offset: 0.8 }, { transform: at(0, -14, 0), opacity: 0 },
    ], { duration: 1900 }).then(() => h.remove());
  }
  /* a wave that gets waved back is a high five, right across the desk */
  highFive(from, to) {
    const now = Date.now(), back = this.waves.get(`${to}>${from}`);
    this.waves.set(`${from}>${to}`, now);
    if (this.waves.size > 80) this.waves.delete(this.waves.keys().next().value);
    if (!back || now - back > 9000) return false;
    this.waves.delete(`${from}>${to}`);
    this.waves.delete(`${to}>${from}`);
    const ends = [this.spot(from), this.spot(to)].sort((a, b) => a.x - b.x), middle = (ends[0].x + ends[1].x) / 2, y = this.floor - (this.size || 64) * 0.75, a = this.sound.for(true), HIT = this.calm ? 0 : 420;
    ends.forEach((s, i) => {
      const h = el("i", "ld-five", "✋"), at = (x) => `translate(-50%, -50%) translate(${x}px, ${y}px) scaleX(${i ? -1 : 1})`, near = middle + (i ? 13 : -13);
      s.noun.look(i ? "left" : "right");
      this.dom.layer.append(h);
      go(h, this.calm ? [{ transform: at(near), opacity: 1 }, { transform: at(near), opacity: 1, offset: 0.8 }, { transform: at(near), opacity: 0 }] : [
        { transform: at(s.x), opacity: 1, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: at(near), opacity: 1, offset: 0.28 }, { transform: at(near), opacity: 1, offset: 0.75 }, { transform: at(near), opacity: 0 },
      ], { duration: 1500 }).then(() => h.remove());
    });
    noise(a, { from: 1700, q: 0.7, at: HIT / 1000, dur: 0.07, gain: 0.6 });
    noise(a, { from: 900, q: 0.8, at: HIT / 1000, dur: 0.12, gain: 0.3 });
    this.later(HIT, () => {
      for (const s of ends) s.noun.hop(9, this.calm);
      if (this.calm) return;
      const F = this.chunky.fat, cx = Math.round(middle / F), cy = Math.round(y / F);
      this.chunky.add((g, t) => {
        g.fillStyle = "#ffc110";
        for (let i = 0; i < 8; i++) { const turn = i * Math.PI / 4 + 0.2; for (let r = 7 + t * 26; r < 11 + t * 22; r++) g.fillRect(Math.round(cx + Math.cos(turn) * r), Math.round(cy + Math.sin(turn) * r), 1, 1); }
        return t < 0.34;
      });
    });
    const mine = [from, to].includes(this.me.nounId);
    this.tell(mine ? "that was a high five" : "those two did a high five", 3600, mine);
    return true;
  }

  /* ---- looking ---- */
  /* on your own screen, you and today's Noun follow the mouse. that doesn't go anywhere */
  follow(clientX) {
    if (Date.now() < (this.watching || 0) || !this.me) return;
    const x = clientX - this.root.getBoundingClientRect().left;
    this.boss.look(x < this.w / 2 ? "left" : "right");
    this.me.noun.look(x < this.me.x ? "left" : "right");
  }

  /* ---- words ---- */
  /* everything's shown. only what you did, or what's meant for you, gets read out by a screen reader */
  tell(text, ms = 3600, aloud = false) {
    this.dom.said.textContent = text;
    this.root.classList.add("telling");
    this.drop(this.untell);
    this.untell = this.later(ms, () => { this.dom.said.textContent = ""; this.root.classList.remove("telling"); });
    if (aloud) this.dom.aloud.textContent = text;
  }
  say(words, ms = 5200) {
    const { bubble, words: box } = this.dom;
    box.replaceChildren();
    box.className = typeof words === "string" ? "" : "news";
    if (typeof words === "string") box.append(words);
    else {
      const a = el("a", "", words.name), more = el("button", "", "what else?");
      a.href = words.url;
      a.target = "_blank";
      a.rel = "noopener";
      more.type = "button";
      more.addEventListener("click", () => this.tellNews());
      box.append(el("i", "", "new " + words.when), a, more);
    }
    bubble.hidden = false;
    if (!this.calm) bubble.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 160, easing: "steps(3, end)" });
    this.drop(this.hush);
    const hide = () => { if (bubble.matches(":hover, :focus-within")) this.hush = this.later(1200, hide); else bubble.hidden = true; };
    this.hush = this.later(ms, hide);
  }
  tellNews() { if (!this.news.length) return; this.page = ((this.page ?? -1) + 1) % this.news.length; this.say(this.news[this.page], 9000); }

  /* ---- coming in ---- */
  now() { const d = new Date(); if (this.hour != null) d.setHours(this.hour, 20); return d; }
  clear() {
    this.room?.close();
    this.room = null;
    this.chunky.clear();
    this.behind.clear();
    this.presses = [];
    this.theirs.clear();
    this.lastAction = 0;
    this.seatPage = 0;
    this.boss.look("right");
    this.dom.aloud.textContent = "";
    this.dom.desk.inert = this.quiet;
    this.root.classList.remove("lit");
    this.behind.c.parentElement.querySelectorAll(".fx-sheet,.fx-tool").forEach((n) => n.remove());
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
    clearTimeout(this.settling);
    for (const s of this.seats.values()) s.node.remove();
    this.seats.clear();
    this.waves.clear();
    this.wavedAt = 0;
    this.duet.reset();
    this.said = {};
    this.alone = 0;
    this.page = -1;
    this.others = 0;
    this.arrived = 0;
    this.pickUp(false);
    this.refused = -1;
    this.stamps.clear();
    this.yourTurn(false);
    this.dom.said.textContent = "";
    this.dom.bubble.hidden = true;
    this.root.classList.remove("telling", "out", "performing");
    this.lights.on = true;
    this.boss.lights(true);
    this.dom.layer.querySelectorAll(":scope > :not(canvas)").forEach((n) => n.remove());
  }
  async open(room, { hour = null, greet = false } = {}) {
    const turn = this.turn = (this.turn || 0) + 1, still = () => this.turn === turn, on = (fn) => (...a) => { if (still()) fn.apply(this, a); };
    this.clear();
    this.hour = hour;
    this.part = this.root.dataset.part = partOf(this.now().getHours());
    const before = +store.get("on:desk:last", "sessionStorage") || 0;
    const justHere = !greet && Date.now() >= before && Date.now() - before < JUST_HERE;
    store.set("on:desk:last", String(Date.now()), "sessionStorage");
    this.greeting = !justHere;
    this.settled = justHere;
    this.shine();
    this.window.move(justHere, { ms: 0 });
    this.dom.count.textContent = "just you";
    const stamped = this.stamps.bringBack(); // yours, from before
    // Give the first tap a seat even before the blind starts to move.
    this.room = room({
      people: on(this.whoIsIn), press: on(this.play), wave: on(this.waved),
      wall: on(this.wall), unstamp: on(({ key, n }) => this.stamps.takeBack(key, n)),
      status: on((s) => { this.root.dataset.room = s; this.countUp(); }),
    });

    // some browsers load a page before anybody's looking at it. hello can wait until they are
    while (still() && (document.hidden || document.prerendering)) await sleep(300);
    if (!still()) return;

    // The room stays responsive during the welcome.
    if (!this.calm && !justHere && !this.quiet) await sleep(240);
    if (!still()) return;
    if (this.lights.on) this.window.move(true, { calm: this.calm || this.quiet });
    if (!this.calm && !justHere && !this.quiet) {
      this.root.querySelector(".day b").animate([{ transform: "rotateX(-90deg)" }, { transform: "rotateX(0)" }], { duration: 420, easing: "steps(7)" });
    }

    // you only stepped out, so everybody just gets on with it
    if (justHere) {
      if (!stamped && this.stamps.on && !this.quiet) this.stamps.admit(this.stamps.whereToday(dayOf()));
      this.later(1500, () => { this.settled = false; });
      return;
    }

    // today's Noun sees you, and says hello
    await sleep(780);
    if (!still()) return;
    if (!this.lastAction && !this.quiet) {
      this.boss.look("left");
      this.boss.blink();
      this.boss.hop(5, this.calm);
    }
    await sleep(300);
    if (!still()) return;
    const again = before && Date.now() - before < 36e5 * 20;
    const who = this.others ? "come on in." : again ? "you're back." : ALONE[this.part];
    if (!this.lastAction && !this.quiet && this.dom.bubble.hidden) this.say(HELLO[this.part] + " " + who, 4300);

    // and stamps you in, once a day
    await sleep(1500);
    if (!still()) return;
    if (!stamped && this.stamps.on && !this.quiet) {
      const day = dayOf(), p = this.stamps.whereToday(day), at = this.stamps.where(p), wait = this.lastAction ? 0 : stampDown(this.stage(true), at.x, at.y);
      this.boss.look("right");
      this.later(wait, () => {
        if (!this.stamps.on || this.quiet) return;
        this.stamps.admit(p);
        if (this.lastAction || this.duet.playing) return;
        if (!this.calm) this.stage(true).thud();
        this.tell("you're stamped in · try the bell", 3100, true);
      });
    }
    await sleep(4100);
    if (!still()) return;
    this.greeting = false;
    if (!this.lastAction && !this.quiet && !this.holding && !this.duet.playing && !this.root.querySelector("dialog[open]") && !this.dom.bubble.matches(":focus-within")) this.tellNews();
  }
  swap(n) {
    this.room.me = n;
    this.me.nounId = n;
    this.me.noun.is(n);
    this.label(this.me);
    store.set("on:presence:noun", String(n), "sessionStorage");
    this.room.hello();
  }
}
