import reels from "../../live-lib/window/reels-youtube.js";
import schedule, { END } from "../../live-lib/window/schedule.js";
import { START } from "../../live-lib/channel.js";
import { DOOR, choose, isKey, push } from "../../live-lib/push.js";
/* POST /live/push?n=&base=&from=   with the stream key in the x-live-key header.
   takes about thirty seconds: that's how long the piece is. the answer never has the key in it, and there's nothing here
   to look up later. it only ever sends our own window, and only to youtube, and it's the copy with a link where the
   coin's address is (renderer/window/youtube.py). */
const say = (o, status = 200) => new Response(JSON.stringify(o) + "\n", { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const whole = (v) => (/^\d{1,9}$/.test(v ?? "") ? Number(v) : undefined);
export async function onRequestPost({ request, env }) {
  const key = request.headers.get("x-live-key"), q = new URL(request.url).searchParams, unit = Object.values(reels)[0], now = () => Date.now() / 1000;
  if (!isKey(key)) return say({ ok: false, why: "bring a stream key" }, 400);
  const asked = whole(q.get("n")), n = choose(asked, now(), unit), base = Math.min(whole(q.get("base")) ?? n, n), from = n === asked ? whole(q.get("from")) : undefined;
  if (START + n * unit.seg >= END) return say({ ok: true, over: true });
  const load = async (v, piece) => {
    const r = await env.ASSETS.fetch(new URL("/live/wy/" + v + "/" + String(piece).padStart(3, "0") + ".ts", request.url));
    if (!r.ok) throw new Error("missing piece"); return new Uint8Array(await r.arrayBuffer());
  };
  const send = async (file, body) => {
    try {
      const r = await fetch(DOOR + "?cid=" + key + "&copy=0&file=" + file, { method: "POST", body, headers: { "user-agent": "office noun / window / 1", "content-type": file.endsWith(".ts") ? "video/mp2t" : "application/x-mpegURL" } });
      await r.body?.cancel(); return r.status;
    } catch { return 599; }
  };
  try { return say(await push({ n, base, from, schedule, reels, load, send, now, sleep: (ms) => new Promise((ok) => setTimeout(ok, ms)) })); }
  catch { return say({ ok: false, n, base, why: "something broke on our side" }, 500); }
}
