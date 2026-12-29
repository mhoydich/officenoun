// Shared pure helpers for /pathways/. Imported by the build, the browser and the tests.

export function cleanLine(value, max = 160) {
  return String(value ?? "").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function findById(list, id) {
  return list.find((item) => item.id === id) ?? list[0];
}

export function formatSprintPlan(track, region, dated = "2026-12-28") {
  const bare = (s) => String(s ?? "").replace(/\s*\[\[[a-z0-9-]+\]\]/g, "");
  return [
    `OFFICE NOUN · 2027 14-DAY PATHWAY (${track.name.toUpperCase()})`,
    `Region: ${region.name} · ${region.tz}`,
    "",
    bare(track.days1),
    bare(track.days2),
    bare(track.days3),
    "",
    `Async overlap: ${region.overlap}`,
    `How to stand out: ${region.edge}`,
    `Make it special: ${region.special}`,
    `Compliance note: ${region.compliance}`,
    "",
    `Dated: ${dated} · https://officenoun.xyz/pathways/`
  ].join("\n");
}

export function formatIntroNote(input = {}, tracks = [], regions = [], hobbies = []) {
  const track = findById(tracks, input.track);
  const region = findById(regions, input.region);
  const hobby = findById(hobbies, input.hobby);
  const handle = cleanLine(input.handle, 40) || "your-handle";
  const aiTool = cleanLine(input.aiTool, 50) || "Claude / Codex / Gemini + Node tests";
  const idea = cleanLine(input.idea, 200) || hobby.idea;
  return [
    `Hi Office Noun, I am ${handle} (${track.name}, ${region.name} · ${region.tz}).`,
    `Interest: ${hobby.label}.`,
    `AI / tools I bring: ${aiTool}.`,
    `Small first contribution I want to ship: ${idea}`,
    "I will keep the diff small, run tests locally, check 390px phone width and include screenshots in the PR."
  ].join("\n");
}
