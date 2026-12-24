/* the drawing. flat shapes with a real eye: the cabinet's a box in space, and the eye is in front of it
   and a bit above, so a drawer that comes out gets bigger, drops, and shows you its inside. */
import { N, COLS, ROWS, CELL_W, CELL_H, TRAVEL, DEPTH, PLINTH, TOP, SIDE, LABELS, KEYS, col, row } from "./rules.js";
import { slide, rattle, FALL, PAPER, SAY, UP, STOOD, DONE } from "./motion.js";

export const C = { wall: "#e8e1cc", floor: "#cbbf9f", skirting: "#b9ac8b", front: "#8ea183", edge: "#a9bb9e", sideLight: "#718566", sideDark: "#566a4f",
  face: "#9db092", faceHi: "#bccbb0", faceLo: "#6f8365", hole: "#26301f", inside: "#3f4d37", insideWall: "#5d7054", metal: "#e9e6da", metalLo: "#8b8a7c", paper: "#fbf6e6", ink: "#1f261b", folder: "#d9b777", folderLo: "#bd9a58", shadow: "rgba(20,28,14,.26)" };

export const WIDE_W = COLS * CELL_W + SIDE * 2, HIGH = ROWS * CELL_H + PLINTH + TOP;
const EYE = HIGH + 4.4, FAR = 11;

/* where the cabinet goes in a space: cx is its middle, floor is the y of its front feet, s is pixels per drawer-width */
export function camera(cx, floor, s, lean) {
  const c = Math.cos(lean), n = Math.sin(lean);
  /* right over, a true eye would have the top of it in your lap. it's eased off so it lands on the floor */
  const v = Math.max(0, Math.min(1, (lean - .35) / 1.1)), near = 1 - .8 * v * v * (3 - 2 * v);
  return (x, y, z) => {
    const Y = y * c - z * n, Z = z * c + y * n, f = FAR / Math.max(2.5, FAR - Z * (Z > 0 ? near : 1));
    /* the floor in front stays where the feet are */
    return [cx + x * s * f, floor - s * EYE + (EYE - Math.max(0, Y)) * s * f, f];
  };
}
const quad = (g, pts, fill) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = fill; g.fill(); };
/* a flat rectangle facing front at depth z */
const flat = (g, P, x0, x1, y0, y1, z, fill) => quad(g, [P(x0, y1, z), P(x1, y1, z), P(x1, y0, z), P(x0, y0, z)], fill);

/* lines of a label, to fit the holder */
function lines(g, text, width) {
  const out = [""];
  for (const w of text.split(" ")) {
    const t = out[out.length - 1] ? out[out.length - 1] + " " + w : w;
    if (g.measureText(t).width <= width || !out[out.length - 1]) out[out.length - 1] = t; else out.push(w);
  }
  return out;
}
const hash = (n) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };

export function bounds(d) {
  const x0 = -COLS / 2 * CELL_W + col(d) * CELL_W, y0 = PLINTH + (ROWS - 1 - row(d)) * CELL_H;
  return { x0: x0 + .025, x1: x0 + CELL_W - .025, y0: y0 + .025, y1: y0 + CELL_H - .025 };
}

function face(g, P, d, z, jig, opts) {
  const b = bounds(d), x0 = b.x0 + jig, x1 = b.x1 + jig, { y0, y1 } = b;
  const [px, py] = P(x0, y1, z), [qx, qy] = P(x1, y0, z), w = qx - px, h = qy - py;
  if (h < 2) return;
  const u = w / (b.x1 - b.x0);                        /* pixels per drawer-width, here */
  quad(g, [P(x0, y1, z), P(x1, y1, z), P(x1, y0, z), P(x0, y0, z)], C.face);
  const e = Math.max(1, u * .022);
  g.fillStyle = C.faceHi; g.fillRect(px, py, w, e); g.fillRect(px, py, e, h);
  g.fillStyle = C.faceLo; g.fillRect(px, qy - e, w, e); g.fillRect(qx - e, py, e, h);
  const k = h / ((b.y1 - b.y0) * u);                  /* squash, when it's lying down */
  g.save(); g.translate((px + qx) / 2, py); g.scale(1, k);
  const hh = (b.y1 - b.y0) * u;
  /* the label in its holder */
  const small = u < 80, lw = u * (small ? .9 : .82), lh = hh * (small ? .6 : .52), ly = hh * (small ? .06 : .09);
  g.fillStyle = C.metalLo; g.fillRect(-lw / 2 - e, ly - e, lw + e * 2, lh + e * 2.4);
  g.fillStyle = C.paper; g.fillRect(-lw / 2, ly, lw, lh);
  const size = Math.max(11, Math.round(u * .165));
  g.fillStyle = C.ink; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `500 ${size}px Jost, Futura, sans-serif`;
  let rows = lines(g, LABELS[d], lw - 4), gap = size * .98;
  if (rows.length * gap > lh) { gap = lh / rows.length; g.font = `500 ${gap}px Jost, Futura, sans-serif`; }
  rows.forEach((t, i) => g.fillText(t, 0, ly + lh / 2 + (i - (rows.length - 1) / 2) * gap + 1, lw - 3));
  /* the handle */
  const hw = u * .42, hy = hh * .72, th = Math.max(3, u * .07);
  g.fillStyle = C.shadow; g.fillRect(-hw / 2 + e, hy + e * 2, hw, th + e);
  g.fillStyle = C.metalLo; g.fillRect(-hw / 2, hy, hw, th + e);
  g.fillStyle = C.metal; g.fillRect(-hw / 2, hy, hw, th * .7);
  if (opts.keys) { g.fillStyle = C.ink; g.globalAlpha = .75; g.font = `700 ${Math.max(11, Math.round(u * .13))}px Jost, sans-serif`; g.fillText(KEYS[d], u * .36, hh * .84); g.globalAlpha = 1; }
  g.restore();
}

function drawer(g, P, d, p, jig, opts) {
  const b = bounds(d), z = p * TRAVEL;
  if (p <= .001) return face(g, P, d, 0, jig, opts);
  const x0 = b.x0 + .05 + jig, x1 = b.x1 - .05 + jig, y0 = b.y0 + .1, top = b.y0 + (b.y1 - b.y0) * .9, back = 0;
  /* its shadow on whatever's under it */
  const drop = .42 * p;
  quad(g, [P(b.x0, b.y0, 0), P(b.x1, b.y0, 0), P(b.x1, b.y0 - drop, 0), P(b.x0, b.y0 - drop, 0)].map((q) => q), C.shadow);
  quad(g, [P(x0, y0, back), P(x1, y0, back), P(x1, y0, z), P(x0, y0, z)], C.inside);
  quad(g, [P(x0, y0, back), P(x0, top, back), P(x0, top, z), P(x0, y0, z)], C.insideWall);
  quad(g, [P(x1, y0, back), P(x1, top, back), P(x1, top, z), P(x1, y0, z)], C.insideWall);
  /* folders, back to front, with their tabs */
  for (let i = 0; i < 4; i++) {
    const fz = z - .84 + i * .2;
    if (fz < back + .02) continue;
    const h = top - .05 + hash(d * 7 + i) * .08, tab = x0 + .06 + hash(d * 13 + i * 3) * (x1 - x0 - .36);
    flat(g, P, x0 + .03, x1 - .03, y0, h - .06, fz, i % 2 ? C.folder : C.folderLo);
    flat(g, P, tab, tab + .24, h - .07, h + .03, fz, i % 2 ? C.folder : C.folderLo);
    flat(g, P, tab + .04, tab + .2, h - .045, h, fz + .001, C.paper);
  }
  /* the sides you can see from where you are, and the rims */
  if (x0 > 0) quad(g, [P(x0, y0, back), P(x0, top, back), P(x0, top, z), P(x0, y0, z)], C.sideLight);
  if (x1 < 0) quad(g, [P(x1, y0, back), P(x1, top, back), P(x1, top, z), P(x1, y0, z)], C.sideLight);
  for (const x of [x0, x1 - .035]) quad(g, [P(x, top, back), P(x + .035, top, back), P(x + .035, top, z), P(x, top, z)], C.edge);
  face(g, P, d, z, jig, opts);
  /* the thickness of the front */
  quad(g, [P(b.x0 + jig, b.y1, z), P(b.x1 + jig, b.y1, z), P(b.x1 + jig, b.y1, z - .06), P(b.x0 + jig, b.y1, z - .06)], C.faceHi);
}

/* the box itself: only the sides that face the eye */
function box(g, P, x0, x1, y0, y1, z0, z1) {
  /* a side's seen if, as drawn, its corners still go round the right way */
  const turn = (pts) => pts.reduce((sum, p, i) => { const q = pts[(i + 1) % pts.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) < -1;
  const faces = {
    back: [P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)],
    left: [P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)],
    right: [P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)],
    top: [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)],
    bottom: [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)],
    front: [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]
  };
  const mz = (z0 + z1) / 2;
  const face4 = (pts, fill) => { quad(g, pts, fill); g.strokeStyle = C.faceHi; g.lineWidth = 2; g.stroke(); };
  if (turn(faces.back)) {
    /* the back, which nobody was supposed to see */
    face4(faces.back, C.sideLight);
    for (const [x, y] of [[x0 + .12, y0 + .12], [x1 - .12, y0 + .12], [x0 + .12, y1 - .12], [x1 - .12, y1 - .12], [0, y0 + .12], [0, y1 - .12]]) { const [px, py] = P(x, y, z0); g.fillStyle = C.metalLo; g.beginPath(); g.arc(px, py, 3, 0, 7); g.fill(); }
    face4([P(-.9, y1 - 1.5, z0), P(.9, y1 - 1.5, z0), P(.9, y1 - .5, z0), P(-.9, y1 - .5, z0)], C.paper);
    const [px, py] = P(0, y1 - 1, z0), [qx] = P(-.9, y1 - 1, z0), size = Math.max(10, Math.abs(qx - px) * .24);
    g.fillStyle = C.ink; g.font = `700 ${size}px Jost, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("this side to wall", px, py);
  }
  if (turn(faces.left)) face4(faces.left, C.sideDark);
  if (turn(faces.right)) face4(faces.right, C.sideDark);
  if (turn(faces.top)) {
    face4(faces.top, C.edge);
    /* where the plant used to be */
    g.beginPath(); for (let i = 0; i <= 24; i++) { const [px, py] = P(x1 - .8 + Math.cos(i / 24 * 6.2832) * .34, y1, (z0 + z1) / 2 + Math.sin(i / 24 * 6.2832) * .34); i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.strokeStyle = C.faceLo; g.lineWidth = 2; g.stroke();
  }
  if (turn(faces.bottom)) face4(faces.bottom, C.hole);
  return turn(faces.front);
}

export function cabinet(g, view, state, opts = {}) {
  const t = state.t, fall = state.fall, lean = opts.still ? 0 : state.lean;
  const P = camera(view.cx, view.floor, view.s, lean), hw = WIDE_W / 2;
  /* its shadow on the floor, longer as it comes forward */
  const reach = Math.sin(Math.max(0, lean)) * HIGH;
  quad(g, [[view.cx - (hw + .16) * view.s, view.floor - .04 * view.s], [view.cx + (hw + .16) * view.s, view.floor - .04 * view.s],
    [view.cx + (hw + .1) * view.s * (1 + reach / 14), view.floor + (.13 + reach * .12) * view.s], [view.cx - (hw + .1) * view.s * (1 + reach / 14), view.floor + (.13 + reach * .12) * view.s]], "rgba(40,34,14,.2)");
  const front = box(g, P, -hw, hw, 0, HIGH, -DEPTH, 0);
  if (!front) return;
  flat(g, P, -hw, hw, 0, HIGH, 0, C.front);
  flat(g, P, -hw, hw, HIGH - .035, HIGH, 0, C.faceHi);
  flat(g, P, -hw + .08, hw - .08, .05, PLINTH - .07, 0, C.faceLo);
  const out = state.anim.map((a) => slide(a, t));
  for (let d = 0; d < N; d++) if (out[d] > .001) { const b = bounds(d); flat(g, P, b.x0, b.x1, b.y0, b.y1, 0, C.hole); }
  /* bottom row first: the ones above come out over them. in a row, shut ones, then open ones from the outside in */
  for (let r = ROWS - 1; r >= 0; r--) {
    const ids = [...Array(COLS).keys()].map((c) => r * COLS + c).sort((a, b) => (out[a] > .001) - (out[b] > .001) || Math.abs(col(b) - 1.5) - Math.abs(col(a) - 1.5));
    for (const d of ids) drawer(g, P, d, out[d], fall ? 0 : rattle(state.anim[d], t), opts);
  }
  return P;
}

/* which drawer's under a finger. upper drawers are on top, so look there first */
export function hit(view, state, x, y) {
  const P = camera(view.cx, view.floor, view.s, state.lean);
  const inside = (d) => {
    const b = bounds(d), z = slide(state.anim[d], state.t) * TRAVEL, [px, py] = P(b.x0 - .025, b.y1 + .025, z), [qx, qy] = P(b.x1 + .025, b.y0 - .025, z);
    return x >= px && x <= qx && y >= py && y <= qy;
  };
  for (let d = 0; d < N; d++) if (inside(d)) return d;
  return -1;
}
