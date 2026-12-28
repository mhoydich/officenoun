import { gameAddress } from "./editions.js";
import { channelKey } from "../kit/arena-shelf.js";

export const perPage = 12;
export const maxHops = 24;
export const same = (a, b) => a.type === b.type && a.id === b.id;

export function route(hash) {
  const raw = hash.replace(/^#/, "");
  if (!raw) return { mode: "play", key: "" };
  const [mode, key = "", ...rest] = raw.split("/");
  if (mode === "games") {
    const ticket = [key,...rest].join("/");
    gameAddress(ticket);
    return { mode, key: ticket };
  }
  if (rest.length || (mode === "kit" && key) || (mode === "sources" && !["", "lists", "guide"].includes(key))) {
    throw new Error("Unknown shelf link.");
  }
  if (["play", "read", "board", "sources", "kit"].includes(mode)) return { mode, key: key && channelKey(key) };
  // Also accept the short /shelf/#channel-slug reading-room address.
  return { mode: "read", key: channelKey(raw) };
}

export function localFiles(catalog, current) {
  const choices = catalog.files.filter(file => file.pair.includes(current.id));
  return choices.map(({ title, pair }) => ({
    title, card: catalog.cards.find(card => pair.includes(card.id) && card.id !== current.id)
  }));
}

// A shortest hint uses only the Office index. No graph crawling on Are.na.
export function directions(catalog, start, goal) {
  const queue = [{ card: start, distance: 0, ways: 1 }];
  const seen = new Map([[start.id, queue[0]]]);
  for (const step of queue) {
    if (step.card.id === goal) return step;
    for (const { card, title } of localFiles(catalog, step.card)) {
      const earlier = seen.get(card.id);
      if (earlier) {
        // Breadth first means every shortest predecessor is counted before a node is visited.
        if (earlier.distance === step.distance + 1) earlier.ways += step.ways;
        continue;
      }
      const next = { card, distance: step.distance + 1, first: step.first || title, ways: step.ways };
      seen.set(card.id, next);
      queue.push(next);
    }
  }
}

export function clockSlot(time, size) {
  if (!Number.isSafeInteger(size) || size < 1) return null;
  const index = Math.floor(time / 60000) % size;
  return { index, page: 1 + Math.floor(index / perPage), offset: index % perPage, seconds: 60 - Math.floor(time / 1000) % 60 };
}

// A live channel may change while the room is open. Use Are.na's latest count
// and keep the minute anchored to UTC instead of advancing a client-side cursor.
export async function roomCard(client, folder, time) {
  let slot = clockSlot(time, folder.size);
  let page = await client.contents(folder.key, slot?.page || 1);
  slot = clockSlot(time, page.total);
  if (!slot) throw new Error("This channel has no cards yet.");
  if (slot.page !== page.number) page = await client.contents(folder.key, slot.page);
  const card = page.slots[slot.offset];
  if (!card) throw new Error("This minute’s card is unavailable. Try the next minute.");
  return { folder: { ...folder, size: page.total }, card, slot, page };
}

export async function otherFolders(client, folder, card, number = 1) {
  const result = await client.connections(card, number);
  const items = card.folder && number === 1 ? [card.folder, ...result.items] : result.items;
  const seen = new Set([folder.id]);
  return { ...result, items: items.filter(item => {
    if (seen.has(item.id) || !item.size || (item.size === 1 && item.id !== card.folder?.id)) return false;
    seen.add(item.id);
    return true;
  }) };
}

// Try at most one extra page on a deliberate hop. Exclude the bridge card itself.
export async function enter(client, folder, bridge, number = 1) {
  let page = await client.contents(folder.key, number);
  const next = () => page.items.find(card => !bridge || !same(card, bridge));
  if (!next() && (page.more || number > 1)) page = await client.contents(folder.key, page.more ? number + 1 : 1);
  const card = next();
  if (!card) throw new Error(page.total === 0 ? "This channel has no cards yet." : "No other readable card here. Try a different folder.");
  return { folder, page, card };
}

export function hop(walk, via, next) {
  if (walk.length > maxHops) throw new Error("The slip is full. Save it or start a new one.");
  return [...walk, { ...next, via }];
}

export function lines(walk) {
  return walk.map(({ card, via, folder }, i) => ({
    title: card.title, file: via || folder?.title || "Office collection",
    url: card.href, credit: [card.by, card.filed && "Filed by " + card.filed].filter(Boolean).join(" · "), step: String(i + 1).padStart(2, "0")
  }));
}
