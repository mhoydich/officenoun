/* Enhance the home portrait only where the whole desk works. */
function startDesk(host) {
  const NEWS = /*{news}*/[], asked = new URLSearchParams(location.search);
  const shadow = host.attachShadow({ mode: "open" });
  shadow.append(document.getElementById("long-desk-template").content.cloneNode(true));
  const root = shadow.querySelector(".stage");
  const { startDate: START, timeZone: ZONE } = document.querySelector("[data-day-count]").dataset;
  const today = OfficeNoun.dayNumber(START, ZONE);
  host.hidden = false;
  const when = (date) => {
    const d = new Date(date + "T20:00:00Z"), ago = today - OfficeNoun.dayNumber(START, ZONE, d);
    const say = (o) => "on " + d.toLocaleDateString("en-US", { ...o, timeZone: ZONE }).toLowerCase();
    return ago === 0 ? "today" : ago === 1 ? "yesterday" : ago < 7 ? say({ weekday: "long" }) : say({ month: "long", day: "numeric" });
  };
  const news = NEWS.filter((n) => !n.opens || Date.parse(n.opens) <= Date.now()).map((n) => ({ ...n, when: when(n.date) }));
  const fit = () => {
    // Leave a glimpse of the original links below the shelf. Short screens can scroll.
    const height = clamp(innerHeight - (innerWidth < 620 ? 38 : 58), 620, 910);
    root.classList.toggle("compact", height < (root.clientWidth < 620 ? 724 : 684));
    root.classList.toggle("short", height < 650);
    root.style.setProperty("--height", height + "px");
  };
  fit();
  addEventListener("resize", fit);
  root.querySelector(".day b").textContent = today;
  root.querySelector(".traits").textContent = OfficeNoun.forDay(today).traitLine;
  const desk = new LongDesk(root, { today, news });
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => {
      desk.offscreen = !entry.isIntersecting;
      for (const mote of root.querySelectorAll(".motes i")) {
        for (const motion of mote.getAnimations()) desk.offscreen ? motion.pause() : motion.play();
      }
      desk.sound.quiet = desk.quiet || desk.offscreen;
      desk.sound.audible();
    }).observe(host);
  }
  const options = root.querySelector(".options"), settings = root.querySelector(".settings");
  const canJoin = OfficePresence.allowedHost(window) && typeof WebSocket === "function";
  options.querySelector('[data-who="office"]').disabled = !canJoin;
  const modes = {
    solo: "Play two keys and today’s Noun will answer. The home page stays solo for this tab until you choose office.",
    office: "Visitors can see your Noun, waves, effects and stamps. Choose solo to leave the shared desk.",
  };
  const hours = ["", "9", "18", "23"];
  const pick = {
    who: canJoin && store.get("on:desk:solo", "sessionStorage") !== "1" ? "office" : "solo",
    hour: hours.includes(asked.get("hour")) ? asked.get("hour") : ""
  };
  const label = () => {
    for (const b of options.querySelectorAll("[data-who],[data-hour]")) b.setAttribute("aria-pressed", String(b.dataset.who === pick.who || b.dataset.hour === pick.hour));
    options.querySelector("[data-note]").textContent = modes[pick.who];
    settings.textContent = pick.who;
    settings.setAttribute("aria-label", pick.who + " · choose room and light");
  };
  const enter = (greet) => {
    label();
    desk.open((on) => new OfficeRoom(OfficePresence.loadNounId(window), on, pick.who === "office"),
      { hour: pick.hour === "" ? null : +pick.hour, greet }).catch(() => { desk.clear(); host.hidden = true; });
  };
  enter(asked.get("welcome") === "1");
  const updateClock = wallClock(desk);
  if (!desk.calm) motes(desk);
  const time = (hour) => {
    pick.hour = hour;
    desk.hour = hour === "" ? null : +hour;
    updateClock();
    label();
    desk.tell(hour === "" ? "your local time" : desk.part + " light", 2000, true);
  };
  settings.addEventListener("click", () => options.showModal());
  for (const b of options.querySelectorAll("[data-who]")) b.addEventListener("click", () => {
    if (b.dataset.who !== pick.who) {
      pick.who = b.dataset.who;
      store.set("on:desk:solo", pick.who === "solo" ? "1" : "0", "sessionStorage");
      enter(true);
    }
    options.close();
  });
  for (const b of options.querySelectorAll("[data-hour]")) b.addEventListener("click", () => time(b.dataset.hour));
  options.querySelector(".replay").addEventListener("click", () => { options.close(); enter(true); });
  root.querySelector(".clock").addEventListener("click", () => {
    let next = (hours.indexOf(pick.hour) + 1) % hours.length;
    if (hours[next] && partOf(+hours[next]) === desk.part) next = (next + 1) % hours.length;
    time(hours[next]);
  });
  const toggleWindow = () => {
    const wide = root.classList.toggle("wide");
    desk.window.node.setAttribute("aria-pressed", String(wide));
    desk.measure();
    desk.window.move(false, { ms: 0 });
    desk.window.move(desk.lights.on, { calm: desk.calm, ms: 650 });
  };
  desk.window.node.addEventListener("click", toggleWindow);
  if (asked.get("view") === "skyline") toggleWindow();
  visitorCard(desk);
}
const host = document.getElementById("long-desk");
if (host && window.self === window.top && window.OfficePresence?.loadNounId && window.OfficeNoun &&
    window.OFFICE_TRAITS && host.attachShadow && window.ResizeObserver && window.AbortController &&
    window.HTMLDialogElement?.prototype.showModal && host.animate && document.createElement("canvas").getContext("2d")) {
  try { startDesk(host); } catch { host.hidden = true; }
}
