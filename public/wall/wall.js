import { arrivals, keyOf, link, signedFor } from "./chain.mjs";

const wall = document.getElementById("wall");
const count = document.getElementById("count");
const up = new Set(), shown = [];

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

function hang(piece, first) {
  if (up.has(keyOf(piece))) return;
  up.add(keyOf(piece));
  const li = el("li");
  const a = el("a");
  a.href = link(piece.c, piece.t);
  const frame = el("span", "frame");
  const img = el("img");
  if (piece.pic) { img.src = `art/${piece.pic}`; img.width = piece.w; img.height = piece.h; }
  img.alt = "";
  img.loading = up.size > 8 ? "lazy" : "eager";
  img.decoding = "async";
  img.addEventListener("error", () => img.replaceWith(el("span", "lost", "it’s at the framer’s.")), { once: true });
  // a brand new one hasn't had its picture taken yet, so the frame goes up first
  frame.append(piece.pic ? img : el("span", "lost", "just came in. it’s at the framer’s."));
  const label = el("span", "label");
  label.append(el("b", "", piece.name), el("i", "", piece.by || "there’s no name on the wallet"));
  if (piece.gift) label.append(el("br"), "a gift from the artist");
  a.append(frame, label);
  li.append(a);
  if (piece.pic && like[keyOf(piece)]) { img.id = like[keyOf(piece)].slug ?? `no-${piece.t}`; shown.push({ img, piece, like: like[keyOf(piece)] }); }
  first ? wall.prepend(li) : wall.append(li);
  count.textContent = `${up.size} pictures up.`;
}

// what each one's like, for the other ways of looking. the frames go up without it
const [{ pieces }, like] = await Promise.all([fetch("pieces.json").then((r) => r.json()), fetch("ways.json").then((r) => r.json()).then((d) => d.pieces).catch(() => ({}))]);
for (const piece of pieces) hang(piece);
const others = shown.length < 2 ? null : import("./looking.js").then(({ look }) => look(shown, ({ piece, like: l }) => l.slug ? `/piece/${l.slug}/${l.play ? "#play" : ""}` : link(piece.c, piece.t))).catch(() => null); // without them it's only the frames

// anything that's come in since this list was written
try {
  const fresh = (await arrivals(fetch.bind(window), pieces[0].at)).filter((p) => !up.has(keyOf(p))).slice(0, 40);
  let late = 0;
  for (const piece of fresh.reverse()) if (await signedFor(fetch.bind(window), piece)) { hang(piece, true); late++; }
  if (late) (await others)?.late(late);
} catch {
  // the list we have is still true
}
