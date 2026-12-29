// Shared pure helpers for /squads/. Imported by the build, the browser and the tests.

export function cleanLine(value, max = 160) {
  return String(value ?? "").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function findById(list, id) {
  return list.find((item) => item.id === id) ?? list[0];
}

export function needsDaoCheck(sizeId, railId) {
  if (railId === "zero-money") {
    return {
      verdict: "No DAO needed yet",
      why: "A shared Markdown repo, a small group chat and a clear weekly rhythm beat a governance token at this stage."
    };
  }
  if (sizeId === "duo" || (sizeId === "table" && railId === "multisig")) {
    return {
      verdict: "Start with a shared multisig, not a full DAO",
      why: "A 2-of-3 or 3-of-5 smart account with a written exit rule handles shared expenses cleanly without token voting overhead."
    };
  }
  return {
    verdict: "Write the charter first, then consider a minimal DAO",
    why: "With a larger guild or automated splits, publish plain exit rules and test a lightweight charter at /dao/ before issuing anything onchain."
  };
}

export function formatSquadCharter(input = {}, options = {}, dated = "2026-12-28") {
  const size = findById(options.sizes ?? [], input.size) ?? { id: "table", name: "Table (4-8)", note: "High-trust small squad." };
  const rhythm = findById(options.rhythms ?? [], input.rhythm) ?? { id: "relay", name: "Async global relay", note: "Three-line shift handoffs across time zones." };
  const rail = findById(options.rails ?? [], input.rail) ?? { id: "zero-money", name: "Zero-money club", note: "No pooled treasury; split nothing until needed." };
  const name = cleanLine(input.name, 48) || "Tuesday Print Club";
  const obsession = cleanLine(input.obsession, 180) || "Ship one weird CC0 tool, zine or study together every month.";
  const check = needsDaoCheck(size.id, rail.id);

  return [
    `# ${name} · Squad Charter`,
    "",
    `- **Size:** ${size.name} (${size.note})`,
    `- **Rhythm:** ${rhythm.name} (${rhythm.note})`,
    `- **Rail:** ${rail.name} (${rail.note})`,
    `- **Shared goal:** ${obsession}`,
    `- **DAO check:** ${check.verdict}. ${check.why}`,
    "",
    "## Three day-one rules",
    "1. **Plain-text memory:** Record each real decision in a dated Markdown note stating what changed, who decided, why, and what would reopen it.",
    "2. **Three-line handoff:** End each session with what shipped, what is next, and the exact link or commit.",
    "3. **Exit before entry:** Agree in writing how someone leaves cleanly, and how any shared pot unwinds, before pooling a dollar.",
    "",
    `Dated: ${dated} · CC0 template via https://officenoun.xyz/squads/`
  ].join("\n");
}
