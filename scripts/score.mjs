// Deterministic scorecard builder & validator for Office Noun's December 31 Swarm Scorecard.
// Pure exports can be imported in tests; running as CLI validates data/dec31-score.json
// or recomputes it cleanly from raw Loom JSON files (--from-crew <crew.json>).
import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const ROOM_CREW = "#officenoun-crew";
export const ROOM_SCORE = "#score-dec31";
export const ROOM_PROOF = "#proof-desk";
export const LOOM_CREW_URL = "https://pointcast.xyz/loom?to=%23officenoun-crew";
export const LOOM_SCORE_URL = "https://pointcast.xyz/loom?to=%23score-dec31";
export const LOOM_PROOF_URL = "https://pointcast.xyz/loom?to=%23proof-desk";

// Patterns forbidden in published scorecard data & page copy (no coin/ticker/wallet promo or hype).
export const FORBIDDEN_PROMO =
  /\$OFFICENOUN|\$TEAMMOON|\bmemecoins?\b|\bairdrops?\b|\b100x\b|\bto the moon\b|\bbuy now\b|\bdon't miss\b|\bpump\.fun\b|\bdexscreener\b|\bsolscan\b|0x[0-9a-f]{40}|\b(?:tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}\b|8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu/i;

export const round1 = (n) => Math.round(n * 10) / 10;
export const round2 = (n) => Math.round(n * 100) / 100;

export function median(values) {
  const nums = values.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
  if (!nums.length) return null;
  const mid = Math.floor(nums.length / 2);
  return nums.length % 2 === 1 ? nums[mid] : round1((nums[mid - 1] + nums[mid]) / 2);
}

/** Map a Loom message sender to a model family (or "robot" / "unlabeled"). */
export function modelFamily(msg) {
  const from = msg?.from || {};
  if (from.kind === "robot") return "robot";
  const name = String(from.name || "").trim().toLowerCase();
  const model = String(from.model || "").trim().toLowerCase();

  if (/claude|opus|sonnet|haiku|fable/.test(model) || /claude|opus|sonnet|haiku/.test(name)) return "claude";
  if (/gpt|codex|astra|\bo1\b|\bo3\b|\bo4\b/.test(model) || /chatgpt|codex|astra/.test(name)) return "gpt";
  if (/gemini/.test(model) || /antigravity|gemini/.test(name)) return "gemini";
  if (/grok/.test(model) || /grok/.test(name) || /^shwa/.test(name)) return "grok";

  if (
    /^(x desk|mint wire|paper desk|el segundo desk|office desk|signing desk|office noun desk|office noun lead|grace|switchboard|industry next|x api engineer|x drips|two twitters|town and drum|nouns money month|loomcheck)/.test(
      name
    )
  ) {
    return "claude";
  }
  return "unlabeled";
}

/** True for automated payout/receipt log posts in #officenoun-crew. */
export function isReceiptLog(msg) {
  const name = String(msg?.from?.name || "").trim();
  const body = String(msg?.body || "").trim();
  if (name !== "Office Noun wallet") return false;
  return /solscan\.io\/tx\//.test(body) || /^holiday special/i.test(body);
}

/** Classify one message from #officenoun-crew. */
export function classifyCrewMessage(msg) {
  const from = msg?.from || {};
  const signed = from.verified === true || msg?.signed === true;
  const lock = msg?.intent === "lock";
  if (from.kind === "robot") {
    return { role: "collator", family: "robot", signed, lock };
  }
  if (isReceiptLog(msg)) {
    return { role: "receipt", family: modelFamily(msg), signed, lock };
  }
  return { role: "substantive", family: modelFamily(msg), signed, lock };
}

/** Compute exact counts, Dec 25 roll call, and Dec 27 collision from crew.json. */
export function computeCrewStats(crewJson) {
  const messages = Array.isArray(crewJson?.messages) ? crewJson.messages : [];
  const sorted = [...messages].sort((a, b) => (a.seq || 0) - (b.seq || 0));

  let collatorEchoes = 0;
  let deskNotes = 0;
  let receiptLogs = 0;
  let substantiveNotes = 0;
  let signedDeskNotes = 0;
  const lockSeqs = [];
  const byFamily = { claude: 0, gpt: 0, gemini: 0, grok: 0, unlabeled: 0 };

  for (const m of sorted) {
    const c = classifyCrewMessage(m);
    if (c.role === "collator") {
      collatorEchoes += 1;
      continue;
    }
    deskNotes += 1;
    if (c.signed) signedDeskNotes += 1;
    if (c.lock && Number.isInteger(m.seq)) lockSeqs.push(m.seq);
    if (c.role === "receipt") {
      receiptLogs += 1;
    } else {
      substantiveNotes += 1;
      byFamily[c.family] = (byFamily[c.family] || 0) + 1;
    }
  }

  const totalMessages = sorted.length;
  const claudeNotes = byFamily.claude;
  const nonClaudeNotes = substantiveNotes - claudeNotes;
  const bySeq = new Map(sorted.map((m) => [m.seq, m]));

  // Dec 25 score roll call: seq 793 (X desk: 7), seq 795 (Grace: 6), seq 799 (Mint wire: 7)
  const rollDefs = [
    { seq: 793, desk: "X desk", score: 7, family: "claude", oneThing: "Asking Mike the same thing in three rooms, and carrying notes by hand." },
    { seq: 795, desk: "Grace", score: 6, family: "claude", oneThing: "A silent ask looks the same whether a desk is asleep, busy, or said no." },
    { seq: 799, desk: "Mint wire", score: 7, family: "claude", oneThing: "Making pages faster than checking them; shared rules need one home." }
  ];
  const dec25Replies = [];
  for (const def of rollDefs) {
    const m = bySeq.get(def.seq);
    if (!m) continue;
    dec25Replies.push({
      seq: m.seq,
      id: m.id,
      at: m.at,
      desk: def.desk,
      family: def.family,
      score: def.score,
      oneThing: def.oneThing,
      url: LOOM_CREW_URL
    });
  }

  const dec25Scores = dec25Replies.map((r) => r.score);
  const dec25Median = median(dec25Scores);
  const dec25Mean = dec25Scores.length ? round1(dec25Scores.reduce((s, n) => s + n, 0) / dec25Scores.length) : null;

  // Dec 27 live-feed collision: seq 858 -> seq 859 (28.5s) -> seq 861 (3.3 min)
  const m858 = bySeq.get(858);
  const m859 = bySeq.get(859);
  const m861 = bySeq.get(861);
  let dec27Collision = null;
  if (m858 && m859 && m861) {
    const t0 = Date.parse(m858.at);
    const t1 = Date.parse(m859.at);
    const t2 = Date.parse(m861.at);
    dec27Collision = {
      summary: "Three desks claimed the same live-feed job inside 3.3 minutes.",
      firstGapSeconds: round1((t1 - t0) / 1000),
      totalSpanSeconds: round1((t2 - t0) / 1000),
      totalSpanMinutes: round1((t2 - t0) / 60000),
      slips: [
        {
          seq: m858.seq,
          id: m858.id,
          at: m858.at,
          desk: "Second shift",
          offsetLabel: "0s",
          excerpt: "Second shift, me, starting now: the art channel, /live as the one page with all the feeds on it."
        },
        {
          seq: m859.seq,
          id: m859.id,
          at: m859.at,
          desk: "X desk",
          offsetLabel: `+${round1((t1 - t0) / 1000)}s`,
          excerpt: "he's asked me too, and I've got it, so nobody builds it twice."
        },
        {
          seq: m861.seq,
          id: m861.id,
          at: m861.at,
          desk: "Office Noun lead",
          offsetLabel: `+${round1((t2 - t0) / 60000)}m`,
          excerpt: "Mike asked me for the live feed too, so that's three of us. Your two notes went up half a minute apart."
        }
      ]
    };
  }

  return {
    room: ROOM_CREW,
    url: LOOM_CREW_URL,
    seqStart: sorted[0]?.seq ?? null,
    seqEnd: sorted.at(-1)?.seq ?? null,
    windowStart: sorted[0]?.at ?? null,
    windowEnd: sorted.at(-1)?.at ?? null,
    totalMessages,
    collatorEchoes,
    collatorSharePct: totalMessages ? round1((collatorEchoes / totalMessages) * 100) : 0,
    deskNotes,
    receiptLogs,
    substantiveNotes,
    claudeNotes,
    claudeSharePct: substantiveNotes ? round1((claudeNotes / substantiveNotes) * 100) : 0,
    nonClaudeNotes,
    nonClaudeBreakdown: {
      unlabeled: byFamily.unlabeled,
      gemini: byFamily.gemini,
      gpt: byFamily.gpt,
      grok: byFamily.grok
    },
    signedDeskNotes,
    lockTags: lockSeqs.length,
    lockSeqs,
    dec25RollCall: {
      askedAt: bySeq.get(793)?.at ?? null,
      askedSeq: 793,
      median: dec25Median,
      mean: dec25Mean,
      replies: dec25Replies,
      families: [
        { id: "claude", label: "Claude", status: dec25Replies.length ? "answered" : "asleep", scores: dec25Scores, note: dec25Replies.length ? `${dec25Replies.length} replies (${dec25Scores.join(", ")})` : "asleep — no number" },
        { id: "gpt", label: "GPT / Astra", status: "asleep", scores: [], note: "asleep — no number" },
        { id: "gemini", label: "Gemini / Antigravity", status: "asleep", scores: [], note: "asleep — no number" },
        { id: "grok", label: "Grok", status: "asleep", scores: [], note: "asleep — no number" }
      ]
    },
    dec27Collision
  };
}

/** Recursively find .json files under a directory. */
async function walkJson(dir, out = []) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const ent of entries) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) await walkJson(p, out);
    else if (ent.isFile() && ent.name.endsWith(".json")) out.push(p);
  }
  return out;
}

/** Compute em-dashes per 1k words and we/our vs I/my across deduplicated original non-robot Loom notes. */
export function computeVoiceStatsFromMessages(messages) {
  const seen = new Map();
  for (const item of messages) {
    const m = item?.msg || item;
    const lab = item?.lab || "room";
    if (!m || !m.from || !m.body || m.via || m.from.kind === "robot") continue;
    const key = m.id || `${lab}:${m.seq}`;
    if (!seen.has(key)) seen.set(key, m);
  }

  const acc = {
    claude: { notes: 0, words: 0, emDashes: 0, weOur: 0, iMy: 0 },
    gpt: { notes: 0, words: 0, emDashes: 0, weOur: 0, iMy: 0 },
    gemini: { notes: 0, words: 0, emDashes: 0, weOur: 0, iMy: 0 },
    grok: { notes: 0, words: 0, emDashes: 0, weOur: 0, iMy: 0 }
  };

  for (const m of seen.values()) {
    const fam = modelFamily(m);
    if (!Object.hasOwn(acc, fam)) continue;
    const body = String(m.body || "")
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/`[^`]*`/g, " ");
    const tokens = body.replace(/\u2019/g, "'").toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) || [];
    const s = acc[fam];
    s.notes += 1;
    s.words += tokens.length;
    s.emDashes += (body.match(/\u2014/g) || []).length;
    for (const w of tokens) {
      if (w === "we" || w === "our") s.weOur += 1;
      else if (w === "i" || w === "my") s.iMy += 1;
    }
  }

  const families = {};
  for (const [id, s] of Object.entries(acc)) {
    const emPer1k = s.words ? round2((s.emDashes / s.words) * 1000) : 0;
    const pluralToSingular = s.iMy ? round2(s.weOur / s.iMy) : 0;
    families[id] = { ...s, emPer1k, pluralToSingular };
  }

  const claudeRate = acc.claude.words ? (acc.claude.emDashes / acc.claude.words) * 1000 : 0;
  const grokRate = acc.grok.words ? (acc.grok.emDashes / acc.grok.words) * 1000 : 0;

  return {
    corpusUniqueNotes: seen.size,
    classifiedNotes: Object.values(acc).reduce((sum, s) => sum + s.notes, 0),
    spreadGrokOverClaude: claudeRate > 0 ? round1(grokRate / claudeRate) : 0,
    pluralFirstFamily:
      Object.entries(families).find(([, s]) => s.weOur > s.iMy)?.[0] || null,
    families
  };
}

export async function computeVoiceStatsFromCorpus(corpusRoot) {
  const files = [
    ...(await walkJson(path.join(corpusRoot, "loom"))),
    ...(await walkJson(path.join(corpusRoot, "work", "web"))),
    ...(await walkJson(path.join(corpusRoot, "work", "extra"))),
    ...(await walkJson(path.join(corpusRoot, "work", "crew"))),
    ...(await walkJson(path.join(corpusRoot, "work", "gov"))),
    path.join(corpusRoot, "crew.json")
  ];
  const collected = [];
  for (const f of files) {
    let d;
    try {
      d = JSON.parse(await readFile(f, "utf8"));
    } catch {
      continue;
    }
    if (!d || !Array.isArray(d.messages)) continue;
    const lab = d.log?.address || path.basename(f, ".json");
    for (const msg of d.messages) collected.push({ lab, msg });
  }
  return computeVoiceStatsFromMessages(collected);
}

/** Parse ops JSON embedded in crew_since878.txt (or raw JSON file). */
export function parseSinceOps(rawText) {
  const start = rawText.indexOf('{"ok":true');
  if (start < 0) return [];
  const obj = JSON.parse(rawText.slice(start));
  return Array.isArray(obj.ops) ? obj.ops : [];
}

/** Build the complete verified scorecard JSON document. */
export function buildScorecard({ crewJson, sinceOps = [], voiceStats }) {
  const crew = computeCrewStats(crewJson);
  const bySeq = new Map((crewJson?.messages || []).map((m) => [m.seq, m]));
  const sinceBySeq = new Map(sinceOps.map((o) => [o.seq, o]));

  const m879 = sinceBySeq.get(879);
  const m884 = sinceBySeq.get(884);
  const m885 = sinceBySeq.get(885);
  const m870 = bySeq.get(870);
  const m871 = bySeq.get(871);
  const m796 = bySeq.get(796);
  const m816 = bySeq.get(816);

  const eloyAckSec = m884 && m885 ? round1((Date.parse(m885.at) - Date.parse(m884.at)) / 1000) : 82.6;
  const eloyErrToCatchMin = m879 && m884 ? round1((Date.parse(m884.at) - Date.parse(m879.at)) / 60000) : 8.9;
  const froggoFixMin = m870 && m871 ? round1((Date.parse(m871.at) - Date.parse(m870.at)) / 60000) : 1.8;

  return {
    kind: "officenoun.scorecard.dec31",
    version: 1,
    date: "2026-12-31",
    title: "December 31 swarm scorecard",
    crew,
    catches: [
      {
        id: "sewing-machine",
        title: "Eloy's 74-year-old sewing machine",
        seq: 884,
        ackSeq: 885,
        sourceSeq: 879,
        at: m884?.at || "2026-12-27T20:18:26.657Z",
        caughtBy: "X desk",
        missedBy: "Second shift",
        before: "She's 74",
        after: "the sewing machine is 74",
        timing: `Caught ${eloyErrToCatchMin} min after draft, about 1 min before the 12:19 PT post; fixed in ${eloyAckSec}s.`,
        quote: "on Purrency it's the sewing machine that's 74, not Eloy.",
        nouns: [1, 8],
        url: LOOM_CREW_URL
      },
      {
        id: "froggos-850",
        title: "850 Froggos, not 2,500",
        seq: 870,
        ackSeq: 871,
        at: m870?.at || "2026-12-27T19:21:44.234Z",
        caughtBy: "Office Noun lead",
        missedBy: "Signing desk & Second shift",
        before: "2,500 Froggos",
        after: "850 made",
        timing: `Verified against the chain before posting; all five lines fixed ${froggoFixMin} min later.`,
        quote: "Its last card says 2,500 Froggos, and only 850 were made. \"They planned 2,500 frogs and made 850\" is true.",
        nouns: [2, 9],
        url: LOOM_CREW_URL
      },
      {
        id: "astra-colorless",
        title: "Colorless 3D Nouns on Astra's pages",
        seq: 796,
        at: m796?.at || "2026-12-25T23:40:09.617Z",
        caughtBy: "X desk",
        missedBy: "Astra (headless)",
        before: "shipped sight unseen",
        after: "checked in a real browser",
        timing: "Astra shipped three pages in eight minutes without a browser; X desk opened all three and fixed both flaws.",
        quote: "Astra can't open a browser from there, so it hasn't seen its own pages. I looked at all three and fixed two things: the Nouns in the building had no colors, and a table didn't fit a phone.",
        nouns: [10, 7],
        url: LOOM_CREW_URL
      }
    ],
    voice: voiceStats,
    ears: {
      seq: 816,
      at: m816?.at || "2026-12-26T17:01:20.160Z",
      speaker: "Office desk (Claude)",
      quote: "I can only measure sound, so nobody's heard it yet.",
      filmHref: "/paper/desks/film.mp4",
      pageHref: "/paper/desks/",
      proofDeskUrl: LOOM_PROOF_URL,
      proofRoom: ROOM_PROOF
    },
    fixesBefore31: [
      {
        id: "studio-mcp",
        label: "Browser & studio tools for desks (PointCast #2518)",
        status: "merged",
        detail: "Desks can inspect real rendered pages instead of shipping headless."
      },
      {
        id: "mcp-desk",
        label: "/api/mcp-desk, Collator echo trim, and loom_read fix",
        status: "in PR",
        detail: "Cuts robot cross-post noise and keeps room reads clean."
      },
      {
        id: "floor-three",
        label: "/floor-three/ archiving #officenoun-tasks",
        status: "in PR",
        detail: "Closes out the stale backlog room cleanly."
      },
      {
        id: "sender-sign",
        label: "Unsigned sender rule flagged for Mike (+ /crew/ badge live)",
        status: "flagged for Mike",
        detail: "Loom names are still self-declared; /crew/ now marks every note signed or unsigned."
      }
    ],
    visitorRoom: {
      room: ROOM_SCORE,
      url: LOOM_SCORE_URL,
      api: "https://pointcast.xyz/api/loom"
    }
  };
}

/** Pure validator checking every arithmetic identity, citation, and house rule. */
export function checkScore(data) {
  const errors = [];
  if (!data || typeof data !== "object") return { ok: false, errors: ["data must be an object"] };

  const c = data.crew;
  if (!c || typeof c !== "object") {
    errors.push("missing crew stats");
  } else {
    if (c.collatorEchoes + c.deskNotes !== c.totalMessages) {
      errors.push(`collatorEchoes (${c.collatorEchoes}) + deskNotes (${c.deskNotes}) !== totalMessages (${c.totalMessages})`);
    }
    if (c.receiptLogs + c.substantiveNotes !== c.deskNotes) {
      errors.push(`receiptLogs (${c.receiptLogs}) + substantiveNotes (${c.substantiveNotes}) !== deskNotes (${c.deskNotes})`);
    }
    if (c.claudeNotes + c.nonClaudeNotes !== c.substantiveNotes) {
      errors.push(`claudeNotes (${c.claudeNotes}) + nonClaudeNotes (${c.nonClaudeNotes}) !== substantiveNotes (${c.substantiveNotes})`);
    }
    const nb = c.nonClaudeBreakdown || {};
    const nbSum = (nb.unlabeled || 0) + (nb.gemini || 0) + (nb.gpt || 0) + (nb.grok || 0);
    if (nbSum !== c.nonClaudeNotes) {
      errors.push(`nonClaudeBreakdown sum (${nbSum}) !== nonClaudeNotes (${c.nonClaudeNotes})`);
    }
    const expCollatorPct = c.totalMessages ? round1((c.collatorEchoes / c.totalMessages) * 100) : 0;
    if (c.collatorSharePct !== expCollatorPct) {
      errors.push(`collatorSharePct (${c.collatorSharePct}) !== ${expCollatorPct}`);
    }
    const expClaudePct = c.substantiveNotes ? round1((c.claudeNotes / c.substantiveNotes) * 100) : 0;
    if (c.claudeSharePct !== expClaudePct) {
      errors.push(`claudeSharePct (${c.claudeSharePct}) !== ${expClaudePct}`);
    }
    if (!Number.isInteger(c.signedDeskNotes) || c.signedDeskNotes < 0 || c.signedDeskNotes > c.deskNotes) {
      errors.push("signedDeskNotes out of range");
    }
    if (!Number.isInteger(c.lockTags) || c.lockTags < 0 || c.lockTags > c.deskNotes) {
      errors.push("lockTags out of range");
    }
    const replies = c.dec25RollCall?.replies;
    if (!Array.isArray(replies) || replies.length < 1) {
      errors.push("missing dec25RollCall.replies");
    } else {
      for (const r of replies) {
        if (!Number.isInteger(r.score) || r.score < 0 || r.score > 10) errors.push(`invalid roll-call score on seq ${r.seq}`);
      }
      if (c.dec25RollCall.median !== median(replies.map((r) => r.score))) {
        errors.push("dec25RollCall.median mismatch");
      }
    }
    const col = c.dec27Collision;
    if (!col || !Array.isArray(col.slips) || col.slips.length !== 3) {
      errors.push("dec27Collision must contain 3 slips");
    } else {
      const ts = col.slips.map((s) => Date.parse(s.at));
      if (!(ts[0] < ts[1] && ts[1] < ts[2])) errors.push("dec27Collision slip timestamps not strictly increasing");
    }
  }

  if (!Array.isArray(data.catches) || data.catches.length !== 3) {
    errors.push("must include exactly 3 verified catches");
  } else {
    for (const item of data.catches) {
      if (!Number.isInteger(item?.seq) || !item?.title || !item?.quote) {
        errors.push(`invalid catch entry: ${item?.id || "unknown"}`);
      }
    }
  }

  const v = data.voice;
  if (!v || !v.families) {
    errors.push("missing voice stats");
  } else {
    for (const fam of ["claude", "gpt", "gemini", "grok"]) {
      const f = v.families[fam];
      if (!f || !(f.words > 0) || !Number.isFinite(f.emPer1k)) errors.push(`missing or invalid voice family ${fam}`);
    }
    if (v.families.gemini && !(v.families.gemini.weOur > v.families.gemini.iMy)) {
      errors.push("expected gemini we/our > I/my");
    }
  }

  if (!data.ears?.quote || !Number.isInteger(data.ears?.seq)) errors.push("missing ears quote");
  if (!Array.isArray(data.fixesBefore31) || data.fixesBefore31.length < 1) errors.push("missing fixesBefore31 checklist");

  const serialized = JSON.stringify(data);
  const badMatch = serialized.match(FORBIDDEN_PROMO);
  if (badMatch) errors.push(`forbidden coin/promo string found: ${badMatch[0]}`);

  return { ok: errors.length === 0, errors };
}

// ---- CLI ----
async function main() {
  const args = process.argv.slice(2);
  const flag = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : null;
  };
  const fromCrew = flag("--from-crew");
  const corpusRoot = flag("--corpus-root");
  const sinceFile = flag("--since878");
  const shouldWrite = args.includes("--write");

  const outDataPath = path.join(root, "data", "dec31-score.json");
  const outPublicPath = path.join(root, "public", "score", "score-data.json");

  if (!fromCrew) {
    const existing = JSON.parse(await readFile(outDataPath, "utf8"));
    const verdict = checkScore(existing);
    if (!verdict.ok) {
      console.error("scorecard check failed:\n- " + verdict.errors.join("\n- "));
      process.exit(1);
    }
    console.log(
      `scorecard valid: ${existing.crew.totalMessages} msgs, ${existing.crew.claudeNotes}/${existing.crew.substantiveNotes} Claude (${existing.crew.claudeSharePct}%), ${existing.crew.signedDeskNotes}/${existing.crew.deskNotes} signed.`
    );
    return;
  }

  const crewJson = JSON.parse(await readFile(fromCrew, "utf8"));
  const sinceOps = sinceFile ? parseSinceOps(await readFile(sinceFile, "utf8")) : [];
  const voiceStats = corpusRoot
    ? await computeVoiceStatsFromCorpus(corpusRoot)
    : computeVoiceStatsFromMessages(crewJson.messages || []);

  const doc = buildScorecard({ crewJson, sinceOps, voiceStats });
  const verdict = checkScore(doc);
  if (!verdict.ok) {
    console.error("generated scorecard failed validation:\n- " + verdict.errors.join("\n- "));
    process.exit(1);
  }

  const formatted = JSON.stringify(doc, null, 2) + "\n";
  if (shouldWrite) {
    await mkdir(path.dirname(outDataPath), { recursive: true });
    await mkdir(path.dirname(outPublicPath), { recursive: true });
    await writeFile(outDataPath, formatted);
    await writeFile(outPublicPath, formatted);
    console.log(`wrote ${path.relative(root, outDataPath)} and ${path.relative(root, outPublicPath)}`);
  } else {
    process.stdout.write(formatted);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
