import { node, action } from "./desk.js";
import { mix } from "./editions.js";
import { letterArc, pondTip, ponds, trayPosition, landFile, squares } from "./boards.js";
import { box, keyButton, plate, repaint, units } from "./museum-ui.js";

// One clock per playable surface. It runs only after an explicit start.
// Clamp long frames so switching apps or a slow device never skips a turn.
function gameClock({on,signal}, tick, pause) {
  let frame, earlier, live = false;
  function step(now) {
    if (!live || signal.aborted) return;
    const dt = Math.min(Math.max(0,now-earlier),80);
    earlier = now;
    tick(dt);
    if (live && !signal.aborted) frame = requestAnimationFrame(step);
  }
  function stop() {
    live = false;
    cancelAnimationFrame(frame);
  }
  function idle() {
    if (!live) return;
    stop();
    pause();
  }
  on(document,"visibilitychange",() => { if (document.hidden) idle(); });
  on(window,"blur",idle);
  signal.addEventListener("abort",stop,{once:true});
  function start() {
    if (live || signal.aborted || document.hidden) return;
    live = true;
    earlier = performance.now();
    frame = requestAnimationFrame(step);
  }
  return {start,stop,idle};
}

const lessMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function slider(label,low,high,value,refresh) {
  const row = node("label","","throw-setting");
  const field = node("input");
  field.type = "range";
  field.min = low;
  field.max = high;
  field.value = value;
  field.setAttribute("aria-label",label);
  const output = node("span",String(value));
  field.oninput = () => { output.textContent = field.value; refresh(); };
  row.append(node("strong",label),field,output);
  return { row,field };
}

function pondPost(scene) {
  const {art,rng,body,bar,say,score,ping,finish} = scene;
  const lakes = ponds(rng);
  const mail = box("air-letter"), pad = box("lily-pad"), wind = node("span","","wind");
  const guide = box("throw-dots");
  const lake = box("pond",plate(art("pond"),""),guide,pad,mail,wind);
  const angle = slider("Angle °",20,65,45,preview), power = slider("Power",40,100,65,preview);
  let i = 0, tries = 0, t = 0, hints = 0, flying = false, paused = false;
  const clock = gameClock(scene,dt => {
    t = Math.min(1,t+dt/900);
    position(mail,t);
    if (t === 1) land();
  },() => {
    paused = true;
    send.textContent = "Resume";
    send.disabled = false;
    say("Letter paused.");
  });
  const send = action("Send letter",() => {
    if (paused) {
      paused = false;
      send.textContent = "In flight";
      send.disabled = true;
      clock.start();
      return;
    }
    if (flying) return;
    flying = true;
    t = 0;
    tries++;
    say("In flight…");
    lock(true);
    if (lessMotion()) { position(mail,1); land(); }
    else clock.start();
  },"solid");
  const hint = action("Spotter",() => {
    hints++;
    say("Try 45° with power " + pondTip(lakes[i]) + ".");
  },"text");

  function lock(active) {
    send.disabled = angle.field.disabled = power.field.disabled = hint.disabled = active;
    send.textContent = active ? "In flight" : "Send letter";
  }
  function position(piece,fraction) {
    const {x,height} = letterArc(+angle.field.value,+power.field.value,lakes[i].wind,fraction);
    piece.style.left = x + "%";
    piece.style.bottom = 17+height*1.7 + "%";
    return x;
  }
  function preview() {
    position(mail,0);
    guide.replaceChildren();
    for (const progress of [.1,.2,.3,.4,.5]) {
      const mark = node("i");
      position(mark,progress);
      guide.append(mark);
    }
  }
  function prepare() {
    const spot = lakes[i];
    pad.style.width = spot.radius*2 + "%";
    pad.style.left = spot.x + "%";
    wind.textContent = spot.wind ? "Wind " + (spot.wind < 0 ? "← " : "→ ") + Math.abs(spot.wind) : "Still air";
    lake.setAttribute("aria-label","Lily pad at " + spot.x + " percent. " + wind.textContent);
    score(i + " / 3 delivered · " + units(tries,"throw"));
    preview();
  }
  function land() {
    clock.stop();
    flying = false;
    lock(false);
    const delta = position(mail,1)-lakes[i].x;
    if (Math.abs(delta) <= lakes[i].radius) {
      if (++i === 3) {
        score("3 / 3 delivered");
        return finish("Across the pond",tries + " throws · " + units(hints,"tip") + ". Three letters delivered to Monet’s garden.");
      }
      ping();
      prepare();
      say("Delivered. A smaller lily pad is waiting.");
    } else {
      score(i + " / 3 delivered · " + units(tries,"throw"));
      say((delta < 0 ? "Short by " : "Over by ") + Math.round(Math.abs(delta)) + ". Try " + (delta < 0 ? "more" : "less") + " power.");
    }
    send.focus({preventScroll:true});
  }
  body.append(lake,angle.row,power.row);
  bar.append(send,hint);
  say("The dots show the first half of the flight.");
  prepare();
}

function catNap(scene) {
  const {art,rng,body,bar,keys,say,score,ping,finish} = scene;
  const scenes = [];
  for (let round = 0; round < 12; round++) {
    const target = mix(squares(3).filter(i => i !== scenes.at(-1)?.target),rng)[0];
    const cats = mix(["socks","bronze","cats","pup","socks","bronze","cats","pup"],rng);
    cats.splice(target,0,"tiger");
    scenes.push({target,cats});
  }
  const grid = box("cat-grid");
  const meter = node("progress");
  meter.max = 1;
  meter.value = 1;
  meter.setAttribute("aria-label","Time left for this tiger");
  let turn = 0, hits = 0, time = 0, playing = false, calm = lessMotion(), running = false;
  const clock = gameClock(scene,dt => {
    time += dt;
    const left = 1 - time / (1700 - Math.floor(turn/4)*310);
    meter.value = Math.max(0,left);
    if (left <= 0) pick(-1);
  },() => {
    running = false;
    start.textContent = "Resume";
    say("Paused. The tiger is taking a nap.");
    grid.inert = true;
  });
  const start = action("Start",() => {
    if (running) return clock.idle();
    playing = running = true;
    start.textContent = "Pause";
    start.hidden = calm;
    change.hidden = true;
    grid.inert = false;
    if (!calm) clock.start();
    grid.querySelector("button")?.focus({preventScroll:true});
    say("Tap the striped pillow, or press its number.");
  },"solid");
  const change = action("",() => {
    calm = !calm;
    mode();
  },"outline");
  function mode() {
    change.textContent = calm ? "Use timer" : "No clock";
    meter.hidden = calm;
    say(calm ? "No clock. Take all the time you need on each wall." : "Twelve walls, one tap apiece. It gets faster every four.");
  }
  function pick(i) {
    if (!running) return;
    const right = i === scenes[turn].target;
    if (right) { hits++; ping(); }
    time = 0;
    if (++turn === scenes.length) {
      running = false;
      clock.stop();
      meter.hidden = true;
      score(hits + " / 12 tigers");
      return finish(hits === 12 ? "Wide awake" : "Time for a nap",
        units(hits,"tiger") + " spotted on 12 walls · " + (calm ? "no clock." : "timed round."));
    }
    say(right ? "Found it. Next wall." : i < 0 ? "It slipped away. Next wall." : "Another cat. Next wall.");
    draw();
  }
  function draw() {
    meter.value = 1;
    score("Wall " + (turn+1) + " / 12 · " + hits + " found");
    repaint(grid,scenes[turn].cats.map((id,i) => keyButton((i+1) + ". " + art(id).title,
      () => pick(i),"cat-tile",plate(art(id),""),node("span",String(i+1)))));
  }
  keys((key,event) => {
    if (running && /^[1-9]$/.test(key)) {
      if (!event.repeat) pick(Number(key)-1);
      return true;
    }
    if (playing && !calm && key.toLowerCase() === "p" && !event.repeat) { start.click(); return true; }
  });
  grid.inert = true;
  body.append(grid,meter);
  bar.append(start,change);
  draw();
  mode();
}

function inTray(scene) {
  const {art,ids,rng,body,bar,keys,say,score,ping,finish} = scene;
  const images = mix(ids,rng);
  const offsets = Array.from({length:10},() => rng()*2);
  const stack = [{left:24,width:52}];
  const shelf = box("stack-tray");
  const moving = box("incoming");
  const desk = box("pile",plate(art("neon"),""),shelf,moving);
  let elapsed = 0, left = 0, misses = 0, perfect = 0, manual = lessMotion(), active = false, begun = false;
  const clock = gameClock(scene,dt => {
    elapsed += dt;
    position();
  },() => {
    active = false;
    drop.disabled = true;
    pause.textContent = "Resume";
    say("Paused. Your pile is safe.");
  });
  const aim = slider("Slide",0,100,0,position);
  const drop = action("Stack file",place,"solid");
  const pause = action("Pause",() => {
    if (active) return clock.idle();
    active = true;
    drop.disabled = false;
    pause.textContent = "Pause";
    drop.focus({preventScroll:true});
    clock.start();
  },"outline");
  const change = action("",() => {
    manual = !manual;
    mode();
    position();
  },"outline");
  const start = action("Start",() => {
    active = begun = true;
    start.hidden = change.hidden = true;
    drop.hidden = false;
    pause.hidden = manual;
    aim.row.hidden = !manual;
    if (!manual) clock.start();
    (manual ? aim.field : drop).focus({preventScroll:true});
    say(manual ? "Use the slider to center the next file." : "Tap Stack file or press Space. P pauses.");
  },"solid");
  function mode() {
    change.textContent = manual ? "Use motion" : "Use slider";
    say(manual ? "Slider mode. Line up each file by hand. Three misses end the shift." :
      "Wait for the file to line up. Three misses end the shift.");
  }
  function position() {
    const width = stack.at(-1).width;
    left = manual ? aim.field.value*(100-width)/100 :
      trayPosition(elapsed,Math.max(850,1750-92*stack.length),width,offsets[stack.length-1]);
    moving.style.left = left + "%";
    moving.style.width = width + "%";
    moving.style.bottom = 4 + stack.length*8.3 + "%";
  }
  function render() {
    score((stack.length-1) + " / 10 filed · " + misses + " / 3 misses");
    shelf.replaceChildren(...stack.map(({left,width},i) => {
      const layer = box("stack-file",plate(art(images[i]),""));
      layer.style.left = left + "%";
      layer.style.width = width + "%";
      layer.style.bottom = (4+i*8.3) + "%";
      return layer;
    }));
    if (stack.length > 10 || misses >= 3) {
      active = false;
      moving.hidden = aim.row.hidden = true;
      return finish(stack.length > 10 ? "Everything filed" : "End of shift",
        (stack.length-1) + " files landed · " + perfect + " perfectly aligned · " + (manual ? "slider." : "timed round."));
    }
    const offset = offsets[stack.length-1];
    aim.field.value = Math.round((1-Math.abs(1-offset))*100);
    aim.row.lastChild.textContent = aim.field.value;
    moving.replaceChildren(plate(art(images[stack.length]),""));
    position();
  }
  function place() {
    if (!active) return;
    const last = stack.at(-1), landed = landFile(last,left);
    if (landed) {
      stack.push(landed);
      if (landed.width === last.width) perfect++;
      ping(images[stack.length-1]);
      say(landed.width === last.width ? "Perfect fit." : "Trimmed to " + Math.round(landed.width) + "% of the desk.");
      elapsed = 0;
    } else {
      misses++;
      say("Missed the stack. Try the same file again.");
    }
    render();
    if (manual && active) aim.field.focus({preventScroll:true});
  }
  keys((key,event) => {
    if (active && key === " " && document.activeElement === drop) {
      if (!event.repeat) place();
      return true;
    }
    if (begun && !manual && key.toLowerCase() === "p" && !event.repeat) { pause.click(); return true; }
  });
  drop.hidden = pause.hidden = aim.row.hidden = true;
  body.append(desk,aim.row);
  bar.append(start,drop,pause,change);
  mode();
  render();
}

export const actionTables = {"pond-post":pondPost,"cat-nap":catNap,"in-tray":inTray};
