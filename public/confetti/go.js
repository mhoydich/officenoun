/* the short way to the coin's page on somebody else's site. it goes straight there, unless your clock's in the UK or mainland China */
import { away, real, COIN } from "./coin.js";
const go = document.getElementById("go");
if (away(Intl.DateTimeFormat().resolvedOptions().timeZone)) { document.getElementById("on").hidden = true; document.getElementById("far").hidden = false; }
else if (real(COIN) && /^https:\/\/(pump\.fun|fomo\.family|dexscreener\.com)\//.test(go.href)) location.replace(go.href);
