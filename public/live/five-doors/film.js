(() => {
  const video = document.querySelector("#film");
  const play = document.querySelector("#play");
  const cue = document.querySelector("#cue");
  const notice = document.querySelector("#notice");
  const share = document.querySelector("#share");
  const result = document.querySelector("#result");
  const fallback = document.querySelector(".copied input");
  const links = [...document.querySelectorAll("nav a")];
  const lines = [...document.querySelectorAll("#transcript li")];
  const film = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
  const scenes = film.hasPart;
  const requested = new URLSearchParams(location.search).get("t");
  const first = Math.max(0, scenes.findIndex(scene => String(scene.startOffset) === requested));
  let selected = -1, lastLine = null, pending = first;
  const time = i => links[i].querySelector("time").textContent;

  // Let the text under the picture be large enough to read on a phone.
  // Reuse the transcript. There is no speech in the soundtrack.
  function show(index, elapsed) {
    if (selected !== index) {
      if (selected >= 0) links[selected].removeAttribute("aria-current");
      links[index].setAttribute("aria-current", "true");
      selected = index;
      result.textContent = "";
      fallback.hidden = true;
    }
    const entry = lines[index];
    const line = elapsed < 3.2 ? entry.querySelector("h3")
      : entry.querySelectorAll("p")[elapsed < 5.8 ? 0 : elapsed < 10.53 ? 1 : 2];
    if (line === lastLine) return;
    lastLine = line;
    if (line.tagName === "H3") {
      const label = document.createElement("span");
      label.textContent = line.textContent;
      cue.replaceChildren(label, scenes[index].name);
    } else {
      cue.replaceChildren(...Array.from(line.childNodes, node => node.cloneNode(true)));
    }
  }

  function follow() {
    if (pending !== null) return;
    const t = video.currentTime;
    const i = Math.max(0, scenes.findLastIndex(scene => scene.startOffset <= t));
    show(i, t - scenes[i].startOffset);
  }

  function seek() {
    if (pending === null || !video.readyState) return;
    const target = scenes[pending].startOffset;
    pending = null;
    video.currentTime = target;
  }

  async function start(index) {
    const hadFocus = document.activeElement === play;
    pending = index;
    show(index, 0);
    notice.hidden = true;
    play.hidden = true;
    video.controls = true;
    if (hadFocus) video.focus({ preventScroll: true });
    seek();
    try {
      await video.play();
    } catch (error) {
      if (error.name === "AbortError" || video.error) return;
      notice.textContent = "Press play on the video to start here.";
      notice.hidden = false;
    }
  }

  links.forEach((link, index) => {
    // Without JavaScript the same anchors open the MP4 at the chosen time.
    link.href = "?t=" + scenes[index].startOffset;
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      start(index);
      history.replaceState(null, "", link.href);
      const box = video.getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight) video.scrollIntoView({ block: "start" });
    });
  });
  share.addEventListener("click", async () => {
    const index = selected;
    // Share the permanent site URL. Drop any unrelated incoming parameters.
    const url = scenes[index].url;
    fallback.hidden = true;
    try {
      await navigator.clipboard.writeText(url);
      result.textContent = "Copied the link to " + time(index) + ".";
    } catch {
      fallback.value = url;
      fallback.hidden = false;
      fallback.select();
      result.textContent = "Copy this link to " + time(index) + ".";
    }
  });
  video.addEventListener("error", () => {
    play.hidden = true;
    video.controls = true;
    notice.textContent = "The film couldn’t load. Try the MP4 link or read the film below.";
    notice.hidden = false;
  });
  video.addEventListener("loadedmetadata", seek);
  video.addEventListener("play", () => {
    notice.hidden = true;
    play.hidden = true;
    video.controls = true;
    seek();
  });
  video.addEventListener("timeupdate", follow);
  video.addEventListener("seeked", follow);
  video.addEventListener("ended", () => {
    play.querySelector("b").textContent = "Watch again";
    play.hidden = false;
  });
  play.addEventListener("click", () => {
    if (video.ended) {
      history.replaceState(null, "", location.pathname);
      start(0);
    } else start(selected);
  });
  if (first) {
    video.poster = "start-" + (first + 1) + ".webp";
    play.querySelector("b").textContent = "Play from " + time(first);
  }
  show(first, 0);
  cue.parentElement.hidden = false;
  play.hidden = false;
  video.controls = false;
})();
