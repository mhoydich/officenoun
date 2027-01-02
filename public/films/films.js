// Office Noun Screening Room — zero-dependency film player, chapter seek & deep linking.
const el = (tag, attrs = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (v != null) node.setAttribute(k, String(v));
  }
  for (const kid of kids) if (kid != null) node.append(kid);
  return node;
};

const fmtTime = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

async function init() {
  const res = await fetch("films.json");
  if (!res.ok) return;
  const data = await res.json();
  const films = data.films || [];
  if (!films.length) return;

  const screenWrap = document.getElementById("screen-wrap");
  const video = document.getElementById("player");
  const badge = document.getElementById("film-program");
  const titleEl = document.getElementById("film-title");
  const subEl = document.getElementById("film-sub");
  const soundEl = document.getElementById("film-sound");
  const chapList = document.getElementById("chapters");
  const creditList = document.getElementById("credits-list");
  const downloadBtn = document.getElementById("download-mp4");
  const shareBtn = document.getElementById("share-link");
  const statusEl = document.getElementById("share-status");
  const filterWrap = document.getElementById("filters");
  const grid = document.getElementById("film-grid");

  let activeId = films[0].id;
  let activeProgram = "all";

  function parseRoute() {
    const rawHash = location.hash.replace(/^#/, "");
    const [hashId, hashQuery] = rawHash.split("?");
    const params = new URLSearchParams(hashQuery || location.search);
    const t = Number(params.get("t"));
    const match = films.find((f) => f.id === hashId);
    return { film: match || films[0], startAt: Number.isFinite(t) && t > 0 ? t : 0 };
  }

  function highlightChapter() {
    const cur = video.currentTime || 0;
    const buttons = [...chapList.querySelectorAll("button")];
    let currentIdx = 0;
    buttons.forEach((b, idx) => {
      if (Number(b.dataset.time) <= cur + 0.4) currentIdx = idx;
    });
    buttons.forEach((b, idx) => b.setAttribute("aria-current", idx === currentIdx ? "true" : "false"));
  }

  function loadFilm(film, { seek = 0, autoplay = false, pushHash = false } = {}) {
    activeId = film.id;
    screenWrap.classList.toggle("portrait", film.aspect === "9:16");
    video.poster = film.poster;
    video.setAttribute("aria-label", `${film.title}. ${film.subtitle}`);
    if (video.getAttribute("src") !== film.src) {
      video.src = film.src;
      video.load();
    }
    badge.textContent = `${film.programLabel} · ${film.duration}`;
    titleEl.textContent = film.title;
    subEl.textContent = film.subtitle;
    soundEl.textContent = film.sound;
    downloadBtn.href = film.src.replace("/live/films/", "/live/films/save/");
    downloadBtn.download = `office-noun-${film.id}.mp4`;
    statusEl.textContent = "";

    chapList.replaceChildren(
      ...film.chapters.map((ch, idx) => {
        const btn = el(
          "button",
          { type: "button", "data-time": ch.t, "aria-current": idx === 0 ? "true" : "false" },
          el("time", { text: fmtTime(ch.t) }),
          document.createTextNode(ch.label)
        );
        btn.addEventListener("click", () => {
          const jump = () => {
            video.currentTime = ch.t;
            video.play().catch(() => {});
            highlightChapter();
          };
          if (video.readyState >= 1) jump();
          else {
            video.addEventListener("loadedmetadata", jump, { once: true });
            video.load();
          }
        });
        return el("li", {}, btn);
      })
    );

    creditList.replaceChildren(
      ...film.credits.map((c) => {
        const a = el("a", { href: c.href, rel: "noopener noreferrer", text: c.by + " ↗" });
        return el(
          "li",
          {},
          el("strong", { text: c.work }),
          document.createTextNode(" · "),
          a,
          document.createTextNode(` (${c.rights})`)
        );
      })
    );

    grid.querySelectorAll(".card").forEach((c) => {
      c.classList.toggle("active", c.dataset.id === film.id);
    });

    if (pushHash) {
      history.replaceState(null, "", `#${film.id}`);
    }

    if (seek > 0 || autoplay) {
      const go = () => {
        if (seek > 0) video.currentTime = Math.min(seek, Math.max(0, (video.duration || film.seconds) - 0.5));
        if (autoplay) video.play().catch(() => {});
        highlightChapter();
      };
      if (video.readyState >= 1) go();
      else video.addEventListener("loadedmetadata", go, { once: true });
    }
  }

  function renderGrid() {
    const visible = activeProgram === "all" ? films : films.filter((f) => f.program === activeProgram);
    grid.replaceChildren(
      ...visible.map((film) => {
        const posterImg = el("img", { src: film.poster, alt: film.alt, width: film.width, height: film.height, loading: "lazy" });
        const posterLink = el(
          "a",
          { class: "card-poster", href: `#${film.id}` },
          posterImg,
          el("span", { class: "card-dur", text: film.duration })
        );
        const titleLink = el("a", { href: `#${film.id}`, text: film.title });
        const watchBtn = el("button", { type: "button", class: "btn", text: "Watch now" });
        const mp4Link = el("a", { href: film.src, text: "Direct MP4" });

        const pick = (e) => {
          e.preventDefault();
          loadFilm(film, { autoplay: true, pushHash: true });
          document.getElementById("theater").scrollIntoView({ behavior: "smooth", block: "start" });
        };
        posterLink.addEventListener("click", pick);
        titleLink.addEventListener("click", pick);
        watchBtn.addEventListener("click", pick);

        return el(
          "article",
          { class: `card${film.id === activeId ? " active" : ""}`, "data-id": film.id },
          posterLink,
          el(
            "div",
            { class: "card-body" },
            el("p", { class: "card-kicker", text: film.programLabel }),
            el("h3", {}, titleLink),
            el("p", { text: film.subtitle }),
            el("div", { class: "card-foot" }, watchBtn, mp4Link)
          )
        );
      })
    );
  }

  filterWrap.replaceChildren(
    ...(data.programs || []).map((p) => {
      const btn = el("button", { type: "button", "aria-pressed": p.id === activeProgram ? "true" : "false", text: p.label });
      btn.addEventListener("click", () => {
        activeProgram = p.id;
        filterWrap.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        renderGrid();
      });
      return btn;
    })
  );

  shareBtn.addEventListener("click", async () => {
    const t = Math.floor(video.currentTime || 0);
    const url = new URL(location.pathname, location.origin);
    url.hash = t > 2 ? `${activeId}?t=${t}` : activeId;
    try {
      await navigator.clipboard.writeText(url.href);
      statusEl.textContent = t > 2 ? `Copied link at ${fmtTime(t)}.` : "Copied film link.";
    } catch {
      statusEl.textContent = url.href;
    }
  });

  video.addEventListener("timeupdate", highlightChapter);
  window.addEventListener("hashchange", () => {
    const { film, startAt } = parseRoute();
    loadFilm(film, { seek: startAt, autoplay: false });
  });

  const initial = parseRoute();
  renderGrid();
  loadFilm(initial.film, { seek: initial.startAt, autoplay: false });
}

init();
