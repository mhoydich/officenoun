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
        up: "animal fries is moving up. you can smell it.", first: ["animal fries, first, and still hot.", "it was animal fries. eat them while they’re warm."] } }
  ];
  const id = {}; for (const g of guests) { id[g.name] = H.length; H.push({ ...g, guest: true, say: g.say || words(g.name) }); }
  // whose race is whose. eight stalls each, in order. a number under twelve is one of ours, keeping a stall warm until somebody brings a horse for it
  window.GUEST_RACES = {
    877: { name: "the first guest race", runs: [id["thousand oaks sun"], id["東京ゴジラ"], id["gbabysl1me"], 2, 4, 6, 8, 9] },      // sunday, december 27, 3:02 pm in el segundo
    2893: { name: "the second guest race", runs: [id["thousand oaks sun"], id["東京ゴジラ"], id["gbabysl1me"], id["unagi"], id["back in five"], id["nearly friday"], id["stewball"], id["refinery blues"]] },      // sunday, january 3, 3:02 pm in el segundo
    2894: { name: "the third guest race", runs: [id["whizkinator"], id["animal fries"], 0, 1, 3, 5, 7, 10] }      // the same sunday, straight after, at 3:07 pm. the first one filled up
  };
})();
