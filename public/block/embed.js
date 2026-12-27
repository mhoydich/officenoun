/* Drop-in strip for any sister site: shows its block, what's opening there, and who's next door.
   Usage: <div data-block-chain="pointcast"></div><script src="https://officenoun.xyz/block/embed.js" defer></script>
   CC0. Reads only chain.json; writes only with textContent; fails quietly if offline. */
(() => {
  "use strict";
  const DEFAULT_SRC = "https://officenoun.xyz/block/chain.json";
  const safeUrl = (u) => { try { const p = new URL(String(u)); return p.protocol === "https:" ? p.href : null; } catch { return null; } };
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const STYLE = `:host{display:block;font:500 15px/1.4 system-ui,-apple-system,sans-serif;color:#1d1a22}
*{box-sizing:border-box}
.bc{background:#f6ecd8;border:1.5px solid #1d1a22;padding:14px 16px;max-width:640px}
.bc-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:6px 12px;padding-bottom:10px;border-bottom:1.5px solid #1d1a22}
.bc-top b{font-size:17px;letter-spacing:.01em}
.bc-top a{color:inherit;font-size:13.5px;text-underline-offset:.18em}
.bc-h{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5b5347;margin:12px 0 6px}
ul{list-style:none;margin:0;padding:0}
li{border:1.5px solid #1d1a22;margin-top:-1.5px;background:#f6ecd8}
li.soon{border-style:dashed}
li.next{background:#c5d8da}
a,div.row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 10px;padding:8px 11px;color:inherit;text-decoration:none}
a:hover strong{text-decoration:underline;text-underline-offset:.16em}
strong{font-size:15px}
.say{width:100%;font-size:13.5px;color:#3d372e}
.when{font-size:12.5px;color:#5b5347;white-space:nowrap}
.foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;padding-top:10px;font-size:12.5px;color:#5b5347;font-variant-numeric:tabular-nums}`;

  function render(host, data, id) {
    const by = new Map((data.blocks ?? []).map((b) => [b.id, b]));
    const block = by.get(id);
    if (!block) return;
    const root = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    root.textContent = "";
    const style = el("style", null, STYLE);
    const box = el("section", "bc");
    box.setAttribute("aria-label", `${block.name} on the block`);

    const top = el("div", "bc-top");
    top.append(el("b", null, `block ${block.block} · ${block.name}`));
    const pageHref = safeUrl(block.page) ?? safeUrl(data.url);
    if (pageHref) {
      const all = el("a", null, `all ${data.blocks.length} places`);
      all.href = pageHref;
      top.append(all);
    }
    box.append(top);

    const now = Date.now();
    const things = (block.things ?? []).slice(0, 4);
    if (things.length) {
      box.append(el("p", "bc-h", "new here"));
      const ul = el("ul");
      for (const t of things) {
        const isSoon = Boolean(t.opens) && now < Date.parse(t.opens);
        const li = el("li", isSoon ? "soon" : "");
        const href = t.held && isSoon ? null : safeUrl(t.url);
        const row = href ? el("a") : el("div", "row");
        if (href) row.href = href;
        row.append(el("strong", null, t.name));
        row.append(el("span", "when", isSoon ? `opens ${String(t.opens).slice(0, 10)}` : String(t.opened ?? "")));
        row.append(el("span", "say", t.say));
        li.append(row);
        ul.append(li);
      }
      box.append(ul);
    }

    const next = (block.next_door ?? []).slice(0, 3);
    if (next.length) {
      box.append(el("p", "bc-h", "next door"));
      const ul = el("ul");
      for (const s of next) {
        const peer = by.get(s.id);
        if (!peer) continue;
        const href = safeUrl(peer.url) ?? safeUrl(s.page);
        if (!href) continue;
        const li = el("li", "next");
        const a = el("a");
        a.href = href;
        a.append(el("strong", null, peer.name));
        a.append(el("span", "say", s.why));
        li.append(a);
        ul.append(li);
      }
      box.append(ul);
    }

    const foot = el("p", "foot");
    const under = block.block === 1 ? "the map" : String(block.under ?? "").slice(0, 8);
    foot.append(el("span", null, `${String(block.fingerprint ?? "").slice(0, 8)} sits on ${under}`));
    if (block.since && !things.length) foot.append(el("span", null, `quiet since ${block.since}`));
    box.append(foot);
    root.append(style, box);
  }

  async function mount(host) {
    const id = host.getAttribute("data-block-chain");
    if (!id) return;
    const src = safeUrl(host.getAttribute("data-src") || DEFAULT_SRC);
    if (!src) return;
    try {
      const res = await fetch(src, { mode: "cors" });
      if (!res.ok) return;
      render(host, await res.json(), id);
    } catch {}
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { render, safeUrl, mount };
  else if (typeof document !== "undefined") {
    const run = () => document.querySelectorAll("[data-block-chain]").forEach(mount);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true });
    else run();
  }
})();
