/* a monday, and something for each bit of it */
export const DAY = [
  [7, 0, "/gm/", "Send somebody a good morning", "A rooster opens their curtains for them.", { body: "redpinkish", head: "chicken", glasses: "square red" }, "morning."],
  [8, 55, "/minute/", "We’ll just give it a minute", "A screen to share while everybody’s still joining.", { body: "teal", head: "watch", glasses: "square black" }, "i’m early."],
  [9, 0, "/volunteer/", "Can I get a volunteer?", "Everybody takes one step back, except one.", { body: "orange", head: "mug", glasses: "square black" }, "oh."],
  [9, 15, "/standup/", "Standup, without the meeting", "One line each. The whole board travels in the link.", { body: "blue sky", head: "pencil tip", glasses: "square red" }, "mine’s short."],
  [10, 0, "/mug/", "Put your mug down", "Then pick it up, and watch it dry.", { body: "purple", head: "cookie", glasses: "square teal" }, "dunk me."],
  [10, 30, "/hold/", "You’re on hold", "With them, or with us. Ours has a band.", { body: "bluegrey", head: "calculator", glasses: "square red" }, "number nine."],
  [11, 0, "/circle-back/", "We said we’d circle back", "That was December. Here it all comes.", { body: "gold", head: "ghost b", glasses: "square blue" }, "remember me?"],
  [12, 0, "/chess/lunch/", "A chess puzzle with your lunch", "Find the one move that ends the meeting.", { body: "green", head: "sandwich", glasses: "square yellow saturated" }, "don’t rush."],
  [13, 30, "/cancelled/", "That one’s already cancelled", "Put it in your calendar. The half hour’s yours.", { body: "bluegrey", head: "calendar", glasses: "square blue" }, "it’s off."],
  [14, 30, "/stretch/", "A little room to move", "One minute, and you don’t have to stand up.", { body: "peachy a", head: "cat", glasses: "square magenta" }, "like this."],
  [15, 0, "/footer/", "Change the footer", "It still says 2026. Do it once, and never again.", { body: "bege bsod", head: "crt bsod", glasses: "square yellow saturated" }, "hold on."],
  [15, 30, "/sit/", "Sit down for a minute", "It’s a window seat, and it gets dark while you’re there.", { body: "blue sky", head: "couch", glasses: "square red" }, "sit."],
  [17, 0, "/out/", "Hang a sign on your way out", "An old painted one, for your out of office.", { body: "rust", head: "mailbox", glasses: "square honey" }, "we’re shut."],
  [17, 30, "/album/", "Music for the way home", "Eight small pieces, by the office machines.", { body: "slimegreen", head: "cassettetape", glasses: "square black" }, "side two."],
  [18, 30, "/porch/", "Text me when you get home", "There’s a light on till you do.", { body: "darkpink", head: "house", glasses: "square yellow saturated" }, "light’s on."],
  [21, 0, "/lamp/", "Leave a lamp on", "For somebody who’s still at work.", { body: "computerblue", head: "moon", glasses: "square red" }, "still here."],
].map(([h, m, href, title, line, look, says]) => ({ at: h * 60 + m, href, title, line, look, says }));
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const clock = (min) => { const h = Math.floor(min / 60) % 24; return `${h % 12 || 12}:${String(Math.floor(min % 60)).padStart(2, "0")}`; };
export const minOf = (d) => d.getHours() * 60 + d.getMinutes();
/* whatever started last. before seven in the morning it's still last night's lamp */
export const nowIs = (min) => { let k = DAY.length - 1; DAY.forEach((x, i) => { if (min >= x.at) k = i; }); return min < DAY[0].at ? DAY.length - 1 : k; };
export const headline = (d) => d.getDay() === 1 ? `It’s ${clock(minOf(d))} on a Monday.` : `It’s ${clock(minOf(d))} on a ${DAYS[d.getDay()]}.`;
export const aside = (d) => d.getDay() === 1 ? "Here’s what you need." : d.getDay() === 0 ? "So you’ve got till tomorrow." : d.getDay() === 6 ? "You don’t need any of this. Come back on Monday." : "This was for Monday, but it still works.";
/* what it's like outside the window */
export const sky = (min) => min < 330 || min >= 1230 ? "night" : min < 450 ? "dawn" : min < 1020 ? "day" : min < 1110 ? "dusk" : "night";
