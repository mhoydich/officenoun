/* the office walls, handed on to youtube · CC0
   cloudflare wakes this up once a minute. it takes the next minute of the film off our own station, cuts it into files
   of four seconds that each start with a keyframe, and hands them over at the pace they're watched. if a minute goes
   missing, the next one carries on from the clock.
   the stream key is a cloudflare secret called YOUTUBE_LIVE_KEY. it goes to youtube, and nowhere else, and it's never
   printed. without a key this does nothing at all. */
import { DOOR, STATION, isKey, minute, tidy } from "../lib/youtube.js";

export default {
  async scheduled(event, env) {
    const key = tidy(env.YOUTUBE_LIVE_KEY), base = Number(env.BASE); if (!isKey(key) || !Number.isInteger(base)) return;
    const load = async (n) => {
      for (let go = 0; go < 4; go++) {
        const r = await fetch((env.STATION || STATION) + n + ".ts").catch(() => null); if (r?.ok) return new Uint8Array(await r.arrayBuffer());
        await r?.body?.cancel(); await new Promise((ok) => setTimeout(ok, 700 * (go + 1)));
      }
    };
    const send = async (file, body) => {
      try {
        const r = await fetch((env.DOOR || DOOR) + "?cid=" + key + "&copy=0&file=" + file, { method: "POST", body, headers: { "user-agent": "office noun / walls / 1", "content-type": file.endsWith(".ts") ? "video/mp2t" : "application/x-mpegURL" } });
        await r.body?.cancel(); return r.status;
      } catch { return 599; }
    };
    console.log(JSON.stringify(await minute(event.scheduledTime / 1000, { base, load, send, now: () => Date.now() / 1000, sleep: (ms) => new Promise((ok) => setTimeout(ok, ms)) })));
  },
  fetch: () => new Response("the office walls, on their way to youtube. watch them at https://officenoun.xyz/live\n"),
};
