// horses people brought. each one's a horse like the other twelve, with somebody's name for it and a rider of its own.
// a guest runs when its race comes round, and only then. everybody in the race has the same chance, guests included.
(() => {
  const H = window.HORSES;
  // what's said about a guest, if nobody's written it anything better
  const words = (name) => ({
    in: ["it’s new here.", "somebody brought it. thank you.", "first time on this grass."], lead: `${name}’s in front, and it only just got here.`, back: `${name}’s at the back, having a look round.`,
    up: `${name}’s moving up. it’s found its feet, all four.`, first: [`${name}, first, on a day out.`, `${name} was first. somebody call home.`]
  });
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
        up: "unagi’s slipping through on the inside.", first: ["unagi, first. slipped right past them.", "it was unagi. pass the ginger."] } }
  ];
  const id = {}; for (const g of guests) { id[g.name] = H.length; H.push({ ...g, guest: true, say: g.say || words(g.name) }); }
  // whose race is whose. eight stalls each, in order. a number under twelve is one of ours, keeping a stall warm until somebody brings a horse for it
  window.GUEST_RACES = {
    877: { name: "the first guest race", runs: [id["thousand oaks sun"], id["東京ゴジラ"], id["gbabysl1me"], 2, 4, 6, 8, 9] },      // sunday, december 27, 3:02 pm in el segundo
    2893: { name: "the second guest race", runs: [id["thousand oaks sun"], id["東京ゴジラ"], id["gbabysl1me"], id["unagi"], 0, 1, 3, 5] }      // sunday, january 3, 3:02 pm in el segundo
  };
})();
