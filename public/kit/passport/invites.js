import { deskName } from "../../open/backup.js";
import { stillHere } from "../../open/me.js";
import { jobs } from "../../open/arrival.js";

const $ = id => document.getElementById(id);
const scope = { site: location.host, room: "/open" };
const V = window.TownVouch;
const now = () => Math.floor(Date.now() / 1000);

let encoder;
async function drawCode(link) {
  // Reuse the local MIT-licensed QR encoder. A link is always available without it.
  encoder ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/spotted/qr.js";
    script.onload = () => resolve(window.qrcode);
    script.onerror = reject;
    document.head.append(script);
  });
  const qr = (await encoder)(0, "M");
  qr.addData(link, "Byte");
  qr.make();
  if ($("pass-link").value !== link) return;
  const canvas = $("qr"), g = canvas.getContext("2d"), size = qr.getModuleCount();
  canvas.width = canvas.height = (size + 8) * 5;
  g.fillStyle = "white";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = "black";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (qr.isDark(y, x)) g.fillRect((x + 4) * 5, (y + 4) * 5, 5, 5);
  }
  canvas.hidden = false;
}

export function setupInvites(fragment, current, choose) {
  let incoming = null, hostTimer, guestTimer, outgoing = null, revision = 0;
  const msg = $("vouch-msg"), text = $("invite-text"), accept = $("accept");
  function closeHost() {
    revision++;
    clearInterval(hostTimer);
    outgoing = null;
    $("pass-card").hidden = $("qr").hidden = true;
    $("pass-link").value = "";
    $("countdown").textContent = "";
  }
  function refresh() {
    const p = current();
    updateJob();
    $("vouch-btn").disabled = !p || !V;
    msg.textContent = !V ? "invitations are unavailable." : p ? "" : "make or restore a badge first.";
    if (!incoming) return;
    accept.hidden = p?.address === incoming.host;
    accept.textContent = p ? "accept as " + p.name : "choose a name to accept";
    text.textContent = accept.hidden ? "this is your invitation. open it on your friend’s device." :
      incoming.hostName + " invited you to the office" + (incoming.job ? " for “" + incoming.job + "”" : "") +
      ". accepting checks both badges here. you still decide when to sit down.";
  }
  function updateJob() {
    const job = $("job").value;
    $("offer").hidden = !current() || !jobs.includes(job);
    $("offer-label").textContent = "invite them to work on “" + job + "” too";
    $("offer-job").checked = false;
    closeHost();
    if (current()) msg.textContent = "";
  }
  $("offer-job").onchange = () => { closeHost(); msg.textContent = ""; };
  $("vouch-btn").onclick = async () => {
    closeHost();
    const p = current(), turn = revision;
    if (!p || !V) return;
    try {
      if (!await stillHere(p)) throw Error("badge-removed");
      if (turn !== revision) return;
      const job = $("offer-job").checked && jobs.includes($("job").value) ? $("job").value : undefined;
      const pass = await V.createDoorPass(p, { ...scope, ttlSeconds: 120, job });
      if (turn !== revision) return;
      outgoing = pass;
      const link = location.origin + "/kit/passport/#door=" + V.encodeDoorPass(pass);
      $("pass-link").value = link;
      $("pass-card").hidden = false;
      msg.textContent = "scan or copy the link. closing this panel hides the code. the link works until it expires.";
      const tick = () => {
        const left = pass.exp - now();
        if (left <= 0) { closeHost(); msg.textContent = "that invitation expired. you can make another."; return; }
        $("countdown").textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") + " left";
      };
      tick();
      hostTimer = setInterval(tick, 1000);
      drawCode(link).catch(() => { if (turn === revision) msg.textContent = "copy the link to invite a friend."; });
    } catch { msg.textContent = "couldn’t sign an invitation with this badge."; }
  };
  $("copy-pass").onclick = async () => {
    if (!outgoing || outgoing.exp <= now()) return;
    const link = $("pass-link").value;
    try { await navigator.clipboard.writeText(link); if (outgoing) msg.textContent = "invitation copied."; }
    catch { $("pass-link").select(); msg.textContent = "copy the selected link."; }
  };
  $("invite").addEventListener("toggle", () => { if (!$("invite").open) refresh(); });

  function finish(message) {
    clearTimeout(guestTimer);
    incoming = null;
    accept.hidden = true;
    text.textContent = message;
  }
  $("decline").onclick = () => { finish(""); $("invitation").hidden = true; $("enter").focus(); };
  const expired = "this invitation has expired. ask for a fresh one or walk in as a visitor.";
  async function open() {
    if (!fragment.startsWith("#door=")) return;
    $("invitation").hidden = true;
    const pass = V?.decodeDoorPass(fragment);
    const valid = pass && (pass.job === undefined || jobs.includes(pass.job)) && deskName(pass.hostName) === pass.hostName && pass.hostName &&
      Number.isSafeInteger(pass.exp) && Number.isSafeInteger(pass.iat) && pass.exp - pass.iat === 120 &&
      await V.verifyDoorPass(pass, scope);
    $("invitation").hidden = false;
    if (!valid) {
      $("welcome").textContent = "invitation unavailable";
      finish(pass?.exp <= now() ? expired : "this link couldn’t be verified here. you can still walk in.");
    } else {
      incoming = pass;
      refresh();
      guestTimer = setTimeout(() => finish(expired), Math.max(0, pass.exp * 1000 - Date.now()));
    }
    $("welcome").focus();
  }
  accept.onclick = async () => {
    const p = current(), pass = incoming;
    if (!pass) return;
    if (!p) { $("name-in").focus(); return; }
    accept.disabled = true;
    try {
      if (!await stillHere(p)) throw Error("badge-removed");
      if (pass !== incoming || p !== current()) return;
      const claim = await V.claimDoorPass(pass, p, scope);
      const checked = await V.verifyDoorPassClaim(claim, scope);
      if (!checked || checked.guest !== p.address) throw Error();
      if (pass !== incoming || p !== current()) return;
      if (checked.job) choose(checked.job);
      finish("welcome, " + p.name + ". you and " + checked.hostName + " signed the same invitation. " +
        (checked.job ? "your job is ready below. change it if you like." : "pick a job when you’re ready."));
      $("welcome").textContent = "you’re introduced";
      $("job").focus();
    } catch {
      if (pass === incoming) finish(pass.exp <= now() ? expired : "this introduction couldn’t be checked. try a new link.");
    } finally { accept.disabled = false; }
  };
  window.addEventListener("pagehide", () => { closeHost(); if (incoming) finish("open the invitation again to continue."); });
  return { open, refresh, updateJob };
}
