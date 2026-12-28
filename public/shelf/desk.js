import { museumGames } from "./editions.js";
import { external } from "../kit/arena-shelf.js";

export const $ = id => document.getElementById(id);
export const pad = n => String(n).padStart(2, "0");
export function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}
export function action(label, handle, style = "text") {
  const button = node("button", label, style);
  button.type = "button";
  button.addEventListener("click", handle);
  return button;
}
function icon(id) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#" + id);
  svg.setAttribute("aria-hidden", "true");
  svg.append(use);
  return svg;
}
export function choice(title, handle, credit, back = false) {
  const button = action("", handle, "choice" + (back ? " return" : ""));
  const words = node("span", title);
  if (credit) words.append(node("small", credit));
  button.append(icon("folder"), words, icon(back ? "back" : "arrow"));
  return button;
}
export function status(message = "", failure = false) {
  $("notice").toggleAttribute("data-error", failure);
  $("notice").replaceChildren(message);
}
export async function copy(text, report = status) {
  try {
    await navigator.clipboard.writeText(text);
    report("Copied.");
  } catch {
    const area = $("manual").querySelector("textarea");
    area.value = text;
    $("manual").showModal();
    area.select();
  }
}

function picture(card, lazy = false) {
  const image = node("img");
  image.alt = card.alt || card.title;
  image.referrerPolicy = "no-referrer";
  if (lazy) image.loading = "lazy";
  image.src = card.image;
  return image;
}

export function displayCard(card, shelf, index, count) {
  const sheet = $("picture");
  $("position").textContent = pad(index) + " / " + pad(count);
  $("shelf-name").replaceChildren(shelf ? external(shelf.title + " ↗", shelf.href) : "Office collection");
  $("kind").textContent = card.type + (card.rights ? "  /  " + card.rights : "  /  Are.na");
  $("card-name").textContent = card.title;
  const credit = $("credit");
  if (card.rights) {
    credit.replaceChildren(external(card.by + " ↗", card.href), node("span", card.date, "date"));
  } else {
    credit.replaceChildren(external("Are.na " + (card.folder ? "channel" : "block") + " ↗", card.href));
    if (card.source) credit.append(external("Source ↗", card.source));
    if (card.by) credit.append(node("span", (card.folder ? "Channel by " : "Added by ") + card.by));
    if (card.filed) credit.append(node("span", "Filed by " + card.filed));
  }
  const note = card.note || "";
  const content = card.text || "";
  $("note").textContent = note.length > 200 ? Array.from(note).slice(0, 195).join("") + "…" : note;
  $("details").open = false;
  $("details").hidden = note.length <= 200 && content.length <= 195;
  $("details").querySelector("p").textContent = [content, note].filter(Boolean).join(" · ");
  if (card.image) {
    const photo = picture(card);
    const expand = action("", () => {
      $("large").replaceChildren(picture(card));
      $("large-caption").replaceChildren(external(card.title + " ↗", card.href), node("span", card.credit || card.by));
      $("lightbox").showModal();
    }, "zoom");
    expand.setAttribute("aria-label", "Enlarge " + card.title);
    photo.addEventListener("error", () => expand.replaceWith(node("p", "Preview unavailable. Open the record below.", "textprint")));
    expand.append(photo);
    sheet.replaceChildren(expand);
  } else {
    const words = content || (card.folder ? "A channel inside a channel" : card.title);
    const excerpt = words.length > 195 ? Array.from(words).slice(0, 190).join("") + "…" : words;
    sheet.replaceChildren(node("p", excerpt, "textprint" + (words.length > 95 ? " long" : "")));
  }
  sheet.classList.remove("turn");
  requestAnimationFrame(() => sheet.classList.add("turn"));
}

export function showSources(catalog, lists, openCard) {
  for (const shelf of lists.shelves) {
    const box = node("article", "", "reading-list");
    box.append(node("h3", shelf.title), node("p", shelf.about));
    const list = node("ul");
    for (const item of shelf.links) {
      const line = node("li");
      line.append(external(item.label + " ↗", item.href), node("div", item.by, "fine"));
      list.append(line);
    }
    box.append(list);
    if (shelf.paper) box.append(external("Read the paper ↗", shelf.paper));
    if (shelf.channel) {
      const link = node("a", "Read together →");
      link.href = "#read/" + shelf.channel;
      box.append(node("br"), link);
    }
    const bibliography = shelf.links.map(item => item.label + " — " + item.by + "\n" + item.href);
    box.append(action("Copy references", () => copy([shelf.title, shelf.paper, ...bibliography].filter(Boolean).join("\n\n")), "copy-list text"));
    $("papers").append(box);
  }
  for (const entry of lists.collections) {
    const li = node("li");
    const title = node("h3");
    title.append(external(entry.label + " ↗", entry.href));
    li.append(node("div", entry.section, "eyebrow"), title, node("p", entry.prompt));
    $("guide").append(li);
  }
  for (const group of ["", ...new Set(catalog.cards.map(card => card.collection).sort())]) {
    const size = catalog.cards.filter(card => !group || card.collection === group).length;
    const option = node("option", (group || "All pictures") + " (" + size + ")");
    option.value = group;
    $("collection").append(option);
  }
  $("collection").onchange = () => {
    const filter = $("collection").value;
    for (const li of $("records").children) li.hidden = filter && li.dataset.collection !== filter;
  };
  catalog.cards.forEach((card, index) => {
    const li = node("li");
    li.dataset.collection = card.collection;
    const img = picture(card, true);
    li.append(img, node("h3", card.title), node("p", card.by + " · " + card.date), node("p", card.credit, "fine"),
      external(card.rights + " ↗", card.href));
    if (card.also) li.append(" · ", external(card.also.includes("unsplash.com/") ? "Unsplash ↗" : "Record ↗", card.also));
    li.append(node("br"), action("Open card " + pad(index + 1), () => openCard(card)));
    const game = museumGames.find(g => g.art === card.id);
    if (game) {
      const play = node("a","Play " + game.title + " →","related-game");
      play.href = "#games/" + game.id;
      li.append(play);
    }
    $("records").append(li);
  });
}

export function createPins(onChange) {
  const pins = new Map();
  let active;
  function refresh() {
    if (active) mark(active);
    onChange([...pins.values()]);
    $("pins").replaceChildren();
    $("empty").hidden = pins.size > 0;
    for (const [key, card] of [...pins].reverse()) {
      const li = node("li", "", card.href ? "record" : "note");
      // A saved Are.na pointer does not keep someone else's picture or prose on the board.
      if (card.rights) li.append(picture(card, true));
      li.append(node("h3", card.title));
      if (card.href) li.append(node("p", card.by || "Are.na"), external("Source ↗", card.href), node("br"));
      li.append(action("Copy", () => copy([card.title, card.by, card.href].filter(Boolean).join("\n"))));
      li.append(action("Remove", () => {
        pins.delete(key);
        refresh();
        $("note-input").focus();
      }));
      $("pins").append(li);
    }
  }
  function add(key, card) {
    if (pins.size >= 36) { status("The board has 36 pins. Take one down to make room.", true); return false; }
    pins.set(key, card);
    refresh();
    return true;
  }
  $("pin-card").onclick = () => {
    if (pins.delete(active.href)) { refresh(); status("Removed from your board."); }
    else if (add(active.href, active.rights ? active : { title: active.title, by: active.by, href: active.href })) {
      status("Pinned in this tab.");
      const link = node("a", "Open my board");
      link.href = "#board";
      $("notice").append(" ", link);
    }
  };
  $("write-note").onsubmit = event => {
    event.preventDefault();
    const field = $("note-input");
    const title = field.value.trim();
    if (!title) return field.focus();
    if (add(Symbol(), { title })) { field.value = ""; status("Note pinned in this tab."); }
    field.focus();
  };
  function mark(card) {
    active = card;
    const pinned = pins.has(card.href);
    $("pin-card").hidden = false;
    $("pin-card").setAttribute("aria-pressed", String(pinned));
    $("pin-card").querySelector("span").textContent = pinned ? "Pinned" : "Pin";
  }
  return mark;
}
