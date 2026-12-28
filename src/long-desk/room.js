/* The desk borrows the site's existing presence connection. Only a deliberate
   action goes out. The window, clock, gaze and admission stamp stay local. CC0. */
const LIMIT = { gap: 260, many: 14, within: 10000, all: 22 }; // the server takes 24 signals in ten seconds. presses go first
const SETTLE = 700;
const TODAY = 0; // today's Noun, who isn't a visitor

class OfficeRoom {
  constructor(me, on, shared) {
    this.me = me;
    this.on = on;
    this.seen = new Set();
    this.waves = new Set();
    this.sent = [];
    this.handoffs = new Map();
    this.first = true;
    on.people(this.whoIsIn([]), true);
    if (!shared) { on.status("solo"); return; }

    this.controller = new AbortController();
    on.status("joining");
    OfficePresence.connect({
      nounId: me, abort: this.controller.signal,
      open: ({ api, prefix }) => {
        this.api = api;
        this.short = prefix;
        this.first = true;
        if (api.getNounId() !== this.me) api.setNounId(this.me);
        this.timeout = setTimeout(() => this.offline(), 9000);
      },
      packet: (raw) => this.read(raw),
      offline: () => this.offline(),
    }).then((api) => {
      if (!api && !this.controller.signal.aborted) this.offline();
    });
  }
  offline() {
    this.cancel();
    this.first = true;
    this.on.people(this.whoIsIn([]), true);
    this.on.status("out");
  }
  cancel() {
    clearTimeout(this.timeout);
    clearTimeout(this.settling);
    for (const handle of this.handoffs.values()) clearTimeout(handle);
    this.handoffs.clear();
  }
  close() {
    this.cancel();
    this.controller?.abort();
    this.api = null;
  }
  /* spare is how much of the ten seconds' allowance has to be left over for more important things */
  signal(event, more = {}, spare = 0) {
    const now = Date.now();
    this.sent = this.sent.filter((t) => now - t < LIMIT.within);
    if (this.first || this.sent.length >= LIMIT.all - spare || !this.api?.signal(event, more)) return false;
    this.sent.push(now);
    return true;
  }
  hello() { this.api?.setNounId(this.me); }
  wave(to) { return this.api?.wave(to); }
  press({ id, x, y, hue, more = [] }) { return this.signal(["fx", id, ...more].join(":"), { x: Math.round(x * 1e4), y: Math.round(y * 1e4), hue }); }
  unstamp(n) {
    clearTimeout(this.handoffs.get(n));
    this.handoffs.delete(n);
    return this.signal("unstamp:" + n);
  }
  // A later arrival sees a few recent impressions. Cancel queued sends on undo or exit.
  handOver(prints) {
    // A mark made offline or restored from storage must never become a shared one.
    prints.filter((p) => p.by === "me" && p.shared).forEach((p, i) => {
      clearTimeout(this.handoffs.get(p.n));
      this.handoffs.set(p.n, setTimeout(() => {
        this.handoffs.delete(p.n);
        this.signal(["wall", p.k, p.ink, p.n].join(":"), { x: Math.round(p.x * 1e4), y: Math.round(p.y * 1e4), hue: p.turn + 180 }, 10);
      }, 700 + i * 160));
    });
  }

  read(raw) {
    if (typeof raw !== "string" || raw.length > 200000) return;
    let d;
    try { d = JSON.parse(raw); } catch { return; }
    if (!d || !Array.isArray(d.sessions)) return;
    if (this.first) {
      clearTimeout(this.timeout);
      this.on.status("in");
    }
    this.on.people(this.whoIsIn(d.sessions, d.you), this.first); // whoever's here already doesn't get announced
    /* every message repeats the last few seconds. anything already going when we came in stays quiet */
    for (const s of Array.isArray(d.signals) ? d.signals.slice(-80) : []) {
      if (typeof s?.id !== "string" || !s.id || s.id.length > 128 || this.seen.has(s.id)) continue;
      this.seen.add(s.id);
      if (this.seen.size > 400) this.seen.delete(this.seen.values().next().value);
      if (!this.first && s.sid !== this.short && typeof s.event === "string") this.heard(s);
    }
    for (const w of Array.isArray(d.waves) ? d.waves.slice(-20) : []) {
      if (!w || ![w.fromNoun, w.toNoun].every((n) => Number.isInteger(n) && n > 0 && n < 1200) || !Number.isFinite(w.at)) continue;
      const k = `${w.fromNoun}>${w.toNoun}@${w.at}`;
      if (this.waves.has(k)) continue;
      this.waves.add(k);
      if (this.waves.size > 100) this.waves.delete(this.waves.values().next().value);
      if (!this.first && w.fromNoun !== this.me) this.on.wave({ from: w.fromNoun, to: w.toNoun });
    }
    this.first = false;
  }
  /* everything here came from somebody else's browser, so nothing's taken as given */
  heard(s) {
    if (typeof s.sid !== "string" || !Number.isInteger(s.fromNoun) || s.fromNoun < 1 || s.fromNoun > 1199 || !/^[a-zA-Z0-9_-]{1,8}$/.test(s.sid || "") || s.event.length > 48) return;
    const [kind, what = "", ...rest] = s.event.split(":"), from = s.fromNoun, key = "guest:" + s.sid;
    const coord = (v) => Number.isFinite(v) ? clamp(v, 0, 1e4) / 1e4 : 0;
    const x = coord(s.x), y = coord(s.y), hue = Number.isFinite(s.hue) ? clamp(Math.floor(s.hue), 0, 359) : 0;
    const print = (fields) => {
      if (fields.length !== 3 || !fields.every((v) => /^\d{1,12}$/.test(v))) return null;
      const [k, ink, n] = fields.map(Number);
      return TRAY.includes(k) && INKS[ink] ? [k, ink, n] : null;
    };
    if (kind === "unstamp" && /^\d{1,12}$/.test(what)) this.on.unstamp({ key, n: +what });
    else if (kind === "wall") { const p = print([what, ...rest]); if (p) this.on.wall({ by: key, k: p[0], ink: p[1], n: p[2], x, y, turn: hue - 180 }); }
    else if (kind === "fx" && BAR_KEYS.includes(what)) {
      const more = what === "stamp" ? print(rest) : [];
      if (more) this.on.press({ key, id: what, nounId: from, x, y, hue, more, mine: false });
    }
  }
  /* people are told apart by the moment they joined, which stays the same if they change Noun. the room gives everybody
     a stand-in Noun until it hears which one they are, so somebody new is let in once they've settled */
  whoIsIn(sessions, you) {
    if (typeof you?.joinedAt === "string" && you.joinedAt.length <= 64) this.mine = you.joinedAt;
    const now = Date.now(), met = new Map(), people = [{ key: "you", nounId: this.me, kind: "person", joinedAt: 0, you: true }];
    let settling = false;
    for (const s of sessions.slice(0, 50)) {
      if (!Number.isInteger(s?.nounId) || s.nounId < 0 || s.nounId >= 1200 || typeof s.joinedAt !== "string" || !s.joinedAt || s.joinedAt.length > 64 || s.joinedAt === this.mine) continue;
      const kind = s.kind === "agent" ? "bot" : "person";
      let key = `${kind}:${s.joinedAt}`;
      while (met.has(key)) key += "+";
      met.set(key, this.met?.get(key) ?? (this.first ? 0 : now));
      if (now - met.get(key) < SETTLE) { settling = true; continue; }
      people.push({ key, nounId: Math.max(1, s.nounId), kind, joinedAt: Date.parse(s.joinedAt) || 0, you: false });
    }
    this.met = met;
    clearTimeout(this.settling);
    if (settling) this.settling = setTimeout(() => { if (this.api) this.on.people(this.whoIsIn(sessions)); }, SETTLE);
    return people;
  }
}
