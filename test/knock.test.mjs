import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, chmod } from "node:fs/promises";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
const yml = await readFile(new URL("../.github/workflows/replies.yml", import.meta.url), "utf8");
const script = yml.split("        run: |\n")[1].split("\n").map((l) => l.slice(10)).join("\n");
/* the real script, with a door that answers from a list and a clock that doesn't wait */
async function run(answers, minutes) {
  const dir = await mkdtemp(join(tmpdir(), "knock-")), say = join(dir, "say"), n = join(dir, "n"); await writeFile(say, answers.join("\n") + "\n"); await writeFile(n, "0");
  await writeFile(join(dir, "curl"), `#!/bin/bash\nk=$(( $(cat ${n}) + 1 )); echo $k > ${n}; l=$(sed -n "\${k}p" ${say}); echo "\${l:-{\\"reason\\":\\"nothing_waiting\\"}}"\n`);
  await writeFile(join(dir, "sleep"), "#!/bin/bash\nexit 0\n"); await writeFile(join(dir, "date"), `#!/bin/bash\necho $(( $(cat ${n}) * 48 ))\n`); for (const f of ["curl", "sleep", "date"]) await chmod(join(dir, f), 0o755);
  await new Promise((ok, no) => execFile("bash", ["-c", script], { env: { PATH: `${dir}:${process.env.PATH}`, MINUTES: minutes } }, (e) => e ? no(e) : ok())); return Number(await readFile(n, "utf8"));
}
const sent = '{"ok":true,"sent":true,"reason":"sent"}', none = '{"ok":true,"sent":false,"reason":"nothing_waiting"}', soon = '{"ok":true,"sent":false,"reason":"too_soon"}';

test("the knocker keeps going while people are waiting, and for twenty minutes after the last one", async () => {
  assert.equal(await run([], "0"), 25); assert.equal(await run([sent, soon, sent, sent], "0"), 29);
  assert.equal(await run([...Array(24).fill(none), sent], "0"), 50); assert.equal(await run(Array(800).fill(sent), "0"), 400);
});
test("minutes keeps it up for answers that are held, and nonsense counts as none", async () => {
  assert.equal(await run([], "60"), 75); assert.equal(await run([], "ten; rm"), 25); assert.equal(await run([], ""), 25);
  assert.match(yml, /paths: \[data\/replies\.json\]/); assert.match(yml, /permissions: \{\}/); assert.doesNotMatch(yml, /secrets\./);
});
test("it outlasts the sender's own fifteen-minute wait, and lets a new picture go up first", () => {
  const quiet = Number(yml.match(/"\$quiet" -ge (\d+)/)[1]), nap = Number(yml.match(/^\s+sleep (\d+)$/m)[1]); assert.ok(quiet * nap > 15 * 60 + 60, `${quiet * nap}s`); assert.match(yml, /github\.event_name == 'push' && '170'/); assert.match(yml, /sleep "\$FIRST"/);
});
