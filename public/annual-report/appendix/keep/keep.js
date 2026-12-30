import { KT1 } from "./address.js";
import { ADDRESS, HASH, NAMES, ask, no, rows } from "./rules.js";
import { match } from "../words.js";
const $ = (id) => document.getElementById(id), API = "https://api.tzkt.io/v1/";
const SDK = "https://unpkg.com/@airgap/beacon-sdk@4.8.1/dist/walletbeacon.min.js", SRI = "sha384-BRG93bqbyUWvDu3ImCSrlsOmHKakx1XM9AZiihMekRYBJinl0IKE5XZxTU14EG1K";
const S = { found: {}, held: [0, 0, 0, 0], had: [false, false, false, false], me: null };
const say = (t) => { $("said").textContent = t; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (path) => { const r = await fetch(API + path); if (!r.ok) throw new Error("tzkt " + r.status); return r.json(); };
const short = (a) => a.slice(0, 6) + "…" + a.slice(-4);

function draw() {
  for (const r of rows({ ...S, open: Boolean(KT1), now: Date.now() })) {
    const li = $("row-" + r.page), b = li.querySelector("button"), a = li.querySelector("a");
    li.classList.toggle("got", r.state === "yours"); li.querySelector(".say").textContent = r.say;
    b.hidden = !["claim", "finish"].includes(r.state); a.hidden = r.state !== "find";
  }
  $("wallet").textContent = S.me ? "leave" : "connect a wallet"; $("wallet").classList.toggle("in", Boolean(S.me)); $("who").textContent = S.me ? `you’re ${short(S.me)}.` : "";
}
async function look() {
  if (!S.me) { S.held = [0, 0, 0, 0]; S.had = [false, false, false, false]; return draw(); }
  const [b, h] = await Promise.all([
    get(`tokens/balances?token.contract=${KT1}&account=${S.me}&balance.gt=0&select=token.tokenId,balance`),
    get(`contracts/${KT1}/bigmaps/had/keys?key.address=${S.me}&limit=4&select=key`)]);
  S.held = NAMES.map((_, i) => Number(b.find((x) => x["token.tokenId"] === String(i))?.balance ?? 0));
  S.had = NAMES.map((_, i) => h.some((k) => String(k.nat) === String(i)));
  draw();
}
async function count() {
  try { const [t] = await get(`tokens?contract=${KT1}&tokenId=3&select=totalSupply`); const n = Number(t); if (n > 0) $("count").textContent = n === 1 ? "one person has the whole street." : `${n} people have the whole street.`; } catch { /* it's a nice to have */ }
}
let sdk, client;
const load = () => sdk ??= new Promise((ok, bad) => {
  const s = Object.assign(document.createElement("script"), { src: SDK, integrity: SRI, crossOrigin: "anonymous", onload: () => window.beacon?.DAppClient ? ok(window.beacon) : bad(new Error("sdk")), onerror: () => { sdk = null; bad(new Error("sdk")); } });
  document.head.append(s);
});
async function door() { const b = await load(); client ??= new b.DAppClient({ name: "Office Noun: the appendix", network: { type: b.NetworkType.MAINNET }, appUrl: location.origin }); return { b, client }; }
const come = async (a) => { if (!ADDRESS.test(a ?? "")) return say("the wallet didn’t say who you are."); S.me = a; say(""); draw(); await look().catch(() => say("we couldn’t read the chain just now. try again in a minute.")); };

$("wallet").addEventListener("click", async () => {
  if (S.me) { try { await (await door()).client.clearActiveAccount(); } catch { /* it's gone either way */ } S.me = null; say(""); return look(); }
  say("looking for your wallet.");
  try {
    const { b, client } = await door(), was = await client.getActiveAccount();
    if (was?.scopes?.includes(b.PermissionScope.OPERATION_REQUEST)) return await come(was.address);
    const got = await client.requestPermissions({ scopes: [b.PermissionScope.OPERATION_REQUEST] }); await come(got.address ?? got.accountInfo?.address);
  } catch (e) { say(e?.errorType === "ABORTED_ERROR" ? "that’s fine. it’ll be here." : "the wallet didn’t open. try again."); }
});
for (const li of document.querySelectorAll("[id^=row-]")) li.querySelector("button").addEventListener("click", async (e) => {
  const page = li.id.slice(4), all = [...document.querySelectorAll(".rows button")]; all.forEach((x) => { x.disabled = true; });
  try {
    say("your wallet has a question for you.");
    const { b, client } = await door(), r = await client.requestOperation({ operationDetails: [{ kind: b.TezosOperationType.TRANSACTION, ...ask(KT1, page, S.me) }] });
    if (!HASH.test(r?.transactionHash ?? "")) throw new Error("hash");
    say("it’s on its way. this takes a few seconds.");
    for (let i = 0; i < 30; i++) {
      await wait(4000);
      const s = await get(`operations/transactions/${r.transactionHash}/status`).catch(() => null); // true, false, or not seen yet
      if (s === true) { await wait(1500); await look(); say(S.held[3] ? "there it is. it’s all one street." : `page ${page} is yours.`); return count(); }
      if (s === false) return say("that didn’t go through. nothing was taken.");
    }
    say("it’s taking a while. have another look in a minute.");
  } catch (err) { say(no(JSON.stringify(err) + String(err?.message ?? err) + (err?.errorType ?? ""))); } finally { all.forEach((x) => { x.disabled = false; }); }
});

let kept = {}; try { kept = JSON.parse(localStorage.getItem("office-appendix")) || {}; } catch { /* a fresh start's fine */ }
for (const p of ["b", "c"]) if (kept[p] && await match(p, kept[p])) S.found[p] = true;
if (KT1) { $("soon").hidden = true; $("wallet").hidden = false; count(); }
draw();
