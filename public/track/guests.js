// horses people brought. each one's a horse like the other twelve, with somebody's name for it and a rider of its own.
// a guest runs when its race comes round, and only then. everybody in the race has the same chance, guests included.
(() => {
  const H = window.HORSES;
  // what's said about a guest, if nobody's written it anything better
  const words = (name) => ({
    in: ["it’s new here.", "somebody brought it. thank you.", "first time on this grass."], lead: `${name}’s in front, and it only just got here.`, back: `${name}’s at the back, having a look round.`,
    up: `${name}’s moving up. it’s found its feet, all four.`, first: [`${name}, first, on a day out.`, `${name} was first. somebody call home.`]
  });
  // A skewbald coat, registered to the saddle so the same patches travel through every stride.
  const spots = [[-9.5, 3.5, 4.6, 3.6], [-7, 6.5, 3.4, 3.4], [2.6, 7.4, 4.4, 3.2],
    [5.6, 5.2, 3.2, 2.6], [12.5, -.5, 3.6, 4.6], [14.2, 4.6, 2.6, 3.2]];
  function skewbald(pose, x, y, key) {
    const dx = x - pose.back[0], dy = y - pose.back[1];
    if (key === "s" && dy >= 14) return "#c5bcb5";
    if (key !== "b") return;
    const blaze = x >= 48 && (y === 4 || (x <= 49 && (y === 5 || y === 6)));
    if (dy >= 14 || blaze || spots.some(([a, b, w, h]) => ((dx - a) / w) ** 2 + ((dy - b) / h) ** 2 <= 1)) return "#fbf8f0";
  }
  // Somebody asked for a nice blanket for Floga. It's a Greek key, and it hangs from the saddle, so it stays put at a run.
  const KEY = ["111110", "100000", "101110", "100010", "111110"];
  function blanket(pose, x, y, key) {
    const dx = x - pose.back[0], dy = y - pose.back[1];
    if ((key !== "b" && key !== "s") || dx < -13 || dx > 5 || dy < -3 || dy > 9) return;
    if (dx === -13 || dx === 5) return dy > 8 ? undefined : dy % 2 ? "#fbf8f0" : "#ffc02e";
    if (dy === 9) return dx % 2 ? undefined : "#ffc02e";
    return dy <= 1 || (dy > 2 && dy < 8 && KEY[dy - 3][(dx + 13) % 6] === "1") ? "#fbf8f0" : "#1f3f9a";
  }
  // Everything on it, from the saddle down: seeds, lettuce, tomato, a patty, some cheese that's getting away, and the other half of the bun.
  const SEEDS = [[-12, 1], [-9, 3], [-6, 1], [-3, 3], [0, 1], [3, 3]];
  function burger(pose, x, y, key) {
    const dx = x - pose.back[0], dy = y - pose.back[1];
    if (key !== "b" || dx < -14 || dx > 7 || dy < 0 || dy > 11) return;
    if (dy < 5) return SEEDS.some(([a, b]) => (dx === a || dx === a + 1) && dy === b) ? "#fff1cf" : undefined;
    if (dy === 5) return dx % 3 ? "#8fd14a" : "#5fae3a";
    if (dy === 6) return dx % 4 ? "#e5391d" : "#5fae3a";
    if (dy < 9) return "#5b2f16";
    return dy === 9 || (dy === 10 && dx % 5 < 2 && dx % 5 > -2) || (dy === 11 && dx % 10 === 0) ? "#ffc02e" : undefined;
  }
  const guests = [
    { name: "thousand oaks sun", body: "#f58a2b", dark: "#5b2f16", hue: "late afternoon", from: "mhoydich", rider: 48, line: "Runs warm. Best over the last hill, about an hour before dinner.",
      say: { in: ["came over the hill for this.", "it’s warm to the touch.", "it brought its own light."], lead: "thousand oaks sun’s in front, and everybody’s squinting.", back: "thousand oaks sun’s low and at the back. so is the real one, this time of day.",
        up: "thousand oaks sun’s coming up.", first: ["thousand oaks sun, first, and it’s still warm.", "it was thousand oaks sun. put your hat on."] } },
    { name: "東京ゴジラ", body: "#4a5f8f", dark: "#1b2442", hue: "midnight", from: "tomoya", rider: 49, line: "Big name. Very gentle with doors.",
      say: { in: ["it came the long way round.", "big name, small steps.", "please mind the buildings."], lead: "東京ゴジラ’s in front, and the ground knows about it.", back: "東京ゴジラ’s at the back, looking at the view.",
        up: "東京ゴジラ’s moving up. everybody’s cup shook a bit.", first: ["東京ゴジラ, first. nothing got knocked over.", "it was 東京ゴジラ. it’s bowing."] } },
    { name: "gbabysl1me", body: "#8fdc3c", dark: "#2f6b23", hue: "slime", from: "whizke", rider: 51, line: "Goes under the fence, not over it.",
      say: { in: ["mind your shoes.", "it’s still setting.", "it came in under the gate."], lead: "gbabysl1me’s in front. it’s slippery up there.", back: "gbabysl1me’s at the back. some of it’s still in the middle.",
        up: "gbabysl1me’s sliding up the inside.", first: ["gbabysl1me, first, by a drip.", "it was gbabysl1me. somebody get a mop."] } },
    { name: "unagi", body: "#fbf8f0", dark: "#13204d", hue: "sushi rice", from: "pixelsushirobot", rider: 50, line: "Came out of a hat. Has a nigiri on its back, and they don’t talk about it.",
      say: { in: ["it came out of a hat. ask anybody.", "very clean, considering.", "it answers to excuse me as well."], lead: "unagi’s in front. nobody’s got a grip on it.", back: "unagi’s at the back, having a look round.",
        up: "unagi’s slipping through on the inside.", first: ["unagi, first. slipped right past them.", "it was unagi. pass the ginger."] } },
    { name: "back in five", body: "#8fdc3c", dark: "#2f6b23", hue: "slime", from: "kristen", rider: 41,
      line: "Left a note on the door. Took the boat.",
      say: { in: ["the note said five.", "the tide was right.", "brought a boat just in case."],
        lead: "back in five is ahead of schedule.", back: "back in five’s waiting for wind.",
        up: "back in five has caught a breeze.", first: ["back in five came back first.", "back in five, under full sail."] } },
    { name: "nearly friday", body: "#4a5f8f", dark: "#1b2442", hue: "midnight", from: "kristen", rider: 4,
      line: "Packed for the weekend on Tuesday. Brought the whole island.",
      say: { in: ["every day is nearly friday.", "it’s got sand in its shoes.", "the trees seem to like the ride."],
        lead: "nearly friday’s first. the weekend starts here.", back: "nearly friday’s still on island time.",
        up: "nearly friday’s making a long weekend of it.", first: ["nearly friday gets there early.", "nearly friday, first on a sunday."] } },
    { name: "stewball", body: "#8a4b26", dark: "#3b2214", hue: "chestnut and white", from: "a neighbor", rider: 52, markings: skewbald,
      line: "We filled the water bucket on Monday. It’s still full.",
      say: { in: ["somebody knows a song about this one.", "we put out some water.", "it’s running in patches."],
        lead: "stewball’s in front. not a drop spilled.", back: "stewball’s a verse behind.",
        up: "here comes stewball, right on the chorus.", first: ["stewball, by a song.", "stewball’s home. you can start singing now."] } },
    { name: "refinery blues", body: "#5b97ff", dark: "#17307c", hue: "shift change blue", from: "mike", rider: 53,
      line: "Works nights. Knows a twelve-bar blues in four hoofbeats.",
      say: { in: ["straight from the night shift.", "there’s a sandwich in the tin.", "you can hear this one coming."],
        lead: "refinery blues sets the beat.", back: "refinery blues is on a break.",
        up: "refinery blues, coming up on the outside of the song.", first: ["refinery blues clocks out first.", "refinery blues, home in time for supper."] } },
    { name: "whizkinator", body: "#ff9fb0", dark: "#b84a63", hue: "eraser pink", from: "whizke", rider: 29,
      line: "Came down for a look. Stayed for the grass.",
      say: { in: ["it landed on the infield.", "it’s only here for the afternoon.", "please don’t point a light back at it."],
        lead: "whizkinator’s in front, and nobody saw how.", back: "whizkinator’s at the back, hovering.",
        up: "whizkinator’s moving up. it isn’t using its legs.", first: ["whizkinator, first, and gone again.", "it was whizkinator. there’s a circle in the grass."] } },
    { name: "animal fries", body: "#ffb81f", dark: "#a86a10", hue: "cheese cracker", from: "a neighbor", rider: 23,
      line: "Runs a bit messy. There are napkins by the rail.",
      say: { in: ["it came through the window in a paper tray.", "there’s something on its chin.", "extra napkins, please."],
        lead: "animal fries is in front, and now everybody’s hungry.", back: "animal fries is at the back. it went back for sauce.",
        up: "animal fries is moving up. you can smell it.", first: ["animal fries, first, and still hot.", "it was animal fries. eat them while they’re warm."] } },
    // six of ours, named after the neighborhood. they’re keeping stalls warm in the second race, and one steps out for every horse somebody brings
    { name: "el segundo blue", body: "#3f7fe0", dark: "#17233f", hue: "butterfly blue", from: "the neighborhood", rider: 54, yields: true,
      line: "Named for a butterfly about an inch across. It lives by the runway and it’s fussy about buckwheat.",
      say: { in: ["it’s named after a butterfly.", "planes don’t bother it.", "it stopped to look at a flower."],
        lead: "el segundo blue’s in front, and it’s hardly touching the grass.", back: "el segundo blue’s at the back. it saw some buckwheat.",
        up: "el segundo blue’s fluttering up the outside.", first: ["el segundo blue, first, by a wing.", "it was el segundo blue. mind where you step."] } },
    { name: "june gloom", body: "#a9b4c6", dark: "#5d6a80", hue: "marine layer", from: "the neighborhood", rider: 21, yields: true,
      line: "Shows up early, says nothing, leaves by noon.",
      say: { in: ["it’s january. nobody’s told it.", "it came in off the water.", "you won’t see it until it’s close."],
        lead: "june gloom’s in front. that’s all we can make out.", back: "june gloom’s at the back, waiting to burn off.",
        up: "june gloom’s rolling in.", first: ["june gloom, first. it should clear up by noon.", "it was june gloom. we think."] } },
    { name: "leaf blower at seven", body: "#ff5f3f", dark: "#8f2a18", hue: "extension cord", from: "the neighborhood", rider: 55, yields: true,
      line: "You’ll hear this one before you see it.",
      say: { in: ["good morning.", "it moved the leaves to your side.", "it’s seven somewhere."],
        lead: "leaf blower at seven’s in front, and everybody’s awake.", back: "leaf blower at seven’s at the back. it missed a bit.",
        up: "leaf blower at seven’s moving up. so are the leaves.", first: ["leaf blower at seven, first, and finally quiet.", "it was leaf blower at seven. go back to bed."] } },
    { name: "borrowed ladder", body: "#e8cf9a", dark: "#a07c3e", hue: "garage shelf", from: "the neighborhood", rider: 56, yields: true,
      line: "Due back in October.",
      say: { in: ["it’s only borrowed.", "there’s a name on the side. it isn’t ours.", "it’s going back this weekend."],
        lead: "borrowed ladder’s up top.", back: "borrowed ladder’s leaning on the rail.",
        up: "borrowed ladder’s climbing.", first: ["borrowed ladder, first. somebody give it back.", "it was borrowed ladder, by a rung."] } },
    { name: "nice dog, what breed", body: "#8a5a33", dark: "#3b2214", hue: "part everything", from: "the neighborhood", rider: 57, yields: true,
      line: "Knows every dog on the block and none of the people.",
      say: { in: ["it stopped to say hello.", "it’s met everybody’s dog.", "it’s always got a bag."],
        lead: "nice dog, what breed is in front. good boy.", back: "nice dog, what breed is at the back, sniffing something.",
        up: "nice dog, what breed is moving up. somebody dropped the leash.", first: ["nice dog, what breed, first. what a good boy.", "it was nice dog, what breed. part greyhound, we think."] } },
    { name: "parrots at six", body: "#3dbb5b", dark: "#d8281e", hue: "parrot green", from: "the neighborhood", rider: 2, yields: true,
      line: "There’s one of it. It sounds like forty.",
      say: { in: ["you’ve probably heard.", "it started without you.", "it isn’t from here either."],
        lead: "parrots at six is in front, and telling everybody.", back: "parrots at six is at the back, still talking.",
        up: "parrots at six is moving up. you can hear it in torrance.", first: ["parrots at six, first, and you’ll be hearing about it.", "it was parrots at six. close the window."] } },
    { name: "floga", body: "#e5391d", dark: "#ffc02e", hue: "candle flame", from: "paraxenod", rider: 27, markings: blanket,
      line: "It’s Greek for flame. The cat got on by itself.",
      say: { in: ["you can warm your hands on it.", "the cat was already up there when we looked.", "the blanket was a present."],
        lead: "floga’s in front, and everybody’s leaning back a bit.", back: "floga’s at the back, keeping everybody warm.",
        up: "floga’s catching.", first: ["floga, first. the cat’s taking the credit.", "it was floga. somebody open a window."] } },
    { name: "fukuburger", body: "#e39b47", dark: "#8a4a1c", hue: "toasted bun", from: "mhoydich", rider: 58, markings: burger,
      line: "Comes with everything. Finishes with most of it.",
      say: { in: ["it asked for no onions.", "it came in a paper bag.", "it’s holding together so far."],
        lead: "fukuburger’s in front, and it hasn’t dropped a thing.", back: "fukuburger’s at the back, looking for a pickle.",
        up: "fukuburger’s moving up. somebody get a napkin.", first: ["fukuburger, first, with everything on it.", "it was fukuburger. that’s to go, please."] } }
  ];
  const id = {}; for (const g of guests) { id[g.name] = H.length; H.push({ ...g, guest: true, say: g.say || words(g.name) }); }
  // whose race is whose. eight stalls each, in order. a number under twelve is one of ours, and so is a horse that yields. they’re keeping a stall warm until somebody brings a horse for it
  window.GUEST_RACES = {
    877: { name: "the first guest race", runs: [id["thousand oaks sun"], id["東京ゴジラ"], id["gbabysl1me"], 2, 4, 6, 8, 9] },      // sunday, december 27, 3:02 pm in el segundo
    2893: { name: "the second guest race", runs: [id["thousand oaks sun"], id["東京ゴジラ"], id["gbabysl1me"], id["unagi"], id["back in five"], id["nearly friday"], id["stewball"], id["refinery blues"]] },      // sunday, january 3, 3:02 pm in el segundo
    2894: { name: "the third guest race", runs: [id["whizkinator"], id["animal fries"], id["el segundo blue"], id["june gloom"], id["leaf blower at seven"], id["floga"], id["nice dog, what breed"], id["parrots at six"]] }      // the same sunday, straight after, at 3:07 pm. the first one filled up
  };
  // and races for a day out. nobody needs a ticket, they just turn up. two heats on new year's day, and then the first four from each
  window.DAY_RACES = {
    2317: { name: "new year’s day, the first heat", runs: [id["thousand oaks sun"], id["東京ゴジラ"], id["gbabysl1me"], id["whizkinator"], id["fukuburger"], id["unagi"], id["floga"], id["el segundo blue"]] },      // friday, january 1, 3:02 pm in el segundo
    2329: { name: "new year’s day, the second heat", runs: [id["back in five"], id["nearly friday"], id["stewball"], id["refinery blues"], id["animal fries"], id["june gloom"], id["leaf blower at seven"], id["parrots at six"]] },      // the same day, 4:02 pm. the first four from each go again at 4:45, before the sun's down
    2338: { name: "new year’s day, the final", runs: [id["el segundo blue"], id["stewball"], id["東京ゴジラ"], id["parrots at six"], id["thousand oaks sun"], id["refinery blues"], id["gbabysl1me"], id["leaf blower at seven"]] },      // 4:47 pm. the first four from each, with the sun going down
  };
})();
