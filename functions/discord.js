/* discord knocks here. nothing's kept, and nothing's answered unless discord signed it. */
import KEY from "../live-lib/discord-key.js";
import reels from "../live-lib/reels/index.js";
import schedule from "../live-lib/schedule.js";
import { nowPlaying } from "../live-lib/programme.js";
import { answer, signed } from "../live-lib/discord.js";
export async function onRequestPost({ request }) {
  const body = await request.text(); if (body.length > 2e5 || !(await signed(KEY, request.headers.get("x-signature-ed25519"), request.headers.get("x-signature-timestamp"), body))) return new Response("invalid request signature", { status: 401 });
  return Response.json(answer(JSON.parse(body), { now: nowPlaying(Date.now() / 1000, schedule, reels) }));
}
export function onRequestGet() { return new Response("this is where discord knocks. you want officenoun.xyz.", { headers: { "content-type": "text/plain; charset=utf-8" } }); }
