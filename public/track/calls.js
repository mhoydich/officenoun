// what gets said, and when. every line's about something that's really happening, and nothing's said twice in one race.
// {a} is in front, {b} {c} {d} are next, {z} is last, {m} has moved up, {o} was in front a minute ago. cc0.
(() => {
  const R = window.RACE, H = window.HORSES, AT = R.AT;
  const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"], PLACE = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];
  const far = (g) => (g < .08 ? "a nose" : g < .2 ? "a head" : g < .4 ? "a neck" : g < .75 ? "half a length" : g < 1.25 ? "a length" : g < 1.75 ? "a length and a half" : g < 8.5 ? NUM[Math.round(g)] + " lengths" : "a long way");
  const lap = (s) => Math.floor(s / 60) + ":" + (s % 60).toFixed(1).padStart(4, "0");
  const inTown = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" });
  const clock = (ms) => inTown.format(ms).replace(/\s/g, " ").toLowerCase(), hour = (ms) => { const [h, , pm] = clock(ms).split(/[: ]/); return (h % 12) + (pm === "pm" ? 12 : 0); };
  const part = (h) => (h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night");

  // three ways in, one out in front, one at the back, one on the move, and two for when it's all over
  const OWN = [
    { in: ["for el segundo team racing.", "goes a little green in the rain.", "first name on the stable wall."], lead: "true copper leads, and it’s picked up a little shine.", back: "true copper’s at the back, keeping an eye on things.", up: "true copper’s moving up. you can see it from here.", first: ["true copper. that one’s for el segundo.", "true copper was first. somebody’ll have to polish it."] },
    { in: ["the first one didn’t take.", "hasn’t blinked since tuesday.", "please don’t make any sudden noises."], lead: "second coffee’s in front and very awake.", back: "second coffee’s last. it’s wearing off.", up: "second coffee’s moved up. it’s started talking faster.", first: ["second coffee, and it won’t sleep till sunday.", "second coffee. you could feel it kicking in."] },
    { in: ["nobody asked, everybody’s coming.", "it says thanks.", "you’re on the list. you’re all on the list."], lead: "reply all leads, and it’s brought everybody with it.", back: "reply all’s last, so it can see who’s on the list.", up: "reply all has passed {k} of them, and thanked them all.", first: ["reply all. you’ll be hearing about it.", "reply all was first, and everybody’s phone went off."] },
    { in: ["wore the shirt.", "leaves at three if it can.", "no tie. four shoes."], lead: "casual friday’s in front. nobody told it there was a dress code.", back: "casual friday’s at the back. it did say casual.", up: "casual friday’s moving up. it undid a button.", first: ["casual friday, first, in soft shoes.", "casual friday. it’s already gone home."] },
    { in: ["limited access to email.", "for anything urgent, ask paper jam.", "it sent a postcard."], lead: "out of office leads, and it isn’t even here.", back: "out of office is last. it’ll get back to you on monday.", up: "out of office is moving up. somebody must’ve called its cell.", first: ["out of office. it’ll find out on monday.", "out of office was first, and it isn’t even here."] },
    { in: ["it worked fine yesterday.", "somebody’s opened tray two.", "please don’t pull it."], lead: "paper jam’s in front and running fine. don’t touch anything.", back: "paper jam’s last. somebody’s looking for the little door.", up: "paper jam’s come unstuck.", first: ["paper jam, all the way through, first go.", "paper jam came out in one piece."] },
    { in: ["kind regards.", "see below.", "it’s fine. it’s all fine."], lead: "per my last email leads. it did mention it would.", back: "per my last email’s last, and it isn’t saying it’s upset.", up: "per my last email’s moving up, as previously stated.", first: ["per my last email. as it said.", "per my last email was first. please see attached."] },
    { in: ["somebody had to let it in.", "have you checked your other coat.", "it’s wearing a visitor sticker."], lead: "lost badge has turned up in front. it’s always the last place you look.", back: "lost badge is last. nobody can find it.", up: "here’s lost badge. it was in the other pocket.", first: ["lost badge. found it.", "lost badge turned up, first."] },
    { in: ["please use the nearest exit.", "this is only a test.", "don’t stop for your things."], lead: "fire drill leads, in an orderly fashion.", back: "fire drill’s at the back. it’s counting heads.", up: "fire drill’s found the quickest way out.", first: ["fire drill. everybody out, and it was out first.", "fire drill was first to the parking lot."] },
    { in: ["no, the other one.", "nobody put it on the calendar.", "there’s always one."], lead: "the other monday’s in front. yes, that one.", back: "the other monday’s last. it feels like a wednesday.", up: "here comes the other monday. nobody’s ready.", first: ["the other monday. put it on the calendar.", "it was the other monday after all."] },
    { in: ["it’s the second one down.", "somebody’s had the good ones.", "it’s for everybody. that’s the rule."], lead: "snack drawer leads, and it rustles.", back: "snack drawer’s last. it stopped for something.", up: "snack drawer’s moving up. somebody opened it.", first: ["snack drawer, first, and it’s brought enough for everybody.", "snack drawer. there’s one left, if you’re quick."] },
    { in: ["it isn’t going to be quick.", "have you got a second.", "it’s got two parts."], lead: "quick question’s in front, and it’s still talking.", back: "quick question’s last. it’s got a follow-up.", up: "here’s quick question. it’ll only take a second.", first: ["quick question. answered.", "quick question was quick. somebody write that down."] }
  ];

  const SAY = {
    open: ["race {n}. here’s who’s in it.", "race {n}. eight in, four sitting it out.", "race {n}. nobody knows how this one goes, and that includes us.", "race {n}’s next. find a seat.", "here’s the card for race {n}. it’s the only card we’ve got.", ["race {n}. same track, same fence, new race.", (f) => f.n > 1]],
    one: ["race 1. somebody had to go first."],
    rest: ["{r1}, {r2}, {r3} and {r4} have this one off.", "{r1}, {r2}, {r3} and {r4} are in the field, eating.", "{r1}, {r2}, {r3} and {r4} are resting. so would you."],
    out: ["out they come. everybody’s walking. it won’t last.", "here they are, past the stand, two by two.", "out they come. there’s no hurry yet. the hurry’s in a minute."],
    rain: ["it’s raining in el segundo, so it’s raining here.", "nobody brought an umbrella. {p} says it’s only water.", "{p}’s mane has gone flat.", "the stand’s got a roof. the stand’s very pleased about it.", "{p} and {q} are sharing a puddle."],
    parade: ["{p}’s looking at the crowd. the crowd’s looking back.", "{p}’s walking like it’s got a meeting.", "somebody in the stand’s waving at {p}.", "{p} and {q} are pretending they haven’t met.", "the riders all stand up. nobody’s told them you can sit.", ["it’s a nice {tod} for it. somebody’s cut the grass.", (f) => !f.rain], "{p} would like it known that it’s ready.", "{p}’s had a carrot. {q} saw.", "{p}’s read the sign twice.", "you can hear somebody’s bag of chips.", "{p}’s brushed its tail.", ["the stand’s full. they were here for the last one too.", (f) => f.n > 1], "{p}’s the one with the {s} on it.", "once past the stand, then around the back to the gate.", "{p}’s trying not to look at the finish post.", "nobody’s running yet. that’s the rule for this part."],
    gate: ["here’s the gate. it comes on wheels.", "here’s the gate. in they go, one at a time.", "that’s the gate. it’s a small room with a door at each end."],
    load: ["{x} went in backward. we turned it around.", "{x}’s in. {y}’s thinking about it.", "{x}’s asked if there’s a window seat.", "{y} let {x} go first. it’s very polite back there."],
    shut: ["that’s everybody in. nobody knows who’s first yet, and that includes us.", "it’s gone quiet. that’s everybody breathing in.", "doors shut. {x}’s got an itch."],
    number: ["here comes the number.", "the number’s on its way.", "wait for the number."],
    off: ["they’re off. most of them on purpose.", "they’re off, all eight, the right way around.", "the doors open, and there they go.", "they’re off, and it’s loud.", "and they’ve gone."],
    early: ["{a}’s out first. it doesn’t mean anything yet.", "{a} got the best of the doors.", "{z}’s last away. it was reading the sign.", "{a}, then {b}, then a lot of legs.", "that’s {a} in front, and it’s as surprised as you are.", "{z}’s taking its time. there’s a whole lap."],
    bend: ["into the bend, and {a} leads by {gap}.", "it’s a right-hand bend. {a}’s first to find that out.", "around they go, with {a} in front and {b} next.", "everybody’s leaning. {a} leads by {gap}."],
    any: ["{a} leads by {gap}. {b}’s second.", ["{a}, {b}, {c}. then some grass, then the rest.", (f) => f.hole > 1], ["{a} and {b}, and there’s nothing in it.", (f) => f.g < .3], ["{a}’s got {gap} on {b} and isn’t looking back.", (f) => f.g > 1.3], ["you could put one blanket over the lot of them.", (f) => f.wide < 3], ["you could put a blanket over the first four.", (f) => f.four < 1.3], ["they’re strung out like holiday lights.", (f) => f.wide > 6], "{z}’s last, and having a lovely time.", "{z}’s at the back, with the whole view to itself.", "somebody’s got to be eighth. it’s {z} for now.", ["{b}’s right behind {a}. it isn’t following, it’s going the same way.", (f) => f.g < 1.2], ["{a}’s in front. {b}’s close enough to read its email.", (f) => f.g < .8], "{c}’s third and hasn’t said a word.", ["nobody’s told {a} how far it is.", (f) => f.t < 34], ["{a} by {gap}. it’s early to be pleased about it.", (f) => f.t < 34], "{b}’s having a look at {a}. {a}’s having a look at the fence.", "{d}’s fourth, which is where it said it’d be.", "{a}’s in front, and trying to act normal."],
    move: [["{m}’s up on the outside.", (f) => f.lane > 5], ["{m}’s coming up along the rail.", (f) => f.lane < 3], ["{m}’s found a gap in the middle.", (f) => f.lane > 2 && f.lane < 6], "{m}’s gone from {from} to {to}.", "here comes {m}. it didn’t say anything, it’s here now.", ["{m} has passed {k} of them and hasn’t mentioned it.", (f) => f.passed > 1], "{m}’s picked now."],
    lead: ["new leader. it’s {a}.", "{a} goes past {o} and into the lead.", "{a}’s in front now. {o} says it’s fine.", "that’s {a} taking over. no speech.", "{o} had a turn. it’s {a}’s turn."],
    far: ["down the far side. from here they’re dots.", "that’s the whole track. it’s one lap, and that’s the back of it.", "eight dots. {a}’s the one in front.", "it’s quieter over there. you can’t hear them, but you can see them think.", "the far side. there’s not much over there. some grass, and {a}."],
    half: ["halfway, and it’s {a} by {gap}.", "that’s halfway. {a} leads, and {z}’s admiring it.", "halfway around. {a}, then {b}, then opinions.", "halfway. if it stopped here it’d be {a}. it doesn’t stop here."],
    turn: ["last bend. {a} leads by {gap}.", "around the last bend. the stand’s putting its phone away.", "the last bend. {a}’s in front, and {b}’s interested.", "last bend. it isn’t too late for {z}. it’s getting late."],
    home: ["into the straight, and it’s {a} by {gap}.", "here’s the straight. you can see the post, and so can {a}.", "the straight. somebody in the stand’s dropped a coffee.", "they’ve turned for home. {a}, then {b}, then {c}."],
    late: ["{a}’s legs have started to notice.", "{a} by {gap}, and the post’s getting bigger.", ["it’s {a}. it’s {b}. it’s one of those.", (f) => f.g < .5], ["{a}’s got {gap} and not much else.", (f) => f.g > .8], "{b}’s still coming.", ["{a} and {b}, side by side. they’ve stopped talking.", (f) => f.g < .35], ["{a}’s nearly there. don’t tell it.", (f) => f.g > 1], "everybody’s tired now. {a}’s tired in front.", ["{m}’s coming late, like it’s seen the time.", (f) => f.m !== undefined], "the stand’s on its feet. it was already, but still."],
    close: ["don’t ask me. there’s a photo.", "that’s too close to say. there’s a photo.", "they got there together, more or less. the photo’ll know."],
    line: ["it’s {a}, by {gap}.", "{a} gets there first, by {gap}.", "and that’s {a}, {gap} ahead of {b}.", "the post didn’t move. {a} got to it first.", "{a}, by {gap}. the rest are on their way.", "{a} it is. by {gap}, if anybody’s measuring."],
    photo: ["here’s the photo. it’s {a}, by {gap}.", "the camera says {a}. it was standing still at the time.", "it’s {a}, by {gap}. you can measure it if you like."],
    strip: ["that’s the line. further right’s sooner.", "everybody’s in it. it’s a nice one of {z}.", "it goes by noses. it doesn’t matter what the rest of you’s doing.", "{b}’s asked to see it again.", "eight horses, and nobody blinked."],
    board: ["{b} was second and {c} was third. they’ve all shaken hooves.", "{z} was last, and gets the same carrot.", "{a} did the lap in {time}.", "there’s no prize. there’s a carrot, and everybody gets one.", "that was number {round}. you can go and look it up.", ["{b} only missed it by {gap}. it’ll mention that.", (f) => f.g < 1.3], "they’re walking it off.", "{c}’s pleased with third. you can tell by the ears.", "another number and it’d be another horse. that’s all it was.", "somebody’s raking the dirt by the gate.", "{z} says it was looking at the view.", "nobody’s first for long around here. it’s about five minutes."],
    five: [["that’s the last five, for anybody who’s been in a meeting.", (f) => f.n > 4], ["that’s all of them so far. it’s early.", (f) => f.n > 1 && f.n < 5], "there’s another one in a minute. there’s always another one.", "{a} goes on the list.", "the horses are having some water. so could you.", "if you miss one, it’s all right. they don’t run out.", "the grass gets a minute to itself.", "it’s open all night. somebody’s got to be.", "nobody’s locking up. there isn’t a lock.", "stretch your legs. they have.", "the stand’s gone to find the good snacks.", "this is the quiet part. it’s nice, isn’t it.", "somebody’s left a hat in the stand.", "the fence could do with some paint. it’s on the list.", "the next eight are putting their shoes on."],
    noNumber: [["we haven’t got the number yet. they’ve gone anyway.", (f) => f.t < 12], ["still no number. they’re running for the exercise.", (f) => f.t > 8], "everybody’s about level. that’s what no number looks like.", "around they go. it’s nice to be out.", "somebody’s gone to ask about the number.", "nobody’s leading. they’ve talked about it.", "it’s a lap. it’s good for them.", "{x} says hello.", "they know the way. they’ve done it before.", "no number yet. the grass doesn’t mind.", "{x}’s humming.", "they could stop if they wanted. nobody’s said.", "{x} and {y} are having a chat.", "it’s a nice {tod} for a run.", "the stand’s clapping anyway.", ["that’s the last part. they’re doing it together.", (f) => f.t > 56]],
    together: ["everybody’s home at once. nobody’s counting."],
    nobody: ["we couldn’t get the number, so nobody won that one."],
    shrug: ["everybody gets a carrot.", "there’s another one in a minute, and it’ll have its own number.", "nobody’s upset about it.", "we don’t make them up. if there isn’t one, there isn’t one.", "they’re having a walk around.", "it still counts as a run."],
    before: ["the horses are here. they’re early.", "somebody’s still painting the fence.", "the first card goes up at {first} in el segundo.", "the grass is in. it took a while.", "true copper’s had a look around. it’s seen the post.", "nobody’s first yet. nobody’s last, either."]
  };

  for (const h of H.slice(12)) OWN.push(h.say);      // the ones people brought

  const HORSE = "abcdzmopqxy", fill = (text, f) => { const who = []; text = text.replace(/\{(\w+)\}/g, (_, k) => { const v = f[k]; if (HORSE.includes(k) || /^r\d$/.test(k)) { if (HORSE.includes(k)) who.push(v); return H[v].name; } return v; }); return { text, who }; };

  // what's true, t seconds after the off
  function facts(n, x, runs, t) {
    const s = runs.map((_, i) => x.pos(i, t)), by = (q) => runs.map((_, i) => i).sort((i, j) => q[j] - q[i] || i - j), o = by(s), was = by(runs.map((_, i) => x.pos(i, Math.max(2.5, t - 6)))), h = (i) => runs[o[i]];
    let m, up = 1; if (t > 9) o.forEach((i, k) => { const d = was.indexOf(i) - k; if (k < 5 && k > 0 && d > up) { up = d; m = i; } });
    const f = { n, t, a: h(0), b: h(1), c: h(2), d: h(3), z: h(7), g: s[o[0]] - s[o[1]], hole: s[o[2]] - s[o[3]], four: s[o[0]] - s[o[3]], wide: s[o[0]] - s[o[7]] }; f.gap = far(f.g);
    if (m !== undefined) Object.assign(f, { m: runs[m], lane: m + 1, passed: up, k: NUM[up], from: PLACE[was.indexOf(m)], to: PLACE[o.indexOf(m)] }); return f;
  }

  const kept = new Map();
  function script(n, hex) {
    const key = n + "|" + hex; if (kept.has(key)) return kept.get(key); if (kept.size > 12) kept.delete(kept.keys().next().value);
    const { runs, rests } = R.field(n), out = [], used = new Set(), begin = R.start(n); let r = R.sfc32(n, 60, 1, 5);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const say = (t, pool, f = {}, kind = pool) => { const ok = SAY[pool].map((e) => (typeof e === "string" ? [e] : e)).filter(([e, when]) => !used.has(e) && (!when || when(f))); if (!ok.length) return false; const [e] = pick(ok); used.add(e); out.push({ t, kind, ...fill(e, f) }); return true; };
    const own = (t, text, f, kind) => { if (used.has(text)) return false; used.add(text); const id = H.findIndex((h) => text.includes(h.name)); out.push({ t, kind, text: fill(text, f).text, who: [id] }); return true; };

    // up to the off. all of this comes from the race's number on the clock, so it can't give anything away
    const rain = !!((window.DAY_RACES || {})[n] || {}).rain, base = { n, tod: part(hour(begin)), rain }; say(.6, n === 1 ? "one" : "open", base);
    runs.forEach((h, i) => { const text = `stall ${NUM[i + 1]}, ${H[h].name}. ${OWN[h].in[(n + i) % 3]}`; used.add(text); out.push({ t: 5.6 + i * 6.9, kind: "card", text, who: [h], stall: i }); });
    say(61.6, "rest", { r1: rests[0], r2: rests[1], r3: rests[2], r4: rests[3] });
    say(AT.parade + .8, "out");
    for (let k = 0; k < 7; k++) { const t = AT.parade + 4.6 + k * 3.7, pair = Math.max(0, Math.min(3, Math.round((540 + 52 * (t + 1.5 - AT.parade) - 640) / 390))), i = pair * 2 + (r() < .5 ? 1 : 0); say(t, rain && k % 2 ? "rain" : "parade", { ...base, p: runs[i], q: runs[i ^ 1], s: NUM[i + 1] }); }
    say(AT.gate + .4, "gate"); const x = Math.floor(r() * 7); say(AT.gate + 4.6, "load", { x: runs[x], y: runs[x + 1] }); say(AT.gate + 8.8, "shut", { x: pick(runs) }); say(AT.number, "number"); say(AT.off, "off");

    const known = R.isNumber(hex), race = known ? R.run(n, hex) : R.loose(n), then = R.after(race), T = (t) => AT.off + t;
    r = known ? R.sfc32(parseInt(hex.slice(0, 8), 16) | 0, parseInt(hex.slice(8, 16), 16) | 0, n, 61) : R.sfc32(n, 61, 61, 61);
    if (!known) {
      for (let k = 0; k < 15; k++) { const i = Math.floor(r() * 7); say(T(4.2 + k * 4.3), "noNumber", { ...base, t: 4.2 + k * 4.3, x: runs[i], y: runs[i + 1] }); }
      say(then.home, "together"); say(then.photo, "nobody"); for (let k = 0; k < 6; k++) say(then.photo + 14 + k * 9, "shrug", base);
      kept.set(key, out); return out;
    }
    // a line's up for about four seconds, so it's judged from most of a second in
    const F = (t) => facts(n, race, runs, t + .8), front = (s) => { let t = 0; while (t < 100 && Math.max(...runs.map((_, i) => race.pos(i, t))) < s) t += .1; return t; };
    const fixed = [[3.7, "early"], [7.6, "bend"], [front(128), "far"], [front(R.DIST / 2), "half"], [front(262), "turn"], [front(327), "home"], [race.first, "line"]]; let leader = null, last = "";
    fixed.forEach(([t, pool], i) => {
      const f = F(t); if (pool === "line") { const g = (race.T[race.order[1]] - race.T[race.order[0]]) * 5.6, w = { ...f, a: runs[race.order[0]], b: runs[race.order[1]], g, gap: far(g) }; say(T(t), g < .14 ? "close" : "line", w, "line"); return; }
      say(T(t), pool, f); leader = f.a; last = pool; const till = fixed[i + 1][0], room = Math.max(0, Math.floor((till - t) / 3.7) - 1);
      for (let k = 1; k <= room; k++) {
        const at = t + (till - t) * k / (room + 1), g = F(at), changed = g.a !== leader; g.o = leader; let said = false;
        if (changed) said = say(T(at), "lead", g); if (!said && t > 45 && pool === "home") said = say(T(at), "late", g);
        if (!said && g.m !== undefined && last !== "move") { said = r() < .5 ? own(T(at), OWN[g.m].up, g, "move") : say(T(at), "move", g); if (said) last = "move"; } else if (!said) last = "any";
        if (!said && r() < .4) said = own(T(at), OWN[g.a].lead, g, "any"); if (!said && r() < .3) said = own(T(at), OWN[g.z].back, g, "any"); if (!said) say(T(at), "any", g); leader = g.a;
      }
    });
    const o = race.order.map((i) => runs[i]), g = (race.T[race.order[1]] - race.T[race.order[0]]) * 5.6, w = { ...base, a: o[0], b: o[1], c: o[2], z: o[7], g, gap: far(g), time: lap(race.first), round: R.round(n).toLocaleString("en-US") };
    say(then.photo + .3, "photo", w); say(then.photo + 5.2, "strip", w); own(then.board, OWN[o[0]].first[Math.floor(r() * 2)], w, "board"); for (let k = 1; k < 6; k++) say(then.board + k * 6, "board", w);
    for (let k = 0; then.five + .4 + k * 6.6 < 296; k++) say(then.five + .4 + k * 6.6, "five", w);
    kept.set(key, out); return out;
  }
  // the line that's up at t seconds into race n's five minutes
  function call(n, hex, t) {
    if (t < 0) { const a = SAY.before, k = Math.floor(-t / 8) % a.length; return { t: 0, kind: "before", who: [], text: fill(a[k], { first: clock(R.EPOCH) }).text }; }
    const a = script(n, hex); let k = 0; while (k + 1 < a.length && a[k + 1].t <= t) k++; return a[k];
  }
  window.CALLS = { SAY, OWN, NUM, PLACE, far, lap, clock, hour, script, call };
})();
