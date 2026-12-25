import { arrivals, keyOf, link, signedFor } from "./chain.mjs";

const wall = document.getElementById("wall");
const count = document.getElementById("count");
const up = new Set();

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
  first ? wall.prepend(li) : wall.append(li);
  count.textContent = `${up.size} pictures up.`;
}

const { pieces } = await (await fetch("pieces.json")).json();
for (const piece of pieces) hang(piece);

// anything that's come in since this list was written
try {
  const fresh = (await arrivals(fetch.bind(window), pieces[0].at)).filter((p) => !up.has(keyOf(p))).slice(0, 40);
  for (const piece of fresh.reverse()) if (await signedFor(fetch.bind(window), piece)) hang(piece, true);
} catch {
  // the list we have is still true
}
