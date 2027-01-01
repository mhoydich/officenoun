/* if you've got a wall at /thats-one, the front page tells you he's waiting. it's read from your own browser, and it stays there */
import { key, state, tidy, words } from "./thats-one/rules.js";
const a = document.getElementById("your-wall");
try {
  const w = tidy(JSON.parse(localStorage.getItem("officenoun-one-a-day"))), n = w.marks.length, v = state(w, key(new Date()));
  if (a && (v.kind === "back" || v.kind === "ready")) { a.querySelector("b").textContent = n ? `${words(n)} so far` : "he’s waiting by the wall"; a.querySelector("span").textContent = `${w.what ? `${w.what}. ` : ""}tell him when you’ve done today’s.`; a.hidden = false; }
} catch { /* nobody's started one */ }
