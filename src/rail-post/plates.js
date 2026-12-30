function tools(c) {
  const rect = (x, y, w, h, f) => {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  };
  const line = (x, y, x2, y2, w, f) => {
    c.strokeStyle = f;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
  };
  const paint = (path, f, s, w = 1) => {
    if (f) {
      c.fillStyle = f;
      c.fill(path);
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      c.stroke(path);
    }
  };
  const path = (d, ...style) => paint(new Path2D(d), ...style);
  const circle = (x, y, r, ...style) => {
    const q = new Path2D();
    q.arc(x, y, r, 0, 2 * pi);
    paint(q, ...style);
  };
  const box = (x, y, b, h, r, ...style) => {
    const q = new Path2D();
    q.roundRect(x, y, b, h, r);
    paint(q, ...style);
  };
  const text = (str, x, y, size, f, max = 1000, align = "left", face = "Oswald", spacing = 0) => {
    c.save();
    c.font = "600 " + size + "px " + face;
    c.textAlign = align;
    c.textBaseline = "alphabetic";
    c.fillStyle = f;
    if ("letterSpacing" in c) c.letterSpacing = spacing + "px";
    c.fillText(str, x, y, max);
    c.restore();
  };
  const mono = (str, x, y, size, f, max, align = "left", space = 0) =>
    text(str, x, y, size, f, max, align, '"Courier New",monospace', space);
  const star = (x, y, r, f, n = 4, thin = 0.27) => {
    const q = new Path2D();
    for (let j = 0; j < n * 2; j++) {
      const a = (j * pi) / n - pi / 2,
        z = r * (j % 2 ? thin : 1);
      q.lineTo(x + z * Math.cos(a), y + z * Math.sin(a));
    }
    q.closePath();
    paint(q, f);
  };
  const hatch = (x, y, w, h, f, g = 8, l = 2) => {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    for (let t = -h; t < w; t += g) line(x + t, y + h, x + t + h, y, l, f);
    c.restore();
  };
  const local = (x, y, zoom, draw, tilt = 0) => {
    c.save();
    c.translate(x, y);
    c.scale(zoom, zoom);
    c.rotate(tilt);
    draw();
    c.restore();
  };
  return { rect, line, paint, path, circle, box, text, mono, star, hatch, local };
}
// The old portrait dies are single compound paths. Fill enclosed counters with
// the paper stock so the hills show between arms, never through a shirt.
const portraitCache = new Map();
function portrait(frog, ink, paper) {
  const id = frog[0] + ink;
  if (portraitCache.has(id)) return portraitCache.get(id);
  const w = 820,
    m = canvas(w, w),
    ctx = m.getContext("2d", { willReadFrequently: true });
  const die = new Path2D(frog[2]);
  ctx.translate(10, 10);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.stroke(die);
  ctx.fillStyle = ink;
  ctx.fill(die, "evenodd");
  const pix = ctx.getImageData(0, 0, w, w),
    alpha = pix.data,
    seen = new Uint8Array(w * w),
    queue = new Int32Array(w * w);
  let end = 1;
  seen[0] = 1;
  function push(k) {
    if (!seen[k] && alpha[k * 4 + 3] < 100) {
      seen[k] = 1;
      queue[end++] = k;
    }
  }
  for (let t = 0; t < end; t++) {
    let k = queue[t];
    if (k % w) push(k - 1);
    if (k % w !== w - 1) push(k + 1);
    if (k >= w) push(k - w);
    if (k < w * (w - 1)) push(k + w);
  }
  for (let k = 0; k < seen.length; k++) alpha[k * 4 + 3] = seen[k] ? 0 : 255;
  ctx.putImageData(pix, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = paper;
  ctx.fillRect(-10, -10, w, w);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = ink;
  ctx.fill(die, "evenodd");
  if (portraitCache.size >= 7) portraitCache.delete(portraitCache.keys().next().value);
  portraitCache.set(id, m);
  return m;
}
function noggles(c, x, y, k, ink, hole) {
  const { rect } = tools(c);
  for (let z of [0, 8]) {
    rect(x + z * k, y, k * 7, k * 6, ink);
    rect(x + (z + 1) * k, y + k, 5 * k, 4 * k, hole);
    rect(x + (z + 3) * k, y + k, 2 * k, k * 4, ink);
  }
  rect(x - 2 * k, y + 2 * k, k * 3, k, ink);
  rect(x - 2 * k, y + 2 * k, k, k * 3, ink);
  rect(x + 7 * k, y + 2 * k, k, k, ink);
}
// Three Dream Street landmarks re-drawn as a set of travel poster blocks.
function drawShop(c, n, p) {
  const {
    rect: r,
    line: l,
    path: d,
    circle: o,
    box: b,
    text: t,
    mono: m,
    star,
    hatch: h,
    local,
  } = tools(c);
  const { ink: i, red: a, paper: w, light: g, mid: u } = p;
  function panel(x, y, W, H, f = w, k = 5) {
    r(x, y, W, H, i);
    r(x + k, y + k, W - k * 2, H - k * 2, f);
  }
  function cat(x, y, s = 1) {
    local(x, y, s, () => {
      d("M-18 20 Q-19 -4 -13 -7 L-15 -24 -3 -16 Q3 -18 7 -15 L17 -23 15 -6 Q22 5 17 20Z", w, i, 3);
      for (let x of [-7, 7]) {
        o(x, -3, 2.4, i);
        l(x * 1.6, 3, x * 3, 1, 1.7, i);
        l(x * 1.6, 6, x * 3, 8, 1.7, i);
      }
      d("M-4 3Q-2 6 0 2 Q2 6 4 3M0 2V0M-2 0H2", null, i, 1.8);
    });
  }
  const bulbs = (x, y, N, D, color = g) => {
    for (let k = 0; k < N; k++) o(x + k * D, y, 2.6, color);
  };
  if (n === 47) {
    // Station portal, bento kiosk, platform clock, pigeon and ticket machine.
    panel(13, 182, 474, 264, w, 8);
    h(22, 206, 454, 45, u, 7, 3);
    r(22, 242, 454, 7, i);
    panel(0, 192, 500, 41, i);
    r(0, 222, 500, 5, g);
    panel(0, 190, 500, 24, w, 4);
    r(3, 195, 494, 10, a);
    d("M9 233L22 249H481L494 233Z", i);
    for (const x of [18, 165, 320, 462]) {
      panel(x, 241, 18, 204);
      r(x + 4, 245, 4, 193, u);
      r(x - 4, 431, 26, 14, i);
    }
    panel(125, 143, 250, 74, w, 6);
    r(135, 153, 230, 54, i);
    t("TOKYO METRO", 250, 195, 43, w, 205, "center", "Oswald", 2);
    for (let x of [40, 415]) {
      panel(x, 216, 44, 48, g);
      l(x + 9, 229, x + 34, 229, 4, i);
      l(x + 9, 238, x + 34, 238, 4, i);
      l(x + 9, 247, x + 34, 247, 4, i);
    }
    panel(183, 244, 139, 191);
    panel(187, 247, 131, 35, i);
    t("HIBIYA", 252, 274, 25, w, 118, "center", "Oswald", 4);
    panel(194, 290, 116, 148, u);
    h(200, 298, 103, 128, i, 7, 2);
    r(211, 302, 85, 22, i);
    m("B  1", 253, 319, 20, g, 76, "center");
    for (let x of [206, 236, 274]) {
      panel(x, 373, 25, 65);
      r(x + 7, 380, 11, 8, a);
      r(x + 6, 397, 4, 34, u);
    }
    for (let k = 0; k < 2; k++) {
      let y = 340 + k * 14;
      r(205, y, 96, 5, i);
    }
    for (let j = 0; j < 4; j++) {
      r(178 - j * 5, 431 + j * 6, 149 + j * 10, 6, i);
      r(181 - j * 5, 432 + j * 6, 143 + j * 10, 2, w);
    }
    panel(35, 276, 76, 110, u);
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 3; k++) {
        panel(42 + j * 16, 285 + 25 * k, 15, 25, k === 1 ? g : w, 2);
        r(46 + j * 16, 293 + k * 25, 7, 5, a);
      }
    panel(39, 386, 69, 43, g);
    r(48, 395, 51, 9, i);
    panel(115, 273, 46, 157, i);
    for (let j = 0; j < 5; j++) panel(119, 278 + 29 * j, 39, 29, [w, u, g][j % 3], 3);
    o(399, 226, 30, w, i, 5);
    for (let j = 0; j < 12; j++) {
      let z = (j * pi) / 6;
      o(399 + 21 * Math.sin(z), 226 - 21 * Math.cos(z), 1.8, i);
    }
    d("M405 209L399 226L398 240", null, i, 4);
    o(399, 226, 3, a);
    r(338, 273, 120, 105, i);
    h(345, 286, 107, 78, u, 8, 3);
    for (let k = 0; k < 4; k++) {
      r(349, 300 + k * 17, 30, 8, k % 2 ? g : w);
      r(429, 298 + k * 17, 19, 6, w);
    }
    panel(338, 252, 123, 37, g);
    t("BENTO", 400, 280, 26, i, 110, "center", "Oswald", 3);
    cat(403, 346, 1.3);
    panel(331, 368, 133, 21, a);
    panel(336, 389, 124, 53, u);
    for (let x = 348; x < 455; x += 12) r(x, 393, 4, 42, i);
    panel(363, 382, 66, 35, w);
    t("450", 395, 410, 25, i, 60, "center");
    d(
      "M63 192Q43 166 76 162 Q86 138 98 158L110 161L98 165Q96 185 75 183L74 193M59 178L34 172L53 187",
      i,
    );
    o(90, 157, 2, w);
    d("M60 171Q74 184 85 167Q73 175 60 171", w);
  } else if (n === 38) {
    panel(43, 155, 414, 289);
    r(47, 192, 405, 72, a);
    r(47, 305, 405, 134, u);
    for (let x of [38, 357]) {
      panel(x, 126, 105, 96, g);
      for (let j = 0; j < 5; j++) r(x + 12 + j * 18, 141, 10, 45, i);
      panel(x - 8, 115, 121, 18);
      panel(x - 4, 190, 115, 13);
      for (let y = 304; y < 440; y += 11) r(x + 12, y, 85, 4, i);
    }
    for (let x of [125, 346]) {
      panel(x, 30, 28, 206, g);
      r(x + 11, 37, 5, 190, a);
    }
    d("M150 230V26Q250 -14 350 26V230Z", i, i, 5);
    d("M158 227V34Q250 0 342 34V227Z", a, w, 4);
    d("M169 221V41Q250 13 331 41V221Z", i, g, 3);
    d("M182 214V49Q250 23 318 49V214Z", a);
    star(250, 63, 22, g, 6);
    t("CINE", 250, 132, 63, w, 120, "center", "Oswald", 2);
    t("MA", 250, 196, 66, w, 106, "center", "Oswald", 5);
    panel(101, 275, 298, 169, w);
    panel(193, 291, 114, 150, i);
    for (let x of [200, 253]) {
      panel(x, 298, 46, 136, a, 3);
      o(x + 23, 338, 13, g, i, 4);
      r(x + 20, 374, 4, 24, w);
    }
    panel(115, 296, 74, 132, g);
    r(123, 307, 58, 86, i);
    o(150, 346, 23, a);
    star(151, 346, 21, w, 5);
    t("TONIGHT", 152, 418, 19, i, 61, "center");
    panel(310, 298, 83, 137, u);
    panel(308, 306, 90, 39, g);
    t("POP CORN", 353, 333, 22, i, 76, "center");
    cat(354, 367, 0.8);
    panel(310, 380, 85, 25, a);
    d("M4 210H496L460 305H40Z", i, i, 6);
    panel(24, 217, 452, 68, w);
    for (let y of [228, 274]) l(31, y, 469, y, 3, a);
    for (let x of [46, 453]) star(x, 251, 15, a, 5);
    t("THE LAST LOCAL", 250, 267, 41, i, 337, "center", "Oswald", 3);
    bulbs(48, 294, 31, 13.5);
    bulbs(27, 209, 34, 13.5);
  } else {
    panel(70, 160, 360, 282);
    h(80, 247, 340, 188, i);
    panel(120, 286, 260, 161, i);
    for (let x of [120, 204, 288]) {
      panel(x, 303, 81, 135, a);
      panel(x + 7, 311, 67, 32, g);
      panel(x + 11, 345, 58, 51, i);
      star(x + 40, 368, 16, u, 6);
      panel(x + 3, 391, 75, 25, w);
      o(x + 21, 398, 5, a);
      r(x + 53, 400, 14, 7, i);
    }
    for (let x of [69, 383])
      for (let j = 0; j < 7; j++) panel(x, 291 + j * 22, 48, 23, j % 2 ? g : u, 4);
    d("M39 231V57H165C175 -11 325 -11 335 57H461V231Z", i, w, 5);
    d("M50 124V68H173C186 1 313 1 327 68H450V125Z", a, g, 5);
    noggles(c, 212, 49, 5, i, g);
    panel(54, 94, 392, 152, u);
    panel(62, 103, 376, 133, i);
    t("GAME", 248, 165, 64, w, 235, "center", "Oswald", 3);
    t("OVER", 248, 223, 64, g, 235, "center", "Oswald", 3);
    for (let x of [105, 399]) {
      star(x, 147, 16, w);
      star(x - 15, 183, 8, g);
    }
    panel(36, 236, 429, 49, i);
    r(41, 241, 420, 8, w);
    r(41, 271, 420, 8, a);
    bulbs(60, 260, 29, 13.5);
    r(77, 201, 13, 50, i);
    o(84, 197, 25, a, w, 4);
    o(76, 190, 6, w);
    cat(399, 215);
  }
  r(3, 440, 494, 10, i);
}

// Three facade cuts after Turf #4016, #1199 and #2485. Plate size 500 x 450.
function drawTurf(c, id, p) {
  const { ink: I, paper: P, red: R, mid: M, light: Y } = p;
  c.save();
  c.lineJoin = "round";
  c.lineCap = "butt";
  function box(x, y, w, h, fill, b = 0) {
    if (fill) {
      c.fillStyle = fill;
      c.fillRect(x, y, w, h);
    }
    if (b) {
      c.strokeStyle = I;
      c.lineWidth = b;
      c.strokeRect(x, y, w, h);
    }
  }
  function cut(d, fill, b = 0, s = I) {
    const a = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(a);
    }
    if (b) {
      c.strokeStyle = s;
      c.lineWidth = b;
      c.stroke(a);
    }
  }
  function line(x, y, u, v, w = 3, col = I) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  function disk(x, y, r, col, b = 0) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
    if (b) {
      c.strokeStyle = I;
      c.lineWidth = b;
      c.stroke();
    }
  }
  function local(x, y, fn, k = 1) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    fn();
    c.restore();
  }
  function type(s, x, y, width, height, col) {
    c.save();
    c.font = "600 50px Oswald, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.translate(x, y);
    c.scale(width / c.measureText(s).width, height / 36);
    c.fillStyle = col;
    c.fillText(s, 0, 0);
    c.restore();
  }
  function incise(x, y, w, h, col = I, space = 7) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    for (let a = x - h; a < x + w; a += space) line(a, y, a + h, y + h, 2, col);
    c.restore();
  }
  function roof(y) {
    box(136, y - 14, 32, 14, P, 4);
    box(136, y - 13, 8, 13, M);
    box(175, y - 28, 11, 28, P, 4);
    cut("M168 " + (y - 27) + "q13-23 25 0v4h-25z", M, 4);
    box(42, y + 18, 416, 428 - y, P, 6);
    box(42, y + 18, 18, 422 - y, I);
    box(437, y + 18, 21, 425 - y, I);
    box(23, y, 454, 11, R, 5);
    box(30, y + 10, 440, 12, I);
    for (let x = 37; x < 466; x += 22) box(x, y + 12, 10, 5, Y);
    box(34, y + 21, 432, 7, P, 4);
  }
  function slab(y) {
    box(34, y, 432, 8, P, 4);
    box(42, y + 10, 416, 7, I);
  }
  function poster(x, y, w, h) {
    c.save();
    c.translate(x, y);
    c.scale(w / 192, h / 78);
    box(0, 0, 192, 78, M, 5);
    cut(
      "M0 0H192V13L177 18L168 34L175 43L165 56L179 66L164 78H25L30 64L19 60L30 48L14 36L20 28L0 17Z",
      Y,
    );
    cut("M51 78Q54 35 98 35Q142 35 144 78Z", P);
    cut("M84 77V60Q67 60 76 48Q85 40 107 47L115 55L106 68L99 61V77Z", I);
    for (let i of [65, 129]) disk(i, 47, 3, I);
    type("NOT A CULT", 96, 27, 134, 18, I);
    cut("M0 0H192V78H0Z", null, 5);
    c.restore();
  }
  function flower(x, y, r, phase) {
    local(
      x,
      y,
      () => {
        c.rotate(phase);
        for (let i = 0; i < 10; i++) {
          c.rotate(Math.PI / 5);
          cut("M-4-10Q-14-27 0-31Q14-27 4-10Z", [P, M, P, R, P][i % 5], 2.4);
        }
        c.rotate(-phase);
        disk(0, 0, 17.5, Y, 2.8);
        for (let a of [-6, 6]) box(a - 1.8, -9, 3.6, 8, I);
        cut("M-11 3H11Q0 21-11 3Z", R, 2.3);
      },
      r / 31,
    );
  }
  function lights(x, y, n) {
    for (let j = 0; j < n; j++) disk(x + j * 11, y, 3.1, Y);
  }
  if (id === 4016) {
    // Twin flower billboard and wrought-iron gallery.
    roof(81);
    for (const x of [232, 409]) box(x, 68, 8, 13, I);
    box(221, 3, 204, 66, I, 4);
    c.save();
    c.beginPath();
    c.rect(224, 6, 198, 60);
    c.clip();
    for (let n = 0; n < 6; n++) flower(227 + n * 40, n % 2 ? 61 : 9, 28, 0.16 * n);
    flower(280, 31, 43, 0.2);
    flower(366, 44, 40, -0.15);
    c.restore();
    box(42, 111, 416, 98, R, 5);
    incise(44, 115, 410, 13, I, 8);
    for (let x of [78, 373]) {
      box(x - 5, 133, 50, 67, I);
      box(x, 130, 47, 63, M, 5);
      box(x + 3, 134, 11, 56, P);
      box(x, 157, 47, 5, I);
      box(x - 6, 193, 58, 7, P, 3);
    }
    poster(151, 125, 198, 80);
    box(64, 175, 372, 4, I);
    for (let i = 66; i < 438; i += 17) box(i, 175, 3.5, 33, I);
    slab(206);
    // The middle floor is three pointed lights between four barley-twist piers.
    for (let x of [120, 250, 380])
      local(x, 0, () => {
        cut("M-35 314V252Q-35 239 0 230Q35 239 35 252V314Z", M, 6);
        cut("M-28 294V253L-10 243V251L-18 255V294Z", P);
        box(-2, 231, 5, 44, I);
        box(-34, 270, 68, 5, I);
        box(-39, 309, 78, 7, Y, 4);
        if (x === 380) {
          box(-25, 275, 50, 34, Y, 4);
          incise(-19, 280, 38, 15, I, 5);
          box(-19, 299, 18, 4, I);
        } else incise(-31, 289, 63, 19, I, 9);
      });
    for (let x of [56, 185, 315, 444])
      local(x, 0, () => {
        box(-11, 228, 22, 88, I);
        for (let j = 0; j < 3; j++)
          local(0, 237 + j * 22, () => {
            cut("M-12 0L13 8L9 24L-15 16Z", Y, 3);
            line(-9, 6, 8, 12, 4, P);
          });
        for (const y of [223, 308]) box(-17, y, 34, 10, Y, 4);
      });
    slab(321);
    box(43, 338, 415, 106, I);
    lights(58, 347, 13);
    box(54, 357, 57, 84, M, 3);
    box(62, 368, 41, 26, Y, 4);
    type("CULT", 82, 386, 33, 13, I);
    box(92, 403, 6, 13, P);
    for (let i = 0; i < 3; i++) box(49 - i * 4, 433 + i * 4, 66 + i * 8, 3, P);
    // Service phone, vending machine, departure board.
    box(121, 372, 25, 48, P);
    box(125, 379, 17, 13, I);
    box(129, 419, 7, 25, M);
    box(153, 355, 55, 87, Y, 3);
    for (let row = 0; row < 3; row++) {
      box(159, 362 + row * 16, 42, 15, I);
      for (let a = 0; a < 4; a++) box(162 + 10 * a, 365 + row * 16, 6, 8, [P, R, M, Y][(a + row) % 4]);
    }
    box(163, 417, 32, 9, I);
    box(221, 337, 228, 98, P, 4);
    box(224, 340, 222, 19, Y);
    type("FINKLE", 339, 356, 70, 13, I);
    box(230, 365, 210, 62, I);
    for (const x of [239, 428]) for (let y = 373; y < 422; y += 11) box(x, y, 5, 5, Y);
    for (const [j, pattern] of ["75557", "22222", "75557"].entries()) {
      [...pattern].forEach((row, b) => {
        for (let a = 0; a < 3; a++) if ((+row >> a) & 1) box(290 + 34 * j + a * 8, 377 + b * 8, 5, 5, M);
      });
    }
    box(407, 404, 34, 39, R, 4);
    box(431, 418, 43, 26, Y, 4);
    line(435, 420, 468, 442, 3);
  }
  if (id === 1199) {
    // A garland over the shop.
    for (const x of [289, 439]) box(x, 2, 5, 39, I);
    cut("M290 6Q365 22 443 5", null, 3);
    for (let i = 0; i < 7; i++)
      disk(306 + i * 20, 11 + Math.sin((i * Math.PI) / 6) * 5, 4, i % 2 ? Y : R, 2);
    roof(42);
    // Wallpaper and planters on the top floor.
    box(42, 71, 416, 111, P, 5);
    for (let x of [62, 182, 301, 424])
      local(x, 74, () => {
        cut(
          "M-13 5L13 17L23 10L28 44L10 31L-11 47L-6 19Z M5 42L-12 69L9 87L21 66L-3 49 M9 87L-2 104",
          null,
          3,
          R,
        );
        disk(7, 46, 7, Y, 2);
      });
    for (let x of [86, 214, 342])
      local(x, 0, () => {
        box(-5, 94, 77, 76, I);
        box(0, 86, 71, 76, M, 6);
        box(4, 92, 9, 67, P);
        box(6, 93, 55, 5, P);
        box(0, 119, 70, 6, I);
        if (x !== 342) {
          cut("M12 157L7 134Q24 133 30 151Q33 132 40 129L44 148L60 134L57 157Z", I);
          box(9, 149, 54, 13, Y, 3);
        }
        box(-8, 162, 87, 7, P, 3);
      });
    slab(180);
    box(42, 195, 416, 115, R, 5);
    incise(45, 196, 410, 10, I, 7);
    for (const x of [77, 353]) {
      for (const [y, h] of [
        [211, 52],
        [273, 26],
      ]) {
        box(x - 5, y - 3, 76, h + 7, P, 3);
        box(x, y, 66, h, M);
        box(x + 6, y + 1, 8, h - 2, P);
        box(x + 3, y + 4, 58, 4, P);
      }
      box(x, 228, 66, 4, I);
      box(x + 42, 273, 4, 26, I);
    }
    box(183, 209, 134, 89, P, 4);
    box(189, 215, 122, 77, M);
    line(256, 213, 256, 294, 5, P);
    line(189, 268, 311, 268, 5, P);
    box(226, 214, 4, 23, I);
    cut("M206 243Q226 214 249 243Z", R, 4);
    box(200, 278, 40, 14, P, 3);
    disk(228, 283, 3, I);
    box(267, 255, 4, 18, I);
    slab(310);
    box(42, 325, 416, 120, I);
    type("KEYBORED", 118, 348, 125, 20, P);
    for (let i = 0; i < 3; i++)
      local(198 + i * 21, 331, () => {
        cut("M0 18V8Q9-9 18 8V18L13 14L9 18L5 14Z", [R, P, M][i]);
        box(4, 8, 3, 4, I);
        box(11, 8, 3, 4, I);
      });
    box(50, 352, 219, 8, Y);
    box(62, 365, 60, 75, M);
    box(71, 375, 34, 33, P, 3);
    box(109, 413, 6, 16, I);
    box(58, 438, 66, 6, Y);
    box(132, 365, 118, 75, M);
    incise(136, 370, 110, 17, I, 10);
    box(151, 399, 67, 25, R, 3);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) box(158 + i * 8, 404 + j * 7, 5, 4, P);
    poster(264, 350, 182, 85);
    // Both curbside salespeople are about the same height as the keyboard.
    for (let x of [41, 244])
      local(x, 396, () => {
        for (let s of [-1, 1]) {
          line(6 * s, 25, 6 * s, 49, 4);
          line(6 * s, 47, 12 * s, 47, 5);
          line(11 * s, 19, 23 * s, 13, 4);
        }
        if (x === 41) disk(0, 12, 16, P, 3);
        else box(-13, -8, 26, 37, Y, 4);
        for (let s of [-1, 1]) box(s * 5 - 2, 5, 4, 6, I);
        box(-5, 15, 10, 3, I);
      });
  }
  if (id === 2485) {
    // Wind hood, antenna, louvered rooftop box and patched steel shell.
    roof(66);
    box(300, 13, 72, 29, Y, 5);
    for (let x = 304; x < 370; x += 8) box(x, 17, 3, 22, I);
    for (let x of [302, 363]) box(x, 41, 7, 24, I);
    box(295, 7, 82, 9, P, 4);
    cut("M378 66V32M443 65V23M377 41L446 29M401 30L402 42M414 28L416 40M428 26L429 38", null, 4);
    box(42, 95, 416, 145, R, 6);
    cut(
      "M111 95L118 105L127 101L150 119L177 118L191 148M175 209L189 213L196 199M225 95L242 119L252 104L256 95M291 119L331 116L356 147M370 223L392 230L409 218",
      null,
      3,
    );
    for (let x of [61, 196, 331])
      local(x, 112, () => {
        box(-4, 7, 112, 112, I);
        box(0, 0, 109, 106, M, 6);
        cut("M3 73L72 3H93L3 94Z M18 103L106 14V24L28 103Z", P);
        for (let j = 1; j < 5; j++) box(j * 22 - 2, 0, 4, 106, I);
        for (let j = 1; j < 4; j++) box(0, j * 26, 109, 4, I);
        for (let j = 0; j < (x === 331 ? 6 : 3); j++) box(1, 6 + j * 8, 106, 2.5, I);
        if (x !== 331) {
          box(17, 82, 72, 23, P, 4);
          for (let j = 0; j < 3; j++) box(24, 86 + j * 5, 37, 3, I);
          disk(76, 93, 6, Y, 2);
        }
      });
    slab(238);
    box(42, 252, 416, 192, M, 5);
    incise(44, 253, 411, 18, I, 9);
    for (const x of [58, 280, 346]) {
      box(x, 269, 58, 42, I, 4);
      for (let y = 273; y < 312; y += 10) box(x + 4, y, 50, 4, P);
    }
    // A concentric stone portal recessed into the loading floor.
    cut("M79 445V359A103 103 0 0 1 285 359V445Z", I, 4);
    cut("M78 444V356A95 95 0 0 1 268 356V444Z", P, 5);
    cut("M101 444V356A72 72 0 0 1 245 356V444Z", Y, 4);
    for (let i = 0; i < 9; i++) {
      const a = (Math.PI * i) / 8;
      line(
        173 - 73 * Math.cos(a),
        356 - 73 * Math.sin(a),
        173 - 94 * Math.cos(a),
        356 - 94 * Math.sin(a),
        3,
      );
    }
    cut("M127 444V359A46 46 0 0 1 219 359V444Z", I, 5);
    for (const x of [133, 181])
      for (let y = 333; y < 442; y += 14)
        box(x + (y < 350 && x < 180 ? 9 : 0), y, y < 350 ? 22 : 31, 5, M);
    for (const x of [88, 230]) {
      box(x, 349, 27, 95, P, 4);
      box(x + 4, 365, 19, 32, I);
      disk(x + 14, 375, 5, R);
      disk(x + 14, 388, 4, M);
      incise(x + 3, 408, 22, 34, I, 6);
    }
    // Polished pump stems with scale ticks.
    for (const x of [348, 411])
      local(x, 0, () => {
        box(-10, 251, 20, 178, P, 4);
        box(-9, 257, 6, 154, I);
        box(-18, 252, 36, 14, Y, 4);
        box(-23, 343, 46, 95, P, 5);
        for (let j = 0; j < 3; j++) box(-26, 346 + j * 39, 52, 9, Y, 4);
        disk(0, 375, 12, M, 3);
        line(0, 377, 6, 368, 4);
        for (let j = 0; j < 4; j++) box(-15, 399 + j * 6, 29, 3, I);
      });
    box(29, 408, 67, 37, I, 4);
    for (let j = 0; j < 3; j++) box(34, 414 + j * 11, 55, 4, Y);
    box(259, 404, 60, 41, P, 4);
    for (let x of [274, 302]) disk(x, 424, 11, R, 4);
  }
  box(23, 444, 454, 6, I);
  c.restore();
}

function panorama(c, s) {
  const {
    rect: r,
    line: l,
    path: d,
    circle: o,
    box: b,
    text: t,
    mono: m,
    star,
    hatch: h,
    local,
  } = tools(c);
  const { p, i: n } = s,
    { ink: i, paper: w, light: g, red: a, mid: u, sky: z } = p;
  const rnd = randomSequence(801 + n),
    dark = n > 3;
  r(36, 36, 1128, 612, z);
  // Radiating paper, a stepped halftone and the disappearing sun.
  const sx = n === 0 ? 771 : 731,
    sy = n === 0 ? 210 : 183;
  if (n === 4) {
    for (let x of [100, 200, 980, 1030]) {
      c.globalAlpha = 0.29;
      d("M" + x + " 650L" + (1100 - x - 148) + " 40h245Z", w);
    }
    c.globalAlpha = 1;
  } else {
    c.save();
    c.translate(sx, sy);
    c.globalAlpha = 0.19;
    for (let j = 0; j < 40; j++) {
      c.rotate(pi / 20);
      d("M0 0L1300 -10V31Z", w);
    }
    c.restore();
  }
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 112; x++)
      o(
        47 + x * 10 + (y % 2) * 5,
        48 + y * 9,
        (24 - y) * 0.111,
        n === 5 ? u : dark ? i : n === 3 ? u : a,
      );
  }
  o(sx, sy, 100, n === 5 ? w : n === 2 ? g : n === 4 ? g : a);
  if (n === 5) o(sx + 34, sy - 24, 94, z);
  if (n === 3) {
    o(sx, sy, 82, g);
    for (let j = 0; j < 6; j++) r(sx - 86, sy + j * 13, 172, 3 + j, u);
  } else if (n !== 5) for (let j = 0; j < 6; j++) r(sx - 104, sy + 36 + j * 11, 209, 1 + j, z);
  function cloud(x, y, k) {
    local(x, y, k, () => {
      d(
        "M-120 0Q-116 -7 -90 -7H-53Q-45 -26 -30 -19Q-17 -57 10 -34Q33 -32 44 -14Q78 -16 76 -6L119 -6Q126 -5 128 0Z",
        w,
      );
      r(-55, 5, 210, 4, w);
      r(-80, 13, 155, 2, w);
    });
  }
  if (n < 4) {
    cloud(543, 248, 0.89);
    cloud(1080, 262, 1.2);
    cloud(221, 287, 1.5);
    cloud(625, 322, 0.63);
  }
  if (n === 0) {
    d("M300 445L492 347L548 324L623 257L642 260L667 256L705 259L783 325L893 367L1164 426V562H300Z", u);
    d(
      "M468 370L568 314L623 257L646 260L658 258L701 257L794 333L749 316L706 289L737 326L681 291L700 325L664 300L651 311L641 302L611 323L623 294L572 338L589 308Z",
      w,
    );
    for (let j = 0; j < 8; j++) l(657 + 6 * j, 310 + j * 7, 720 + 8 * j, 352 + j * 5, 3, i);
    for (let j = 0; j < 4; j++)
      local(495 + 32 * j, 298 - (j % 2) * 20 - j * 12, 0.65 + rnd() * 0.45, () =>
        d("M-20 0Q-9 -4 0 2Q8 -11 20 -11Q8 -7 1 9Q-11 -1 -20 0", i),
      );
  }
  if (n === 1) {
    for (let j = 0; j < 8; j++)
      local(
        427 + j * 89,
        315 - 55 * Math.sin(j * 1.35),
        0.87,
        () => {
          b(-23, -24, 47, 49, 7, i);
          b(-19, -23, 40, 39, 6, w, i, 3);
          t("KEYBOARD"[j], 1, 7, 30, i, 28, "center");
        },
        (rnd() - 0.5) * 0.68,
      );
  }
  if (n >= 3) {
    for (let j = 0; j < 47; j++) {
      const x = rnd() * 1100 + 50,
        y = 60 + rnd() * 282;
      if ((x > 620 || y > 250) && (x < 890 || y > 282)) star(x, y, 4 + rnd() * 10, w);
    }
    if (n === 3)
      for (let j = 0; j < 3; j++)
        local(405 + j * 113, 280 + 28 * Math.cos(j * 3), 0.8 + j * 0.08, () => {
          const rows = ["0022200", "0222220", "1212121", "1111111", "2100012", "0010100"];
          rows.forEach((row, y) =>
            [...row].forEach((ch, x) => {
              if (+ch) r(x * 9, y * 9, 9.2, 9.2, +ch === 1 ? i : a);
            }),
          );
        });
    if (n === 5)
      for (const [x, y, k] of [
        [574, 284, 1],
        [830, 148, 0.85],
        [137, 313, 1.3],
      ]) {
        for (let j = 0; j < 23; j++)
          local(
            x,
            y,
            k,
            () => {
              let f = j % 3 ? w : g;
              l(0, 13, 0, 45 + rnd() * 42, 2.7, f);
              o(0, 97 * rnd() + 14, 3, f);
              o(0, 95, 2, a);
            },
            (j * pi * 2) / 23,
          );
      }
  }
  if (n === 2) {
    for (let [x, y, k] of [
      [516, 321, 1],
      [1016, 318, 0.9],
      [617, 364, 0.61],
    ])
      local(x, y, k, () => {
        d("M-4 130L-2 0H2L6 130Z", i);
        for (let a = 0; a < 3; a++)
          local(0, 0, 1, () => d("M0 0L-7 -21L-2 -85L2 -67L3 -3Z", w, i, 2), (a * 2 * pi) / 3 + 0.49);
        o(0, 0, 6, i);
      });
    for (let j = 0; j < 4; j++) {
      const y = 387 + 50 * j;
      d(
        "M25 " + y + "Q430 " + (y - 100) + " 640 " + y + " T1176 " + y + "V656H25Z",
        [u, g, w, u][j],
        i,
        4,
      );
    }
    for (let j = 0; j < 28; j++) l(573 + 3 * j, 420, 26 + j * 49, 671, 5, i);
  } else {
    for (let x = 38; x < 1170; ) {
      const height = 45 + Math.floor(98 * rnd()),
        W = 18 + Math.floor(51 * rnd()),
        y = 460 - height + (n === 0 && x > 425 && x < 691 ? 70 : 0);
      r(x, y, W, 567 - y, n === 0 && x > 425 && x < 691 ? i : u);
      r(x + W * 0.65, y, W * 0.35, 541 - y, i);
      r(x + 6, y - 9, W / 3, 9, i);
      if (rnd() > 0.62) l(x + 12, y - 40, x + 12, y, 3, i);
      for (let j = y + 8; j < 482; j += 15)
        for (let x0 = x + 5; x0 < x + W - 8; x0 += 12)
          if (rnd() > 0.42) r(x0, j, 6, 7, rnd() > 0.6 ? g : w);
      x += W + 4;
    }
    // Commuter train with pantograph, power lines and bridge.
    const y = n === 0 ? 398 : 414;
    for (let x of [62, 429, 1110]) {
      r(x, y - 106, 6, 113, i);
      r(x - 11, y - 92, 37, 5, i);
      d(
        "M" + x + " " + (y - 98) + "q240 56 510 0M" + x + " " + (y - 80) + "q235 44 510 0",
        null,
        i,
        2.5,
      );
      l(x, y - 61, x + 25, y - 88, 2, i);
    }
    local(-11, y, 0.92, () => {
      b(-20, 0, 674, 81, 18, w, i, 6);
      r(0, 54, 653, 13, a);
      for (let j = 0; j < 3; j++) {
        const x = 187 + j * 197;
        b(x - 134, -10, 87, 9, 3, i);
        r(x, 0, 13, 80, i);
        panelDoor(x - 29);
        panelDoor(x - 178);
        for (let k = 0; k < 4; k++) {
          b(x - 148 + k * 30, 13, 24, 31, 3, i);
          r(x - 146 + k * 30, 17, 15, 18, u);
        }
      }
      function panelDoor(x) {
        r(x, 5, 26, 73, i);
        r(x + 3, 9, 20, 65, w);
        r(x + 6, 14, 14, 29, i);
        r(x + 4, 54, 18, 13, a);
      }
      b(611, 10, 44, 35, 7, i);
      o(642, 69, 6, g);
      r(566, 82, 66, 11, i);
    });
    r(0, y + 77, 691, 219, i);
    r(0, y + 91, 700, 6, w);
    for (let x = 0; x < 1110; x += 143) {
      b(x + 12, y + 112, 120, 153, 57, u);
      b(x + 28, y + 120, 106, 144, 49, i);
      h(x + 17, y + 130, 93, 100, w, 10, 1.6);
    }
  }
  // Ground and shop.
  r(450, 566, 750, 84, i);
  for (let j = 0; j < 8; j++) r(485 + j * 3, 580 + j * 9, 690, 2, j % 2 ? u : w);
  const [left, top, k] = [
    [553, 206, 0.919],
    [569, 218, 0.887],
    [575, 230, 0.86],
    [544, 226, 0.882],
    [583, 239, 0.85],
    [573, 230, 0.87],
  ][n];
  local(left, top, k, () => (s.id < 100 ? drawShop(c, s.id, p) : drawTurf(c, s.id, p)));
  for (let j = 0; j < 5; j++) {
    let y = top + 450 * k + 4 + j * 4;
    r(left - 11 - j * 4, y, 500 * k + 19 + 8 * j, 2, j % 2 ? w : i);
  }
}
function sprigs(c, x, y, k, p, n, angle) {
  const { local, path, circle, line, star } = tools(c),
    { ink: i, mid: u, light: g, red: a, paper: w } = p;
  local(
    x,
    y,
    k,
    () => {
      path(
        "M0 0Q4 -134 -75 -206M-2 -69Q18 -155 41 -155M-6 -105Q-44 -147 -86 -131M-37 -162L-32 -218",
        null,
        i,
        6,
      );
      for (let [x, y, tilt] of [
        [-2, -20, -1.1],
        [-7, -43, 0.84],
        [-4, -79, -1.04],
        [7, -97, 0.76],
        [-36, -127, -1.46],
        [-40, -161, 0.12],
        [-30, -184, -1.37],
        [19, -129, 0.13],
      ])
        local(
          x,
          y,
          0.86,
          () => {
            path("M0 0Q-39 -42 0 -92Q36 -37 0 0Z", i, w, 1.5);
            path("M0 -6Q0 -45 0 -83Q28 -43 0 -6Z", u);
            for (let j = 0; j < 5; j++) line(0, -16 - 10 * j, 12, -32 - j * 10, 2, i);
            line(0, -10, 0, -73, 2, w);
          },
          tilt,
        );
      for (let [x, y, r] of [
        [-75, -206, 23],
        [-86, -128, 17],
        [36, -154, 20],
        [-46, -57, 15],
      ]) {
        if (n === 0 || n === 2 || n === 1) {
          for (let j = 0; j < 5; j++)
            circle(
              x + Math.sin((j * 2 * pi) / 5) * r * 0.69,
              y + Math.cos((j * 2 * pi) / 5) * r * 0.69,
              r * 0.63,
              n === 2 ? w : a,
              i,
              2,
            );
          circle(x, y, r * 0.69, n === 2 ? w : a);
          circle(x, y, r * 0.38, g, i, 2);
          circle(x, y, 3, i);
        } else {
          star(x, y, r + 5, g, 6);
          circle(x, y, 6, a);
        }
      }
    },
    angle,
  );
}

function stampPath() {
  const d = new Path2D();
  d.rect(2, 2, 1196, 776);
  for (let x = 15; x < 1200; x += 30)
    for (let y of [1, 779]) {
      d.moveTo(x + 8, y);
      d.arc(x, y, 8, 0, 2 * pi);
    }
  for (let y = 15; y < 780; y += 30)
    for (let x of [1, 1199]) {
      d.moveTo(x + 8, y);
      d.arc(x, y, 8, 0, 2 * pi);
    }
  return d;
}
const stampEdge = stampPath();
function postmark(c, s, v, hit) {
  const { rect, line, path, circle, text, mono, star, local } = tools(c);
  const { ink, red, paper, light } = s.p,
    color = s.i === 4 ? ink : red;
  const [token, name, die] = inspectors[v];
  local(
    1007,
    179,
    1,
    () => {
      circle(0, 0, 122, paper);
      circle(0, 0, 115, null, color, 6);
      circle(0, 0, 105, null, color, 2.5);
      circle(0, 0, 77, null, color, 3);
      circle(0, 0, 72, null, color, 1.5);
      function arc(label, r, angle, below) {
        const scale = angle / (label.length - 1),
          orient = below ? -1 : 1;
        [...label].forEach((ch, j) =>
          local(
            0,
            0,
            1,
            () => {
              text(ch, 0, -r * orient, 22, color, 17, "center");
            },
            (j * scale - angle / 2) * orient,
          ),
        );
      }
      arc("TEZZARDZ", 84, 1.71, false);
      arc("01 JAN 2027", 100, 1.96, true);
      for (let sign of [-1, 1]) star(sign * 91, 0, 11, color, 5, 0.51);
      c.save();
      c.beginPath();
      c.arc(0, 0, 70, 0, 2 * pi);
      c.clip();
      c.translate(-67, -62);
      c.scale(0.166, 0.166);
      c.fillStyle = color;
      c.fill(new Path2D(die), "evenodd");
      c.restore();
      if (hit) {
        c.save();
        c.globalAlpha = 0.9;
        for (let j = 0; j < 4; j++) {
          c.beginPath();
          for (let x = -318; x < -112; x += 2) {
            let y = 6 + 13 * j + 6 * Math.sin(x / 17);
            c.lineTo(x, y);
          }
          c.lineWidth = 4;
          c.strokeStyle = ink;
          c.stroke();
        }
        c.restore();
      }
    },
    -0.19,
  );
}
function printStamp(target, choice, hit = true, texture = true) {
  const [n, frog, v] = choice,
    s = route[n],
    p = s.p,
    { ink: i, paper: w, red: a, mid: u, light: g } = p;
  const c = target.getContext("2d", { willReadFrequently: true }),
    { rect: r, line: l, path: d, circle: o, box: b, text: t, mono: m, local, star, hatch: h } = tools(c);
  c.clearRect(0, 0, target.width, target.height);
  c.save();
  c.scale(target.width / 1200, target.height / 780);
  c.beginPath();
  c.rect(2, 2, 1196, 776);
  c.clip();
  c.clip(stampEdge, "evenodd");
  r(0, 0, 1200, 780, w);
  r(32, 32, 1136, 716, i);
  r(38, 38, 1124, 704, w);
  r(42, 42, 1116, 696, i);
  c.save();
  c.beginPath();
  c.rect(46, 46, 1108, 589);
  c.clip();
  panorama(c, s);
  // The passenger and spring branches.
  sprigs(c, 86, 659, 1.56, p, n, 0.075);
  sprigs(c, 1076, 685, 1.48, p, n, 0.33);
  let fp = portrait(frogs[frog], i, w);
  c.drawImage(fp, 42, 232, 474, 474);
  sprigs(c, 109, 687, 1.12, p, n, -0.33);
  sprigs(c, 469, 689, 0.83, p, n, -0.14);
  sprigs(c, 1173, 667, 1.08, p, n, -0.37);
  const ink = n === 5 ? w : i;
  // Route and destination.
  r(75, 74, 87, 47, ink);
  t("Nº " + two(n + 1), 118, 109, 30, n === 5 ? i : w, 74, "center");
  m((s.place + " / " + s.id).toUpperCase(), 183, 108, 30, ink, 324, "left", 1.4);
  const caption = s.name.toUpperCase(),
    max = n === 0 ? 558 : 544;
  t(caption, 75, 228, 116, n === 5 ? i : w, max);
  t(caption, 71, 224, 116, ink, max);
  postmark(c, s, v, hit);
  c.restore();
  r(46, 640, 1108, 94, i);
  // Continuous bottom selvedge.
  noggles(c, 82, 661, 6, w, i);
  t("OFFICE NOUN", 191, 704, 48, w, 262, "left", "Oswald", 0.8);
  l(464, 653, 464, 720, 2, w);
  m("ASTRA 6.3", 485, 680, 24, g, 213, "left", 2);
  m("RAIL POST", 485, 710, 24, w, 213, "left", 2);
  l(687, 653, 687, 720, 2, w);
  t(s.time, 710, 704, 55, w, 124);
  t("2027", 1130, 710, 76, w, 189, "right", "Oswald", 1.5);
  for (let x of [858, 926]) star(x, 685, 8, w, 4);
  if (hit) {
    o(892, 685, 20, w);
    o(892, 685, 16, i);
    o(892, 685, 13, g);
    d("M883 685L890 692L902 678", null, i, 4);
  } else {
    o(892, 685, 21, null, w, 2);
    o(892, 685, 14, null, w, 2);
  }
  // Provenance survives a loose PNG.
  const frogInfo = "FROGGOS #" + frogs[frog][0] + " / lucas";
  const lizard = "TEZZARDZ " + (inspectors[v][0] ? "#1188" : "TRIBUTE") + " / GEORGE GOODWIN";
  m(
    frogInfo +
      "     ·     " +
      s.place.toUpperCase() +
      " " +
      s.id +
      " / " +
      s.artist +
      "     ·     " +
      lizard,
    600,
    767,
    16,
    i,
    1105,
    "center",
    1,
  );
  c.restore();
  if (texture) paperGrain(c, n + 25);
}
function paperGrain(c, seed) {
  const { width: W, height: H } = c.canvas;
  const frame = c.getImageData(0, 0, W, H),
    a = frame.data;
  // Two frequencies of pulp, pinholes and drag along the machine direction.
  let s = seed | 0;
  const next = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return s >>> 0;
  };
  let at = 0;
  for (let y = 0; y < H; y++) {
    const band = (next() & 7) - 4 + (y % 7 === 0 ? 3 : 0);
    let broad = 0;
    for (let x = 0; x < W; x++, at += 4) {
      if (!a[at + 3]) continue;
      const v = next();
      if (!(x % 8)) broad = ((v >> 15) & 15) - 8;
      const bump = ((v & 31) + ((v >> 5) & 31) - 31) * 0.63 + band + broad * 0.6;
      const fade = v >>> 21 < 20 ? 0.27 : v >>> 21 < 80 ? 0.085 : 0;
      a[at] += bump + (248 - a[at]) * fade;
      a[at + 1] += bump + (226 - a[at + 1]) * fade;
      a[at + 2] += bump + (180 - a[at + 2]) * fade;
    }
  }
  c.putImageData(frame, 0, 0);
}
