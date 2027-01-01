/* the coin, once there is one. until then nothing about it shows.
   ours, on solana. we made it, we hold some, and it promises nothing. */
export const COIN = "FGynw1VXDf27jfNoFsR3KWf5Vrc8psYFNrvETb8F7GpR";
/* the money part isn't for people in the UK or in mainland China. a clock's the only thing we've got to go by, and we don't send it anywhere */
const AWAY = /^(Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)|GB|GB-Eire|Asia\/(Shanghai|Urumqi|Chongqing|Chungking|Harbin|Kashgar)|PRC)$/;
export const real = (a) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a || ""), away = (zone) => AWAY.test(String(zone || "")), pump = (a) => `https://pump.fun/coin/${a}`;
export function show($, address = COIN, zone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  if (!real(address)) return false; const far = away(zone); $("coin").hidden = false; $("how").hidden = far; $("notyou").hidden = !far; if (far) return true;
  $("tocoin").hidden = false; $("address").textContent = address; /* somebody came straight here to check it */ if (globalThis.location?.hash === "#address") setTimeout(() => $("address").scrollIntoView({ block: "center" }), 60); $("pump").href = pump(address); $("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(address); $("copy").textContent = "Copied"; setTimeout(() => { $("copy").textContent = "Copy the address"; }, 1800); } catch { $("copy").textContent = "Hold it to copy it"; } }); return true;
}
