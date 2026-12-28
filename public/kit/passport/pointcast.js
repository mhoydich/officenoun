/* PointCast Connect v1. A one-time card suggestion, never a way to unlock a badge. CC0. */
import { jobs } from "../../open/arrival.js";
import { readJson } from "../read-limited.js";

const office = "https://officenoun.xyz", town = "https://pointcast.xyz";
const pending = "officenoun.pointcast.pending.v1";
const validTrip = (from, job) => ["desk", "passport"].includes(from) && (job === "" || jobs.includes(job));
const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");

export function consent(storage, from, job, now = Date.now()) {
  if (!validTrip(from, job)) throw Error("invalid-trip");
  const state = hex(crypto.getRandomValues(new Uint8Array(24)));
  const request = JSON.stringify({ state, at: now, from, job });
  storage.setItem(pending, request);
  if (storage.getItem(pending) !== request) throw Error("storage-unavailable");
  const url = new URL("/connect", town);
  url.search = new URLSearchParams({
    client: office, scope: "card", state, mode: "redirect", redirect_uri: office + "/kit/passport/pointcast/"
  });
  return url.href;
}

export function offerPointCast(from, currentJob) {
  if (location.origin !== office || window.top !== window || !globalThis.crypto?.subtle) return;
  for (const box of document.querySelectorAll("[data-pointcast]")) {
    const button = box.querySelector("button"), message = box.querySelector("[role=status]");
    button.onclick = () => {
      try {
        location.assign(consent(sessionStorage, from, currentJob()));
      } catch {
        message.textContent = "This tab couldn’t keep your place. You can still use the office without PointCast.";
      }
    };
    box.hidden = false;
    if (from === "passport" && location.hash === "#pointcast") button.focus();
  }
}

/* Read only the tab's own destination. Consume a matching attempt before doing any network I/O. */
export function takeReturn(storage, url, now = Date.now()) {
  const params = url.searchParams;
  const request = JSON.parse(storage.getItem(pending));
  if (url.origin !== office || url.pathname !== "/kit/passport/pointcast/" || url.hash ||
      !/^[a-f0-9]{48}$/.test(request?.state) || params.get("pc_state") !== request.state ||
      !validTrip(request.from, request.job) || !Number.isSafeInteger(request.at)) throw Error("invalid-return");
  storage.removeItem(pending);
  if (storage.getItem(pending) !== null) throw Error("storage-unavailable");
  const back = (request.from === "desk" ? "/open/" : "/kit/passport/") +
    (request.job ? "#desk=" + encodeURIComponent(request.job) : "");
  const trip = { back, job: request.job, from: request.from };
  const code = params.get("pc_code");
  if (now < request.at || now - request.at > 10 * 60_000 || [...params].length !== 2) return { ...trip, error: "expired" };
  if (params.get("pc_error") === "denied") return { ...trip, error: "denied" };
  if (!code || !/^[A-Za-z0-9_-]{32,64}$/.test(code)) return { ...trip, error: "invalid" };
  return { ...trip, code };
}

// Only offer a short, single nickname. Never prefill a full name, contact address or wallet.
function nickname(value) {
  return value && /^\p{L}[\p{L}\p{M}’'-]{0,9}$/u.test(value) ? value : "";
}

export async function readCard(data, now = Date.now()) {
  const approved = Date.parse(data?.approvedAt), issued = Date.parse(data?.issuedAt);
  const card = data?.card;
  if (data?.ok !== true || data.iss !== town || data.aud !== office || data.access !== "none-ongoing" ||
      !Array.isArray(data.scope) || data.scope.length !== 1 || data.scope[0] !== "card" || data.wallet !== undefined ||
      typeof data.sub !== "string" || !/^pc_[A-Za-z0-9_-]{32}$/.test(data.sub) ||
      typeof data.issuedAt !== "string" || typeof data.approvedAt !== "string" ||
      !Number.isFinite(issued) || !Number.isFinite(approved) || Math.abs(now - issued) > 5 * 60_000 ||
      issued < approved || issued - approved > 120_000 ||
      (card !== null && (typeof card?.handle !== "string" || !/^[a-z0-9-]{3,24}$/.test(card.handle) ||
        typeof card.name !== "string" || card.name.length > 160))) throw Error("invalid-card");

  // Only this browser can suggest a saved badge. No profile, raw subject or card link in storage.
  const bytes = new TextEncoder().encode("officenoun:pointcast:v1:" + data.sub);
  const shortcut = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
  return { shortcut, hasCard: !!card, nickname: nickname(card?.name) || nickname(card?.handle) };
}

export async function exchange(code, signal) {
  const response = await fetch(town + "/api/connect/token", {
    method: "POST", mode: "cors", credentials: "omit", cache: "no-store", redirect: "error",
    referrerPolicy: "no-referrer", signal, headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ code, client: office })
  });
  if (!response.ok || !/^application\/json\b/i.test(response.headers.get("content-type"))) throw Error("unavailable");
  return readCard(await readJson(response, 32 * 1024));
}
