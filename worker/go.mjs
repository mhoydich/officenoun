/* puts the walls on youtube:   node worker/go.mjs
   it uses the cloudflare sign-in this mac already has. you type the stream key in once, when it asks. nothing here sees
   it, and it isn't written to a file. to take the walls off again:   npx wrangler delete -c worker/wrangler.toml */
import { spawnSync } from "node:child_process";
import { at } from "../lib/walls.js";
const cf = (...a) => { const r = spawnSync("npx", ["--yes", "wrangler@4", ...a, "-c", "worker/wrangler.toml"], { stdio: "inherit", cwd: new URL("../", import.meta.url).pathname }); if (r.status) process.exit(r.status); };
cf("deploy");
console.log("\nyoutube studio, go live, stream: pick HLS, copy the stream key, paste it here.\n");
cf("secret", "put", "YOUTUBE_LIVE_KEY");
cf("deploy", "--var", "BASE:" + (at(Date.now() / 1000) + 6));
console.log("\nit starts in about two minutes.");
