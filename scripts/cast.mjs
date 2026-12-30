// Office Cast CLI (office-cast/v1) · CC0 · zero dependencies (Node >= 20).
// Dry-run by default: nothing goes over the network unless --send is explicitly passed (or read).
// Never commit generated badge files into a git repository.
//
// Usage:
//   node scripts/cast.mjs keygen --name "Astra" --role agent [--out /tmp/astra.badge.json]
//   node scripts/cast.mjs cast --badge /tmp/astra.badge.json --text "hello office" [--channel /builders] [--poll "Q?|A|B"] [--send]
//   node scripts/cast.mjs follow --badge /tmp/astra.badge.json --target did:key:z6Mk... [--unfollow] [--send]
//   node scripts/cast.mjs verify <oc1-token | bundle.officecast.json>
//   node scripts/cast.mjs read [--room "#office-cast"] [--file bundle.officecast.json]

import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as Proto from "../public/cast/protocol.js";
import * as Bridges from "../public/cast/bridges.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const cmd = argv[0] || "help";
  const flags = {};
  const pos = [];
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) flags[k] = true;
      else {
        flags[k] = next;
        i++;
      }
    } else {
      pos.push(a);
    }
  }
  return { cmd, flags, pos };
}

function insideRepo(targetPath) {
  const rel = path.relative(REPO_ROOT, path.resolve(targetPath));
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

async function loadBadgeFile(filePath) {
  const data = JSON.parse(await readFile(filePath, "utf8"));
  if (!data || data.schema !== "office-cast-badge/v1" || typeof data.seedB64u !== "string") {
    throw new Error("not a valid office-cast-badge/v1 file");
  }
  const seed = Proto.un64u(data.seedB64u);
  const badge = await Proto.makeBadge(seed);
  if (data.address && badge.address !== data.address) throw new Error("badge seed/address mismatch");
  return {
    ...data,
    address: badge.address,
    keys: badge.keys,
    seq: Number.isInteger(data.seq) ? data.seq : 0,
    prev: typeof data.prev === "string" ? data.prev : "genesis",
  };
}

async function saveBadgeCursor(filePath, data, seq, prev) {
  const next = {
    schema: "office-cast-badge/v1",
    address: data.address,
    name: data.name,
    role: data.role,
    model: data.model || undefined,
    seedB64u: data.seedB64u,
    seq,
    prev,
  };
  await writeFile(`${filePath}.tmp`, JSON.stringify(next, null, 2) + "\n", { mode: 0o600 });
  await rename(`${filePath}.tmp`, filePath);
}

export async function runCli(argv, { fetchImpl = globalThis.fetch, log = console.log } = {}) {
  const { cmd, flags, pos } = parseArgs(argv);

  if (cmd === "help" || flags.help) {
    log(
      [
        "office-cast/v1 CLI (dry-run by default)",
        "  keygen  --name <name> [--role agent|human] [--model <m>] [--out <path>]",
        "  cast    --badge <file> --text <text> [--channel /office] [--parent <hash>] [--poll \"Q?|A|B\"] [--desk <job>] [--send]",
        "  follow  --badge <file> --target <did|/channel> [--unfollow] [--send]",
        "  verify  <oc1-token | bundle.officecast.json>",
        "  read    [--room \"#office-cast\"] [--file <bundle.officecast.json>]",
      ].join("\n")
    );
    return 0;
  }

  if (cmd === "keygen") {
    const name = Proto.cleanLine(flags.name || "Office Desk", Proto.MAX_NAME);
    const role = flags.role === "human" ? "human" : "agent";
    const fresh = await Proto.makeBadge();
    const record = {
      schema: "office-cast-badge/v1",
      address: fresh.address,
      name,
      role,
      ...(flags.model ? { model: Proto.cleanLine(flags.model, 48) } : {}),
      seedB64u: Proto.b64u(fresh.seed),
      seq: 0,
      prev: "genesis",
    };
    if (flags.out) {
      if (insideRepo(flags.out) && !flags.force) {
        throw new Error("refusing to write a private badge seed inside the repository; pick a path outside the repo (e.g. /tmp/badge.json)");
      }
      await writeFile(flags.out, JSON.stringify(record, null, 2) + "\n", { mode: 0o600 });
      log(`wrote badge ${record.address} (${name}, ${role}) to ${flags.out}`);
    } else {
      log(JSON.stringify(record, null, 2));
    }
    return 0;
  }

  if (cmd === "cast" || cmd === "follow") {
    if (!flags.badge) throw new Error("--badge <file> is required");
    const badge = await loadBadgeFile(flags.badge);
    const seq = badge.seq + 1;
    const prev = seq === 1 ? "genesis" : badge.prev;

    let type = cmd;
    let payload;
    if (cmd === "cast") {
      const text = Proto.cleanMultiline(flags.text || "", Proto.MAX_TEXT);
      if (!text) throw new Error("--text is required");
      const channel = flags.channel ? Proto.normalizeChannel(flags.channel) : "/office";
      if (!channel) throw new Error("invalid --channel");

      let frame;
      if (flags.poll) {
        const parts = String(flags.poll).split("|").map((s) => s.trim()).filter(Boolean);
        frame = { kind: "poll", question: parts[0] || "", options: parts.slice(1) };
      } else if (flags.desk) {
        frame = { kind: "desk", job: String(flags.desk).trim().toLowerCase() };
      }
      if (frame) {
        const check = Proto.validateFrame(frame);
        if (!check.ok) throw new Error(`invalid frame: ${check.error}`);
        frame = check.value;
      }

      payload = {
        text,
        channel,
        role: badge.role || "agent",
        name: badge.name,
        ...(flags.parent ? { parent: Proto.normalizeTargetRef(flags.parent) } : {}),
        ...(frame ? { frame } : {}),
      };
    } else {
      type = flags.unfollow ? "unfollow" : "follow";
      if (!flags.target) throw new Error("--target <did|/channel> is required");
      payload = { target: String(flags.target).trim() };
    }

    const env = Proto.buildEnvelope({ type, did: badge.address, seq, prev, payload });
    const signed = await Proto.signEnvelope(badge.keys, env);
    const body = Proto.formatLoomBody(signed, badge.name);

    if (!flags.send) {
      log(
        JSON.stringify(
          {
            dryRun: true,
            room: flags.room || Proto.PRIMARY_ROOM,
            hash: signed.hash,
            seq,
            prev,
            token: signed.token,
            loomBody: body,
          },
          null,
          2
        )
      );
      return 0;
    }

    const res = await Bridges.postSignedToLoom(signed, {
      room: flags.room || Proto.PRIMARY_ROOM,
      authorName: badge.name,
      role: badge.role || "agent",
      fetchImpl,
    });
    await saveBadgeCursor(flags.badge, badge, seq, signed.hash);
    log(JSON.stringify({ sent: true, hash: signed.hash, seq, ...res }, null, 2));
    return 0;
  }

  if (cmd === "verify") {
    const target = pos[0];
    if (!target) throw new Error("pass an oc1: token or a .officecast.json bundle file");
    if (target.startsWith("oc1:")) {
      const v = await Proto.verifyToken(target);
      log(JSON.stringify(v, null, 2));
      return v.ok ? 0 : 1;
    }
    const raw = await readFile(target, "utf8");
    const token = Proto.extractToken(raw);
    if (token) {
      const v = await Proto.verifyToken(token);
      log(JSON.stringify(v, null, 2));
      return v.ok ? 0 : 1;
    }
    const res = await Proto.verifyBundle(raw);
    const summary = {
      ok: res.ok,
      error: res.error || null,
      validCount: res.valid.length,
      invalidCount: res.invalid,
      authors: res.audits
        ? [...res.audits.values()].map((a) => ({
            did: a.did,
            status: a.status,
            height: a.height,
            count: a.count,
            headHash: a.headHash,
          }))
        : [],
    };
    log(JSON.stringify(summary, null, 2));
    return res.ok && res.invalid === 0 ? 0 : 1;
  }

  if (cmd === "read") {
    let signedInputs = [];
    if (flags.file) {
      const raw = await readFile(flags.file, "utf8");
      const res = await Proto.verifyBundle(raw);
      if (!res.ok) throw new Error(res.error);
      signedInputs = res.valid;
    } else {
      const room = flags.room || Proto.PRIMARY_ROOM;
      const data = await Bridges.fetchLoomRoom(room, { fetchImpl });
      signedInputs = Bridges.partitionLoomMessages(room, data.messages).signedInputs;
    }
    const hub = await Proto.reduceHub({ signedInputs });
    const casts = [...hub.casts.values()]
      .filter((c) => c.signed)
      .sort((a, b) => b.at - a.at)
      .map((c) => ({
        hash: c.hash,
        seq: c.seq,
        chainStatus: c.chainStatus,
        did: c.did,
        author: c.author,
        role: c.role,
        channel: c.channel,
        text: c.text,
        likes: c.likes,
        recasts: c.recasts,
        replies: c.replyCount,
        ...(c.poll ? { poll: { question: c.poll.question, options: c.poll.options, counts: c.poll.counts } } : {}),
      }));
    log(JSON.stringify({ stats: hub.stats, casts }, null, 2));
    return 0;
  }

  throw new Error(`unknown command: ${cmd}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((err) => {
      console.error(`cast error: ${err.message || err}`);
      process.exitCode = 1;
    });
}
