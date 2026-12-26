// Shared compatibility helpers for the five original arcade games.
(function (root) {
  const cleanName = value => String(value || '').replace(/\s+/g, ' ').trim().slice(0, 16);
  root.OfficeArcade = {
    // One daily shift worldwide. Existing challenge dates remain unchanged.
    today(d = new Date()) { return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); },
    rival(hash) {
      const m = /^#c=(20\d{6})-(\d{1,7})(?:-(.*))?$/.exec(hash);
      if (!m) return null;
      let name = ''; try { name = decodeURIComponent(m[3] || ''); } catch {}
      return { day: +m[1], score: +m[2], name: cleanName(name) || 'a friend' };
    },
    cleanName,
    read(key, fallback = '') { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } },
    write(key, value) { try { localStorage.setItem(key, String(value)); } catch {} },
    loop(active, tick, draw) {
      let last = 0;
      function frame(now) {
        if (!active()) return;
        const dt = root.OfficeArcade.delta(now, last); last = now;
        tick(dt); draw(); requestAnimationFrame(frame);
      }
      return { start() { last = performance.now(); requestAnimationFrame(frame); } };
    },
    delta(now, last) { return Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); }
  };
})(globalThis);
