/* https://officenoun.pages.dev/guide.xml
   the TV guide that goes with officenoun.xyz/tv.m3u, written the way television apps read one (XMLTV). a day ahead, and made
   fresh when somebody asks. both channels say for themselves what they have coming */
const OFFICE = "https://live.officenoun.pages.dev/live/now", WALLS = "https://walls-tv.officenoun.pages.dev/guide.json";
const REEL = 360000; /* six minutes */
const x = (s) => String(s ?? "").replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const t = (ms) => new Date(ms).toISOString().replace(/[-:T]/g, "").slice(0, 14) + " +0000";
const one = (channel, from, to, title, say, lang = "en") => `  <programme start="${t(from)}" stop="${t(to)}" channel="${channel}"><title lang="${x(lang)}">${x(title)}</title>${say ? `<desc lang="en">${x(say)}</desc>` : ""}</programme>`;

/** /live/now lists changes over the next day. The final show lasts through the end of that window. */
export function office(list, nowMs = Date.now()) {
  const until = nowMs + 24 * 60 * 60 * 1000;
  const changes = [];
  for (const row of Array.isArray(list) ? list : []) {
    const at = Date.parse(row?.at), title = String(row?.title ?? "").trim();
    const previous = changes.at(-1);
    if (!(at > 0 && at < until) || !title || (previous && (at <= previous.at || title === previous.title))) continue;
    changes.push({ at, title, lang: row.lang });
  }
  return changes.map(({ at, title, lang }, i) => one(
    "office.officenoun", at, changes[i + 1]?.at ?? until,
    title[0].toUpperCase() + title.slice(1), "", /^[a-z]{2}(-[A-Za-z]+)?$/.test(lang ?? "") ? lang : "en",
  ));
}
/** The walls: each part is six minutes, and who's in it. The station that plays them says what's on, because it knows when a new part joins. */
export function walls(list) {
  const L = (Array.isArray(list) ? list : []).filter(Boolean).map((g) => ({ at: Date.parse(g.at), part: Number(g.part), of: Number(g.of), by: Array.isArray(g.by) ? g.by : [] })).filter((g) => g.at > 0 && g.part > 0 && g.of >= g.part);
  return L.map((g) => one("walls.officenoun", g.at, g.at + REEL, `The walls, part ${g.part} of ${g.of}`, `Pictures we've collected, one at a time, with whoever made them. In this part: ${g.by.join(", ")}.`));
}
const render = (programmes) => `<?xml version="1.0" encoding="UTF-8"?>
<tv source-info-name="Office Noun" source-info-url="https://officenoun.xyz/live/">
  <channel id="office.officenoun"><display-name>Office Noun</display-name><icon src="https://officenoun.xyz/clock-in/us.png"/><url>https://officenoun.xyz/live/</url></channel>
  <channel id="walls.officenoun"><display-name>The walls</display-name><icon src="https://officenoun.xyz/live/walls/guards/owl.png"/><url>https://officenoun.xyz/live/walls/</url></channel>
${programmes.join("\n")}
</tv>
`;
export const guide = (list, parts, nowMs = Date.now()) => render([...office(list, nowMs), ...walls(parts)]);
export async function onRequestGet() {
  const nowMs = Date.now();
  const get = async (url) => {
    try {
      // Older Pages runtimes reject redirect: "error". "manual" exposes the 3xx
      // here, where the status check drops it without following the new address.
      const r = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  };
  const [o, w] = await Promise.all([get(OFFICE), get(WALLS)]);
  const shows = office(o?.guide, nowMs), art = walls(w?.guide);
  // Keep the surviving channel available, but let the missing one recover on the next request.
  const both = shows.length && art.length;
  return new Response(render([...shows, ...art]), {
    status: shows.length || art.length ? 200 : 503,
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": both ? "public, max-age=600" : "no-store", "access-control-allow-origin": "*" },
  });
}
