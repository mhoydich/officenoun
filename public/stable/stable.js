// the stable: twelve stalls at night, breathing, one small habit each, and an unhurried walk when you tap a door.
// reads window.HORSES and window.HORSE_MAPS from ../track/horses.js, and the whole 32x32 riders from ../track/nouns.png. cc0.
// ../track/race.js says who's running and when, so while there's a race on, those eight stalls are empty. nothing's asked of anybody else's computer.
(() => {
  const HORSES = window.HORSES, MAPS = window.HORSE_MAPS, RACE = window.RACE;
  if (!HORSES || !MAPS) return;

  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const sin = Math.sin, cos = Math.cos;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  // deterministic prng (same sfc32 family as the track, zero Math.random)
  function sfc32(a, b, c, d) {
    return () => {
      a |= 0; b |= 0; c |= 0; d |= 0;
      const t = (a + b | 0) + d | 0;
      d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0;
      c = (c << 21 | c >>> 11); c = c + t | 0;
      return (t >>> 0) / 4294967296;
    };
  }

  // color helpers matching public/track/track.js
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const p = hex(a), q = hex(b);
    return "#" + p.map((x, i) => Math.round(x + (q[i] - x) * t).toString(16).padStart(2, "0")).join("");
  };

  // quiet night habit notes (shown in the walk bar when a horse comes out)
  const HABITS = [
    "Turns an ear toward the track now and then, with a faint touch of sea mist on its crest.",
    "Wide awake in the dark. Hardly blinks at all.",
    "Cranes left, then right, keeping tabs on both neighbors.",
    "Rests its chin low on the door rail with heavy eyes and long, slow sighs.",
    "Steps back into the dark stall for a few seconds, then pokes its nose out again.",
    "Stops halfway through a nod, waits a beat, then shakes its head free.",
    "Pins its ears for a moment and gives two measured little nods.",
    "Dips down to nudge the door latch twice, then waits to see if anybody heard.",
    "Snaps bolt upright all at once, then stands completely still for five seconds.",
    "Faces the opposite way from the rest, and only glances around once in a while.",
    "Quietly works on a stray piece of hay at the corner of its mouth.",
    "Leans out over the door, pauses, and leans a little further for a follow-up."
  ];

  // individual breathing periods (seconds) and phase offsets so nobody breathes in lockstep
  const BREATH_T = [4.6, 3.9, 4.3, 5.5, 5.0, 4.5, 4.8, 4.4, 4.2, 5.1, 4.7, 4.1];
  const BREATH_P = [0.2, 1.9, 3.4, 0.8, 2.7, 4.1, 1.1, 3.8, 0.5, 2.3, 4.6, 1.5];

  // ---- extract head+neck pixel map directly from HORSE_MAPS.stand[0] ------------------------------------------------
  // stand[0] rows 0..15, cols 34..53 (20x16), trimmed smoothly on the lower-left chest so it sits behind the half-door
  const HEAD_BASE = (() => {
    const rows = MAPS.stand[0].map.split("\n").slice(1);
    const out = [];
    for (let y = 0; y < 16; y++) {
      const s = (rows[y] || "").padEnd(56, ".").slice(34, 54).split("");
      if (y === 11) s[0] = ".";
      if (y === 12) { s[0] = "."; s[1] = "d"; }
      if (y === 13) { s[0] = "."; s[1] = "d"; }
      if (y >= 14) { s[0] = "."; s[1] = "."; }
      out.push(s.join(""));
    }
    return out;
  })();

  // horse palette tokens (exact match to track.js)
  const PAL = HORSES.map((h) => ({
    b: h.body,
    d: h.dark,
    s: mix(h.body, h.dark, 0.5),
    m: mix(h.body, h.dark, 0.35),
    h: "#241c1a",
    e: "#14141a"
  }));

  // load whole 32x32 nouns sheet from ../track/nouns.png (never cropped)
  const sheet = new Image();
  let sheetReady = false;
  sheet.addEventListener("load", () => { sheetReady = true; paintAll(nowSec()); });
  sheet.src = "../track/nouns.png";

  // cache full-body painted sprites for the walk yard (same grammar as track.js painted())
  const spriteCache = new Map();
  function bodySprite(id, kind, frame) {
    const key = id + "|" + kind + "|" + frame;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const p = MAPS[kind][frame], pal = PAL[id];
    const c = document.createElement("canvas");
    c.width = 58; c.height = 36;
    const g = c.getContext("2d");
    const dot = (x, y, w, t, col) => { g.fillStyle = col; g.fillRect(x + 1, y + 1, w, t); };
    const rows = p.map.split("\n").slice(1);
    if (id === 7) {
      rows.forEach((r, y) => {
        for (let x = 0; x < r.length; x++) {
          if (r[x] !== ".") {
            dot(x - 1, y, 3, 1, "#9aa6d6");
            dot(x, y - 1, 1, 3, "#9aa6d6");
          }
        }
      });
    }
    rows.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) {
        const k = r[x];
        if (k !== ".") dot(x, y, 1, 1, pal[k]);
      }
    });
    const entry = { c, back: p.back };
    spriteCache.set(key, entry);
    return entry;
  }

  // ---- state --------------------------------------------------------------------------------------------------------
  const calm = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  let still = !!calm.matches;
  let outId = null;          // which horse (0..11) is currently out for a walk, or null
  let walkStart = 0;         // seconds timestamp when current walk started
  let hoverId = null;        // stall currently hovered or focused
  let hoverAt = 0;           // seconds timestamp when hover/focus began
  const t0 = performance.now();
  const nowSec = () => (performance.now() - t0) / 1000;

  const stallNodes = [...document.querySelectorAll(".stall")];
  const stallCanvases = stallNodes.map((li) => li.querySelector(".stall-canvas"));
  const stallButtons = stallNodes.map((li) => li.querySelector(".door"));
  const yardEl = $("yard");
  const walkCanvas = $("walk");
  const walkCtx = walkCanvas.getContext("2d");
  const soundBtn = $("sound");
  const stillBtn = $("still");
  const backBtn = $("back");
  const sayEl = $("say");
  const newsEl = $("news");

  const announce = (text) => {
    if (sayEl.textContent !== text) sayEl.textContent = text;
  };

  // a horse somebody named says where it's from, here as well as on the wall at the track
  HORSES.forEach((h, i) => {
    const plate = stallNodes[i] && stallNodes[i].querySelector(".plate");
    if (!h.from || !plate || plate.querySelector(".from")) return;
    const from = document.createElement("span");
    from.className = "from"; from.textContent = h.from;
    plate.classList.add("plate-taken"); plate.append(from);
  });

  // ---- the track ----------------------------------------------------------------------------------------------------
  // seconds into a race's five minutes: the first one out of the barn, the first one back, and how long they're out of breath
  const GO = 88, HOME = 190, PUFF = 60, EXTRA = 10;
  const card = { n: 0, runs: [] }, kept = { n: 0, id: null };
  const wall = () => Date.now();
  function race(ms) {
    if (!RACE) return null;
    const n = RACE.raceNumber(ms);
    if (n < 1) return null;
    if (n !== card.n) { card.n = n; card.runs = RACE.field(n).runs; }
    return { n, runs: card.runs, s: (ms - RACE.start(n)) / 1000 };
  }
  // away: at the track right now. since: seconds it's been back, or null
  function atTrack(id, ms) {
    const r = still ? null : race(ms), k = r ? r.runs.indexOf(id) : -1;
    if (k < 0) return { away: false, since: null };
    const out = GO + k * 1.1, back = HOME + k * 1.3;
    if (r.s >= out && r.s < back) {
      if (outId === id) { kept.n = r.n; kept.id = id; }        // it's out with you, so it's missing this one
      return { away: !(kept.n === r.n && kept.id === id), since: null };
    }
    const ran = !(kept.n === r.n && kept.id === id);
    return { away: false, since: ran && r.s >= back && r.s < back + PUFF ? r.s - back : null };
  }
  const NUMBER = ["", "a minute", "two minutes", "three minutes", "four minutes", "five minutes"];
  function backIn(s) { return s > 75 ? "Back in a minute and a half." : s > 35 ? "Back in a minute." : "Back any second now."; }
  // what it says up top about the eight. { text } or { text, there: true, rest }, where "there" is the link to the track
  function news(ms) {
    const r = still ? null : race(ms);
    if (!r) return null;
    if (r.s >= GO && r.s < HOME) return { text: "Eight of them are ", there: true, rest: ". " + backIn(HOME - r.s) };
    if (r.s >= HOME && r.s < HOME + PUFF) return { text: "The eight that ran are back. Give them a minute." };
    const left = (r.s < GO ? 0 : RACE.EVERY / 1000) + RACE.AT.off - r.s;
    return { text: `Eight of them run in ${left < 45 ? "less than a minute" : NUMBER[Math.min(5, Math.round(left / 60))]}.` };
  }

  // ---- twelve individual habits + quiet breathing -------------------------------------------------------------------
  // returns a small descriptor of posture, ear/eye state, breath mist, and special cues for horse `id` at time `t`
  // since: seconds since it got back from a race, or null. it breathes ten extra times in that minute, so it comes out even at the end
  function stallState(id, t, isStill, since = null) {
    // base breath wave (0 = exhaled, 1 = inhaled)
    const period = BREATH_T[id], u = since === null ? 1 : clamp(since / PUFF, 0, 1);
    const bCycle = (t + BREATH_P[id]) / period + (since === null ? 0 : EXTRA * (2 * u - u * u));
    const bPhase = bCycle - Math.floor(bCycle);
    let breath = isStill ? 0.35 : 0.5 - 0.5 * cos(bPhase * TAU);

    // exhale mist pulse: appears gently on every 2nd breath right after peak exhale
    let mist = 0;
    if (!isStill) {
      const bIndex = Math.floor(bCycle);
      if ((u < 0.7 || (bIndex + id) % 2 === 0) && bPhase > 0.72) {
        mist = sin(((bPhase - 0.72) / 0.28) * Math.PI) * (u < 0.7 ? 1.6 : 1);
      }
    }

    // default blink (every ~7.5..10.5s, quick 0.16s close)
    let blink = 0; // 0 open, 1 closed, 0.5 drowsy half-lid
    if (!isStill) {
      const bp = 7.4 + (id * 1.37) % 3.4;
      const bm = (t + id * 2.13) % bp;
      if (bm < 0.16) blink = 1;
    }

    const st = {
      dx: 0,           // horizontal shift in canvas px
      dy: 0,           // vertical shift in canvas px (+ is down)
      flip: false,     // face left instead of right
      fade: 1,         // visibility inside the stall (1 = leaning out, lower = stepped back into shadow)
      ear: "normal",   // normal | perk | swivel | pin | flop
      eye: blink ? "closed" : "open", // open | closed | drowsy | wide
      nostril: !isStill && breath > 0.68,
      mist: mist * 0.55,
      mistScale: 1,
      patina: 0,       // true copper coastal mist glint
      hay: false,      // snack drawer straw wisp
      chew: 0,         // snack drawer jaw chew phase
      latchNudge: 0,   // lost badge tapping the door latch
      breath
    };

    // baseline resting traits that remain visible even in reduced-motion still mode
    if (id === 1) {
      st.eye = "wide";
    } else if (id === 3) {
      st.dy = 4.5;
      st.ear = "flop";
      st.eye = "drowsy";
    } else if (id === 6) {
      st.dy = -2;
    } else if (id === 9) {
      st.flip = true;
    } else if (id === 10) {
      st.hay = true;
    }

    if (isStill) {
      st.mist = 0;
      st.nostril = false;
      return st;
    }

    // apply gentle breathing lift
    st.dy -= breath * 1.7;

    // per-horse habits on slow, staggered rhythms (10s - 24s)
    switch (id) {
      case 0: {
        // true copper: turns an ear calmly toward the track + faint coastal mist patina glint
        const p = (t + 4.2) % 13.5;
        if (p < 2.6) {
          st.ear = "swivel";
          st.dx += sin((p / 2.6) * Math.PI) * 1.5;
        }
        const m = (t + 9.0) % 16.0;
        if (m < 4.5) st.patina = sin((m / 4.5) * Math.PI) * 0.45;
        break;
      }
      case 1: {
        // second coffee: stays wide awake, almost never blinks; every 15.5s tiny caffeinated ear-perk + single fast blink
        st.eye = "wide";
        const p = (t + 6.0) % 15.5;
        if (p < 0.7) {
          st.ear = "perk";
          st.dy -= sin((p / 0.7) * Math.PI) * 2.2;
        } else if (p >= 0.75 && p < 0.88) {
          st.eye = "closed";
        } else if (p >= 1.1 && p < 1.55) {
          st.ear = "perk";
          st.dy -= sin(((p - 1.1) / 0.45) * Math.PI) * 1.2;
        }
        break;
      }
      case 2: {
        // reply all: cranes left then right checking on both neighbors; watches when another horse goes out
        const p = (t + 2.5) % 11.5;
        if (outId !== null && outId !== 2) {
          // lean gently toward whichever side the empty stall is on
          const colMe = 2 % 4, colOut = outId % 4;
          const dir = colOut < colMe ? -1 : colOut > colMe ? 1 : (outId < 2 ? -1 : 1);
          st.dx += dir * 4.5;
          st.ear = "perk";
        } else if (p < 2.8) {
          st.dx -= ease(p < 1.4 ? p / 1.4 : (2.8 - p) / 1.4) * 7.5;
        } else if (p >= 3.4 && p < 6.4) {
          const u = p - 3.4;
          st.dx += ease(u < 1.5 ? u / 1.5 : (3.0 - u) / 1.5) * 7.5;
        }
        break;
      }
      case 3: {
        // casual friday: chin low on the door rail, drowsy lids, long slow sigh puff
        st.eye = blink ? "closed" : "drowsy";
        const p = (t + 5.1) % 12.5;
        if (p < 3.6) {
          const s = sin((p / 3.6) * Math.PI);
          st.dy += s * 2.2;
          st.mist = Math.max(st.mist, s * 0.88);
          st.mistScale = 1.45;
        }
        break;
      }
      case 4: {
        // out of office: periodically withdraws back into the dark stall, then casually pokes back out
        const p = (t + 8.5) % 17.5;
        if (p < 5.6) {
          let depth = 0;
          if (p < 1.3) depth = ease(p / 1.3);
          else if (p < 4.1) depth = 1;
          else depth = 1 - ease((p - 4.1) / 1.5);
          st.dx -= depth * 13;
          st.dy += depth * 2;
          st.fade = 1 - depth * 0.86;
          if (depth > 0.4) st.mist = 0;
        }
        break;
      }
      case 5: {
        // paper jam: dips halfway, freezes stiff for a beat, then gives two crisp head-shakes to clear itself
        const watched = hoverId === 5 && (t - hoverAt) < 1.8;
        if (watched) {
          // caught being watched: pauses briefly
          st.dy = 1.5;
          st.mist = 0;
          break;
        }
        const p = (t + 3.8) % 13.0;
        if (p < 4.5) {
          if (p < 0.9) {
            st.dy += ease(p / 0.9) * 4.5;
          } else if (p < 3.4) {
            // jammed mid-nod (no breathing bounce)
            st.dy = 4.5;
            st.mist = 0;
          } else if (p < 4.0) {
            // two brisk shakes to clear
            const q = (p - 3.4) / 0.6;
            st.dy = 4.5 * (1 - q);
            st.dx += sin(q * TAU * 2.5) * 3.2;
            st.ear = "perk";
          } else {
            st.dy += (1 - ease((p - 4.0) / 0.5)) * 1.2;
          }
        }
        break;
      }
      case 6: {
        // per my last email: tall composed posture, brief ear-pin and two measured little nods
        const p = (t + 7.2) % 14.5;
        if (p < 3.1) {
          st.ear = "pin";
          if (p >= 0.35 && p < 1.05) {
            st.dy += sin(((p - 0.35) / 0.7) * Math.PI) * 4.2;
          } else if (p >= 1.55 && p < 2.25) {
            st.dy += sin(((p - 1.55) / 0.7) * Math.PI) * 4.2;
          }
        }
        break;
      }
      case 7: {
        // lost badge: dips muzzle down to tap the door latch twice, then looks out waiting
        const p = (t + 1.8) % 12.0;
        if (p < 4.2) {
          let reach = 0;
          if (p < 0.9) reach = ease(p / 0.9);
          else if (p < 3.1) reach = 1;
          else reach = 1 - ease((p - 3.1) / 1.1);
          st.dx += reach * 12;
          st.dy += reach * 9.5;
          if (p >= 1.1 && p < 1.55) {
            const tap = sin(((p - 1.1) / 0.45) * Math.PI);
            st.dx += tap * 2.5;
            st.latchNudge = tap;
          } else if (p >= 2.0 && p < 2.45) {
            const tap = sin(((p - 2.0) / 0.45) * Math.PI);
            st.dx += tap * 2.5;
            st.latchNudge = tap;
          }
        }
        break;
      }
      case 8: {
        // fire drill: snaps bolt upright all at once, then stands completely still for ~4.8s
        const p = (t + 10.4) % 18.0;
        if (p < 6.2) {
          if (p < 0.16) {
            const up = ease(p / 0.16);
            st.dy = -5.5 * up;
            st.ear = "perk";
            st.eye = "wide";
          } else if (p < 4.95) {
            // standing completely still in the parking lot
            st.dy = -5.5;
            st.ear = "perk";
            st.eye = "open";
            st.mist = 0;
            st.nostril = false;
          } else {
            const back = 1 - ease((p - 4.95) / 1.25);
            st.dy = -5.5 * back;
          }
        }
        break;
      }
      case 9: {
        // the other monday: faces left by default, occasionally glances right for a few seconds
        const p = (t + 11.0) % 22.0;
        if (p < 4.0) {
          st.flip = false;
          st.dx -= 2;
        }
        break;
      }
      case 10: {
        // snack drawer: unhurriedly chewing a stray piece of hay at the corner of its mouth
        const p = (t + 0.9) % 9.5;
        if (p < 3.4) {
          st.chew = sin((p / 3.4) * TAU * 4);
        }
        break;
      }
      case 11: {
        // quick question: leans out over the door in two inquisitive steps (first lean, then follow-up)
        const p = (t + 4.9) % 12.5;
        if (p < 5.4) {
          let lean = 0;
          if (p < 0.9) lean = 0.55 * ease(p / 0.9);
          else if (p < 2.1) lean = 0.55;
          else if (p < 2.9) lean = 0.55 + 0.45 * ease((p - 2.1) / 0.8);
          else if (p < 4.3) lean = 1.0;
          else lean = 1 - ease((p - 4.3) / 1.1);
          st.dx += lean * 11.5;
          st.dy -= lean * 1.4;
          if (lean > 0.3) st.ear = "perk";
        }
        break;
      }
    }
    return st;
  }

  // ---- stall canvas drawing (180 x 126) -----------------------------------------------------------------------------
  const SW = 180, SH = 126, RAIL_Y = 98, Z = 3;

  function drawHorseHead(ctx, id, st, ox, oy, rowMin, rowMax) {
    const pal = PAL[id];
    ctx.save();
    ctx.globalAlpha = clamp(st.fade, 0, 1);

    // build mutable 20x16 grid with small surgical ear/eye/chew adjustments
    const grid = HEAD_BASE.map((r) => r.split(""));
    const setPx = (x, y, ch) => { if (y >= 0 && y < 16 && x >= 0 && x < 20) grid[y][x] = ch; };

    // ear posture adjustments (base ears sit at rows 0..1, cols 6..11)
    if (st.ear === "pin") {
      // polite pinned-back ears (per my last email)
      setPx(9, 0, "."); setPx(10, 0, "."); setPx(11, 1, ".");
      setPx(5, 1, "d"); setPx(6, 0, "d"); setPx(7, 0, "b");
    } else if (st.ear === "flop") {
      // relaxed droopy ear (casual friday)
      setPx(10, 0, "."); setPx(11, 1, "b"); setPx(12, 2, "b");
    } else if (st.ear === "swivel") {
      // attentive swivel forward (true copper)
      setPx(7, 0, "."); setPx(11, 0, "b");
    }

    // eye state at (13, 3)
    if (st.eye === "closed") {
      setPx(13, 3, "b");
    } else if (st.eye === "drowsy") {
      setPx(13, 3, "m");
    }

    // subtle nostril flare on inhale
    if (st.nostril) setPx(17, 7, "d");

    // snack drawer subtle jaw chew motion
    if (st.chew > 0.35) {
      setPx(15, 9, "m");
      setPx(16, 9, "m");
    }

    const drawPixel = (gx, gy, col) => {
      if (gy < rowMin || gy > rowMax) return;
      const px = st.flip ? ox + (19 - gx) * Z : ox + gx * Z;
      const py = oy + gy * Z;
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(px), Math.round(py), Z, Z);
    };

    // lost badge (#2b2f45) gets the exact #9aa6d6 rim outline from track.js so it stays crisp in the dark
    if (id === 7) {
      for (let y = Math.max(0, rowMin); y <= Math.min(15, rowMax); y++) {
        for (let x = 0; x < 20; x++) {
          if (grid[y][x] === ".") continue;
          const px = st.flip ? ox + (19 - x) * Z : ox + x * Z;
          const py = oy + y * Z;
          ctx.fillStyle = "#9aa6d6";
          ctx.fillRect(Math.round(px) - 1, Math.round(py), Z + 2, Z);
          ctx.fillRect(Math.round(px), Math.round(py) - 1, Z, Z + 2);
        }
      }
    }

    // perked ear tip 1px above row 0 when perked
    if (st.ear === "perk" && rowMin <= 0) {
      const ex = st.flip ? ox + (19 - 10) * Z : ox + 10 * Z;
      const ey = oy - Z;
      if (id === 7) {
        ctx.fillStyle = "#9aa6d6";
        ctx.fillRect(Math.round(ex) - 1, Math.round(ey) - 1, Z + 2, Z + 2);
      }
      ctx.fillStyle = pal.b;
      ctx.fillRect(Math.round(ex), Math.round(ey), Z, Z);
    }

    // main pixel pass
    for (let y = Math.max(0, rowMin); y <= Math.min(15, rowMax); y++) {
      for (let x = 0; x < 20; x++) {
        const k = grid[y][x];
        if (k !== ".") drawPixel(x, y, pal[k]);
      }
    }

    // drowsy lower dark slit on eye for casual friday
    if (st.eye === "drowsy" && rowMin <= 3 && rowMax >= 3) {
      const px = st.flip ? ox + (19 - 13) * Z : ox + 13 * Z;
      const py = oy + 3 * Z + 2;
      ctx.fillStyle = "#14141a";
      ctx.fillRect(Math.round(px), Math.round(py), Z, 1);
    }

    // wide-eyed catchlight for second coffee (and fire drill alert snap)
    if (st.eye === "wide" && rowMin <= 3 && rowMax >= 3) {
      const px = st.flip ? ox + (19 - 13) * Z : ox + 13 * Z;
      const py = oy + 3 * Z;
      ctx.fillStyle = "#0e0e14";
      ctx.fillRect(Math.round(px), Math.round(py), Z, Z);
      ctx.fillStyle = "#fff6de";
      ctx.fillRect(Math.round(px) + (st.flip ? 1 : 0), Math.round(py), 2, 1);
    }

    // true copper subtle coastal sea-mist verdigris glint
    if (st.patina > 0.02 && rowMin <= 2 && rowMax >= 1) {
      ctx.save();
      ctx.globalAlpha *= st.patina;
      drawPixel(9, 2, "#6ab39b");
      drawPixel(10, 2, "#6ab39b");
      drawPixel(10, 1, "#84ccb4");
      ctx.restore();
    }

    // snack drawer golden hay wisp at the corner of its mouth
    if (st.hay && rowMin <= 10 && rowMax >= 8) {
      const bob = Math.round(st.chew * 1.4);
      const hx = st.flip ? ox + (19 - 16) * Z - 2 : ox + 16 * Z;
      const hy = oy + 9 * Z + bob;
      ctx.fillStyle = "#efc766";
      ctx.fillRect(Math.round(hx), Math.round(hy), 3, 2);
      ctx.fillRect(Math.round(hx + (st.flip ? -3 : 3)), Math.round(hy + 2), 4, 2);
      ctx.fillStyle = "#c48d30";
      ctx.fillRect(Math.round(hx + (st.flip ? -6 : 6)), Math.round(hy + 3), 4, 1);
    }

    // subtle night-barn shadow on lower neck + faint warm lantern wash on top crown
    if (rowMax >= 10) {
      const ny = oy + 10 * Z;
      const grad = ctx.createLinearGradient(0, ny, 0, oy + 16 * Z);
      grad.addColorStop(0, "rgba(3,5,10,0)");
      grad.addColorStop(1, "rgba(3,5,10,0.42)");
      ctx.fillStyle = grad;
      ctx.fillRect(Math.round(ox), Math.round(ny), 20 * Z, 6 * Z);
    }

    ctx.restore();
  }

  function drawStall(id, t) {
    const canvas = stallCanvases[id];
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const now = atTrack(id, wall());
    const isOut = outId === id || now.away;
    const isHover = hoverId === id;

    // 1. deep dark stall interior (most of the picture stays dark)
    ctx.fillStyle = "#03050a";
    ctx.fillRect(0, 0, SW, SH);

    // faint vertical shadow planks on the far back wall, barely catching the bulb
    ctx.fillStyle = "#060810";
    for (let x = 22; x < SW - 22; x += 26) {
      ctx.fillRect(x, 12, 2, RAIL_Y - 12);
    }

    // 2. dim hanging stable bulb at top center + tight warm amber pool
    const bulbFlicker = still ? 1 : 0.96 + 0.04 * sin(t * 0.7 + id * 2.1);
    const glowGain = (isOut ? 1.15 : isHover ? 1.12 : 1) * bulbFlicker;
    const pool = ctx.createRadialGradient(SW / 2, 18, 2, SW / 2, 48, 76);
    pool.addColorStop(0, `rgba(255, 206, 124, ${(0.18 * glowGain).toFixed(3)})`);
    pool.addColorStop(0.45, `rgba(255, 184, 96, ${(0.065 * glowGain).toFixed(3)})`);
    pool.addColorStop(1, "rgba(255, 170, 80, 0)");
    ctx.fillStyle = pool;
    ctx.fillRect(8, 10, SW - 16, RAIL_Y - 10);

    // dark timber frame (left post, right post, top beam)
    ctx.fillStyle = "#0f0a06";
    ctx.fillRect(0, 0, SW, 11);
    ctx.fillRect(0, 0, 9, SH);
    ctx.fillRect(SW - 9, 0, 9, SH);
    ctx.fillStyle = "#1a120b";
    ctx.fillRect(8, 11, 1, SH - 11);
    ctx.fillRect(SW - 9, 11, 1, SH - 11);
    ctx.fillRect(8, 10, SW - 16, 1);

    // tiny bulb cord, socket, warm filament
    ctx.fillStyle = "#1c1712";
    ctx.fillRect(SW / 2 - 1, 10, 2, 4);
    ctx.fillStyle = "#5c4728";
    ctx.fillRect(SW / 2 - 3, 14, 6, 2);
    ctx.fillStyle = "#ffd992";
    ctx.fillRect(SW / 2 - 2, 16, 4, 3);

    if (isOut) {
      // horse is out for a walk: quiet empty stall with faint straw shadow & half-door swung ajar
      ctx.fillStyle = "rgba(182, 142, 74, 0.07)";
      ctx.fillRect(28, RAIL_Y - 10, 124, 10);
      ctx.fillStyle = "rgba(210, 164, 88, 0.09)";
      for (let k = 0; k < 7; k++) {
        ctx.fillRect(36 + k * 16, RAIL_Y - 7 + (k % 2) * 2, 9, 1);
      }

      // half-door slightly ajar (left hinged, right side open showing dark doorway gap)
      ctx.fillStyle = "#19110a";
      ctx.fillRect(9, RAIL_Y, 122, SH - RAIL_Y);
      ctx.fillStyle = "#110b06";
      for (let x = 32; x < 130; x += 24) ctx.fillRect(x, RAIL_Y + 4, 2, SH - RAIL_Y - 4);
      // door top rail
      ctx.fillStyle = "#2b1d12";
      ctx.fillRect(9, RAIL_Y, 122, 5);
      ctx.fillStyle = "rgba(255, 206, 134, 0.14)";
      ctx.fillRect(30, RAIL_Y, 82, 1);
      // vertical shadow gap on right showing open stall
      ctx.fillStyle = "#020308";
      ctx.fillRect(131, RAIL_Y, SW - 140, SH - RAIL_Y);
      ctx.fillStyle = "#261a10";
      ctx.fillRect(131, RAIL_Y, 2, SH - RAIL_Y);
      // iron hinge left
      ctx.fillStyle = "#2a2724";
      ctx.fillRect(9, RAIL_Y + 12, 16, 4);
      return;
    }

    // 3. horse leaning over the half-door
    const st = stallState(id, t, still, now.since);
    // center head cleanly above half-door; rows 10..15 tuck behind the door rail
    const baseX = st.flip ? 58 : 62;
    const ox = baseX + st.dx;
    const oy = 56 + st.dy;

    // neck/chest pass behind the wooden half-door
    ctx.save();
    ctx.beginPath();
    ctx.rect(9, 11, SW - 18, RAIL_Y - 11);
    ctx.clip();
    drawHorseHead(ctx, id, st, ox, oy, 10, 15);
    ctx.restore();

    // 4. wooden half-door (top rail + weathered planks + hinge + latch)
    ctx.fillStyle = "#1a110b";
    ctx.fillRect(9, RAIL_Y, SW - 18, SH - RAIL_Y);
    ctx.fillStyle = "#110b07";
    for (let x = 35; x < SW - 14; x += 27) {
      ctx.fillRect(x, RAIL_Y + 5, 2, SH - RAIL_Y - 5);
    }
    // top rail catching dim overhead amber light
    ctx.fillStyle = "#2c1e13";
    ctx.fillRect(9, RAIL_Y, SW - 18, 6);
    const railShine = ctx.createLinearGradient(30, RAIL_Y, SW - 30, RAIL_Y);
    railShine.addColorStop(0, "rgba(255,204,132,0)");
    railShine.addColorStop(0.5, `rgba(255,204,132,${(0.18 * glowGain).toFixed(3)})`);
    railShine.addColorStop(1, "rgba(255,204,132,0)");
    ctx.fillStyle = railShine;
    ctx.fillRect(24, RAIL_Y, SW - 48, 2);

    // left iron strap hinge
    ctx.fillStyle = "#262320";
    ctx.fillRect(9, RAIL_Y + 12, 16, 4);
    ctx.fillStyle = "#3c3730";
    ctx.fillRect(12, RAIL_Y + 13, 2, 2);
    ctx.fillRect(20, RAIL_Y + 13, 2, 2);

    // right iron/brass sliding latch (nudged by lost badge)
    const rattle = Math.round(st.latchNudge * 1.5);
    ctx.fillStyle = "#383024";
    ctx.fillRect(SW - 28, RAIL_Y + 11, 19, 6);
    ctx.fillStyle = st.latchNudge > 0.2 ? "#d6a44b" : "#7c6238";
    ctx.fillRect(SW - 25 + rattle, RAIL_Y + 13, 14, 2);
    ctx.fillRect(SW - 23 + rattle, RAIL_Y + 10, 3, 5);
    if (st.latchNudge > 0.25) {
      ctx.fillStyle = `rgba(255, 224, 152, ${(st.latchNudge * 0.65).toFixed(2)})`;
      ctx.fillRect(SW - 24 + rattle, RAIL_Y + 9, 5, 2);
    }

    // 5. head & muzzle pass in front of the top door rail (so chin/nose naturally leans over!)
    ctx.save();
    ctx.beginPath();
    ctx.rect(9, 11, SW - 18, SH - 11);
    ctx.clip();
    drawHorseHead(ctx, id, st, ox, oy, 0, 9);

    // gentle cool night-air breath mist curling out from the nostrils on exhale
    if (st.mist > 0.04 && st.fade > 0.4) {
      const dir = st.flip ? -1 : 1;
      const mx = st.flip ? ox + 2 : ox + 19 * Z;
      const my = oy + 8 * Z + 1;
      const drift = (1 - st.mist) * 10 * st.mistScale;
      ctx.fillStyle = `rgba(205, 220, 244, ${(st.mist * 0.22 * st.fade).toFixed(3)})`;
      ctx.fillRect(Math.round(mx + dir * (2 + drift * 0.7)), Math.round(my - drift * 0.45), Math.round(4 * st.mistScale), 2);
      ctx.fillRect(Math.round(mx + dir * (5 + drift)), Math.round(my - 2 - drift * 0.7), Math.round(5 * st.mistScale), 3);
      ctx.fillStyle = `rgba(205, 220, 244, ${(st.mist * 0.12 * st.fade).toFixed(3)})`;
      ctx.fillRect(Math.round(mx + dir * (8 + drift * 1.2)), Math.round(my - 4 - drift * 0.9), Math.round(4 * st.mistScale), 2);
    }
    ctx.restore();

    // 6. subtle dark vignette in bottom corners to keep most of the frame quiet and dark
    const vig = ctx.createRadialGradient(SW / 2, 60, 42, SW / 2, 66, 108);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(2,4,9,0.52)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, SW, SH);
  }

  // ---- night walk yard (760 x 300) ----------------------------------------------------------------------------------
  const YW = 760, YH = 300, GROUND_Y = 196, HOOF_Y = 256;
  const rng = sfc32(20, 26, 12, 24);
  const STARS = Array.from({ length: 42 }, () => [
    108 + rng() * (YW - 122),
    12 + rng() * 134,
    rng() < 0.22 ? 2 : 1,
    rng() * TAU,
    0.25 + rng() * 0.55
  ]);
  const PALMS = [
    [215, 62, -9],
    [288, 52, 7],
    [548, 68, -8],
    [602, 54, 11],
    [704, 60, -6]
  ];
  const GRAVEL = Array.from({ length: 76 }, () => [
    Math.round(rng() * YW),
    Math.round(GROUND_Y + 6 + rng() * (YH - GROUND_Y - 10)),
    2 + Math.floor(rng() * 4)
  ]);

  // 0 new, .5 full. counted from the new moon of january 6, 2000, which is close enough to draw one eleven dots across
  const moonPhase = (ms) => { const x = (ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588853; return x - Math.floor(x); };

  function drawPalm(ctx, x, y, h, lean) {
    const tx = x + lean, ty = y - h, k = h / 100;
    ctx.strokeStyle = "#050812";
    ctx.lineWidth = 4 * k + 1;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.15, y - h * 0.5, tx, ty);
    ctx.stroke();
    ctx.fillStyle = "#050812";
    for (const [a, r] of [[-168, 34], [-138, 36], [-100, 28], [-60, 28], [-28, 36], [-8, 32]]) {
      const q = (a / 360) * TAU;
      const dx = cos(q) * r * k, dy = sin(q) * r * k * 0.7;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + dx * 0.6, ty + dy - 5 * k, tx + dx, ty + dy + 12 * k);
      ctx.quadraticCurveTo(tx + dx * 0.5, ty + dy * 0.5 + 4 * k, tx, ty);
      ctx.fill();
    }
  }

  // compute unhurried walk choreography for elapsed walk seconds `wt`
  // full calm loop: 46s (16.5s stroll out -> 6.5s pause under lantern -> 18s stroll back -> 5s pause by barn door)
  function walkPose(wt, isStill) {
    if (isStill) {
      return { x: 432, dir: 1, kind: "stand", gait: 0, moving: false, pauseT: 2.0 };
    }
    const loop = wt % 46.0;
    if (loop < 16.5) {
      // unhurried walk out from barn doorway (left) to yard lantern pool (center-right)
      const u = loop / 16.5;
      const s = u < 0.08 ? 0.08 * ease(u / 0.08) : u > 0.88 ? 0.88 + 0.12 * ease((u - 0.88) / 0.12) : u;
      return { x: 138 + (432 - 138) * s, dir: 1, kind: "walk", gait: loop / 2.1, moving: true, pauseT: 0 };
    }
    if (loop < 23.0) {
      // calm pause under the warm yard lantern
      return { x: 432, dir: 1, kind: "stand", gait: 0, moving: false, pauseT: loop - 16.5 };
    }
    if (loop < 41.0) {
      // unhurried turn and stroll back toward the barn doorway
      const dt = loop - 23.0;
      const u = dt / 18.0;
      const s = u < 0.08 ? 0.08 * ease(u / 0.08) : u > 0.88 ? 0.88 + 0.12 * ease((u - 0.88) / 0.12) : u;
      return { x: 432 - (432 - 180) * s, dir: -1, kind: "walk", gait: dt / 2.15, moving: true, pauseT: 0 };
    }
    // quiet pause near the barn doorway before strolling out again
    return { x: 180, dir: -1, kind: "stand", gait: 0, moving: false, pauseT: loop - 41.0 };
  }

  function sizeWalkCanvas() {
    const k = Math.min(2, Math.max(1, Math.ceil((walkCanvas.clientWidth * (window.devicePixelRatio || 1)) / YW - 0.15)));
    if (walkCanvas.width !== YW * k) {
      walkCanvas.width = YW * k;
      walkCanvas.height = YH * k;
    }
    walkCtx.setTransform(k, 0, 0, k, 0, 0);
  }

  let lastStepIndex = -1;

  function drawYard(t) {
    if (outId === null || yardEl.hidden) return;
    sizeWalkCanvas();
    const c = walkCtx;
    const id = outId;
    const wt = Math.max(0, t - walkStart);
    const pose = walkPose(wt, still);

    // 1. deep dark night sky (leaving most of the picture dark)
    const sky = c.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, "#02040a");
    sky.addColorStop(0.65, "#050915");
    sky.addColorStop(1, "#080f20");
    c.fillStyle = sky;
    c.fillRect(0, 0, YW, GROUND_Y);

    // sparse quiet stars
    for (const [sx, sy, sz, ph, baseA] of STARS) {
      const tw = still ? 1 : 0.72 + 0.28 * sin(t * 0.55 + ph);
      c.fillStyle = `rgba(224, 218, 200, ${(baseA * tw).toFixed(3)})`;
      c.fillRect(Math.round(sx), Math.round(sy), sz, sz);
    }

    // tonight's moon, high in the dark right sky, as much of it as there really is
    const mx = 648, my = 52, R = 11, ph = moonPhase(wall()), k = cos(ph * TAU);
    c.fillStyle = `rgba(235, 224, 198, ${(0.02 + 0.045 * (1 - k) / 2).toFixed(3)})`;
    c.beginPath(); c.arc(mx, my, 22, 0, TAU); c.fill();
    c.fillStyle = "#0a0f1c";
    c.beginPath(); c.arc(mx, my, R, 0, TAU); c.fill();
    c.save();
    c.translate(mx, my);
    if (ph > 0.5) c.scale(-1, 1);
    c.fillStyle = "#e6dcc2";
    c.beginPath(); c.arc(0, 0, R, -Math.PI / 2, Math.PI / 2);
    c.ellipse(0, 0, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, k > 0);
    c.fill();
    c.restore();

    // distant dark El Segundo hills & palms
    c.fillStyle = "#060a16";
    c.beginPath();
    c.moveTo(0, GROUND_Y);
    for (let x = 0; x <= YW; x += 24) {
      const h = 13 + 7 * sin(x * 0.009 + 1.2) + 4 * sin(x * 0.021);
      c.lineTo(x, GROUND_Y - h);
    }
    c.lineTo(YW, GROUND_Y);
    c.closePath();
    c.fill();
    for (const [px, ph, lean] of PALMS) drawPalm(c, px, GROUND_Y + 2, ph, lean);

    // 2. dark night dirt & gravel yard
    const earth = c.createLinearGradient(0, GROUND_Y, 0, YH);
    earth.addColorStop(0, "#080a10");
    earth.addColorStop(0.55, "#06080e");
    earth.addColorStop(1, "#03050a");
    c.fillStyle = earth;
    c.fillRect(0, GROUND_Y, YW, YH - GROUND_Y);

    c.fillStyle = "rgba(255, 232, 192, 0.035)";
    for (const [gx, gy, gw] of GRAVEL) c.fillRect(gx, gy, gw, 1);

    // low weathered dark paddock fence across midground
    c.fillStyle = "#16110d";
    c.fillRect(98, GROUND_Y - 24, YW - 98, 4);
    c.fillRect(98, GROUND_Y - 11, YW - 98, 4);
    c.fillStyle = "rgba(205, 218, 240, 0.07)";
    c.fillRect(98, GROUND_Y - 24, YW - 98, 1);
    for (let x = 132; x < YW; x += 78) {
      c.fillStyle = "#120d0a";
      c.fillRect(x, GROUND_Y - 32, 5, 38);
    }

    // 3. dark timber barn silhouette & open doorway on the far left
    c.fillStyle = "#0b0807";
    c.fillRect(0, 68, 102, GROUND_Y + 42 - 68);
    // subtle vertical barn planks
    c.fillStyle = "#120d09";
    for (let x = 10; x < 98; x += 16) c.fillRect(x, 72, 1, GROUND_Y + 38 - 72);
    c.beginPath();
    c.moveTo(0, 68);
    c.lineTo(0, 32);
    c.lineTo(112, 72);
    c.lineTo(0, 72);
    c.closePath();
    c.fillStyle = "#0b0807";
    c.fill();
    // doorway frame & warm interior
    c.fillStyle = "#1d140c";
    c.fillRect(20, 122, 64, 114);
    c.fillStyle = "#150e08";
    c.fillRect(24, 126, 56, 110);
    // unclipped soft radial spill out of the barn doorway
    const doorGlow = c.createRadialGradient(54, 184, 6, 68, 224, 124);
    doorGlow.addColorStop(0, "rgba(255, 194, 108, 0.16)");
    doorGlow.addColorStop(0.5, "rgba(255, 180, 92, 0.05)");
    doorGlow.addColorStop(1, "rgba(255, 170, 80, 0)");
    c.fillStyle = doorGlow;
    c.beginPath(); c.arc(68, 224, 124, 0, TAU); c.fill();
    // tiny barn doorway bulb
    c.fillStyle = "#ffd68a";
    c.fillRect(50, 130, 4, 3);

    // 4. yard post lantern at x = 486 casting a quiet warm pool where the horse pauses
    const lx = 486, ly = 114;
    c.fillStyle = "#17120d";
    c.fillRect(lx, ly - 4, 6, 108);
    c.fillRect(lx - 18, ly, 18, 3);
    // small warm glass lantern
    c.fillStyle = "#523d21";
    c.fillRect(lx - 22, ly + 3, 10, 2);
    c.fillRect(lx - 22, ly + 15, 10, 2);
    c.fillStyle = "#ffd282";
    c.fillRect(lx - 20, ly + 5, 6, 10);

    const lampFlicker = still ? 1 : 0.97 + 0.03 * sin(t * 0.9);
    const halo = c.createRadialGradient(lx - 17, ly + 10, 3, lx - 17, ly + 10, 58);
    halo.addColorStop(0, `rgba(255, 206, 124, ${(0.22 * lampFlicker).toFixed(3)})`);
    halo.addColorStop(1, "rgba(255, 190, 100, 0)");
    c.fillStyle = halo;
    c.beginPath(); c.arc(lx - 17, ly + 10, 58, 0, TAU); c.fill();

    // warm ground pool under the yard lantern
    const groundPool = c.createRadialGradient(lx - 20, HOOF_Y - 2, 12, lx - 20, HOOF_Y - 2, 132);
    groundPool.addColorStop(0, `rgba(255, 194, 108, ${(0.15 * lampFlicker).toFixed(3)})`);
    groundPool.addColorStop(0.55, `rgba(255, 180, 96, ${(0.055 * lampFlicker).toFixed(3)})`);
    groundPool.addColorStop(1, "rgba(255, 170, 80, 0)");
    c.save();
    c.scale(1, 0.42);
    c.fillStyle = groundPool;
    c.beginPath(); c.arc(lx - 20, (HOOF_Y - 2) / 0.42, 132, 0, TAU); c.fill();
    c.restore();

    // 5. horse & its whole 32x32 Noun walking unhurriedly together
    const z = 2;
    const frames = MAPS[pose.kind].length;
    const frame = pose.moving ? Math.floor((((pose.gait % 1) + 1) % 1) * frames) : 0;
    const sp = bodySprite(id, pose.kind, frame);

    // sync quiet dirt hoofbeats when audio is on and horse is walking
    if (pose.moving && audio && audio.c.state === "running") {
      const stepIdx = Math.floor(pose.gait * 2);
      if (stepIdx !== lastStepIndex) {
        lastStepIndex = stepIdx;
        playHoof(stepIdx % 2);
      }
    } else if (!pose.moving) {
      lastStepIndex = -1;
    }

    // horse anchor: nose at pose.x, hooves at HOOF_Y
    const nosePx = 52;
    const horseCenterX = pose.x - pose.dir * 27 * z;
    const nounW = 32 * z, nounH = 32 * z;
    // Noun walks calmly ahead on the walking side, 100% whole and uncropped
    const nounX = Math.round(pose.dir === 1 ? pose.x + 28 : pose.x - 28 - nounW);
    const nounBob = pose.moving ? Math.round(Math.abs(sin(pose.gait * TAU)) * -2) : 0;
    const nounY = HOOF_Y - nounH + nounBob;

    // soft ground shadows
    c.fillStyle = "rgba(0, 0, 0, 0.45)";
    c.beginPath(); c.ellipse(horseCenterX, HOOF_Y - 1, 24 * z, 5, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(nounX + nounW / 2, HOOF_Y - 1, 18, 4, 0, 0, TAU); c.fill();

    // slack sagging lead rope connecting horse jaw to the Noun's side
    const halterX = pose.x - pose.dir * 9;
    const halterY = HOOF_Y - 46;
    const handX = pose.dir === 1 ? nounX + 10 : nounX + nounW - 10;
    const handY = HOOF_Y - 22 + nounBob;
    const sag = 15 + (pose.moving ? sin(pose.gait * TAU * 2) * 1.8 : 0);
    c.strokeStyle = "#7c674c";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(halterX, halterY);
    c.quadraticCurveTo((halterX + handX) / 2, Math.max(halterY, handY) + sag, handX, handY);
    c.stroke();

    // draw the horse pixel-for-pixel (mirrored cleanly when walking back left)
    c.save();
    c.imageSmoothingEnabled = false;
    const breathShift = !pose.moving && !still ? Math.round((0.5 - 0.5 * cos((t / BREATH_T[id]) * TAU)) * -1.4) : 0;
    if (pose.dir === 1) {
      const L = Math.round((pose.x - nosePx * z) / z) * z;
      const T = HOOF_Y - 34 * z + breathShift;
      c.drawImage(sp.c, L - z, T - z, 58 * z, 36 * z);
    } else {
      c.translate(Math.round(pose.x), 0);
      c.scale(-1, 1);
      const L = Math.round(-nosePx * z);
      const T = HOOF_Y - 34 * z + breathShift;
      c.drawImage(sp.c, L - z, T - z, 58 * z, 36 * z);
    }
    c.restore();

    // draw the whole 32x32 Noun from ../track/nouns.png (never cropped, never flipped)
    if (sheetReady && sheet.naturalWidth) {
      c.imageSmoothingEnabled = false;
      c.drawImage(sheet, (id % 16) * 32, Math.floor(id / 16) * 32, 32, 32, nounX, nounY, nounW, nounH);
    }

    // quiet cool-air breath mist when breathing in the night air
    if (!still) {
      const bCycle = (t + BREATH_P[id]) / BREATH_T[id];
      const bPhase = bCycle - Math.floor(bCycle);
      if (bPhase > 0.7) {
        const m = sin(((bPhase - 0.7) / 0.3) * Math.PI);
        const bx = pose.x + pose.dir * 3;
        const by = HOOF_Y - 50;
        const d = (1 - m) * 14;
        c.fillStyle = `rgba(206, 222, 245, ${(m * 0.24).toFixed(3)})`;
        c.fillRect(Math.round(bx + pose.dir * d * 0.7), Math.round(by - d * 0.4), 6, 3);
        c.fillRect(Math.round(bx + pose.dir * (4 + d)), Math.round(by - 3 - d * 0.7), 7, 3);
      }
    }

    // subtle night shade on the far dark right & edges so the whole canvas feels quiet and dark
    const edgeDark = c.createLinearGradient(0, 0, YW, 0);
    edgeDark.addColorStop(0, "rgba(2,4,9,0.22)");
    edgeDark.addColorStop(0.18, "rgba(2,4,9,0)");
    edgeDark.addColorStop(0.76, "rgba(2,4,9,0)");
    edgeDark.addColorStop(1, "rgba(2,4,9,0.48)");
    c.fillStyle = edgeDark;
    c.fillRect(0, 0, YW, YH);
  }

  // ---- optional sound (strictly off until asked) --------------------------------------------------------------------
  let audio = null;

  function startSound() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = new AC();
    if (c.state === "suspended") c.resume();
    const out = c.createGain();
    out.gain.value = 0.65;
    out.connect(c.destination);

    // 2s smooth brown-ish night air noise buffer (deterministic)
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = buf.getChannelData(0);
    const r = sfc32(9, 8, 7, 6);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = last * 0.94 + (r() * 2 - 1) * 0.14;
      data[i] = last;
    }

    // ultra-soft night barn air hush
    const hushSrc = c.createBufferSource();
    hushSrc.buffer = buf;
    hushSrc.loop = true;
    const hushLP = c.createBiquadFilter();
    hushLP.type = "lowpass";
    hushLP.frequency.value = 260;
    const hushGain = c.createGain();
    hushGain.gain.value = 0.045;
    hushSrc.connect(hushLP).connect(hushGain).connect(out);
    hushSrc.start();

    audio = { c, out, buf, timer: null, tick: 0 };

    // occasional distant cricket + soft barn exhale sigh
    audio.timer = setInterval(() => {
      if (!audio || audio.c.state !== "running" || document.hidden) return;
      audio.tick++;
      const t = audio.c.currentTime;
      if (audio.tick % 5 === 1) playCricket(t + 0.05);
      if (!still && audio.tick % 7 === 3) playBreathExhale(t + 0.08);
    }, 1400);
  }

  function stopSound() {
    if (!audio) return;
    clearInterval(audio.timer);
    audio.c.close();
    audio = null;
  }

  function playCricket(t) {
    if (!audio) return;
    const { c, out } = audio;
    for (let k = 0; k < 3; k++) {
      const o = c.createOscillator(), g = c.createGain();
      const at = t + k * 0.062;
      o.type = "sine";
      o.frequency.value = 4180 + k * 25;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.0085, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0002, at + 0.046);
      o.connect(g).connect(out);
      o.start(at);
      o.stop(at + 0.052);
    }
  }

  function playBreathExhale(t) {
    if (!audio) return;
    const { c, out, buf } = audio;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf;
    f.type = "bandpass";
    f.frequency.value = 420;
    f.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.022, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    s.connect(f).connect(g).connect(out);
    s.start(t, (t * 0.7) % 0.8, 1.2);
  }

  function playLatch(open) {
    if (!audio || audio.c.state !== "running") return;
    const { c, out, buf } = audio;
    const t = c.currentTime + 0.01;
    // soft iron click + hollow wooden door thump
    const o = c.createOscillator(), g = c.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(open ? 210 : 155, t);
    o.frequency.exponentialRampToValueAtTime(open ? 95 : 72, t + 0.08);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0002, t + 0.095);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.1);

    const s = c.createBufferSource(), f = c.createBiquadFilter(), ng = c.createGain();
    s.buffer = buf;
    f.type = "bandpass";
    f.frequency.value = open ? 1150 : 880;
    f.Q.value = 2.4;
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.045, t + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0002, t + 0.05);
    s.connect(f).connect(ng).connect(out);
    s.start(t, 0.2, 0.06);
  }

  function playHoof(alt) {
    if (!audio || audio.c.state !== "running") return;
    const { c, out, buf } = audio;
    const t = c.currentTime + 0.01;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf;
    f.type = "lowpass";
    f.frequency.value = alt ? 290 : 240;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.055, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0002, t + 0.11);
    s.connect(f).connect(g).connect(out);
    s.start(t, (t * 3.1) % 1.4, 0.13);
  }

  // ---- interactions -------------------------------------------------------------------------------------------------
  function updateYardText(id) {
    const h = HORSES[id];
    $("yard-name").textContent = h.name;
    const fromEl = $("yard-from");
    if (h.from) {
      fromEl.textContent = h.from;
      fromEl.hidden = false;
    } else {
      fromEl.textContent = "";
      fromEl.hidden = true;
    }
    $("yard-line").textContent = h.line;
    $("yard-habit").textContent = HABITS[id];
    walkCanvas.setAttribute(
      "aria-label",
      `${h.name}${h.from ? `, from ${h.from}` : ""}, ${still ? "standing quietly" : "walking slowly"} in the dark yard at night with its Noun beside it.`
    );
  }

  let said = 0;              // until when the line up top is about one horse
  function walkOut(id) {
    if (outId === id) {
      returnToStall(true);
      return;
    }
    if (atTrack(id, wall()).away) {
      const line = `${HORSES[id].name} is at the track. ${backIn(HOME - race(wall()).s)}`;
      said = wall() + 5000; newsEl.textContent = line; newsEl.hidden = false; announce(line);
      return;
    }
    outId = id;
    walkStart = nowSec();
    lastStepIndex = -1;

    stallNodes.forEach((li, i) => {
      li.classList.toggle("is-out", i === id);
      stallButtons[i].setAttribute("aria-pressed", String(i === id));
    });

    updateYardText(id);
    yardEl.hidden = false;
    playLatch(true);
    announce(`${HORSES[id].name} stepped out into the night yard.`);
    paintAll(nowSec());

    // bring the walk yard cleanly into view if scrolled down on mobile
    const rect = yardEl.getBoundingClientRect();
    if (rect.top < 8 || rect.top > window.innerHeight * 0.55) {
      yardEl.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" });
    }
  }

  function returnToStall(keepFocus) {
    if (outId === null) return;
    const prev = outId;
    outId = null;
    lastStepIndex = -1;
    yardEl.hidden = true;

    stallNodes.forEach((li, i) => {
      li.classList.remove("is-out");
      stallButtons[i].setAttribute("aria-pressed", "false");
    });

    playLatch(false);
    announce(`${HORSES[prev].name} is back in its stall.`);
    paintAll(nowSec());
    if (keepFocus && stallButtons[prev]) stallButtons[prev].focus();
  }

  stallButtons.forEach((btn) => {
    const id = Number(btn.dataset.horse);
    btn.addEventListener("click", () => walkOut(id));
    btn.addEventListener("pointerenter", () => { hoverId = id; hoverAt = nowSec(); });
    btn.addEventListener("pointerleave", () => { if (hoverId === id) hoverId = null; });
    btn.addEventListener("focus", () => { hoverId = id; hoverAt = nowSec(); });
    btn.addEventListener("blur", () => { if (hoverId === id) hoverId = null; });
  });

  backBtn.addEventListener("click", () => returnToStall(true));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && outId !== null) returnToStall(true);
  });

  soundBtn.addEventListener("click", () => {
    if (audio) stopSound(); else startSound();
    const on = !!audio;
    soundBtn.textContent = on ? "Sound’s on" : "Sound’s off";
    soundBtn.setAttribute("aria-pressed", String(on));
    announce(on ? "Stable sound is on." : "Stable sound is off.");
  });

  function setStill(on) {
    still = !!on;
    stillBtn.setAttribute("aria-pressed", String(still));
    stillBtn.textContent = still ? "Holding still" : "Hold still";
    if (outId !== null) updateYardText(outId);
    paintAll(nowSec());
    if (!still) scheduleFrame();
  }

  stillBtn.addEventListener("click", () => {
    setStill(!still);
    announce(still ? "Holding still." : "Horses moving again.");
  });

  if (calm && calm.addEventListener) {
    calm.addEventListener("change", () => setStill(calm.matches));
  }

  document.addEventListener("visibilitychange", () => {
    if (audio) {
      if (document.hidden) audio.c.suspend();
      else audio.c.resume();
    }
    if (!document.hidden && !still) scheduleFrame();
  });

  // ---- animation loop (gentle, pauses completely when still or hidden) ----------------------------------------------
  let rafId = 0;
  let lastPaint = 0;

  // the line about the eight, and what each door says to somebody who can't see it
  let newsWas = "";
  function tell(ms) {
    if (ms < said) return;
    const x = news(ms), key = x ? x.text + (x.there ? "the track" : "") + (x.rest || "") : "";
    if (key !== newsWas || said) {
      newsWas = key; said = 0;
      newsEl.textContent = x ? x.text : ""; newsEl.hidden = !x;
      if (x && x.there) { const a = document.createElement("a"); a.href = "/track/"; a.textContent = "at the track"; newsEl.append(a, x.rest); }
    }
    stallButtons.forEach((b, i) => {
      const h = HORSES[i], label = `${h.name}${h.from ? `, from ${h.from}` : ""}. ${atTrack(i, ms).away ? "At the track, back soon." : outId === i ? "Out for a walk. Tap to bring it in." : "Tap to walk out."}`;
      if (b.getAttribute("aria-label") !== label) b.setAttribute("aria-label", label);
    });
  }

  function paintAll(t) {
    tell(wall());
    for (let i = 0; i < 12; i++) drawStall(i, t);
    if (outId !== null && !yardEl.hidden) drawYard(t);
  }

  function frame(ts) {
    rafId = 0;
    if (still || document.hidden) return;
    // quiet ~24 fps cap: smooth breathing and unhurried walk without burning battery on phones
    if (ts - lastPaint >= 38) {
      lastPaint = ts;
      paintAll((ts - t0) / 1000);
    }
    scheduleFrame();
  }

  function scheduleFrame() {
    if (!rafId && !still && !document.hidden) {
      rafId = requestAnimationFrame(frame);
    }
  }

  // initial render
  setStill(still);
})();
