/* the counter's sums, shared by the build and the page. pure: nothing here touches the page. */
export const TZ = "America/Los_Angeles";
export const STATUS = "https://pointcast.xyz/api/x-desk/status";

const fmt = (t, o) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, ...o }).format(new Date(t)).toLowerCase().replaceAll("\u202f", " ");
export const clock = (t) => fmt(t, { hour: "numeric", minute: "2-digit" });
export const date = (t) => fmt(t, { month: "long", day: "numeric" });
export const many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

export const waitingLine = (n) => (!n ? "nobody's waiting." : n === 1 ? "1 person waiting." : `${n} people waiting.`);
export const usualLine = (min) => (min ? `about ${many(min, "minute")}` : "no telling yet");

/* how long one person waited */
export function waited(s) {
  if (!Number.isFinite(s)) return "";
  if (s < 60) return many(Math.round(s), "second");
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr ${m % 60} min`;
}

export function ago(at, now) {
  const m = Math.floor((now / 1000 - at) / 60);
  if (m < 1) return "just now";
  if (m < 60) return `${many(m, "minute")} ago`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${many(h, "hour")} ago` : `${many(Math.floor(h / 24), "day")} ago`;
}

/* a name is only ever a name: anything shaped like a handle or a wallet address is left off */
export const nameOf = (raw) => {
  const s = String(raw ?? "").replace(/\s+/g, " ").trim();
  return !s || /@|0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,}/.test(s) ? "somebody" : s;
};

export function counterData(receipts, replies, door) {
  const list = [...receipts].sort((a, b) => a.n - b.n);
  const waits = list.map((r) => r.wait).filter((w) => Number.isFinite(w) && w > 0).slice(-20).sort((a, b) => a - b);
  const mid = waits.length / 2, median = waits.length ? (waits[Math.floor(mid)] + waits[Math.ceil(mid) - 1]) / 2 : 0;
  const served = list.length ? list.at(-1).n : 0;
  return {
    served,
    next: served + 1,
    waiting: Number.isInteger(door?.waiting) && door.waiting > 0 ? door.waiting : 0,
    checked: door?.checked ?? null,
    openSince: list.length ? new Date(Math.min(...list.map((r) => r.at)) * 1000).toISOString() : null,
    usualWaitMin: median ? Math.max(1, Math.round(median / 60)) : null,
    last: [...list].sort((a, b) => b.at - a.at || b.n - a.n).slice(0, 12).map((r) => ({ n: r.n, name: nameOf(r.name), at: r.at, wait: Number.isFinite(r.wait) ? r.wait : null })),
    replies: { written: Array.isArray(replies?.items) ? replies.items.length : 0 },
  };
}

/* what the reply desk says it has sent, or "" if it can't say. it keeps its last 20 results,
   so fewer than 20 is the whole book. a full 20 only tells us about the last day. */
export function sentLine(status) {
  if (!status || status.connected !== true || !Array.isArray(status.results) || !status.last24h) return "";
  const day = Number(status.last24h.sent) || 0;
  if (status.results.length >= 20) return `${day} sent in the last day.`;
  return `${Math.max(day, status.results.filter((r) => r?.state === "sent").length)} sent so far.`;
}
