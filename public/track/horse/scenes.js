// The paddock and practice track use the same painted coats, strides and riders as the broadcast.
(() => {
  const T = window.TRACK, R = window.RACE, H = window.HORSES, { land } = T;
  const ink = "#0b1533", cream = "#ffeecb", gold = "#ffbe35", white = "#fff9e9";
  const box = (c, x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const disc = (c, x, y, w, h, color) => {
    c.fillStyle = color; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, Math.PI * 2); c.fill();
  };
  function pixel(c, x, y, unit, rows, colors) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (colors[row[i]]) box(c, x + unit*i, y + unit*j, unit, unit, colors[row[i]]);
    });
  }
  function note(c, x, y, z, color) {
    pixel(c, x, y, z, ["...##", "...#.#", "...#.#", "...#..", "...#..", ".###..", "####..", ".##..."], { "#": color });
  }
  function refinery(c, base) {
    const dark = "#0c2048", steel = "#203e76", light = "#6487b1";
    for (let i = 0; i < 19; i++) {
      const x = i * 54 - 8, y = base - 35 - i * 37 % 56;
      box(c, x, y, 51, base-y, steel);
      box(c, x, y, 51, 4, light);
      for (let j = 0; j < 4; j++) box(c, x + 6 + 11*j, y+10, 5, 5, j%3 ? gold : dark);
    }
    for (const [x, h, w] of [[-3,165,15],[48,258,22],[107,147,18],[164,92,16],[286,172,19],[595,115,12],[764,139,15],[851,231,16],[911,297,21],[973,117,14]]) {
      const y = base - h;
      box(c, x, y, w, h, dark);
      box(c, x+w-4, y, 4, h, steel);
      box(c, x+w/2-3, y-15, 6, 16, dark);
      box(c, x+w/2-3, y-17, 6, 6, "#ff704b");
      box(c, x+w+7, y+14, 2, h-14, light);
      for (let j = 14; j < h; j+=11) box(c, x+w, y+j, 8, 2, light);
      for (let j = 8; j < h; j+=51) {
        box(c, x-7, y+j, w+14, 6, dark);
        for (let k = -4; k < w+5; k+=10) box(c, x+k, y+j-5, 5, 5, cream);
      }
      box(c, x-20, base-49, w+40, 49, dark);
    }
    for (let i = 0; i < 24; i++) {
      const x = 44*i-6;
      box(c, x, base-66, 7, 66, dark);
      box(c, x, base-68, 47, 7, dark);
      box(c, x, base-72, 47, 3, light);
      box(c, x, base-74, 5, 6, gold);
      box(c, x+13, base-38, 6, 6, cream);
    }
  }

  // A different time and view of the coast for every horse. The practice light is independent of the live clock.
  const hours = [16.4,6.8,10,15,12.8,8,17,18,14,6.3,15.7,11,16.65,6.5,13,8,11.8,12.2,16.95,21,17.05,12.5,10.4,8.3,7.1,15.4,16.2,16.8,17.4,12.1];
  function seaside(c, id, seconds, scroll, horizon) {
    const hour = hours[id] ?? 13;
    const ms = Date.UTC(2026,11,24,8) + hour*36e5;
    const L = { ...land.light(ms) };
    const night = H[id].name === "refinery blues" && !H[id].mine;
    if (night) {
      L.sky = ["#091a4d","#0b2561","#0e327f","#14419a","#1b4cad","#2758b5","#356bca","#477bd1"];
      L.moon = null;
      L.turf = ["#286342","#316e47"];
    }
    const s = { light:L, ms: ms + seconds*1000, t: seconds };
    const turn = 90 + (id%5 - 2)*17;
    c.save();
    c.scale(1000 / T.W, 1);
    land.outside(c, s, turn, null, horizon);
    c.restore();
    if (night) {
      disc(c, 792, 79, 39, 39, "#fff1b1");
      refinery(c, horizon);
      note(c, 626, 105, 8, gold);
      note(c, 700, 55, 6, "#98c2ff");
      note(c, 703, 152, 7, white);
      note(c, 735, 152, 7, white);
      box(c, 724, 152, 39, 7, white);
    } else {
      for (const [x,h,lean] of [[55,280,25],[190,150,-12],[363,119,-13],[628,132,11],[879,211,17],[970,133,-14]]) {
        const at = ((x - scroll*.19 + 130) % 1260 + 1260) % 1260 - 130;
        land.palm(c, at, horizon + 10, h * (1 + (id%4)*.08), lean, L.palm);
      }
      if (id === 16 || id === 17) {
        for (const [x,y] of [[740,91],[809,123],[842,67]]) {
          pixel(c, x,y,4,["##......##","..##..##..","....##...."],{"#": white});
        }
      }
    }
    // The broadcast's turf starts at y=262 and ends at 640.
    c.save();
    c.translate(0, horizon);
    c.scale(1, (800-horizon)/378);
    c.translate(0, -262);
    land.grass(c, s, scroll);
    land.rail(c, L, scroll, 299, 26, 102, .84);
    c.restore();
  }

  const lunch = [
    "...................www.", "..................wpppw", "......ppppp.......wpppw",
    ".....p.....p......ddddd", "....pp.....pp.....wpppw", "..bbbbbbbbbbbd....cbbbd",
    ".bccbbbbbbbbbbd...cbbbd", "bccbbbbbbbbbbbdd..cbbbd", "bbbbbbbbbbbbbbdd..cbbbd",
    "bbbwpbbbbbbwpbdd..cbbbd", "dddwpddddddwpddd..cbbbd", "abbwpaaaaaawpadd..cbbbd",
    "abbbbbbbbbbbbadd..cbbbd", "abbbbbbbbbbbbadd..cbbbd", "abbbbbbbbbbbbadd..wpppw",
    ".aaaaaaaaaaaaad....ppp."
  ];
  const bucket = [
    "...ooooooooooo...", ".oosssssssssssgo.", "oscccccccccccccco", "obbbbbbbbbbbbbbbo",
    ".ooooooooooooooo.", ".sssssssssssssss.", ".ggogggggggggogo.", "..gogwwwwwwwgog..",
    "..gogwwwwwwwgog..", "..gogwwwwwwwgog..", "..gogggggggggog..", "..sssssssssssss..",
    "...ggoggggggog...", "....ggggggggg...."
  ];
  const colors = { w:white, p:"#ddd2bd", g:"#c47b35", o:"#f3ad5a", s:"#854219", b:"#518fdb", c:"#97dbff", a:"#2862af", d:"#153976" };
  // What each regular left by the rail, in page order.
  const things = [
    // Racing pennant
    ["..pp","..pprrr","..pprrrrrr","..ppwwwrrrrrr","..ppwrwrrrrrrrr","..ppwwwrrrrr","..pprrrr","..pp","..pp","..pp","..pp","..pp","..pp","..pp",".dddd","dddddd"],
    // Second cup
    ["....p...p","...p...p","....p...p","...p...p","..wwwwwwwwww","..wssssssssw",".wppppppppppwwww",".wwwwwwwwwwwp..w",".wwddwwddwwwp..w",".wwddwwddwwwp..w",".wwwwwwwwwwwpwwp","..wwwwwwwwwp","...wwwwwwwp","pppppppppppppppp",".wwwwwwwwwwwwww"],
    // The whole inbox
    [".....ccccccccccc",".....accccccccca","....wwawwwwwwwwa","...ppppappppappp","...wwwwwwwwwwww.","...wwwwwwwwwwww.","oooooooooooooo..","ogoooooooooogo..","oogoooooooogoo..","oooggooooggooo..","oooooggggooooo..","oooggooooggooo..","oogoooooooogoo..","ogoooooooooogo..","gggggggggggggg.."],
    // Beach ball
    [".....wwwwrr.....","...wwwwwrrrrr...","..bwwwwrrrrrrr..",".bbbwwrrrrrrrrw.",".bbbbrrrrrrrrww.","bbbbbbwwrrrrwwwp","bbbbbbwwwrrwwwwp","bbbbbwwwwoowwwwp","abbbwwwoooooowwp","abbwwwooooooooog",".awwwwoooooooog.",".aawwwooooooogg.","..appwoooooogg..","...appooooggg...",".....pgggg......"],
    // Sandcastle
    [".......drrr",".......drrrrr",".......drr",".......d",".....opopo",".....ooogg",".opopoooggopopo",".ooogoooggooogg",".ooogoooooooogg",".ooogoooooooogg",".ooogosssgooogg",".ooogsssssgoogg","ooooosssssgoooog","poppgsssssgoopog"],
    // Copier trouble
    ["....wwwwwwww","....wbbbbbbw","....wwwwwwww","....wbbbbwww","....wwwwwwww","..dddddddddddd",".bbbbbbbbbbbblb","bbbbbbbbbbbbbbba","baadddddddddaaba","baadddddddddaaba","aaaawwwwwwwwaaaa","...wwwddwwwww","...wwwwwddwww","..wwddwwwwwww","..wwwwwwwwwpp","....ppppppp"],
    // Still unread
    ["...rrrrrrr......","..rrrwwwrrr.....","..rrrrrwrrr.....","..rrrrrwrrr.....","..rrrrrwrrr.....","...rrrwwwr......",".....rrr........","pppppppppppppppp","pwwwwwwwwwwwwwwp","ppwwwwwwwwwwwwpp","pwppwwwwwwwwppwp","pwwwppwwwwppwwwp","pwwwwwppppwwwwwp","pwwwppwwwwppwwwp","pwppwwwwwwwwppwp","pppppppppppppppp"],
    // Visitor pass
    ["....rrrrr","...rr...rr","...rr...rr","....rr.rr",".....rrr",".....ppp",".ooooooooooo",".ooooopooooo",".wwwwwwwwwww",".wwddwddddww",".wwddwwwwwww",".wwwwwwwwwww",".wwbbwwbbbww",".wwwwwwwwwww",".ppppppppppp"],
    // One cone from the car park
    [".......rr","......orrg","......orrg","......orrg",".....owwwwg",".....owwwwg",".....orrrrg","....orrrrrrg","....owwwwwwg","....owwwwwwg","...orrrrrrrrg","...orrrrrrrrg","..orrrrrrrrrrg",".gggggggggggggg","dddddddddddddddd"],
    // Monday, again
    ["...dd.....dd","rrrrrrrrrrrrrr","rrrddrrrrrddrr","rrrrrrrrrrrrrr","wwwwwwwwwwwwwp","wwwwwwwwwwwwwp","wwwwwwddwwwwwp","wwwwwdddwwwwwp","wwwwwwddwwwwwp","wwwwwwddwwwwwp","wwwwwwddwwwwwp","wwwwddddddwwwp","wwwwwwwwwwwwwp","pppppppppppppp"],
    // A bitten biscuit
    [".....ggggg......","...goooooog.....","..goossoooog....",".gooooooooog....",".goooossoooogg..","goosooosoooooogg","goosooooooosooog","gooooogoooosooog","gooooossooooooog","gogoooosoooogoog",".goosoooosoooog.",".gooooooosoooog.","..ggoooooooogg..","....gggggggg...."],
    // One last question
    ["..ccccccccccc..",".cbbbbbbbbbbba.","cbbbbwwwwwbbbba","cbbbwbbbbbwbbba","cbbbbbbbbbwbbba","cbbbbbbbbwbbbba","cbbbbbbwwbbbbba","cbbbbbbwbbbbbba","cbbbbbbbbbbbbba","cbbbbbbwbbbbbba",".bbbbbbbbbbbba.","..aaaaabbbaaa..",".......aba.....","........aa....."],
    // A small oak
    ["......lllll","....llltlllt","...lllllltttt","..llltlllllltt","..lltllttllttt","..llltltlltttt","...ttlltllttt","....tttstttt","......ssg",".......sg",".......sg","...rrrrrrrrrr","...oggggggggg","....ooooooog","....ooooooog",".....gggggg"],
    // A little city
    ["...........w","...........d","..........dda",".........aaada",".........awada","..bbbbb..aaada","..bwbab..awada","..bbbba..aaada","..bwbabbbbdada",".rbbbabcwbdaaaa",".rbrbaaabbdaowa","ororbaaroadadaa","ororbaaraadaowa","aaaaaaaaaaaaaaa"],
    // A wet floor sign
    [".....oooooo","....ooggggoo","....oooooooo","...ooooooooog","...ooooddooog","...ooooddooogs","..oooooodoooogs","..ooooodddooogs","..oooodoodooogs",".ooooooooooooog",".ooooooooooooogs",".ooooooooooooogs","oog..........ogs","oog..........ogs","......llllll","..lltlllllllllll"],
    // Lunch for two
    [".............gg","...........gg",".........gg..gg",".......gg..gg",".....gg..gg","...gg..gg","...rrrrooo...tt",".wrrrrrrrrawbtt","wwwwddwwwwwwppp","pwwwddwwwwwwppp","ddddddddddddddd","drrddddddddrrrd","drrrrrrrrrrrrrd","ddddddddddddddd"],
    // Life ring
    [".....rrrrrr.....","...wwrrrrrrww...","..wwwwrrrrwwww..",".wwwwww..wwwwwp.",".wwww......wwwp.","rrww........wrrr","rrr..........rrr","rrr..........rrr","rrr..........rrr","rrww........wrrr",".pwww......wwwp.",".pwwww....wwwwp.","..pwwwrrrrwwwp..","...pprrrrrrpp...",".....rrrrrr....."]
  ];
  function property(c, id) {
    if (things[id]) {
      const thing = things[id], width = Math.max(...thing.map(row => row.length));
      disc(c, 855, 722, 102, 17, "#1035345c");
      pixel(c, 855-width*5, 720-thing.length*10, 10, thing, { ...colors, r:"#ef543b", l:"#96d747", t:"#2d6e42" });
    } else if (id === 19) {
      disc(c, 865, 725, 121, 19, "#10353488");
      pixel(c, 760, 577, 9, lunch, colors);
    } else if (id === 18) {
      disc(c, 866, 724, 100, 19, "#10353466");
      pixel(c, 777, 576, 10, bucket, colors);
      c.fillStyle = "#693618"; c.font = "700 20px Jost,sans-serif"; c.textAlign = "center";
      c.fillText("water", 862, 668);
    } else if (id === 20) {
      // somebody's been here. it's flat where they stood
      for (const [w, color] of [[128, "#d3dd77"], [102, "#3f8c4c"], [74, "#d3dd77"], [48, "#3f8c4c"], [22, "#d3dd77"]]) disc(c, 862, 716, w, w*.24, color);
    } else if (id === 21) {
      disc(c, 857, 726, 104, 16, "#10353455");
      pixel(c, 782, 576, 10, [".....y.....y...", "..y..y..y..y...", "..yo.yo.yo.yo.y", "y.yo.yo.yo.yo.y", "yoyo.yo.yo.yoyo", "yoyoyyoyyoyyoyo", "yoyoyyoyyoyyoyo", "rryoyyoyyoyyorr", "rrrryyoyyoyrrrr", "drrrrrrrrrrrrrd", ".rrrwwwwwwwrrr.", ".rrrwwwwwwwrrr.", ".drrrrrrrrrrrd.", "..rrrrrrrrrrr..", "..ddddddddddd.."], { y:"#ffd35c", o:"#e39a2c", r:"#ef543b", d:"#a62f1d", w:white });
    } else if (id === 22) {
      // buckwheat, and the one it's named after
      disc(c, 857, 726, 96, 15, "#10353455");
      pixel(c, 772, 556, 10, ["...nn....nn.....", "..nbbn..nbbn....", "..nbbbnnbbbn....", "..nbbbknbbbn....", "...nbbknbbn.....", "...nookoon......", "....nnk.nn......", "......f.........", "..ff.fFf..fff...", ".fFfffsff.fFff..", "..ffs.s.ffsff...", "....s.s..s......", "..g.sgs.gs.g....", "..ggsgsggsgg....", "...ggggggggg....", "....gggggg......", "......s........."], { n: "#17233f", b: "#5aa2ff", k: "#0b1533", o: "#ff9a3d", f: "#ffe3e6", F: "#f2a3b3", s: "#7a5a3a", g: "#5f8f4a" });
    } else if (id === 23) {
      for (const [x, y, w, a] of [[800, 690, 150, "99"], [900, 712, 170, "aa"], [720, 722, 190, "88"], [860, 668, 110, "66"], [560, 734, 220, "77"]]) disc(c, x, y, w, w * .17, "#eef2f7" + a);
    } else if (id === 24) {
      disc(c, 857, 726, 110, 16, "#10353455");
      pixel(c, 762, 586, 10, [".......o......r.....", "..r.........o.......", ".......y.........o..", "....o........r......", ".........r..........", "............o...y...", ".......y............", "........rro.........", "......yorroy........", ".....orryoorro......", "...ryoorroyorroy....", "..orroyoorroyoorro..", ".yoorroorryoorroyor.", "orroyoorroyoorroorry"], { o: "#e8862e", r: "#c2452a", y: "#ffc93f" });
    } else if (id === 25) {
      // it's somebody's
      disc(c, 866, 726, 84, 13, "#10353455");
      for (const x of [812, 902]) box(c, x, 418, 14, 306, "#c98a2e");
      for (let y = 446; y < 712; y += 44) box(c, 812, y, 104, 12, "#e9b04d");
      box(c, 826, 584, 76, 30, white); c.fillStyle = "#5c0f0b"; c.font = "700 21px Jost,sans-serif"; c.textAlign = "center"; c.fillText("not ours", 864, 606);
    } else if (id === 26) {
      disc(c, 857, 726, 104, 16, "#10353455");
      pixel(c, 772, 640, 10, ["....................", ".........ww..ww.....", "........wwwwwwww....", ".........ww..ww.....", "......rrrrrrrrrrr...", ".yyy..rrrrrrrrrrr...", "yywyy.rRRRRRRRRRr...", "ywyyyrrrrrrrrrrrrr..", ".yyy.ddddddddddddd.."], { w: white, r: "#ef543b", R: "#fff9e9", d: "#a62f1d", y: "#cfe83c" });
    } else if (id === 27) {
      // on the rail, all day
      for (const [x, k] of [[740, 0], [826, 1], [908, 0]]) pixel(c, x, 372 - k * 6, 6, ["..rrr...", ".rrwkr..", ".rrrrcc.", ".gggrc..", "gGgggg..", "gGGggg..", "gGGGgg..", ".gGGgg..", "..gGg...", "..g.g...", "..gg....", "..GG...."], { r: "#e2402f", w: white, k: "#0b1533", c: "#ffd35c", g: "#3dbb5b", G: "#1f8a45" });
    } else if (id === 28) {
      // somewhere to sit
      disc(c, 857, 726, 150, 22, "#ffb81f33"); disc(c, 857, 726, 96, 15, "#10353455");
      pixel(c, 782, 572, 10, ["......y........", "......yy.......", "....y.yyo......", "....yyyoo.y....", "...oyyyyoyy....", "...ooyywyoo....", "..rooywwwyoor..", "..roowwwwwoor..", "..rroywwwyorr..", "...rroywyorr...", "....rrooorr....", ".bb..rrrrr..bb.", "..bbbb...bbbb..", "....bbbbbbb....", ".ddddd...ddddd."], { y: "#ffd35c", o: "#ff9a3d", r: "#e5391d", w: "#fff9e9", b: "#a5622c", d: "#6b3c17" });
    } else if (id === 29) {
      // the chips, and something to drink
      disc(c, 857, 726, 112, 16, "#10353455");
      pixel(c, 768, 566, 10, ["............s....", "............s....", "..y..y.y....s....", "y.y.yy.y.y..s....", "yyy.yy.yyy.wwwww.", "yyyyyyyyyy.ccccc.", "oyoyoyyoyo.ccccc.", "rrrrrrrrrr.cwwwc.", "rrrwwwwrrr.cwwwc.", "rrwwwwwwrr.cwwwc.", "rrwwwwwwrr.ccccc.", "rrrwwwwrrr.ccccc.", "rrrrrrrrrr.ccccc.", "drrrrrrrrd.bcccb.", ".dddddddd...bbb.."], { y: "#ffd35c", o: "#e39a2c", r: "#ef543b", d: "#a62f1d", w: white, s: "#ff9fb0", c: "#5aa2ff", b: "#2f6fd0" });
    } else if (id === 17) {
      disc(c, 857, 726, 104, 16, "#10353455");
      pixel(c, 776, 600, 10, ["......ssss......",".....s....s.....","..gggwwwwwwggg..",".oooooooooooooo.","soosooooooooosso","soosobbbboooosso","sggsobbbbooogsso","soowooooooowosso","soosoooooowwosso","soosooooooooosso","sggsgggggggggssg",".ssssssssssssss.","..ss........ss.."],colors);
    }
  }
  function star(c, x, y, z, color) {
    pixel(c,x,y,z,["..#..","..#..","#####","..#..","..#.."],{"#":color});
  }
  function care(c, action, p, still) {
    const up = still ? 0 : p*95;
    c.save();
    c.globalAlpha = 1 - R.ease((p-.77)/.22);
    if (action === "feed") {
      const x = 838 - R.ease(p/.38)*92, y = 310 - R.ease(p/.38)*5;
      const rows = ["..........l..l", "..........lll.", "........oollll", "......ooyyoo..", ".....ooooooo..", "....oyooooo...", "...ooyoooo....", "..ooooooo.....", ".ooooyo.......", ".oooo.........", "ooo...........", "o............."];
      const bite = Math.floor(12*R.ease((p-.38)/.45));
      pixel(c, x+bite*10, y-bite*7, 11, rows.slice(0, 12-bite), {l:"#a8e551",o:"#ff7022",y:"#ffc837"});
      if (bite > 2) for(let i=0;i<6;i++) box(c,754+(23*i)%67, 406+((i*21+up)%86),9,9,i%2?"#ffc837":"#ff7022");
    } else if (action === "brush") {
      const x = 183 + (still ? 0 : 141*Math.abs(Math.sin(p*7)));
      pixel(c,x,421,10,["....ssss....","...sooogs...","..ssssssss..",".gggggggggg.","goooooooooog","ssssssssssss","pppppppppppp","wwpwwpwwpwwp","w..w..w..w.."],colors);
      for (let i=0;i<6;i++) star(c,176+(i*103)%403, 404+(61*i)%138, 5+(i%2)*2, i%2?gold:white);
    } else if (action === "pet") {
      pixel(c,654,197-up,11,[".rr..rr.","rwwrrrrr","rwrrrrrr","rrrrrrrr",".rrrrrr.","..rrrr..","...rr..."],{r:"#ff4763",w:"#ffb5b5"});
      star(c,755,200-up,6,white);
    }
    c.restore();
  }

  function portrait(c, id, action, p = 0, still = false) {
    const running = action === "gallop";
    const step = still ? .36 : p;
    const cam = running ? step*2350 : 0;
    seaside(c, id, step*2, cam, 398);
    const x = running ? 833 : 754, y = 718, z = running ? 12 : 13;
    land.shade(c, running ? x : x+57, y+3, z*.94);
    T.horse(c,id,running ? "run" : "stand", step*5+.09, x, y, z);
    if (!running) property(c,id);
    if (action && !running) care(c,action,step,still);
  }

  // A tracking shot with a lane per horse. Keep the full field visible, even at the line.
  function field(c, heat, t, still) {
    const at = heat.positions(t), leader = Math.max(...at), last = Math.min(...at);
    const scale = Math.min(99, 502/Math.max(1,leader-last));
    const center = (last+leader)/2;
    const x = distance => 661 + (distance-center)*scale;
    const offset = still ? 0 : Math.round(center*25);
    const L = land.light(Date.UTC(2026,11,24,20));
    c.save();
    c.scale(1000/T.W,.5);
    land.outside(c,{light:L,t:still?0:t*.15,ms:1710000000000}, 90, offset*.4, 277);
    c.restore();
    const top = 139, lane = 80;
    box(c, 0, top-3, 1000, 664, "#4a9956");
    for (let i=0;i<8;i++) {
      const y = top+i*lane;
      box(c,0,y,1000,lane,i===heat.you?"#8cc966":i%2?"#4ba25d":"#5caf66");
      if (i===heat.you) {
        box(c,0,y,1000,3,"#ffe995");
        box(c,0,y+lane-3,1000,3,"#ffe995");
      }
    }
    for (let i=0;i<7;i++) {
      const x0 = i*188-offset%188;
      box(c,x0,top,94,640,"#064d360f");
      for(let j=0;j<9;j++) box(c,x0+15+(j*37)%145,top+(i*17+j*69)%623,6,4,"#174f3436");
    }
    for (const y of [top-9,779]) land.rail(c,L,offset,y,18,94,1);
    const post = Math.round(x(R.DIST));
    if (post>-22 && post<1025) {
      box(c,post,110,21,676,white);
      for (let j=0;j<67;j++) box(c,post+(j%2)*10,113+j*10,10,10,ink);
      box(c,post-16,93,54,20,ink);
      box(c,post-11,97,44,6,cream);
    }
    for(let i=0;i<8;i++) {
      const y = top+i*lane+74, nose=x(at[i]);
      const yours = i === heat.you;
      const horse = H[heat.runs[i]];
      box(c, 0, y-60, 282, 50, yours ? gold : "#11254f");
      box(c, 0, y-60, 48, 50, yours ? ink : "#253c76");
      c.fillStyle=yours ? gold : cream; c.font="700 34px Jost, sans-serif"; c.textAlign="center";
      c.fillText(i+1,24,y-23);
      c.textAlign="left"; c.font="700 30px Jost, sans-serif"; c.fillStyle=yours ? ink : white;
      c.fillText(horse.name,60,y-25,209);
      land.shade(c,nose,y,1.55);
      T.horse(c, heat.runs[i], t>0?"run":"stand", still? .1 : t*.51+i*.17,nose,y,1.49,i+1);
      if(yours) {
        const left = Math.round(nose)-81;
        pixel(c,left-42,y-48,5,["..g.....","..gg....","ggggg...","gggggg..","ggggg...","..gg....","..g....."],{g:ink});
      }
    }
  }
  window.PADDOCK = { portrait, field };
})();
