// Tells the search engines that listen (Bing, Yandex, Naver, Seznam, Yep) which pages changed, once they're up.
// It's the open IndexNow protocol: https://www.indexnow.org. The key isn't a secret: it's a file on the site that shows we're us.
//   node scripts/indexnow.mjs --all            every page in the sitemap (once, or after a big change)
//   node scripts/indexnow.mjs FILE FILE ...    the pages those files belong to (repo paths, such as public/track/track.js)
//   --dry says what it would send and sends nothing
export const HOST = "officenoun.xyz", KEY = "a73e6a50bdf412910c89e3fbb30525da";
const SITE = `https://${HOST}/`;

// Some pages aren't a file under public/. Most of those go by name: src/exits.template.html and data/exits.json make /exits/, and data/words/ja.json makes /ja/.
// These are the ones that don't. The list lives here because the job that runs this only fetches this one file.
const MADE = [
  [/^readouts\/|^src\/index\.template\.html$/, ""],
  [/^src\/bench-study\.template\.html$/, "bench/study/"],
  [/^data\/linkedin-queue\.json$|^scripts\/linkedin-page\.mjs$/, "linkedin/"],
  [/^src\/rail-post\//, "stamps/603/"],
  [/^data\/paid-wire\.json$/, "wire/paid/", "wire/media-kit/", "wire/case-study/"],
  [/^data\/paid-wire-receipts\.json$/, "wire/paid/receipt/"],
  [/^scripts\/museum(-cards)?\.mjs$/, "shelf/games/", "shelf/games/cards/"],
  [/^scripts\/horse-pages\.mjs$|^public\/track\/book\/totals\.json$/, "track/horse/*"],
  [/^public\/live\/index\.html$/, "live/floor/"]
];
// which pages does this file belong to? the nearest page above it that's in the sitemap, or what it's made into. pictures for posts and data don't count
export function routesOf(file, routes) {
  const out = new Set();
  for (const [pattern, ...targets] of MADE) {
    if (!pattern.test(file)) continue;
    for (const target of targets) {
      if (target.endsWith("*")) {
        for (const route of routes) if (route.startsWith(target.slice(0, -1))) out.add(route);
      } else if (routes.includes(target)) out.add(target);
    }
  }
  const name = /^(?:src|data|data\/words)\/([a-z0-9-]+)(?:\.template\.html|\.json)$/.exec(file)?.[1]; if (name && routes.includes(name + "/")) out.add(name + "/");
  const m = /^public\/(.+)$/.exec(file);
  if (m && !/^(punched|receipts|crew)\/(?!index\.html$)/.test(m[1])) {
    if (m[1] === "index.html" && routes.includes("")) out.add("");
    else { const near = routes.filter((r) => r && m[1].startsWith(r)).sort((a, b) => b.length - a.length)[0]; if (near) out.add(near); }
  }
  return [...out];
}
export function pagesFor(files, urls) {
  const routes = urls.map((u) => u.slice(SITE.length));
  return [...new Set(files.flatMap((f) => routesOf(f, routes)))].map((r) => SITE + r).sort();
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
