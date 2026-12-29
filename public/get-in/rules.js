// Shared helpers for /get-in/. Imported by the build, the browser and the tests.

export const CHECKED = "2026-12-28";

export const TRACKS = {
  artist: "Artist to watch",
  market: "Market call",
  kento: "Kento card pick"
};

export const HORIZONS = {
  "2027-06-30": "June 30, 2027",
  "2027-12-31": "December 31, 2027",
  "2028-12-31": "December 31, 2028"
};

export const SAMPLE_SLIP = {
  track: "kento",
  subject: "Spøgelsesmaskinen · lost (WN-047)",
  call: "Wall-pick favorite beats higher-rarity cards on collector demand once Season 01 packs ship.",
  horizon: "2027-06-30",
  confidence: 65,
  dated: CHECKED
};

export function cleanText(value, max = 180) {
  return String(value ?? "").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function clampConfidence(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 60;
  return Math.max(5, Math.min(95, n));
}

export function matchesFilter(door, filterId) {
  if (!filterId || filterId === "all") return true;
  return Array.isArray(door?.tags) && door.tags.includes(filterId);
}

export function kentoVerdict(wallCard, marketCard) {
  if (!wallCard) {
    return {
      heading: "Which would you hang on your wall?",
      note: "Next, pick the one you think will sell for the most. We show the Season 01 rarity labels after both picks."
    };
  }
  if (!marketCard) {
    return {
      heading: "Which will fetch the highest price?",
      note: "Assume all five are in the same condition, with the digital claim code still intact. You can choose your favorite again."
    };
  }
  const same = wallCard.name === marketCard.name;
  return {
    heading: same ? "You backed your favorite." : "You made two different calls.",
    note: `Your market pick is “${marketCard.name}” (${marketCard.rank}). Our hunch is that “lost” will beat “dungeon” on wall picks. The resale question needs real sales.`
  };
}

export function buildSlip(input = {}) {
  const track = Object.hasOwn(TRACKS, input.track) ? input.track : SAMPLE_SLIP.track;
  const horizon = Object.hasOwn(HORIZONS, input.horizon) ? input.horizon : SAMPLE_SLIP.horizon;
  const subject = cleanText(input.subject, 90) || SAMPLE_SLIP.subject;
  const call = cleanText(input.call, 220) || SAMPLE_SLIP.call;
  const confidence = clampConfidence(input.confidence ?? SAMPLE_SLIP.confidence);
  const dated = /^\d{4}-\d{2}-\d{2}$/.test(String(input.dated || "")) ? input.dated : CHECKED;
  return {
    track,
    trackLabel: TRACKS[track],
    subject,
    call,
    horizon,
    horizonLabel: HORIZONS[horizon],
    confidence,
    dated
  };
}

export function formatSlipText(input) {
  const slip = buildSlip(input);
  return [
    "OFFICE NOUN · DATED SCOUT SLIP",
    `Track: ${slip.trackLabel}`,
    `Pick: ${slip.subject}`,
    `Call: ${slip.call}`,
    `Confidence: ${slip.confidence}% · Check back: ${slip.horizonLabel}`,
    `Dated: ${slip.dated} · https://officenoun.xyz/get-in/`
  ].join("\n");
}
