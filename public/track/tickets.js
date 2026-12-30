// A guest can bring a friend. Read the published field, never a list of submissions.
(function tickets() {
  const R = window.RACE, H = window.HORSES;
  const track = "https://officenoun.xyz/track/", zone = "America/Los_Angeles";
  const local = (ms, options, timeZone = zone) => new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(ms).replace(/\u202f/g, " ");
  const day = (ms) => local(ms, { weekday: "long", month: "long", day: "numeric" });
  const clock = (ms) => local(ms, { hour: "numeric", minute: "2-digit" }).toLowerCase();
  // The desk closes at noon in El Segundo, even if a full field needs a second race.
  function noon(start) {
    const [h, m] = local(start, { hour: "numeric", minute: "2-digit", hourCycle: "h23" }).split(":").map(Number);
    return start - ((h - 12) * 60 + m) * 60000;
  }
  // The number on a saddle is a place in one race. The book and the ticket both follow the horse.
  const races = Object.keys(window.GUEST_RACES || {}).map(Number).sort((a, b) => a - b).map((n) => {
    const runs = R.field(n).runs, start = R.start(n);
    const guests = runs.flatMap((id, i) => H[id]?.guest ? [{ id, stall: i + 1, horse: H[id] }] : []);
    return { n, start, cutoff: noon(start), end: start + R.EVERY, off: start + R.AT.off * 1000, guests, free: runs.length - guests.filter((g) => !g.horse.yields).length };
  });
  function current(now, id) {
    const cards = id == null ? races : races.filter((race) => race.guests.some((g) => g.id === id));
    return cards.find((race) => race.end > now) ?? cards.at(-1);
  }
  // Two races can share a Sunday. Somebody bringing a horse wants the one with a stall left.
  const open = (now) => races.find((race) => race.free && now < race.cutoff) ?? current(now);
  const path = (race, guest) => `/track/ticket/#${race.n}-${guest.id}`;
  const record = (guest) => `/track/book/guests/#horse-${guest.id}`;
  function finish(book, race, guest, now) {
    if (now < race.end) return;
    const saved = book?.[race.n], stall = guest.stall - 1;
    if (!R.isNumber(saved?.number) || saved.round !== R.round(race.n) || !Array.isArray(saved.runs)) return;
    const field = R.field(race.n).runs;
    if (saved.runs[stall] !== guest.id || field.length !== saved.runs.length || field.some((id, i) => saved.runs[i] !== id)) return;
    const run = R.run(race.n, saved.number);
    const rank = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth"][run.order.indexOf(stall)];
    const lap = Math.round(run.T[stall] * 100);
    const seconds = ((lap % 6000) / 100).toFixed(2).padStart(5, "0");
    return { place: rank + " of eight", time: Math.floor(lap / 6000) + ":" + seconds };
  }
  function nextTicket(now, guest) {
    const next = current(now, guest.id);
    if (!next || next.end <= now) return;
    const date = local(next.start, { month: "long", day: "numeric" });
    return now < next.start
      ? { href: path(next, guest), label: date + " ticket ↗", until: next.start }
      : { href: "/track/", label: "Watch now ↗", until: next.end };
  }
  function read(hash, now) {
    if (!hash) {
      const race = current(now);
      return { race, guest: race?.guests.at(-1) };
    }
    const match = /^#(\d+)-(\d+)$/.exec(hash);
    const race = match && races.find((r) => r.n === Number(match[1]));
    return { race, guest: race?.guests.find((g) => g.id === Number(match[2])) };
  }
  const date = (ms) => `${day(ms)} at ${clock(ms)} Pacific`;
  const printed = (ms) => local(ms, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) + " · " + clock(ms).replace(":00", "") + " Pacific";
  const bell = (race) => clock(Math.ceil(race.off / 60000) * 60000);
  const parade = (race) => `Five minutes. They’re off ${race.off % 60000 ? "just before" : "at"} ${bell(race)}.`;
  const invite = (race, guest) => `I’m here for ${guest.horse.name}. ${guest.horse.line}\nMeet me at the rail? ${date(race.start)}.\nhttps://officenoun.xyz${path(race, guest)}`;

  // RFC 5545 lines are at most 75 octets, including a continuation's space. Keep whole UTF-8 characters.
  const escape = (s) => s.replace(/([\\,;])/g, "\\$1").replace(/\r\n?|\n/g, "\\n");
  function fold(s) {
    const utf8 = new TextEncoder();
    let out = "", bytes = 0;
    for (const ch of s) {
      const size = utf8.encode(ch).length;
      if (bytes + size > 75) { out += "\r\n "; bytes = 1; }
      out += ch; bytes += size;
    }
    return out;
  }
  const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  function calendar(race, guest, now) {
    const title = guest ? `${guest.horse.name} · Office Noun guest race` : "Office Noun guest race";
    const line = guest ? `Stall ${guest.stall} · ${guest.horse.name}, brought by ${guest.horse.from}.\n` : "";
    const ticket = guest ? `Your ticket and finish\nhttps://officenoun.xyz${path(race, guest)}\n` : "";
    const book = guest ? record(guest) : "/track/book/guests/";
    const description = `${line}Race ${race.n}. Come for the parade. Free to watch. No betting.\n${track}\n${ticket}Guest book after the next update\nhttps://officenoun.xyz${book}`;
    return [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//The Track//EN", "BEGIN:VEVENT",
      `UID:guest-race-${race.n}@officenoun.xyz`, `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(race.start)}`, `DTEND:${stamp(race.end)}`,
      `SUMMARY:${escape(title)}`, `LOCATION:${track}`, `URL:${track}`,
      `DESCRIPTION:${escape(description)}`, "TRANSP:TRANSPARENT", "END:VEVENT", "END:VCALENDAR", ""
    ].map(fold).join("\r\n");
  }
  function download(a, race, guest, now) {
    a.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(calendar(race, guest, now));
    a.download = `office-noun-${race.n}${guest ? "-stall-" + guest.stall : ""}.ics`;
  }
  // A single invitation after a guest finish. Only the next morning counts, never a holiday or a later week.
  function morning(race, now, hours) {
    if (!race || now < race.off) return "";
    const { opens, closes } = hours.show(race.end);
    if (opens < race.end || opens - race.end > 86400000 || now >= closes) return "";
    return now < opens
      ? `Bring one job to Open Office on ${date(opens)}.`
      : `Bring one job to Open Office before ${clock(closes)} Pacific.`;
  }
  let hours;
  const latest = new WeakMap();
  async function after(link, race, now) {
    latest.set(link, race);
    if (!race || now < race.off || now >= race.end + 86400000) { link.hidden = true; return; }
    try {
      hours ??= await import("../open/hours.js");
      if (latest.get(link) !== race) return;
      const words = morning(race, now, hours);
      link.hidden = !words;
      if (link.textContent !== words) link.textContent = words;
    } catch { link.hidden = true; }
  }
  window.TICKETS = { races, current, open, path, record, finish, nextTicket, read, date, printed, parade, day, bell, invite, calendar, download, morning, after };
})();
