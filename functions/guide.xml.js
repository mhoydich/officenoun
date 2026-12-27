/* https://officenoun.pages.dev/guide.xml
   the TV guide that goes with officenoun.xyz/tv.m3u, written the way television apps read one (XMLTV). a day ahead, and made
   fresh when somebody asks: the office channel says what it has coming, and the walls go round in the same order forever */
const OFFICE = "https://live.officenoun.pages.dev/live/now", WALLS = "https://walls-tv.officenoun.pages.dev/pieces.json";
const START = Date.UTC(2026, 11, 22, 12), REEL = 360000, EACH = 16, DAY = 86400000;
const x = (s) => String(s ?? "").replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const t = (ms) => new Date(ms).toISOString().replace(/[-:T]/g, "").slice(0, 14) + " +0000";
const one = (channel, from, to, title, say, lang = "en") => `  <programme start="${t(from)}" stop="${t(to)}" channel="${channel}"><title lang="${x(lang)}">${x(title)}</title>${say ? `<desc lang="en">${x(say)}</desc>` : ""}</programme>`;

/** What the office channel has coming. The same thing twice in a row is one long show. */
export function office(list) {
  const L = (Array.isArray(list) ? list : []).map((g) => ({ at: Date.parse(g.at), title: String(g.title ?? ""), lang: g.lang })).filter((g) => g.at > 0 && g.title), out = [];
  for (const g of L) if (out.at(-1)?.title !== g.title) out.push(g);
  return out.map((g, i) => one("office.officenoun", g.at, out[i + 1]?.at ?? L.at(-1).at + REEL, g.title[0].toUpperCase() + g.title.slice(1), "", /^[a-z]{2}(-[A-Za-z]+)?$/.test(g.lang ?? "") ? g.lang : "en"));
}
/** The walls: eight parts of six minutes, and who's in each. */
export function walls(pieces, now) {
  const parts = Math.floor((pieces ?? []).length / EACH); if (!parts) return [];
  const names = Array.from({ length: parts }, (_, r) => [...new Set(pieces.slice(r * EACH, (r + 1) * EACH).map((p) => p.by))]);
  const first = Math.floor((now - START) / REEL), out = [];
  for (let n = first; START + n * REEL < now + DAY; n++) { const r = ((n % parts) + parts) % parts; out.push(one("walls.officenoun", START + n * REEL, START + (n + 1) * REEL, `The walls, part ${r + 1} of ${parts}`, `Everything we've collected, one at a time, with whoever made it. In this part: ${names[r].join(", ")}.`)); }
  return out;
}
export const guide = (list, pieces, now) => `<?xml version="1.0" encoding="UTF-8"?>
<tv source-info-name="Office Noun" source-info-url="https://officenoun.xyz/live/">
  <channel id="office.officenoun"><display-name>Office Noun</display-name><icon src="https://officenoun.xyz/clock-in/us.png"/><url>https://officenoun.xyz/live/</url></channel>
  <channel id="walls.officenoun"><display-name>The walls</display-name><icon src="https://officenoun.xyz/live/walls/guards/owl.png"/><url>https://officenoun.xyz/live/walls/</url></channel>
${[...office(list), ...walls(pieces, now)].join("\n")}
</tv>
`;
export async function onRequestGet() {
  const get = async (u) => { try { const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); return r.ok ? await r.json() : null; } catch { return null; } };
  const [o, w] = await Promise.all([get(OFFICE), get(WALLS)]), ok = o || w; /* one channel's list is still worth having if the other won't answer */
  return new Response(guide(o?.guide, w?.pieces, Date.now()), { status: ok ? 200 : 503, headers: { "content-type": "application/xml; charset=utf-8", "cache-control": ok ? "public, max-age=600" : "no-store", "access-control-allow-origin": "*" } });
}
