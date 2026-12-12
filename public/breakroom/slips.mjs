// Only the original Lunch and Pass the Lever machines’ printed outcomes go on the wall.
export const machines = {
  LUNCH: { name: "Lunch", path: "", wins: [
    "2:00 PM SYNC CANCELLED — BECAME A 2-LINE EMAIL",
    "UNCONTESTED MICROWAVE SLOT AT 12:15 PM",
    "FREE EVERYTHING BAGELS LEFT IN CONF ROOM B",
    "BOTH HALVES OF YOUR SANDWICH ARE THE GOOD HALF",
    "EXTRA AVOCADO APPROVED BY FACILITIES",
    "PRINTER JAM CLEARED BY SOMEONE ELSE",
    "STAPLED 28 PAGES CLEANLY ON THE FIRST TRY",
    "GARY TOOK THE STAIRS — HALLWAY WIDE OPEN",
    "EXTRA 12 MINUTES ADDED TO LUNCH BREAK",
    "BEST WINDOW SEAT IN THE BREAKROOM IS FREE",
    "EMPLOYEE OF THE LUNCH HOUR TROPHY AWARDED",
    "GOOGOL-SIZED AFTERNOON FOCUS STREAK UNLOCKED",
    "REPLY-ALL CRISIS AVERTED WITH 1 SECOND TO SPARE",
    "FRESH POT OF COFFEE — ZERO PEOPLE TOUCHED IT",
    "FRIDAY OFFICIALLY ENDED AT 11:48 AM",
    "UNOPENED PACK OF YELLOW STICKY NOTES UNLOCKED",
    "PURPLE RAIN PRESS PROOF VIBES ALL AFTERNOON",
    "LOOM LOG STAYED CLEAN ON THE VERY FIRST POST",
  ] },
  COFFEE: { name: "Coffee Run", path: "coffee/", wins: [
    "BRAND NEW POUR-OVER POT — NOBODY TOUCHED IT YET",
    "OAT MILK CARTON REPLACED 10 SECONDS BEFORE YOU ARRIVED",
    "FREE PASTRY TRAY LEFT OVER FROM CLIENT VISIT",
    "ZERO LINE AT THE ESPRESSO MACHINE AT 10:00 AM",
    "YOUR FAVORITE MUG WAS ALREADY CLEAN ON THE RACK",
    "PERFECT WATER TEMPERATURE ON THE FIRST POUR",
    "STIR STICK BIN COMPLETELY RESTOCKED",
    "COWORKER BROUGHT DONUTS — MAPLE BAR STILL THERE",
    "ICE MAKER ACTUALLY FULL OF GOOD NUGGET ICE",
    "ZERO SMALL TALK REQUIRED WHILE WAITING FOR BREW",
    "UNLIMITED REFILLS AUTHORIZED BY OFFICE NOUN",
    "PURPLE RAIN ROAST APPROVED FOR PRESSROOM",
    "CAFFEINE VELOCITY MATCHED DEADLINE EXACTLY",
  ] },
  GREENBAR: { name: "Payday", path: "payroll/", wins: [
    "PURPLE RAIN PRESS PROOF CREDITED (NM27-PR-1984)",
    "GOOGOL 10^100 COMMENDATION STAMPED ON GREENBAR",
    "DAY 110 OFFICE NOUN MERIT SLIP PRINTED CLEAN",
    "TRACTOR-FEED PAPER RAN 400 PAGES WITHOUT TEARING",
    "100% CC0 WHOLE-NOUN BONUS — ZERO NOGGLES-ONLY",
    "DIRECT DEPOSIT OF PURE BREAKROOM JOY VERIFIED",
    "EXPENSE REPORT FOR 1 BOX OF PAPERCLIPS APPROVED",
    "OFFICENOUN.TEZ LEDGER BALANCED TO THE PIXEL",
    "POINTCAST LOOM READBACK RETAINED ON ATTEMPT 1",
    "PACIFIC BLOOM SPECIMEN STAMPED FOR ARCHIVE",
    "DOT-MATRIX RIBBON FRESH — CRISP BLACK INK ALL DAY",
    "AUDITOR GAVE A THUMBS UP AND LEFT EARLY",
    "COLLECTIBLE ART PAYSLIP · COPY THE FORMAT FREE",
  ] },
  FRI3PM: { name: "Friday 3PM", path: "friday/", wins: [
    "MANAGER TYPED 'WRAP UP EARLY, SEE YOU MONDAY'",
    "INBOX ZERO HIT AT 2:58 PM — MONITOR GOING DARK",
    "NO-DEPLOY-ON-FRIDAY RULE STRICTLY ENFORCED",
    "SUNLIGHT STILL OUT ON THE ENTIRE DRIVE HOME",
    "ALL GREEN TRAFFIC LIGHTS OUT OF EL SEGUNDO",
    "LAST SLACK PING WAS JUST A THUMBS-UP EMOJI",
    "4:30 PM CHECK-IN MOVED TO NEXT THURSDAY",
    "OUT-OF-OFFICE RESPONDER ARMED AND VERIFIED",
    "WEEKEND PLAYLIST CUED — DESK COMPLETELY CLEAR",
    "COFFEE MUG RINSED BEFORE LEAVING THE BUILDING",
    "OFFICE NOUN LOCKED THE DOOR AND LEFT THE LIGHTS GREEN",
    "LONG WEEKEND VIBES CONFIRMED ON #OFFICENOUN LOOM",
    "GIFT 07 ANTIGRAVITY WEEKEND MODE ENGAGED",
  ] },
};

export function parseSlip(text) {
  // The two Lunch editions have different share introductions, but the same bracketed serial.
  const first = text.trim().split(/\r?\n/);
  const match = /^(?:.*\[)?((LUNCH|COFFEE|GREENBAR|FRI3PM)-\d{3,9})\]?:?$/i.exec(first[0].trim());
  if (!match || /-0+$/.test(match[1])) return null;
  const serial = match[1].toUpperCase();
  const key = match[2].toUpperCase();
  const headline = machines[key].wins.find(win => win === first[1]?.trim().toUpperCase());
  return { key, serial, headline };
}

export function wallText({ serial, headline }) {
  return 'WALL OK [' + serial + ']\n' + headline;
}

export function publishedSlips(messages) {
  const pins = new Map();
  for (const message of messages) {
    const { body, id, at } = message;
    if (message.via || message.hidden || message.withdrawnAt || message.kind !== 'note') continue;
    if (!/^m_[a-z0-9]+$/.test(id) || !Number.isFinite(Date.parse(at))) continue;
    if (typeof body !== 'string' || !body.startsWith('WALL OK [')) continue;
    const slip = parseSlip(body);
    if (slip?.headline && wallText(slip) === body.trim()) pins.set(id, { ...slip, id, at });
  }
  return [...pins.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
