/* https://officenoun.pages.dev/guide.xml
   the TV guide that goes with officenoun.xyz/tv.m3u, written the way television apps read one (XMLTV). a day ahead, and made
   fresh when somebody asks. both channels say for themselves what they have coming */
const OFFICE = "https://live.officenoun.pages.dev/live/now", WALLS = "https://walls-tv.officenoun.pages.dev/guide.json";
const REEL = 360000; /* six minutes */
const x = (s) => String(s ?? "").replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const t = (ms) => new Date(ms).toISOString().replace(/[-:T]/g, "").slice(0, 14) + " +0000";
const one = (channel, from, to, title, say, lang = "en") => `  <programme start="${t(from)}" stop="${t(to)}" channel="${channel}"><title lang="${x(lang)}">${x(title)}</title>${say ? `<desc lang="en">${x(say)}</desc>` : ""}</programme>`;

/** What the office channel has coming. The same thing twice in a row is one long show. */
export function office(list) {
  const L = (Array.isArray(list) ? list : []).map((g) => ({ at: Date.parse(g.at), title: String(g.title ?? ""), lang: g.lang })).filter((g) => g.at > 0 && g.title), out = [];
  for (const g of L) if (out.at(-1)?.title !== g.title) out.push(g);
  return out.map((g, i) => one("office.officenoun", g.at, out[i + 1]?.at ?? L.at(-1).at + REEL, g.title[0].toUpperCase() + g.title.slice(1), "", /^[a-z]{2}(-[A-Za-z]+)?$/.test(g.lang ?? "") ? g.lang : "en"));
}
/** The walls: each part is six minutes, and who's in it. The station that plays them says what's on, because it knows when a new part joins. */
export function walls(list) {
  const L = (Array.isArray(list) ? list : []).map((g) => ({ at: Date.parse(g.at), part: Number(g.part), of: Number(g.of), by: Array.isArray(g.by) ? g.by : [] })).filter((g) => g.at > 0 && g.part > 0 && g.of >= g.part);
  return L.map((g) => one("walls.officenoun", g.at, g.at + REEL, `The walls, part ${g.part} of ${g.of}`, `Pictures we've collected, one at a time, with whoever made them. In this part: ${g.by.join(", ")}.`));
}
export const guide = (list, parts) => `<?xml version="1.0" encoding="UTF-8"?>
<tv source-info-name="Office Noun" source-info-url="https://officenoun.xyz/live/">
  <channel id="office.officenoun"><display-name>Office Noun</display-name><icon src="https://officenoun.xyz/clock-in/us.png"/><url>https://officenoun.xyz/live/</url></channel>
  <channel id="walls.officenoun"><display-name>The walls</display-name><icon src="https://officenoun.xyz/live/walls/guards/owl.png"/><url>https://officenoun.xyz/live/walls/</url></channel>
${[...office(list), ...walls(parts)].join("\n")}
</tv>
`;
export async function onRequestGet() {
  const get = async (u) => { try { const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); return r.ok ? await r.json() : null; } catch { return null; } };
  const [o, w] = await Promise.all([get(OFFICE), get(WALLS)]), ok = o || w; /* one channel's list is still worth having if the other won't answer */
  return new Response(guide(o?.guide, w?.guide), { status: ok ? 200 : 503, headers: { "content-type": "application/xml; charset=utf-8", "cache-control": ok ? "public, max-age=600" : "no-store", "access-control-allow-origin": "*" } });
}
