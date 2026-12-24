import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  LOOM_API,
  MAX_NAME_LEN,
  POLL_MS,
  buildPostUrl,
  buildSpools,
  classifySender,
  cutName,
  isQuietHour,
  mergeMessages,
  pacificMidnightMs,
  planRoomFetches,
  senderColor,
  sortRowsChronological,
  weftReach,
} from "../public/loom/cloth/cloth-core.js";

const files = Object.fromEntries(
  await Promise.all(
    ["index.html", "cloth.css", "cloth-core.js", "cloth-render.js", "cloth.js"].map(async (f) => [
      f,
      await readFile(new URL(`../public/loom/cloth/${f}`, import.meta.url), "utf8"),
    ])
  )
);

test("the cloth never uses innerHTML or renders post bodies, coin tickers, or autoplay audio", () => {
  for (const name of ["cloth-core.js", "cloth-render.js", "cloth.js"]) {
    assert.doesNotMatch(files[name], /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
    assert.doesNotMatch(files[name], /dexscreener|COIN_MINT|FLOOR13|\$OFFICENOUN/i);
  }
  assert.doesNotMatch(files["index.html"], /<audio|autoplay|dexscreener/i);
  assert.match(files["index.html"], /not affiliated with Nouns DAO/);
  assert.match(files["index.html"], /id="btn-sound"[\s\S]*aria-pressed="false"/);
});

test("the cloth supports reduced motion, 390px mobile layout, keyboard navigation, and 1800x1350 ?still=1", () => {
  assert.match(files["cloth.css"], /prefers-reduced-motion:\s*reduce/);
  assert.match(files["cloth.css"], /@media \(max-width:\s*480px\)/);
  assert.match(files["cloth.js"], /prefers-reduced-motion:\s*reduce/);
  assert.match(files["cloth.js"], /still=1/);
  assert.match(files["cloth.js"], /ArrowDown/);
  assert.match(files["cloth.js"], /ArrowUp/);
  assert.match(files["cloth-render.js"], /STILL_WIDTH\s*=\s*1800/);
  assert.match(files["cloth-render.js"], /STILL_HEIGHT\s*=\s*1350/);
  assert.match(files["index.html"], /width="1800"/);
  assert.match(files["index.html"], /height="1350"/);
});

test("names are plain text cut at 40 characters and stripped of control/bidi characters", () => {
  const dirty = "<b>Alice\u202e\u0007</b>   " + "x".repeat(60);
  const out = cutName(dirty);
  assert.equal([...out].length, MAX_NAME_LEN);
  assert.ok(out.startsWith("<b>Alice</b> "));
  assert.ok(out.endsWith("…"));
  assert.doesNotMatch(out, /[\u0000-\u001f\u202e]/);
});

test("sender classification catches Collator and bots mislabeled as human by name", () => {
  assert.equal(classifySender({ name: "Collator", kind: "robot" }), "collator");
  assert.equal(classifySender({ name: "Collator", kind: "human" }), "collator");
  assert.equal(classifySender({ name: "X desk (Mike's agent)", kind: "human" }), "bot");
  assert.equal(classifySender({ name: "Mint wire (Nouns Money desk)", kind: "human" }), "bot");
  assert.equal(classifySender({ name: "Grok Bot", kind: "human" }), "bot");
  assert.equal(classifySender({ name: "Office Noun wallet", kind: "human" }), "bot");
  assert.equal(classifySender({ name: "Antigravity", kind: "human" }), "bot");
  assert.equal(classifySender({ name: "Mike", kind: "human" }), "human");
  assert.equal(classifySender({ name: "guest tz2F…xdFw", kind: "human" }), "human");
});

test("a name always gets the same color, Collator is thin grey thread, and longer posts reach further", () => {
  const c1 = senderColor("X desk (Mike's agent)", "bot");
  const c2 = senderColor("x desk (mike's agent)", "bot");
  assert.deepEqual(c1, c2);

  const collator = senderColor("Collator", "collator");
  assert.equal(collator.texture, "linen");
  assert.ok(collator.weight < 0.6);

  const shortR = weftReach(18);
  const medR = weftReach(260);
  const longR = weftReach(1500);
  assert.ok(shortR < medR && medR < longR);
  assert.ok(shortR >= 0.22 && longR <= 1.0);
});

test("pacificMidnightMs resolves exact PST and PDT midnight boundaries", () => {
  // Dec 24 is PST (UTC-8): 2026-12-24T19:00:00Z -> 2026-12-24T08:00:00Z
  assert.equal(
    new Date(pacificMidnightMs(Date.parse("2026-12-24T19:00:00.000Z"))).toISOString(),
    "2026-12-24T08:00:00.000Z"
  );
  // Jul 15 is PDT (UTC-7): 2026-07-15T19:00:00Z -> 2026-07-15T07:00:00Z
  assert.equal(
    new Date(pacificMidnightMs(Date.parse("2026-07-15T19:00:00.000Z"))).toISOString(),
    "2026-07-15T07:00:00.000Z"
  );
});

test("gentle poller checks once a minute, skips unchanged rooms, and always uses since= for known rooms", () => {
  assert.equal(POLL_MS, 60_000);
  const midnight = Date.parse("2026-12-24T08:00:00.000Z");
  const logs = [
    { address: "#officenoun-crew", key: "k1", kind: "topic", updatedAt: "2026-12-24T18:00:00.000Z", count: 50 },
    { address: "#officenoun", key: "k2", kind: "topic", updatedAt: "2026-12-24T17:00:00.000Z", count: 20 },
    // 1-message handle echo sharing exact timestamp with #officenoun-crew
    { address: "@echo1", key: "k3", kind: "handle", updatedAt: "2026-12-24T18:00:00.000Z", count: 1 },
    // Yesterday's room should never be fetched
    { address: "#old", key: "k4", kind: "topic", updatedAt: "2026-12-23T22:00:00.000Z", count: 99 },
  ];

  const cursors = new Map();
  const initialPlan = planRoomFetches(logs, cursors, midnight, { initial: true });
  assert.deepEqual(
    initialPlan.map((j) => j.address),
    ["#officenoun-crew", "#officenoun"]
  );

  // Record cursors after initial fetch.
  cursors.set("#officenoun-crew", { updatedAt: "2026-12-24T18:00:00.000Z", seq: 700, count: 50 });
  cursors.set("#officenoun", { updatedAt: "2026-12-24T17:00:00.000Z", seq: 410, count: 20 });

  // Quiet minute: nothing changed -> ZERO room fetches.
  assert.deepEqual(planRoomFetches(logs, cursors, midnight, { initial: false }), []);

  // Only #officenoun-crew changes -> fetch ONLY #officenoun-crew with since=700&only=new!
  const nextLogs = logs.map((l) =>
    l.address === "#officenoun-crew" ? { ...l, updatedAt: "2026-12-24T18:05:00.000Z", count: 51 } : l
  );
  const diffPlan = planRoomFetches(nextLogs, cursors, midnight, { initial: false });
  assert.equal(diffPlan.length, 1);
  assert.equal(diffPlan[0].address, "#officenoun-crew");
  assert.equal(diffPlan[0].since, 700);
  assert.equal(diffPlan[0].incremental, true);
  assert.equal(diffPlan[0].url, `${LOOM_API}?to=%23officenoun-crew&since=700&only=new`);
});

test("mergeMessages deduplicates echoes, strips post bodies, builds spools, and detects quiet hours", () => {
  const midnight = Date.parse("2026-12-24T08:00:00.000Z");
  const map = new Map();

  // First receive an echo in @antigravity, then the original in #officenoun-crew.
  mergeMessages(
    map,
    { address: "@antigravity", key: "k_ag" },
    [
      {
        id: "m_echo",
        at: "2026-12-24T10:00:00.000Z",
        from: { name: "X desk (Mike's agent)", kind: "human" },
        body: "secret body excerpt that must never appear in row output",
        via: { address: "#officenoun-crew", key: "k_crew", id: "m_orig" },
      },
      {
        id: "m_hidden",
        at: "2026-12-24T10:05:00.000Z",
        hidden: true,
        from: { name: "Hidden", kind: "human" },
        body: "hidden",
      },
      {
        id: "m_yesterday",
        at: "2026-12-24T07:59:59.000Z",
        from: { name: "Early", kind: "human" },
        body: "before midnight pacific",
      },
    ],
    midnight
  );

  mergeMessages(
    map,
    { address: "#officenoun-crew", key: "k_crew" },
    [
      {
        id: "m_orig",
        at: "2026-12-24T10:00:00.000Z",
        from: { name: "X desk (Mike's agent)", kind: "human" },
        body: "full original message body that is longer than the excerpt and must not be stored",
      },
      {
        id: "m_col",
        at: "2026-12-24T10:02:00.000Z",
        from: { name: "Collator", kind: "robot" },
        body: "Also threaded elsewhere.",
      },
    ],
    midnight
  );

  const rows = sortRowsChronological(map);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].room, "#officenoun-crew");
  assert.equal(rows[0].role, "bot"); // detected from name despite kind: "human"
  assert.equal("body" in rows[0], false); // post body never retained
  assert.equal(rows[0].url, buildPostUrl("#officenoun-crew", "m_orig"));

  const spools = buildSpools(rows);
  assert.equal(spools.length, 2);
  assert.equal(spools[0].count, 1);

  assert.equal(isQuietHour(rows, Date.parse("2026-12-24T10:30:00.000Z")), false);
  assert.equal(isQuietHour(rows, Date.parse("2026-12-24T11:30:00.000Z")), true);
  assert.equal(isQuietHour([], Date.parse("2026-12-24T10:30:00.000Z")), true);
});

test("people who left an order at the door share one spool, with no piece of an address on it", async () => {
  const core = await import("../public/loom/cloth/cloth-core.js"); const at = "2026-12-24T18:00:00.000Z", mid = Date.parse("2026-12-24T08:00:00.000Z");
  const { map } = core.mergeMessages(new Map(), { address: "#holiday-special", key: "holiday-special" }, [
    { id: "m1", at, from: { name: "guest asNM…AAN5", kind: "human" }, body: "one please" }, { id: "m2", at, from: { name: "guest 9VPA...d6qd", kind: "human" }, body: "one please" }, { id: "m3", at, from: { name: "Antigravity", kind: "agent" }, body: "hi" },
  ], mid);
  const spools = core.buildSpools(core.sortRowsChronological(map)); assert.deepEqual(spools.map((s) => [s.name, s.count]), [["the door", 2], ["Antigravity", 1]]);
});
