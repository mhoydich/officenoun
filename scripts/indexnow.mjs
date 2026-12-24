// Tells the search engines that listen (Bing, Yandex, Naver, Seznam, Yep) which pages changed, once they're up.
// It's the open IndexNow protocol: https://www.indexnow.org. The key isn't a secret: it's a file on the site that shows we're us.
//   node scripts/indexnow.mjs --all            every page in the sitemap (once, or after a big change)
//   node scripts/indexnow.mjs FILE FILE ...    the pages those files belong to (repo paths, such as public/track/track.js)
//   --dry says what it would send and sends nothing
export const HOST = "officenoun.xyz", KEY = "a73e6a50bdf412910c89e3fbb30525da";
const SITE = `https://${HOST}/`;

// which pages do these files belong to? a file belongs to the nearest page above it that's in the sitemap. pictures for posts and data don't count
export function pagesFor(files, urls) {
  const routes = urls.map((u) => u.slice(SITE.length)).sort((a, b) => b.length - a.length), out = new Set();
  for (const f of files) {
    const m = /^public\/(.+)$/.exec(f); if (!m || /^(punched|receipts|crew)\//.test(m[1])) continue;
    if (m[1] === "index.html") { out.add(SITE); continue; }
    const r = routes.find((r) => r && m[1].startsWith(r)); if (r) out.add(SITE + r);
  }
  return [...out].sort();
}
export const body = (urlList) => ({ host: HOST, key: KEY, keyLocation: `${SITE}${KEY}.txt`, urlList });

async function main() {
  const args = process.argv.slice(2), dry = args.includes("--dry"), all = args.includes("--all"), files = args.filter((a) => !a.startsWith("--"));
  const map = await fetch(SITE + "sitemap.xml", { signal: AbortSignal.timeout(30000) }); if (!map.ok) throw new Error(`the sitemap answered ${map.status}`);
  const urls = [...(await map.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(SITE)), list = all ? urls : pagesFor(files, urls);
  if (!list.length) return console.log("no pages changed. nothing to say.");
  console.log(`${list.length} page${list.length === 1 ? "" : "s"}:\n${list.join("\n")}`); if (dry) return;
  const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify(body(list)), signal: AbortSignal.timeout(30000) });
  console.log(`they said ${r.status}. ${{ 200: "got it.", 202: "got it, and they'll check the key.", 400: "they couldn't read it.", 403: "they couldn't find the key.", 422: "those pages aren't ours, or the key doesn't match.", 429: "that's too many, too often." }[r.status] || ""}`);
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) await main().catch((e) => console.log(`it didn't go this time: ${e.message}. nothing's broken, they'll hear next time.`));
