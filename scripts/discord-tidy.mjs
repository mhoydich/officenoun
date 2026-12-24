// Takes messages down from the office's rooms: scams, spam, somebody's secret words posted by mistake.
//
//   DOWN="ROOM_NAME/MESSAGE_ID ..." node scripts/discord-tidy.mjs
//
// The log is public, so it says how many went and from where, never what they said or who said it.
import { pathToFileURL } from "node:url";
import { connect, findGuild } from "./discord-posts.mjs";

/** "front-desk/123 pets/456" as [{room, id}]. Throws on anything else. */
export function wanted(text) {
  const parts = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) throw new Error("say what comes down: ROOM/MESSAGE_ID, with a space between each");
  if (parts.length > 50) throw new Error("fifty at a time");
  return parts.map((part) => {
    const m = /^([a-z0-9-]{1,100})\/(\d{15,22})$/.exec(part);
    if (!m) throw new Error("each one looks like front-desk/1320000000000000000");
    return { room: m[1], id: m[2] };
  });
}

export async function tidy({ list, api, guildId, log = console.log }) {
  guildId = await findGuild({ api, guildId });
  const rooms = (await api("GET", `/guilds/${guildId}/channels`)).filter((c) => c.type === 0 || c.type === 5);
  let gone = 0;
  for (const { room, id } of list) {
    const found = rooms.find((c) => c.name === room);
    if (!found) {
      log(`note: no room called ${room}.`);
      continue;
    }
    try {
      await api("DELETE", `/channels/${found.id}/messages/${id}`);
      gone += 1;
      log(`took one down in ${room}`);
    } catch (error) {
      // already gone is fine
      if (![403, 404].includes(error.status)) throw error;
      log(`note: couldn't take one down in ${room} (${error.status}).`);
    }
  }
  log(`${gone} down.`);
  return gone;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  Promise.resolve()
    .then(() => tidy({ list: wanted(process.env.DOWN), ...connect(process.env) }))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
