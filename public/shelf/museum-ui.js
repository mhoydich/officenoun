import { node, action } from "./desk.js";

export function box(name, ...children) {
  const item = node("div", "", name);
  item.append(...children);
  return item;
}

export function plate(card, caption = card.alt) {
  const image = node("img");
  image.alt = caption;
  image.src = card.image;
  image.draggable = false;
  image.decoding = "async";
  return image;
}

export function gameLink(label, href, style = "") {
  const a = node("a",label,style);
  a.href = href;
  return a;
}

export function keyButton(label, handle, style, ...children) {
  const b = action("",handle,style);
  b.setAttribute("aria-label",label);
  b.append(...children);
  return b;
}

// Keep focus on the same square when a game redraws after a keyboard move.
// Explicit next steps (for instance, uncovering a new board) can pass a target.
export function repaint(parent, children, next) {
  const before = [...parent.querySelectorAll("button")].indexOf(document.activeElement);
  parent.replaceChildren(...children);
  const buttons = parent.querySelectorAll("button");
  const target = next || (before >= 0 ? buttons[before] : null);
  if (target) {
    const enabled = !target.disabled ? target : [...buttons].find(button => !button.disabled);
    enabled?.focus({preventScroll:true});
  }
}

export function printedIcon(n) {
  const designs = [
    "M3 19V5h7l2 3h9v11ZM3 11h18",
    "M3 3h18v18H3ZM3 12h18M12 3v18",
    "M3 3h13v13H3ZM8 16v5h13V8h-5",
    "M2 6h20v13H2ZM2 6l10 8L22 6",
    "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6",
    "M12 2C10 6 5 11 5 15a7 7 0 1 0 14 0c0-4-5-9-7-13ZM9 16l2 2",
    "M2 12Q12-2 22 12 12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
    "M3 20h5V4h8v12h5M18 13l3 3-3 3",
    "M5 3h14M5 21h14M7 3v4l10 10v4M17 3v4L7 17v4",
    "M6 3v6M12 3v6M3 9h12v3a6 6 0 0 1-12 0ZM9 18v3h11v-6",
    "M4 10h16v11H4ZM7 10V7a5 5 0 0 1 10 0v3M12 14v3",
    "M3 5l6 4h6l6-4v11q-9 9-18 0ZM8 13h1m6 0h1M11 16h2",
    "M3 19 9 4l6 15M5 14h8M15 5h6l-5 5h5",
    "M3 20V9h6v6h6V4h6M3 20h1m16-16h1",
    "M4 5h16M4 12h16M4 19h16M7 3v4m4 3v4m5 3v4",
    "M3 19h18v3H3ZM5 12h12v3H5ZM10 5h10v3H10Z"
  ];
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  const path = document.createElementNS(svg.namespaceURI,"path");
  svg.setAttribute("viewBox","0 0 24 24");
  svg.setAttribute("aria-hidden","true");
  path.setAttribute("d",designs[n-1]);
  svg.append(path);
  return svg;
}

export const units = (value,one,many = one+"s") => value + " " + (value === 1 ? one : many);
