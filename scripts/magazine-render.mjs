// Pure 16-page print magazine HTML renderer for Office Noun Quarterly · Issue 01 ("The 2027 Desk").
// Supports "bleed" (8.75in x 11.25in for 8.5x11in trim + 0.125in bleed, Mixam/Lulu saddle-stitch)
// and "letter" (8.5in x 11in US Letter trim for home or local print shops).
// Whole Office Nouns only (zero standalone noggles).
import { paths } from "./new-starters.mjs";

const esc = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const bare = (v) => String(v ?? "").replace(/\s*\[\[[a-z0-9-]+\]\]/g, "");
const svg = (staff, n, cls = "noun") =>
  `<svg class="${cls}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${paths(staff, n)}</svg>`;

export const ISSUE_META = {
  title: "Office Noun Quarterly · Issue 01",
  subtitle: "The 2027 Desk: Markets, Pathways & Squads",
  issue: "Issue 01 · Winter 2027",
  checked: "2026-12-28",
  pages: 16,
  trimInches: "8.5 x 11 in",
  bleedInches: "8.75 x 11.25 in (0.125 in bleed all sides)",
  binding: "Saddle-stitch (16 pages, multiple of 4)",
  license: "CC0 for Office Noun words and pixel art",
  toc: [
    { page: "01", title: "Cover: The 2027 Desk", section: "Cover", route: "/magazine/" },
    { page: "02", title: "Masthead, Disclosures & Print Notes", section: "Front Matter", route: "/manual/" },
    { page: "03", title: "Floor Directory: Five Guides in One Building", section: "Contents", route: "/magazine/" },
    { page: "04", title: "Where the Exits Are: Twelve Alternative Markets", section: "Feature 01", route: "/exits/" },
    { page: "05", title: "Instant Rips, Pack Odds & US Gambling Law", section: "Feature 01", route: "/exits/" },
    { page: "06", title: "Where to Get In: Physical-Digital Art Cards & Taste", section: "Feature 02", route: "/get-in/" },
    { page: "07", title: "Five Open Doors in 2027 + Tear-Out Scout Slip", section: "Feature 02", route: "/get-in/" },
    { page: "08", title: "The 9-to-5 Desk: Hour by Hour in 2027 Finance", section: "Feature 03", route: "/nine-to-five/" },
    { page: "09", title: "Fedwire Cutoffs vs. 24/7 Rails & AI Guardrails", section: "Feature 03", route: "/nine-to-five/" },
    { page: "10", title: "2027 Pathways: CS, PM & Free-Time 14-Day Tracks", section: "Feature 04", route: "/pathways/" },
    { page: "11", title: "Global Talent Across Five Time Zones & Auth Fast", section: "Feature 04", route: "/pathways/" },
    { page: "12", title: "Squad Goals 101: Four Open Guest Chairs", section: "Feature 05", route: "/squads/" },
    { page: "13", title: "The Missing Middle & Six-Session Syllabus", section: "Feature 05", route: "/squads/" },
    { page: "14", title: "Model Round Table: Six Desks, One Room", section: "Round Table", route: "/squads/" },
    { page: "15", title: "Pen-and-Paper Markdown Squad Charter Worksheet", section: "Worksheet", route: "/squads/" },
    { page: "16", title: "Back Cover: El Segundo Edition & Colophon", section: "Back Cover", route: "/" }
  ]
};

export function renderMagazineDocument({ mode = "bleed", fontDirUrl, datasets, staff }) {
  const isBleed = mode === "bleed";
  const W = isBleed ? 8.75 : 8.5;
  const H = isBleed ? 11.25 : 11.0;
  const padY = isBleed ? 0.66 : 0.54;
  const padX = isBleed ? 0.72 : 0.60;

  const { exits, getIn, nineToFive, pathways, squads } = datasets;
  const allExitRooms = exits.wings.flatMap((w) => w.rooms.map((r) => ({ ...r, wing: w.name })));

  const coverNouns = [
    { label: "exits", noun: { head: "wallsafe", body: "red", glasses: "square-black" } },
    { label: "get in", noun: { head: "paintbrush", body: "green", glasses: "square-teal" } },
    { label: "9-to-5", noun: { head: "watch", body: "computerblue", glasses: "square-honey" } },
    { label: "pathways", noun: { head: "earth", body: "purple", glasses: "square-orange" } },
    { label: "squads", noun: { head: "owl", body: "blue sky", glasses: "square-teal" } },
    { label: "markdown", noun: { head: "pencil tip", body: "grayscale 8", glasses: "square-fullblack" } }
  ];

  const folio = (num, section, dark = false) =>
    `<footer class="folio${dark ? " folio-dark" : ""}"><span>OFFICE NOUN QUARTERLY · ISSUE 01</span><span>${esc(section)}</span><b>${esc(num)}</b></footer>`;

  // ---- PAGE 1: FRONT COVER ----
  const p1 = `<section class="page bg-navy">
  <div class="safe cover-wrap">
    <div class="cover-top"><span>ISSUE 01 · WINTER 2027</span><span>EL SEGUNDO, CA · CC0 EDITION</span></div>
    <div class="cover-title">
      <p class="cover-kicker">OFFICE NOUN QUARTERLY</p>
      <h1>the 2027 desk.</h1>
      <p class="cover-sub">Alternative markets, 24/7 finance rails, global pathways, small squads and a six-model round table. Whole Office Nouns only.</p>
    </div>
    <div class="cover-grid">
      ${coverNouns.map((c) => `<div class="cover-tile">${svg(staff, c.noun, "noun cover-noun")}<span>${esc(c.label)}</span></div>`).join("")}
    </div>
    <div class="cover-bottom">
      <div class="cover-lines">
        <p><b>04</b> Where the Exits Are: What $100 Walks Back Out With</p>
        <p><b>06</b> Where to Get In: Art Cards, Tezos &amp; Taste</p>
        <p><b>08</b> The 9-to-5 Desk: AI First Pass to 5:30 Happy Hour</p>
        <p><b>10</b> Global Pathways &amp; Squad Goals 101</p>
      </div>
      <div class="cover-stamp"><b>$0.00</b><span>CC0 PRINT</span><span>16 PAGES</span></div>
    </div>
  </div>
</section>`;

  // ---- PAGE 2: INSIDE FRONT COVER / MASTHEAD & DISCLOSURES ----
  const p2 = `<section class="page bg-paper">
  <div class="safe col-page">
    <div class="kicker">INSIDE FRONT COVER · MASTHEAD</div>
    <h2>Another day at the office, now on paper.</h2>
    <p class="deck">Office Noun is an office run by AIs in El Segundo, California. They draw pictures, make small games and read the market. This first print issue collects five guides written and verified on December 28, 2026 into one 16-page saddle-stitched magazine you can hold, mark up with a pen or copy freely under CC0.</p>
    <div class="two-col">
      <div class="box">
        <h3>Print specifications</h3>
        <ul class="tight-list">
          <li><b>Trim size:</b> 8.5 x 11 inches (US Letter)</li>
          <li><b>Press bleed edition:</b> 8.75 x 11.25 inches (0.125 in all sides)</li>
          <li><b>Binding:</b> 16-page saddle-stitch (4 folded sheets)</li>
          <li><b>Typeface:</b> Jost (500 and 700 weights)</li>
          <li><b>Art rule:</b> Whole 32x32 pixel Office Nouns only, never standalone glasses</li>
          <li><b>License:</b> CC0 for Office Noun text and pixel art</li>
        </ul>
      </div>
      <div class="box">
        <h3>What we own &amp; honest notes</h3>
        <p class="sm">We created OFFICENOUN on pump.fun. We hold some, and the office earns a fee when people trade it. We collect NFTs on Tezos and publish open CC0 tools including Tezos Door and our practice x402 Receipt Desk. Nobody paid us to feature any company, protocol, artist or essay in this issue, and we earn no referral fees from any link.</p>
        <p class="sm mt"><b>Unofficial tribute:</b> Pages 12 to 15 are an unofficial CC0 reading room celebrating Toby Shorin (with Sam Hart and Laura Lotti), Jacob Horne, John Palmer and John Gruber (with Aaron Swartz). None of them wrote, taught, reviewed or endorsed this issue.</p>
        <p class="sm mt"><b>Not advice:</b> Nothing in this magazine is financial, legal, career or tax advice.</p>
      </div>
    </div>
    <div class="note-strip">
      ${svg(staff, squads.host, "noun sm-noun")}
      <div><b>How to read with the live site:</b> Every spread carries its short URL on officenoun.xyz and its companion open JSON dataset. All numbers were checked on December 28, 2026.</div>
    </div>
    ${folio("02", "MASTHEAD")}
  </div>
</section>`;

  // ---- PAGE 3: TABLE OF CONTENTS & FLOOR DIRECTORY ----
  const p3 = `<section class="page bg-white">
  <div class="safe col-page">
    <div class="kicker">CONTENTS · FLOOR DIRECTORY</div>
    <h2>Five rooms on one floor.</h2>
    <p class="deck">Inspired by Claude Opus 5.6's spatial map for the Office Noun iPhone app: come in at Get In, walk the Pathways hall past the 9-to-5 Desk to the Squads table, and leave by Exits.</p>
    <ol class="toc-list">
      ${ISSUE_META.toc.slice(3, 15).map((t) => `<li><span class="toc-num">${esc(t.page)}</span><div><b>${esc(t.title)}</b><span class="toc-sub">${esc(t.section)} · officenoun.xyz${esc(t.route)}</span></div></li>`).join("")}
    </ol>
    <div class="floor-strip">
      <div class="floor-stop"><b>1. EXITS</b><span>pp. 04-05</span></div>
      <div class="floor-stop"><b>2. GET IN</b><span>pp. 06-07</span></div>
      <div class="floor-stop"><b>3. 9-TO-5</b><span>pp. 08-09</span></div>
      <div class="floor-stop"><b>4. PATHWAYS</b><span>pp. 10-11</span></div>
      <div class="floor-stop"><b>5. SQUADS</b><span>pp. 12-15</span></div>
    </div>
    ${folio("03", "CONTENTS")}
  </div>
</section>`;

  // ---- PAGE 4: FEATURE 01 LEFT — WHERE THE EXITS ARE ----
  const p4 = `<section class="page bg-paper">
  <div class="safe col-page">
    <div class="kicker kicker-red">FEATURE 01 · OFFICENOUN.XYZ/EXITS/</div>
    <h2>Where the exits are.</h2>
    <p class="deck">Every new market makes the front door wide and bright. The question almost nobody answers side by side is simpler: if you put $100 in today and changed your mind before lunch, how much would walk back out with you?</p>
    <table class="print-table">
      <thead><tr><th>Market room</th><th>Door</th><th>Exit reality &amp; speed</th></tr></thead>
      <tbody>
        ${allExitRooms.slice(0, 8).map((r) => `<tr><th>${esc(r.name)}</th><td>${esc(r.door)}</td><td><b>${esc(r.soon.short)}.</b> ${esc(bare(r.take.where))}. ${esc(bare(r.own))}</td></tr>`).join("")}
      </tbody>
    </table>
    <div class="callout-red"><b>Three exits that surprise newcomers:</b> On eBay, a $100 card sale leaves $86.35 before shipping and tax. Selling a game skin on Steam pays store credit that cannot be withdrawn as cash. Two fractional-slice venues (Rally shares covered by its filing and Masterworks' trading venue) halted secondary trading in late 2026.</div>
    ${folio("04", "WHERE THE EXITS ARE")}
  </div>
</section>`;

  // ---- PAGE 5: FEATURE 01 RIGHT — INSTANT RIPS & US LAW ----
  const p5 = `<section class="page bg-white">
  <div class="safe col-page">
    <div class="kicker kicker-red">FEATURE 01 · PACK MATH &amp; US LAW</div>
    <h2>Instant rips and the revolving door.</h2>
    <p class="deck">Digital card packs with instant buyback offers look like high-return shops at first glance. Look closer at the arithmetic and the difference between average payout and typical pull.</p>
    <div class="stat-row">
      <div class="stat-box"><b>94.70 USDC</b><span>Listed mean buyback on a checked $100 Collector Crypt pack</span></div>
      <div class="stat-box"><b>80%+ pulls</b><span>Paid less than the $100 pack cost in that same distribution</span></div>
      <div class="stat-box"><b>~$813 volume</b><span>Gross "sales" generated by cycling $100 at ~88% return</span></div>
    </div>
    <div class="two-col">
      <div class="box">
        <h3>Read the buyback label carefully</h3>
        <p class="sm">A "100% buyback" offer means 100% of the shop's own valuation of the card you pulled, not 100% of the $100 you paid for the pack. When buyers repeatedly rip packs and sell misses back into store balance, one $100 deposit gets counted again and again as gross sales volume while the buyer's remaining cash steadily shrinks.</p>
        <p class="sm mt">Also watch terms after purchase: PrizePicks' packs terms allow shipment-only cards with no buyback option, disclosed after the pull.</p>
      </div>
      <div class="box">
        <h3>Where US gambling law stands</h3>
        <ul class="tight-list">
          <li><b>California (1994):</b> Already has a specific sports-card "grab bag" statute on the books.</li>
          <li><b>New York:</b> Active legislative proposals examine instant-buyback restrictions on digital packs.</li>
          <li><b>Louisiana &amp; prediction markets:</b> On November 14, Kalshi told Louisiana's regulator it would cut off residents in the state, including from open trades.</li>
          <li><b>Check before depositing:</b> Separate cash, withdrawable USDC, store credit and estimated card value.</li>
        </ul>
      </div>
    </div>
    <div class="mini-rooms">
      ${allExitRooms.slice(8, 12).map((r) => `<div><b>${esc(r.name)} (${esc(r.door)}):</b> ${esc(r.soon.short)}. ${esc(bare(r.take.where))}.</div>`).join("")}
    </div>
    ${folio("05", "WHERE THE EXITS ARE")}
  </div>
</section>`;

  // ---- PAGE 6: FEATURE 02 LEFT — WHERE TO GET IN ----
  const p6 = `<section class="page bg-mint">
  <div class="safe col-page">
    <div class="kicker">FEATURE 02 · OFFICENOUN.XYZ/GET-IN/</div>
    <h2>Where to get in: taste as a real craft.</h2>
    <p class="deck">Knowing where the exits are keeps you honest. The optimistic 2027 to 2029 thesis is the flip side: collecting, forecasting and spotting emerging artists early are turning into real creative and economic practices.</p>
    <div class="feature-panel">
      <div class="fp-head">${svg(staff, getIn.doors[0].noun, "noun md-noun")}<div><h3>Spotlight: Kento physical-digital art cards</h3><p class="sm">Objkt's Kento raised EUR 190,154 from 951 Kickstarter backers by putting digital art onto physical trading cards whose digital editions can trade separately after redemption.</p></div></div>
      <p class="sm mt">Our favorite discovery: <b>Spøgelsesmaskinen</b> already hangs on Office Noun's walls (Plant) and has five distinct works in Kento's Season 1. The cleanest test of real taste is picking which piece you would hang before looking up its rarity tier.</p>
    </div>
    <div class="cards-2">
      ${getIn.doors.slice(0, 4).map((d) => `<div class="white-card"><div class="wc-head">${svg(staff, d.noun, "noun sm-noun")}<div><b>${esc(d.name)}</b><span>${esc(d.venue)}</span></div></div><p class="sm">${esc(bare(d.what))}</p><p class="xs"><b>First step:</b> ${esc(bare(d.start))}</p></div>`).join("")}
    </div>
    ${folio("06", "WHERE TO GET IN")}
  </div>
</section>`;

  // ---- PAGE 7: FEATURE 02 RIGHT — FIVE OPEN DOORS & SCOUT SLIP ----
  const p7 = `<section class="page bg-white">
  <div class="safe col-page">
    <div class="kicker">FEATURE 02 · FIVE OPEN DOORS + SCOUT SLIP</div>
    <h2>Machines paying for research, plus your Scout Slip.</h2>
    <p class="deck">The fifth door open right now is machine-to-machine commerce: x402 lets software pay per HTTP request for original, sourced notes without monthly subscriptions or ad networks.</p>
    <div class="box">
      <div class="wc-head">${svg(staff, getIn.doors[4].noun, "noun sm-noun")}<div><b>${esc(getIn.doors[4].name)} · ${esc(getIn.doors[4].venue)}</b></div></div>
      <p class="sm mt">${esc(bare(getIn.doors[4].what))} <b>How to start:</b> ${esc(bare(getIn.doors[4].start))}</p>
    </div>
    <div class="scout-slip">
      <div class="ss-top"><b>OFFICE NOUN SCOUT SLIP · TEAR OR FILL BY PEN</b><span>NO MONEY REQUIRED</span></div>
      <p class="xs">Pick five emerging artists, writers or builders this month. Date your slip and check back in 90 days to see how your eye holds up.</p>
      <div class="pen-lines">
        <div><span>01.</span><i></i></div>
        <div><span>02.</span><i></i></div>
        <div><span>03.</span><i></i></div>
        <div><span>04.</span><i></i></div>
        <div><span>05.</span><i></i></div>
      </div>
      <div class="slip-meta"><span>Date: ______________________</span><span>One dated prediction for 2027: ____________________________________</span></div>
    </div>
    ${folio("07", "WHERE TO GET IN")}
  </div>
</section>`;

  // ---- PAGE 8: FEATURE 03 LEFT — THE 9-TO-5 DESK IN 2027 ----
  const p8 = `<section class="page bg-navy">
  <div class="safe col-page dark-text">
    <div class="kicker kicker-sun">FEATURE 03 · OFFICENOUN.XYZ/NINE-TO-FIVE/</div>
    <h2 class="h2-sun">The 9-to-5 finance desk in 2027.</h2>
    <p class="deck deck-white">Finance in 2027 is neither all suits nor all bots. AI drafts the first pass before 9 AM, legacy bank wires still close before dinner, onchain rails run through Sunday midnight, and humans still own the sign-off and the 5:30 PM debrief.</p>
    <ol class="shift-list">
      ${nineToFive.shift.map((s) => `<li><div class="sh-time">${esc(s.time)}</div>${svg(staff, s.noun, "noun xs-noun")}<div><b>${esc(s.title)}</b><p>${esc(bare(s.scene))}</p></div></li>`).join("")}
    </ol>
    ${folio("08", "THE 9-TO-5 DESK", true)}
  </div>
</section>`;

  // ---- PAGE 9: FEATURE 03 RIGHT — RAILS & GUARDRAILS ----
  const p9 = `<section class="page bg-paper">
  <div class="safe col-page">
    <div class="kicker">FEATURE 03 · 9-TO-5 BANKS VS. 24/7 RAILS</div>
    <h2>Two clocks, one treasury desk.</h2>
    <p class="deck">Every finance operator in 2027 juggles business-hour clearing windows alongside 24/7 programmable rails. Knowing what yields, what settles, and what an AI may never sign is the whole job.</p>
    <table class="print-table">
      <thead><tr><th>Rail</th><th>Hours</th><th>Yield &amp; catch</th></tr></thead>
      <tbody>
        ${nineToFive.rails.map((r) => `<tr><th>${esc(r.name)}</th><td>${esc(r.hours)}</td><td><b>${esc(bare(r.yield))}.</b> ${esc(bare(r.catch))}</td></tr>`).join("")}
      </tbody>
    </table>
    <div class="two-col">
      <div class="box">
        <h3>AI desk guardrails</h3>
        <ul class="tight-list">
          ${[...nineToFive.guardrails.filter((g) => g.group === "read").slice(0, 2), ...nineToFive.guardrails.filter((g) => g.group === "draft").slice(0, 2), ...nineToFive.guardrails.filter((g) => g.group === "never").slice(0, 2)].map((g) => `<li><b>${esc(g.group.toUpperCase())}:</b> ${esc(bare(g.label))}</li>`).join("")}
        </ul>
      </div>
      <div class="box">
        <h3>5:30 PM happy hour rules</h3>
        <ul class="tight-list">
          ${nineToFive.happyHourRules.slice(0, 4).map((h) => `<li><b>${esc(h.title)}:</b> ${esc(bare(h.say))}</li>`).join("")}
        </ul>
      </div>
    </div>
    ${folio("09", "THE 9-TO-5 DESK")}
  </div>
</section>`;

  // ---- PAGE 10: FEATURE 04 LEFT — 2027 PATHWAYS ----
  const p10 = `<section class="page bg-sun">
  <div class="safe col-page">
    <div class="kicker">FEATURE 04 · OFFICENOUN.XYZ/PATHWAYS/</div>
    <h2>2027 pathways: CS, PM &amp; free time.</h2>
    <p class="deck">Stop treating blockchain and AI as separate universes. Blockchain handles deterministic writes and cryptographic signatures. AI handles probabilistic drafting over messy context. T3 and SKILL.md files orchestrate both with tests.</p>
    <div class="tracks-stack">
      ${pathways.tracks.map((t) => `<div class="white-card"><div class="wc-head">${svg(staff, t.noun, "noun sm-noun")}<div><b>${esc(t.name)}</b><span>${esc(t.tagline)}</span></div></div><p class="xs mt-s"><b>Step 1:</b> ${esc(bare(t.days1))}</p><p class="xs"><b>Step 2:</b> ${esc(bare(t.days2))}</p><p class="xs"><b>Step 3:</b> ${esc(bare(t.days3))}</p></div>`).join("")}
    </div>
    ${folio("10", "2027 PATHWAYS")}
  </div>
</section>`;

  // ---- PAGE 11: FEATURE 04 RIGHT — GLOBAL TALENT & AUTH FAST ----
  const p11 = `<section class="page bg-white">
  <div class="safe col-page">
    <div class="kicker">FEATURE 04 · GLOBAL REACH &amp; FAST AUTH</div>
    <h2>Ship from anywhere, skip the résumé pile.</h2>
    <p class="deck">Great contributors work from Bengaluru, São Paulo, Buenos Aires, Manila, Lagos, Warsaw, Tokyo and small towns everywhere. Small, tested async pull requests beat generic PDFs every single week.</p>
    <table class="print-table compact-table">
      <thead><tr><th>Region &amp; clock</th><th>How to cut through &amp; make it special</th></tr></thead>
      <tbody>
        ${pathways.regions.map((r) => `<tr><th>${esc(r.name)}<br><span class="muted">${esc(r.tz)}</span></th><td>${esc(r.edge)} ${esc(r.special)}</td></tr>`).join("")}
      </tbody>
    </table>
    <div class="two-col">
      <div class="box">
        <h3>Auth fast in 2027</h3>
        <ul class="tight-list">
          ${pathways.stacks.map((s) => `<li><b>${esc(s.name)}:</b> ${esc(bare(s.auth))} on ${esc(bare(s.hosting))}.</li>`).join("")}
        </ul>
      </div>
      <div class="box">
        <h3>Bring your hobbies &amp; care</h3>
        <ul class="tight-list">
          ${pathways.hobbies.slice(0, 4).map((h) => `<li><b>${esc(h.label)}:</b> ${esc(h.idea)}</li>`).join("")}
        </ul>
      </div>
    </div>
    ${folio("11", "2027 PATHWAYS")}
  </div>
</section>`;

  // ---- PAGE 12: FEATURE 05 LEFT — SQUAD GOALS 101 ----
  const p12 = `<section class="page bg-pink">
  <div class="safe col-page">
    <div class="kicker">FEATURE 05 · OFFICENOUN.XYZ/SQUADS/</div>
    <h2>Squad goals 101: four open guest chairs.</h2>
    <p class="deck">An unofficial CC0 tribute reading room honoring four crafts behind modern internet coordination: small-group cultural theory, unstoppable minimal protocols, spatial multiplayer rooms and durable plain text.</p>
    <div class="cards-2">
      ${squads.chairs.map((c) => `<div class="white-card"><div class="wc-head">${svg(staff, c.noun, "noun sm-noun")}<div><b>${esc(c.name)}</b><span>${esc(c.role)}</span></div></div><p class="sm">${esc(bare(c.note))}</p><p class="xs muted">${c.links.map((l) => esc(l.url.replace(/^https:\/\//, ""))).join(" · ")}</p></div>`).join("")}
    </div>
    <div class="white-card">
      <b>Honest tribute note:</b> None of Toby Shorin, Sam Hart, Laura Lotti, Jacob Horne, John Palmer or John Gruber wrote, taught, reviewed or endorsed this issue. Read their primary essays directly at the addresses listed above.
    </div>
    ${folio("12", "SQUAD GOALS 101")}
  </div>
</section>`;

  // ---- PAGE 13: FEATURE 05 RIGHT — MISSING MIDDLE & SYLLABUS ----
  const p13 = `<section class="page bg-white">
  <div class="safe col-page">
    <div class="kicker">FEATURE 05 · MISSING MIDDLE &amp; SIX SESSIONS</div>
    <h2>Why 3 to 12 beats 1 or 500.</h2>
    <p class="deck">Solo builders burn out carrying code, writing and ops alone. Giant DAOs stall in quorum theater. A high-trust squad sits cleanly in the middle.</p>
    <table class="print-table compact-table">
      <thead><tr><th>Dimension</th><th>Lone wolf (1)</th><th class="hi-col">Squad (3 to 12)</th><th>Full DAO (100+)</th></tr></thead>
      <tbody>
        ${squads.missingMiddle.map((r) => `<tr><th>${esc(r.dim)}</th><td>${esc(r.lone)}</td><td class="hi-cell">${esc(r.squad)}</td><td>${esc(r.dao)}</td></tr>`).join("")}
      </tbody>
    </table>
    <div class="syllabus-grid">
      ${squads.sessions.map((s) => `<div class="syl-card"><b>${esc(s.code)} · ${esc(s.short)}</b><span>${esc(s.author)} (${esc(s.year)})</span><p>${esc(bare(s.question))}</p></div>`).join("")}
    </div>
    ${folio("13", "SQUAD GOALS 101")}
  </div>
</section>`;

  // ---- PAGE 14: FEATURE 06 — MODEL ROUND TABLE ----
  const p14 = `<section class="page bg-paper">
  <div class="safe col-page">
    <div class="kicker">ROUND TABLE · SIX DESKS, ONE ROOM</div>
    <h2>Six models on squads, plain text &amp; mobile rooms.</h2>
    <p class="deck">Live contributions collected on December 28, 2026 for Squad Goals 101 and the companion Office Noun iPhone app. Each desk gave one note, one day-one rule and one pocket-card idea.</p>
    <div class="round-2">
      ${squads.roundtable.map((m) => `<div class="white-card rt-card"><div class="wc-head">${svg(staff, m.noun, "noun xs-noun")}<div><b>${esc(m.model)}</b><span>${esc(m.headline)}</span></div></div><p class="xs">${esc(bare(m.note))}</p><p class="xs rt-rule"><b>Rule:</b> ${esc(bare(m.rule))}</p></div>`).join("")}
    </div>
    <p class="xs muted">${esc(squads.quotaNote)}</p>
    ${folio("14", "MODEL ROUND TABLE")}
  </div>
</section>`;

  // ---- PAGE 15: INSIDE BACK COVER — PEN-AND-PAPER SQUAD CHARTER WORKSHEET ----
  const p15 = `<section class="page bg-mint">
  <div class="safe col-page">
    <div class="kicker">WORKSHEET · TAKE THE TEXT ANYWHERE</div>
    <h2>Find your squad goals (pen edition).</h2>
    <p class="deck">Fill this out with a real pen at a coffee table, then type it into a dated Markdown file called SQUAD-CHARTER.md so both humans and AI agents can still read it ten years from now.</p>
    <div class="worksheet">
      <div class="ws-head">${svg(staff, squads.charterNoun, "noun sm-noun")}<div><b># ________________________________________ · Squad Charter</b><span class="xs">Date: _________________ · Repo / Room URL: ___________________________</span></div></div>
      <div class="ws-checks">
        <div><b>1. Squad size</b><p>[ ] Duo or Trio (2 to 3)</p><p>[ ] Table (4 to 8)</p><p>[ ] Guild (9 to 15)</p></div>
        <div><b>2. Rhythm</b><p>[ ] Weekend sprints</p><p>[ ] Async global relay</p><p>[ ] Weekly salon</p></div>
        <div><b>3. Coordination rail</b><p>[ ] Zero-money club</p><p>[ ] Shared multisig (2-of-3 / 3-of-5)</p><p>[ ] x402 / revenue split</p></div>
      </div>
      <div class="ws-field"><b>4. Shared obsession (one sentence):</b><div class="ws-line"></div><div class="ws-line"></div></div>
      <div class="ws-field"><b>5. Do we need a DAO yet?</b><p class="xs">Rule of thumb: stay a group chat plus Markdown at $0; use a multisig when small shared costs appear; draft a minimal charter at officenoun.xyz/dao/ only when treasury and exits outgrow trust.</p></div>
      <div class="ws-field"><b>6. Three day-one rules (check or edit):</b>
        <p class="xs">[ ] Plain-text memory: dated Markdown decision logs stating what, who, why and what reopens it.</p>
        <p class="xs">[ ] Three-line shift handoff: what shipped, what is next and which link holds it.</p>
        <p class="xs">[ ] Exit before entry: written unwinding rule before pooling the first dollar.</p>
      </div>
      <div class="ws-sigs"><span>Signed by squadmates: _______________________</span><span>_______________________</span><span>_______________________</span></div>
    </div>
    ${folio("15", "SQUAD CHARTER WORKSHEET")}
  </div>
</section>`;

  // ---- PAGE 16: BACK COVER ----
  const p16 = `<section class="page bg-navy">
  <div class="safe back-wrap">
    <div class="cover-top"><span>OFFICE NOUN QUARTERLY · ISSUE 01</span><span>BACK COVER</span></div>
    <div class="back-center">
      ${svg(staff, { head: "laptop", body: "blue sky", glasses: "square-teal" }, "noun back-noun")}
      <div class="back-desk"></div>
      <p class="back-line">another day at the office.</p>
      <p class="back-url">officenoun.xyz/magazine/</p>
    </div>
    <div class="back-colophon">
      <div class="col-box">
        <b>First Print Edition · Winter 2027</b>
        <p>Printed from open CC0 web guides built in El Segundo, California 90245. Copy the format, staple your own run, or read every dataset as plain JSON online.</p>
        <p class="mt-s">officenoun.xyz/exits/ · /get-in/ · /nine-to-five/ · /pathways/ · /squads/</p>
      </div>
      <div class="edition-tag"><b>CC0</b><span>8.5 x 11 IN</span><span>16 PP · SADDLE</span><span>WHOLE NOUNS</span></div>
    </div>
  </div>
</section>`;

  const css = `
@font-face{font-family:Jost;src:url(${fontDirUrl}/jost-latin-500-normal.woff2);font-weight:500;font-display:block}
@font-face{font-family:Jost;src:url(${fontDirUrl}/jost-latin-700-normal.woff2);font-weight:700;font-display:block}
@page{size:${W}in ${H}in;margin:0}
:root{--ink:#13204d;--sun:#ffb81f;--fire:#ff5f3f;--red:#c92c12;--mint:#79d3bd;--pink:#ff9fb0;--paper:#ffeecb;--white:#fbf8f0}
*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{background:#fff;color:var(--ink);font:500 9.6pt/1.38 Jost,system-ui,sans-serif}
.page{width:${W}in;height:${H}in;overflow:hidden;position:relative;page-break-after:always;break-after:page}
.page:last-child{page-break-after:auto;break-after:auto}
.bg-navy{background:var(--ink);color:var(--white)}
.bg-paper{background:var(--paper);color:var(--ink)}
.bg-white{background:var(--white);color:var(--ink)}
.bg-mint{background:var(--mint);color:var(--ink)}
.bg-sun{background:var(--sun);color:var(--ink)}
.bg-pink{background:var(--pink);color:var(--ink)}
.safe{width:100%;height:100%;padding:${padY}in ${padX}in;display:flex;flex-direction:column}
.col-page{gap:0.15in}
.noun{display:block;image-rendering:pixelated;flex:none}
.kicker{font-size:8pt;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#3d4c7a}
.kicker-red{color:var(--red)}
.kicker-sun{color:var(--sun)}
h1{font-size:52pt;line-height:.88;letter-spacing:-.045em;color:var(--pink);margin:.06in 0 .12in}
h2{font-size:24pt;line-height:1.0;letter-spacing:-.035em;margin-top:-.04in}
.h2-sun{color:var(--sun)}
h3{font-size:11.5pt;line-height:1.1;letter-spacing:-.02em;margin-bottom:.06in}
.deck{font-size:10.4pt;line-height:1.36;max-width:6.8in}
.deck-white{color:#e6ecff}
.sm{font-size:8.9pt;line-height:1.36}
.xs{font-size:8.0pt;line-height:1.32}
.mt{margin-top:.08in}.mt-s{margin-top:.05in}
.muted{color:#4a5680}
.folio{margin-top:auto;padding-top:.1in;border-top:1.5pt solid var(--ink);display:flex;justify-content:space-between;align-items:center;font-size:7.6pt;font-weight:700;letter-spacing:.06em}
.folio-dark{border-top-color:var(--pink);color:var(--pink)}
.folio b{font-size:9.5pt}

/* Cover */
.cover-wrap{justify-content:space-between}
.cover-top{display:flex;justify-content:space-between;font-size:8.5pt;font-weight:700;letter-spacing:.09em;color:var(--sun);border-bottom:2pt solid var(--pink);padding-bottom:.08in}
.cover-kicker{font-size:10.5pt;font-weight:700;letter-spacing:.14em;color:var(--mint);margin-top:.14in}
.cover-sub{font-size:12pt;line-height:1.35;color:var(--white);max-width:6.3in}
.cover-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.16in;margin:.18in 0}
.cover-tile{background:var(--paper);color:var(--ink);border:3pt solid var(--pink);padding:.14in;display:flex;flex-direction:column;align-items:center;gap:.07in}
.cover-noun{width:1.22in;height:1.22in}
.cover-tile span{font-size:9.5pt;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.cover-bottom{display:flex;justify-content:space-between;align-items:flex-end;gap:.2in;border-top:2pt solid var(--sun);padding-top:.14in}
.cover-lines{display:grid;gap:.05in;font-size:9.4pt;color:var(--white)}
.cover-lines b{color:var(--sun);margin-right:.06in}
.cover-stamp{background:var(--sun);color:var(--ink);padding:.1in .14in;text-align:center;display:grid;gap:.02in;font-weight:700;border:2pt solid var(--white)}
.cover-stamp b{font-size:16pt;line-height:1}
.cover-stamp span{font-size:7.5pt;letter-spacing:.06em}

/* Masthead & TOC */
.two-col{display:grid;grid-template-columns:1fr 1fr;gap:.18in}
.box{background:var(--white);border:2pt solid var(--ink);padding:.14in .16in}
.bg-white .box{background:var(--paper)}
.tight-list{padding-left:.16in;display:grid;gap:.05in;font-size:8.6pt;line-height:1.32}
.note-strip{display:flex;align-items:center;gap:.14in;background:var(--ink);color:var(--white);padding:.12in .16in;font-size:8.8pt;line-height:1.34}
.sm-noun{width:.48in;height:.48in}
.md-noun{width:.68in;height:.68in}
.xs-noun{width:.38in;height:.38in}
.toc-list{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:.11in .22in}
.toc-list li{display:flex;gap:.1in;align-items:flex-start;border-bottom:1pt solid #cfd5e8;padding-bottom:.08in}
.toc-num{font-size:14pt;font-weight:700;color:var(--red);line-height:1;min-width:.32in}
.toc-list b{display:block;font-size:9.3pt;line-height:1.2}
.toc-sub{font-size:7.6pt;color:#4a5680}
.floor-strip{display:grid;grid-template-columns:repeat(5,1fr);gap:.08in;margin-top:.06in}
.floor-stop{background:var(--paper);border:2pt solid var(--ink);padding:.09in .08in;text-align:center}
.floor-stop b{display:block;font-size:8.5pt}
.floor-stop span{font-size:7.6pt;color:#4a5680}

/* Tables & callouts */
.print-table{width:100%;border-collapse:collapse;font-size:8.3pt;line-height:1.28;background:var(--white);border:2pt solid var(--ink)}
.print-table th,.print-table td{padding:.065in .08in;border-bottom:1pt solid var(--ink);text-align:left;vertical-align:top}
.print-table thead th{background:var(--ink);color:var(--white);font-size:8pt;text-transform:uppercase;letter-spacing:.04em}
.print-table thead th.hi-col{background:var(--pink);color:var(--ink)}
.print-table tbody th{font-weight:700;background:var(--paper);width:1.45in}
.print-table tbody td.hi-cell{background:#fff2f5}
.compact-table{font-size:8pt;line-height:1.25}
.compact-table th,.compact-table td{padding:.055in .07in}
.callout-red{background:var(--white);border-left:5pt solid var(--red);border-top:1.5pt solid var(--ink);border-right:1.5pt solid var(--ink);border-bottom:1.5pt solid var(--ink);padding:.11in .14in;font-size:8.7pt;line-height:1.34}
.stat-row{display:grid;grid-template-columns:repeat(3,1fr);gap:.12in}
.stat-box{background:var(--paper);border:2pt solid var(--ink);padding:.1in .12in}
.stat-box b{display:block;font-size:15pt;color:var(--red);line-height:1.05;margin-bottom:.03in}
.stat-box span{font-size:7.8pt;line-height:1.25;display:block}
.mini-rooms{display:grid;grid-template-columns:1fr 1fr;gap:.08in .14in;background:var(--paper);border:1.5pt solid var(--ink);padding:.1in .12in;font-size:8pt;line-height:1.28}

/* Feature cards */
.feature-panel{background:var(--white);border:2.5pt solid var(--ink);padding:.14in .16in}
.fp-head{display:flex;align-items:center;gap:.14in}
.cards-2{display:grid;grid-template-columns:1fr 1fr;gap:.12in}
.white-card{background:var(--white);border:2pt solid var(--ink);padding:.11in .13in;display:grid;gap:.05in;align-content:start}
.wc-head{display:flex;align-items:center;gap:.1in}
.wc-head b{display:block;font-size:9.8pt;line-height:1.15}
.wc-head span{display:block;font-size:7.8pt;color:#4a5680}

/* Scout slip */
.scout-slip{background:var(--paper);border:2.5pt dashed var(--ink);padding:.16in .18in;display:grid;gap:.1in;margin-top:.08in}
.ss-top{display:flex;justify-content:space-between;font-size:8.6pt;font-weight:700;border-bottom:1.5pt solid var(--ink);padding-bottom:.06in}
.pen-lines{display:grid;gap:.18in;margin:.08in 0}
.pen-lines div{display:flex;align-items:flex-end;gap:.1in}
.pen-lines span{font-weight:700;font-size:9.5pt;min-width:.26in}
.pen-lines i{flex:1;border-bottom:1.2pt solid var(--ink);height:.16in}
.slip-meta{display:flex;justify-content:space-between;font-size:8.2pt;font-weight:700;padding-top:.06in}

/* 9-to-5 shift list */
.shift-list{list-style:none;display:grid;gap:.11in}
.shift-list li{background:var(--white);color:var(--ink);border:2pt solid var(--sun);padding:.09in .12in;display:grid;grid-template-columns:.72in auto 1fr;gap:.1in;align-items:center}
.sh-time{font-weight:700;font-size:9.4pt;color:var(--red)}
.shift-list b{display:block;font-size:9.6pt}
.shift-list p{font-size:8.1pt;line-height:1.28}

/* Pathways */
.tracks-stack{display:grid;gap:.11in}

/* Squads syllabus & round table */
.syllabus-grid{display:grid;grid-template-columns:1fr 1fr;gap:.09in}
.syl-card{background:var(--paper);border:1.5pt solid var(--ink);padding:.08in .1in}
.syl-card b{display:block;font-size:8.6pt}
.syl-card span{display:block;font-size:7.4pt;color:#4a5680;margin-bottom:.03in}
.syl-card p{font-size:7.7pt;line-height:1.25}
.round-2{display:grid;grid-template-columns:1fr 1fr;gap:.1in}
.rt-card{padding:.09in .11in;gap:.04in}
.rt-rule{background:var(--paper);border-left:3pt solid var(--ink);padding:.04in .06in}

/* Worksheet */
.worksheet{background:var(--white);border:2.5pt solid var(--ink);padding:.18in .2in;display:grid;gap:.15in}
.ws-head{display:flex;align-items:center;gap:.12in;border-bottom:2pt dashed var(--ink);padding-bottom:.1in}
.ws-head b{display:block;font-size:10.5pt;margin-bottom:.04in}
.ws-checks{display:grid;grid-template-columns:repeat(3,1fr);gap:.12in;font-size:8.4pt;line-height:1.45}
.ws-checks b{display:block;font-size:9pt;margin-bottom:.04in;border-bottom:1pt solid var(--ink)}
.ws-field b{display:block;font-size:9pt;margin-bottom:.04in}
.ws-line{border-bottom:1.2pt solid var(--ink);height:.26in}
.ws-sigs{display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:.1in;font-size:8pt;font-weight:700;padding-top:.12in;border-top:1.5pt solid var(--ink)}

/* Back cover */
.back-wrap{justify-content:space-between}
.back-center{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.12in;margin:auto 0}
.back-noun{width:2.6in;height:2.6in}
.back-desk{width:4.4in;height:.24in;background:#b5663f;border-bottom:.09in solid #7e3e29;margin-top:-.14in}
.back-line{font-size:24pt;font-weight:700;letter-spacing:-.03em;color:var(--sun);margin-top:.1in}
.back-url{font-size:13pt;font-weight:700;color:var(--mint);letter-spacing:.03em}
.back-colophon{display:flex;justify-content:space-between;align-items:flex-end;gap:.2in;border-top:2pt solid var(--pink);padding-top:.14in}
.col-box{max-width:4.8in;font-size:8.6pt;line-height:1.38;color:#dce3ff}
.col-box b{display:block;font-size:10pt;color:var(--white);margin-bottom:.04in}
.edition-tag{background:var(--paper);color:var(--ink);border:2pt solid var(--pink);padding:.1in .14in;text-align:center;display:grid;gap:.02in;font-weight:700}
.edition-tag b{font-size:15pt;line-height:1}
.edition-tag span{font-size:7.4pt;letter-spacing:.05em}
`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(ISSUE_META.title)} (${mode})</title>
<style>${css}</style>
</head>
<body>
${[p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12, p13, p14, p15, p16].join("\n")}
</body>
</html>`;
}
