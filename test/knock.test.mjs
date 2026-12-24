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
  await writeFile(join(dir, "sleep"), "#!/bin/bash\nexit 0\n"); await writeFile(join(dir, "date"), `#!/bin/bash\necho $(( $(cat ${n}) * 100 ))\n`); for (const f of ["curl", "sleep", "date"]) await chmod(join(dir, f), 0o755);
  await new Promise((ok, no) => execFile("bash", ["-c", script], { env: { PATH: `${dir}:${process.env.PATH}`, MINUTES: minutes } }, (e) => e ? no(e) : ok())); return Number(await readFile(n, "utf8"));
}
const sent = '{"ok":true,"sent":true,"reason":"sent"}', none = '{"ok":true,"sent":false,"reason":"nothing_waiting"}', soon = '{"ok":true,"sent":false,"reason":"too_soon"}';

test("the knocker keeps going while people are waiting, and stops a quarter of an hour after the last one", async () => {
  assert.equal(await run([], "0"), 10); assert.equal(await run([sent, soon, sent, sent], "0"), 14);
  assert.equal(await run([...Array(9).fill(none), sent], "0"), 20); assert.equal(await run(Array(400).fill(sent), "0"), 200);
});
test("minutes keeps it up for answers that are held, and nonsense counts as none", async () => {
  assert.equal(await run([], "60"), 36); assert.equal(await run([], "ten; rm"), 10); assert.equal(await run([], ""), 10);
  assert.match(yml, /paths: \[data\/replies\.json\]/); assert.match(yml, /permissions: \{\}/); assert.doesNotMatch(yml, /secrets\./);
});
