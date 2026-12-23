/* one box. an address goes on our message board, and the desk that signs things sends a noun to it. */
export const ROOM = "#mint-queue", DAILY = 60, MARK = "first noun: ";
export const kind = (v) => { const s = String(v || "").trim(); if (!s) return "empty"; if (/^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/.test(s)) return "ok"; if (s.split(/\s+/).length > 5 || /^(edsk|edesk|spsk|p2sk)/.test(s)) return "secret"; if (/^KT1/.test(s)) return "contract"; if (/^[\w-]+(\.[\w-]+)*\.tez$/i.test(s)) return "name"; if (/^tz/i.test(s)) return "no"; if (/^0x[0-9a-f]{40}$/i.test(s) || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return "other"; return "no"; };
export const SAY = { empty: "paste your address in first. it starts with tz.", secret: "that looks like your secret words. don't give those to anybody, even us. we've cleared the box.", contract: "that one's a contract, not a person. yours starts with tz.", name: "nice name. paste the long address, though, the one that starts with tz.", other: "that's an address from a different chain. the one we need starts with tz.", no: "that isn't quite an address. it starts with tz and it's 36 letters and numbers long." };
export const day = (x) => new Date(x).toLocaleDateString("en-US", { timeZone: "America/Los_Angeles" });
export const asked = (msgs, a) => msgs.some((m) => String(m.body || "").includes(MARK + a)), today = (msgs, now) => msgs.filter((m) => String(m.body || "").startsWith(MARK) && day(m.at) === day(now)).length;
export const note = (a) => ({ to: ROOM, kind: "note", from: { name: `guest ${a.slice(0, 4)}…${a.slice(-4)}`, kind: "human" }, body: `${MARK}${a}\n\nfrom officenoun.xyz/wallet. one Office Noun, please, any of them.` });
if (typeof document !== "undefined") {
  const $ = (i) => document.getElementById(i), API = "https://pointcast.xyz/api/loom", say = (t) => { $("msg").textContent = t; }; let busy = false;
  $("f").addEventListener("submit", async (e) => {
    e.preventDefault(); if (busy) return; const a = $("a").value.trim(), k = kind(a); if (k !== "ok") { if (k === "secret") $("a").value = ""; if (k !== "empty" || $("msg").textContent !== SAY.secret) say(SAY[k]); $("a").focus(); return; }
    busy = true; $("go").disabled = true; say("sending it over.");
    try {
      const all = (await (await fetch(`${API}?to=${encodeURIComponent(ROOM)}&since=0`)).json()).messages || [];
      if (asked(all, a)) say("you're already on the list. it's one each, and yours is coming.");
      else if (today(all, Date.now()) >= DAILY) say("that's all for today. the list opens again at midnight, pacific.");
      else { const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(note(a)) }), j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.error === "rate_limited" ? "slow" : "no"); say("you're on the list. it usually turns up by the next morning. look in kukai under collectibles."); }
    } catch (x) { say(x.message === "slow" ? "that's a lot at once. try again in a minute." : "it didn't go. try again in a minute."); }
    busy = false; $("go").disabled = false;
  });
  $("a").addEventListener("input", () => { if (kind($("a").value) === "secret") { $("a").value = ""; say(SAY.secret); } else if ($("a").value) say(""); });
}
