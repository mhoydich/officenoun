(() => {
  const $ = id => document.getElementById(id);
  const T = window.TRACK, H = window.HORSES, R = window.RACE, cards = window.TICKETS;
  const P = window.PRACTICE, paint = window.PADDOCK;
  const scene = $("scene"), ctx = scene.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const own = document.body.dataset.id === "yours", choices = window.CHOICES;
  let id = Number(document.body.dataset.id), auto = location.hash === "#race";
  let path = location.pathname, key = "track.practice.v1." + id;
  if (own) {
    // Re-read links pasted into this tab, even after a broken or incomplete link.
    window.addEventListener("hashchange", () => location.reload());
    const choice = choices.read(location.hash, true);
    if (!choice) {
      $("loading").textContent = "This link is missing part of the horse. Try making one at the desk.";
      return;
    }
    auto = new URLSearchParams(location.hash.slice(1)).get("race") === "1";
    path = choices.path(choice);
    if (choices.match(choice) >= 0) return location.replace(choices.path(choice, auto));
    id = H.push(choices.horse(choice)) - 1;
    key = "track.practice.v1." + choices.params(choice);
    $("name").textContent = choice.name;
    $("by").textContent = choice.by ? "brought by " + choice.by : H[id].hue;
    $("extras").href += "#" + choices.params(choice);
    $("edit").href += "#" + choices.params(choice);
    document.title = choice.name + " · Practice · Office Noun";
  }
  if (auto) history.replaceState(null, "", path);
  const horse = H[id], credit = $("by").textContent;
  const say = message => { if ($("call").textContent !== message) $("call").textContent = message; };
  const text = (node, str) => { if (node.textContent !== str) node.textContent = str; };
  const place = n => n + (["st","nd","rd"][n-1] || "th");
  const focus = node => node.focus({ preventScroll:true });

  function ticket() {
    const now = Date.now(), race = cards?.current(now,id);
    if (!race || !horse.guest) return;
    const guest = race.guests.find(g => g.id === id), tag = $("ticket");
    tag.hidden = false;
    const live = now >= race.start && now < race.end;
    tag.href = live ? "/track/" : cards.path(race,guest);
    tag.textContent = live ? "Watch the race now →" : now >= race.end ? "Race " + race.n + " ticket →" :
      "Stall " + guest.stall + " · " + cards.day(race.start) + " ticket →";
    const parade = $("parade");
    parade.hidden = now >= race.start;
    parade.textContent = cards.printed(race.start) + ". " + cards.parade(race);
    if (now < race.end) setTimeout(ticket, Math.min(86400000,(live ? race.end : race.start) - now + 50));
  }
  ticket();

  const stats = P.record(key);
  function log(change) {
    if (change) {
      if (stats.saved) Object.assign(stats,P.record(key,change));
      else change(stats.values);
    }
    const s=stats.values;
    const count = (n,word) => n + " " + word + (n===1?"":"s");
    const care = [s.feeds && count(s.feeds,"carrot"),s.brushes && "Brushed × "+s.brushes,s.pats && count(s.pats,"pat")];
    $("care-log").textContent = care.filter(Boolean).join(" · ");
    $("best").textContent = [s.races && count(s.races,"practice lap"),s.races && count(s.wins,"win"),s.best===null ? "" : "Best start " + s.best + " ms"].filter(Boolean).join(" · ");
    $("log").hidden = !$("care-log").textContent && !$("best").textContent;
    if (!stats.saved) $("storage").textContent = "This tab can’t save your practice. No betting or prizes.";
  }
  log();
  function refreshLog() {
    if (stats.saved) { Object.assign(stats,P.record(key)); log(); }
  }
  window.addEventListener("pageshow", refreshLog);
  window.addEventListener("storage", event => { if (event.key === key) refreshLog(); });

  let audio;
  function bell(hz, length = .15, delay = 0) {
    if (!audio || $("sound").getAttribute("aria-pressed") !== "true") return;
    const o = audio.createOscillator(), amp = audio.createGain(), at = audio.currentTime+delay;
    o.type = "triangle"; o.frequency.value = hz;
    amp.gain.setValueAtTime(.001,at);
    amp.gain.exponentialRampToValueAtTime(.145,at+.012);
    amp.gain.exponentialRampToValueAtTime(.001,at+length);
    o.connect(amp); amp.connect(audio.destination); o.start(at); o.stop(at+length);
  }
  $("sound").onclick = async () => {
    const on = $("sound").getAttribute("aria-pressed") !== "true";
    try {
      audio ??= new AudioContext();
      if (on) await audio.resume(); else await audio.suspend();
      $("sound").setAttribute("aria-pressed", String(on));
      $("sound").textContent = on ? "Sound on" : "Sound off";
      bell(554);
    } catch { $("sound").textContent = "No sound"; $("sound").disabled = true; }
  };

  const action = $("action"), description = own ? horse.name + " with " + choices.RIDERS[horse.rider] + " on its back" : scene.getAttribute("aria-label");
  let animation, mode = "home", heat, waiting, started, paused = null, tapped, kicked, lastFrame;
  function screen(which) {
    for (const name of ["home","active","result"]) $(name).hidden = name !== which;
    $("pet").hidden = which !== "home";
    $("order").hidden = which !== "result";
    $("hud").hidden = which === "home";
    document.body.classList.toggle("playing",which !== "home");
  }
  function home(returning = true) {
    cancelAnimationFrame(animation);
    mode = "home";
    screen(mode);
    $("by").textContent = credit;
    scene.setAttribute("aria-label",description);
    paint.portrait(ctx,id);
    say("Pat the horse or take a practice lap with seven others.");
    if (returning) focus($("start"));
  }

  const lines = {
    feed: ["Crunch. The ears came forward.","That one went down sideways.","Two bites. One was for the rider."],
    brush: ["You found a little sand from the beach.","That’s the spot. Other side next.","Ready for a photo."],
    pet: ["A warm nose in your palm.","You got a little nudge back.","The rider wants one too."]
  };
  function care(kind) {
    if (mode !== "home") return;
    const field = {feed:"feeds",brush:"brushes",pet:"pats"}[kind];
    log(s => s[field]++);
    const n = stats.values[field];
    const favorite = id===19 ? "The lunch tin has room for one more." : id===18 ? "Still hasn’t touched the water." :
      id===17 ? "One carrot closer to the weekend." : "";
    say(kind === "feed" && n%3 === 1 && favorite || lines[kind][(n-1)%3]);
    bell(kind==="pet" ? 660 : 392); bell(kind==="feed"?330:784,.18,.11);
    cancelAnimationFrame(animation);
    const start = performance.now();
    function tick(now) {
      const p = Math.min(1,(now-start)/1500);
      if (p >= 1) return paint.portrait(ctx,id);
      paint.portrait(ctx,id,kind,p,reduced.matches);
      animation = requestAnimationFrame(tick);
    }
    tick(start);
  }
  for (const name of ["feed","brush","pet"]) $(name).onclick = () => care(name);

  const training = () => mode === "train";
  function prompt(label, state = "") {
    text(action,label);
    if (action.dataset.state !== state) action.dataset.state = state;
    const disabled = String(state === "watch" || paused !== null);
    if (action.getAttribute("aria-disabled") !== disabled) action.setAttribute("aria-disabled",disabled);
  }
  function hud(phase, rank, distance) {
    text($("phase"),phase);
    text($("rank"),rank);
    $("distance").value = Math.min(R.DIST,Math.max(0,distance));
  }
  function begin(kind) {
    cancelAnimationFrame(animation);
    mode = kind; paused = null; lastFrame = -Infinity;
    started = performance.now();
    waiting = kind === "replay" ? 0 : 1350 + Math.random()*1150;
    tapped = null; kicked = false;
    if (kind === "race") heat = P.practice(id);
    screen("active");
    $("pause").textContent = "Pause";
    $("by").textContent = training() ? "starting practice" : "your horse · stall " + (heat.you+1);
    scene.setAttribute("aria-label", training() ? description + " at the gate" : horse.name + " in the highlighted lane, stall " + (heat.you+1));
    say(kind==="replay" ? "The same eight horses, slowed down at the line." : training() ?
      "Tap Go as soon as the light turns green." : "Tap green for a quick start, or just watch. Your lane is gold.");
    focus(action);
    const r = scene.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight || $("leave").getBoundingClientRect().bottom > innerHeight) {
      scene.scrollIntoView({ block:"start" });
    }
    tick(started);
  }
  function trainingOver(words) {
    mode = "home"; screen("home");
    $("by").textContent = credit;
    paint.portrait(ctx,id);
    scene.setAttribute("aria-label",description);
    say(words);
    focus($("train"));
  }
  function tick(now) {
    const elapsed = now-started, ms = elapsed-waiting;
    const run = mode === "race", replay = mode === "replay";
    if (paused !== null || !(run || replay || training())) return;
    const draw = now-lastFrame >= (reduced.matches ? 900 : 1000/40);
    if (draw) lastFrame = now;
    if (ms < 0) {
      prompt("Wait for green","wait");
      hud(training() ? "Start drill" : "At the gate",training() ? "Ready" : "Stall " + (heat.you+1),0);
      if (!elapsed) training() ? paint.portrait(ctx,id) : paint.field(ctx,heat,0,true);
    } else if (training()) {
      if (tapped === null && ms > 3000) return trainingOver("The gate opened. Try Train again when you’re ready.");
      if (tapped === null) {
        if (action.dataset.state !== "go") { bell(880,.26); say("Go. Tap now."); }
        prompt("Go","go"); hud("Tap now","Go",0);
      } else {
        const p = (ms-tapped)/1580;
        if (p >= 1) return trainingOver($("call").textContent);
        prompt("Off you go","watch");
        if (draw) paint.portrait(ctx,id,"gallop",p,reduced.matches);
        hud("Off the mark",Math.round(tapped)+" ms",p*R.DIST);
      }
    } else {
      const times = heat.times(), first = Math.min(...times), last = Math.max(...times);
      const t = replay ? first-2.25 + ms/1000*.78 : heat.clock(ms);
      if (t >= last+.32) return finish(replay);
      const at = heat.positions(t), rank = heat.order(t).indexOf(heat.you)+1;
      if (draw) paint.field(ctx,heat,t,reduced.matches);
      const phase = replay ? "Replay" : t < 17 ? "Off the mark" : t < 38 ? "Backstretch" : t < 52 ? "Final turn" : "Home stretch";
      hud(phase,place(rank)+" / 8",at[heat.you]);
      if (replay) prompt("Finish replay","watch");
      else if (tapped === null && ms <= P.gateWindow) {
        if (action.dataset.state !== "go") { bell(880,.26); say("Go. Tap for a quick start."); }
        prompt("Go","go");
      } else if (t < P.stretch) {
        if (tapped===null && action.dataset.state==="go") say("They’re off. Watch for green again on the turn.");
        prompt("Sprint on the turn","watch");
      } else if (!kicked && t < P.close) {
        if (action.dataset.state !== "sprint") { bell(740); say("Tap now for a sprint."); }
        prompt("Sprint","sprint");
      } else {
        if (!kicked && action.dataset.state === "sprint") say("Heading home. Watch the checkered line.");
        prompt(kicked ? "Sprinting home" : "Heading home","watch");
      }
    }
    animation = requestAnimationFrame(tick);
  }
  action.onclick = () => {
    if (paused !== null || action.getAttribute("aria-disabled")==="true") return;
    const ms = performance.now()-started-waiting;
    if (action.dataset.state==="wait") {
      if (training()) { cancelAnimationFrame(animation); trainingOver("A little early. Try Train again and wait for green."); }
      else say("Hold on. The gate’s still shut.");
    } else if (action.dataset.state==="go" && tapped===null && ms>=0) {
      if (!training() && ms > P.gateWindow) return;
      tapped = ms;
      bell(659); bell(988,.22,.085);
      const score = Math.max(1,Math.round(ms)), best = stats.values.best===null || score<stats.values.best;
      log(s => { s.best = Math.min(score,s.best ?? Infinity); });
      if (training()) {
        say(score+" ms. "+(best?"Your quickest start yet.":"Best so far is "+stats.values.best+" ms.")+" Tap Train to go again.");
      } else {
        heat.leave(ms);
        say(score+" ms off the mark. Tap green again on the turn.");
      }
    } else if (action.dataset.state==="sprint" && !kicked && heat.clock(ms)<P.close) {
      heat.sprint(heat.clock(ms)); kicked = true;
      bell(494); bell(659,.25,.12); say("One last push for the line.");
    }
  };
  function pause() {
    if (paused === null) {
      paused = performance.now(); cancelAnimationFrame(animation);
      $("pause").textContent = "Resume"; prompt("Paused","watch");
    } else {
      const now = performance.now(); started += now-paused; paused = null;
      $("pause").textContent = "Pause"; focus(action); tick(now);
    }
  }
  $("pause").onclick = pause;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !$("active").hidden && paused === null) pause();
  });
  function finish(replay) {
    mode = "result"; screen(mode);
    const order = heat.order(), rank = order.indexOf(heat.you)+1, times = heat.times();
    const winner = H[heat.runs[order[0]]].name;
    paint.field(ctx,heat,times[order[0]],true);
    hud("Photo finish",place(rank)+" / 8",R.DIST);
    $("by").textContent = place(rank) + " of 8 · practice";
    const margin = times[order[1]]-times[order[0]];
    const message = rank===1 ? horse.name+" wins by "+(margin<.01?"a nose":margin.toFixed(2)+" s")+"." :
      winner+" wins. "+horse.name+" finishes "+place(rank)+".";
    say(message);
    scene.setAttribute("aria-label",message);
    $("order").replaceChildren();
    for (const i of order) {
      const n = heat.runs[i], row = document.createElement("li");
      const name = document.createElement(i===heat.you?"b":"a"), time = document.createElement("span");
      if (i!==heat.you) name.href = "/track/horse/"+(n+1)+"/";
      else row.className = "mine";
      name.textContent = H[n].name; name.dir = "auto";
      time.textContent = times[i].toFixed(2)+" s";
      row.append(name,time); $("order").append(row);
    }
    if (!replay) {
      log(s => { s.races++; if (rank===1) s.wins++; });
      for (const [i,hz] of [523,659,784,rank===1?1047:659].entries()) bell(hz,.26,i*.11);
    }
    focus($("again"));
  }
  $("start").onclick = $("again").onclick = () => begin("race");
  $("train").onclick = () => begin("train");
  $("replay").onclick = () => begin("replay");
  $("back").onclick = $("leave").onclick = () => home();

  // The address is the horse, never a saved result or an invitation to auto-start.
  const address = "https://officenoun.xyz" + path;
  function response(message) { $("response").hidden = false; $("response").textContent = message; }
  $("copy").onclick = async () => {
    try { await navigator.clipboard.writeText(address); $("address").hidden = true; response("Horse link copied."); }
    catch { $("address").hidden = false; $("address").value = address; $("address").select(); response("Copy the selected link."); }
  };
  $("save").onclick = async () => {
    const card = document.createElement("canvas"); card.width = 1000; card.height = 1020;
    const c=card.getContext("2d"); paint.portrait(c,id);
    c.fillStyle="#b27719"; c.fillRect(0,800,1000,220);
    c.fillStyle="#ebaf42"; c.fillRect(9,809,982,202);
    c.fillStyle="#402213"; c.textAlign="center";
    for(const [line,size,y] of [[horse.name,82,895],[credit,40,950],[own?"officenoun.xyz/track/bring/":"officenoun.xyz"+path,29,992]]) {
      let px = size;
      do { c.font="700 "+px+"px Jost, sans-serif"; px--; } while (c.measureText(line).width>921 && px>18);
      c.fillText(line,500,y,924);
    }
    const blob = await new Promise(ok=>card.toBlob(ok,"image/png"));
    if (!blob) return response("Couldn’t save the picture. Try copying the link.");
    const file = new File([blob],(horse.name.replace(/[^\p{L}\p{N}]+/gu,"-") || "horse")+".png",{type:"image/png"});
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({files:[file]})) {
      try { await navigator.share({files:[file]}); return; }
      catch (err) { if (err.name==="AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  // Let a finger browse from the picture without turning a vertical scroll into a pat.
  const stage = scene.parentElement;
  let touch;
  stage.addEventListener("touchstart", e => {
    touch = e.touches.length===1 && (mode==="home" || mode==="result") ? e.touches[0] : null;
  },{passive:true});
  stage.addEventListener("touchend", e => {
    const start = touch;
    touch = null;
    if (!start || e.touches.length || (mode!=="home" && mode!=="result")) return;
    const end = e.changedTouches[0], dx = end.clientX-start.clientX, dy = end.clientY-start.clientY;
    if (Math.abs(dx)>65 && Math.abs(dx)>2*Math.abs(dy)) {
      if (e.cancelable) e.preventDefault();
      $(dx<0?"next":"prev").click();
    }
  },{passive:false});
  document.addEventListener("keydown",e => {
    if (e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey || e.shiftKey || e.repeat || e.target.tagName==="INPUT") return;
    if (e.key==="Escape" && mode!=="home") home();
    if (mode!=="home" && mode!=="result") return;
    if (e.key==="ArrowLeft" || e.key==="ArrowRight") { e.preventDefault(); $(e.key==="ArrowLeft"?"prev":"next").click(); }
  });
  T.ready.then(() => {
    home(false);
    $("loading").hidden = true; $("play").hidden = scene.hidden = false;
    if ($("still")) $("still").hidden = true;
    if (auto) begin("race");
  }).catch(() => { $("loading").textContent = "The track couldn’t load. Reload to try again."; });
})();
