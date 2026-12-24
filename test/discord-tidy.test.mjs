import test from "node:test";
import assert from "node:assert/strict";
import { tidy, wanted } from "../scripts/discord-tidy.mjs";

test("a list of rooms and messages is read, and anything else is refused", () => {
  assert.deepEqual(wanted(" front-desk/123456789012345678  pets/223456789012345678 "), [
    { room: "front-desk", id: "123456789012345678" },
    { room: "pets", id: "223456789012345678" }
  ]);
  for (const bad of ["", "front-desk", "front-desk/abc", "../x/123456789012345678", "front-desk/123456789012345678;ls"]) assert.throws(() => wanted(bad), bad);
  assert.throws(() => wanted(Array(51).fill("pets/223456789012345678").join(" ")));
});

test("only what's asked for goes, and the log names nobody", async () => {
  const calls = [];
  const said = [];
  const api = async (method, route) => {
    calls.push(`${method} ${route}`);
    if (route.endsWith("/channels")) return [{ id: "9", type: 0, name: "front-desk" }];
    if (route.endsWith("222222222222222222")) throw Object.assign(new Error("gone"), { status: 404 });
    return null;
  };
  const gone = await tidy({ list: wanted("front-desk/111111111111111111 front-desk/222222222222222222 attic/333333333333333333"), api, guildId: "1", log: (s) => said.push(s) });
  assert.equal(gone, 1);
  assert.deepEqual(calls.filter((c) => c.startsWith("DELETE")), ["DELETE /channels/9/messages/111111111111111111", "DELETE /channels/9/messages/222222222222222222"]);
  assert.ok(!said.join("\n").match(/\d{10}/), "no ids in the log");
});
