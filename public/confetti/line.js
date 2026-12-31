/* who's on the street, and where they threw some. nothing else travels */
const LINE = "wss://pointcast.xyz/api/room?url=" + encodeURIComponent("/officenoun/confetti");
export function connect(on) {
  const sid = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => (b % 36).toString(36)).join(""), seen = new Set(); let ws = null, beat = 0, again = 0, nap = 0, tries = 0, asleep = false, first = true;
  const send = (o) => { try { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } } catch { /* it'll call back */ } return false; };
  const hang = () => { const s = ws; ws = null; clearInterval(beat); try { s?.close(); } catch { /* already closed */ } };
  const lost = () => { if (asleep) return; tries++; on.here(0); clearTimeout(again); again = setTimeout(dial, Math.min(60000, 1000 * 2 ** Math.min(6, tries)) * (.75 + Math.random() / 2)); };
  function dial() {
    if (asleep || ws) return; let s; try { s = ws = new WebSocket(`${LINE}&sid=${sid}`); } catch { ws = null; return lost(); }
    s.onopen = () => { if (s !== ws) return; tries = 0; first = true; beat = setInterval(() => send({ type: "ping" }), 30000); };
    s.onmessage = (m) => { if (s !== ws || typeof m.data !== "string" || m.data.length > 2e5) return; let d; try { d = JSON.parse(m.data); } catch { return; } if (!d || typeof d !== "object") return;
      if (Number.isInteger(d.humans) && d.humans >= 0 && d.humans < 1e6) on.here(d.humans); if (!Array.isArray(d.signals)) return;
      for (const x of d.signals.slice(-60)) { if (!x || typeof x.event !== "string" || typeof x.sid !== "string") continue; const id = String(x.id ?? x.at ?? "") + x.sid + x.event; if (seen.has(id)) continue; seen.add(id); if (seen.size > 400) seen.delete(seen.values().next().value); if (first || sid.startsWith(x.sid) || x.sid.startsWith(sid.slice(0, 8))) continue; on.toss(x.event); } first = false; };
    s.onclose = s.onerror = () => { if (s !== ws) return; hang(); lost(); };
  }
  document.addEventListener("visibilitychange", () => { clearTimeout(nap); if (document.hidden) nap = setTimeout(() => { asleep = true; clearTimeout(again); hang(); }, 60000); else if (asleep) { asleep = false; tries = 0; dial(); } });
  dial(); return { toss: (e) => send({ type: "signal", event: e }) };
}
