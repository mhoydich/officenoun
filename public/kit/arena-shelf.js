// CC0 · Office Noun. Public Are.na v3 reads only. No accounts, polling, or embeds.
import { readJson } from "./read-limited.js";

const api = "https://api.are.na/v3/";
const site = "https://www.are.na/";
const slug = value => typeof value === "string" && /^(?=.*[a-z0-9])[a-z0-9_-]{1,160}$/i.test(value);
const integer = value => Number.isSafeInteger(value) && value > 0;
const clean = (value, n = 140) => typeof value === "string"
  ? Array.from(value.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/gu, " ").trim()).slice(0, n).join("")
  : "";

export function channelKey(input) {
  const raw = typeof input === "string" ? input.trim() : "";
  if (slug(raw)) return raw;
  // Match the whole address. Reject userinfo, lookalike domains, dot segments and block URLs.
  const match = raw.match(/^https:\/\/(?:www\.)?are\.na\/([^/?#]+)\/([^/?#]+)\/?(?:[?#][^\s]*)?$/i);
  if (match && slug(match[1]) && !/^blocks?$/i.test(match[1]) && slug(match[2])) return match[2];
  throw new Error("Paste a public Are.na channel address, ID or slug.");
}

function secure(value, image = false) {
  if (typeof value !== "string" || value.length > 4096 || !/^https:\/\//i.test(value)) return "";
  try {
    const url = new URL(value);
    if (url.username || url.password || url.port || (image && url.hostname !== "images.are.na")) return "";
    return url.href;
  } catch { return ""; }
}

export function asChannel(c) {
  if (c?.type !== "Channel" || !integer(c.id) || c.state !== "available" ||
      !["public", "closed"].includes(c.visibility) || !slug(c.slug) || !slug(c.owner?.slug)) return null;
  return {
    key: c.slug, id: c.id, title: clean(c.title) || c.slug, by: clean(c.owner.name) || c.owner.slug,
    open: c.visibility === "public", href: site + c.owner.slug + "/" + c.slug,
    size: integer(c.counts?.contents) ? c.counts.contents : 0
  };
}

export function asCard(b) {
  if (!integer(b?.id) || b.state !== "available") return null;
  const filed = clean(b.connection?.connected_by?.name);
  if (b.type === "Channel") {
    const folder = asChannel(b);
    if (!folder) return null;
    return { ...folder, type: b.type, filed, note: clean(b.description?.plain, 700), folder };
  }
  if (b.visibility !== "public" || !["Text", "Link", "Image", "Attachment", "Embed"].includes(b.type)) return null;
  const text = b.type === "Text" ? clean(b.content?.plain, 1400) : "";
  const alt = clean(b.image?.alt_text, 300);
  const title = clean(b.title) || clean(b.source?.title) || clean(alt, 100) || b.type + " " + b.id;
  return {
    id: b.id, type: b.type, title, alt: alt || title, filed, by: clean(b.user?.name),
    note: clean(b.description?.plain, 800), text, source: secure(b.source?.url),
    href: site + "block/" + b.id, width: b.image?.width, height: b.image?.height,
    image: secure(b.image?.medium?.src, true) || secure(b.image?.small?.src, true),
    thumb: secure(b.image?.small?.src, true)
  };
}

const unavailable = "That channel is private, missing or unavailable. Try another public channel.";
const offline = "Are.na didn’t answer. Check your connection or try again later.";
const invalid = "Are.na sent a response this shelf couldn’t read.";
function problem(message, status = 0) {
  return Object.assign(new Error(message), { status });
}
export function createClient(request = globalThis.fetch, now = Date.now) {
  const cache = new Map(), pending = new Map(), starts = [];
  let waitUntil = 0;
  const limited = () => problem("Please wait " + Math.max(1, Math.ceil((waitUntil - now()) / 1000)) + " seconds before asking Are.na again.", 429);

  async function read(path) {
    const time = now();
    while (starts.length && starts[0] <= time - 60000) starts.shift();
    if (starts.length >= 24) waitUntil = Math.max(waitUntil, starts[0] + 60000);
    if (waitUntil > time) throw limited();
    starts.push(time);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await request(api + path, {
        signal: controller.signal, headers: { Accept: "application/json" },
        credentials: "omit", referrerPolicy: "no-referrer", redirect: "error"
      });
      const header = k => response.headers.get(k);
      if (response.status === 429 || header("X-RateLimit-Remaining") === "0") {
        const retry = header("Retry-After");
        const at = retry && !/^\d+$/.test(retry) ? Date.parse(retry) : now() + Number(retry) * 1000;
        const reset = Number(header("X-RateLimit-Reset")) * 1000;
        waitUntil = Math.max(waitUntil, at > now() ? at : reset > now() ? reset : now() + 60000);
      }
      if (response.status === 429) throw limited();
      if (!response.ok) throw problem([401, 403, 404, 410].includes(response.status) ? unavailable : offline, response.status);
      if (!/^application\/json\b/i.test(header("content-type") || "")) throw problem(invalid, 422);
      const body = await readJson(response, 2 * 1024 * 1024);
      if (!body || typeof body !== "object") throw problem(invalid, 422);
      cache.delete(path);
      if (cache.size >= 16) cache.delete(cache.keys().next().value);
      cache.set(path, { time, body });
      return body;
    } catch (error) {
      if (Number.isInteger(error?.status)) throw error;
      if (error instanceof SyntaxError || ["body-too-large", "empty-body"].includes(error?.message)) throw problem(invalid, 422);
      throw problem(offline);
    } finally { clearTimeout(timer); }
  }

  function get(path) {
    const hit = cache.get(path);
    if (hit && now() - hit.time < 300000) return Promise.resolve(hit.body);
    if (!pending.has(path)) pending.set(path, read(path).finally(() => pending.delete(path)));
    return pending.get(path);
  }

  async function page(path, convert, number, size) {
    if (!integer(number) || !integer(size) || size > 24) throw problem(invalid, 422);
    const data = await get(path + "?page=" + number + "&per=" + size);
    if (!Array.isArray(data.data) || (data.meta?.current_page != null && data.meta.current_page !== number)) throw problem(invalid, 422);
    const slots = data.data.slice(0, size).map(convert);
    return {
      slots, items: slots.filter(Boolean),
      more: data.meta?.next_page === number + 1, number,
      total: integer(data.meta?.total_count) ? data.meta.total_count : data.data.length
    };
  }

  return {
    async channel(key) {
      const value = asChannel(await get("channels/" + channelKey(key)));
      if (!value) throw problem(unavailable, 403);
      return value;
    },
    contents: (key, number = 1, size = 12) => page("channels/" + channelKey(key) + "/contents", asCard, number, size),
    connections(card, number = 1) {
      if (!integer(card.id)) throw problem(invalid, 422);
      return page((card.type === "Channel" ? "channels/" : "blocks/") + card.id + "/connections", asChannel, number, 12);
    }
  };
}

export const arena = createClient();

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function element(tag, words) {
  const el = document.createElement(tag);
  if (words) el.textContent = words;
  return el;
}
export function external(label, href) {
  const link = element("a", label.replace(/ ↗$/, "\u00a0↗"));
  link.href = href;
  link.rel = "noopener noreferrer";
  link.target = "_blank";
  return link;
}

export function showShelf(host, channel, cards, caption = "") {
  const list = element("ul");
  list.className = "arena-cards";
  for (const card of cards) {
    const li = element("li");
    const link = external("", card.href);
    const preview = element("span", card.type === "Text" ? clean(card.text, 130) : card.type);
    if (card.thumb) {
      const image = element("img");
      image.alt = card.alt === card.title ? "" : card.alt;
      image.loading = "lazy";
      image.referrerPolicy = "no-referrer";
      image.addEventListener("error", () => preview.replaceChildren(card.type));
      image.src = card.thumb;
      preview.replaceChildren(image);
    }
    link.append(preview, element("strong", card.title));
    li.append(link, element("small", [card.by && "From " + card.by, card.filed && "Filed by " + card.filed].filter(Boolean).join(" · ")));
    list.append(li);
  }
  host.classList.add("arena-shelf");
  host.replaceChildren(external(channel.title + " ↗", channel.href), element("small", channel.by + " · Are.na"));
  if (caption) host.append(element("p", caption));
  host.append(cards.length ? list : element("p", "No public cards on this page."));
}

export async function mount(host, client = arena) {
  const limit = Math.min(24, Math.max(1, Math.trunc(Number(host.dataset.limit)) || 12));
  host.setAttribute("aria-busy", "true");
  let key;
  try {
    key = channelKey(host.dataset.channel);
    const folder = await client.channel(key);
    const { items } = await client.contents(folder.key, 1, limit);
    showShelf(host, folder, items);
  } catch (error) {
    // Only a publisher-provided, channel-matched snapshot may stand in for a network outage.
    // Never fall back on a removal/private response.
    if (key && host.dataset.snapshot && (error.status === 0 || error.status === 429 || error.status >= 500)) {
      try {
        const saved = JSON.parse(document.getElementById(host.dataset.snapshot).textContent);
        const folder = asChannel(saved.channel);
        if (folder && [folder.key, String(folder.id)].includes(key) && Array.isArray(saved.data) &&
            validDate(saved.date)) {
          showShelf(host, folder, saved.data.slice(0, limit).map(asCard).filter(Boolean), "Saved copy · " + saved.date);
          return;
        }
      } catch { /* Leave any publisher-provided fallback link in place. */ }
    }
    if (host.classList.contains("arena-shelf")) host.replaceChildren();
    const message = element("p", error.message);
    message.setAttribute("role", "status");
    host.querySelector("[data-arena-error]")?.remove();
    message.dataset.arenaError = "";
    host.append(message);
  } finally { host.removeAttribute("aria-busy"); }
}

if (typeof document !== "undefined") {
  for (const host of document.querySelectorAll("[data-arena-shelf][data-channel]")) mount(host);
}
