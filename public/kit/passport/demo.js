/* The visitor chooses a badge here. Only the office's own sit-down button can put it on the board. */
import * as Me from "../../open/me.js";
import * as Scene from "../../open/scene.js";
import { checkIn, SAY } from "../../open/rules.js";
import { jobs, deskPath, suggestedJob } from "../../open/arrival.js";
import { backupForm, restoreForm, deskName, rememberBadge } from "../../open/backup.js";
import { setupKnock } from "./knock.js";
import { setupInvites } from "./invites.js";

const $ = id => document.getElementById(id);
const P = window.TownPassport, job = $("job");
let invitations;
const fragment = location.hash;
if (/^#(?:restore|door=|desk=)/.test(fragment)) {
  try { history.replaceState(null, "", location.pathname); } catch { /* static file */ }
}

function choose(value) {
  job.value = jobs.includes(value) ? value : "";
  $("enter").href = job.value ? deskPath(job.value) : "/open/";
  $("enter").textContent = job.value ? "review desk · " + job.value + " →" : "go to the office →";
  $("copy-job").hidden = !job.value;
  $("job-link").hidden = true;
  $("job-msg").textContent = "";
  invitations?.updateJob();
}
for (const item of jobs) job.add(new Option(item, item));
choose(suggestedJob(fragment.replace(/^#restore=/, "#desk=")));
job.addEventListener("change", () => choose(job.value));
$("copy-job").onclick = async () => {
  const url = $("enter").href;
  try {
    await navigator.clipboard.writeText(url);
    $("job-msg").textContent = "job link copied. it contains only the job.";
  } catch {
    $("job-link").value = url;
    $("job-link").hidden = false;
    $("job-link").select();
    $("job-msg").textContent = "copy this job link.";
  }
};
setupKnock(job, choose);

let person = null, people = [], saving = false;
const clearCopy = backupForm($("private-copy"), () => ({
  person,
  canvas: Scene.keepsake({ name: person.name, job: "my badge", finished: [], date: "town passport" })
}));
invitations = setupInvites(fragment, () => person, choose);
function portrait(preview) {
  const canvas = $("portrait");
  const name = preview || person?.name || "visitor";
  $("plate-name").textContent = name;
  $("plate-caption").textContent = person && !preview ? "№ " + person.address.slice(-8) : "preview";
  Scene.desk(canvas.getContext("2d"), 0, 0, 4, name);
  canvas.setAttribute("aria-label", name + "’s Noun at a desk with the lamp on");
}
$("name-in").addEventListener("input", e => {
  $("name-msg").textContent = "";
  if (!person) portrait(deskName(e.target.value));
});
function render(p) {
  person = p;
  clearCopy();
  $("private-copy").open = false;
  $("private-copy").hidden = !person?.seed;
  $("name-form").hidden = !!person;
  $("chooser").hidden = true;
  $("switch").textContent = "someone else?";
  $("switch").setAttribute("aria-expanded", "false");
  $("switch").hidden = !person;
  $("forget").open = false;
  $("forget").hidden = !person;
  $("forget-pointcast").hidden = !person?.pointcast;
  $("forget-warning").textContent = person ? "This removes " + person.name + " · " + person.address.slice(-8) +
    " and its local history here. Public posts stay up. Save a private picture first if you want to use this badge again." : "";
  $("badge-summary").textContent = person ? person.name + " · saved here. Anyone using this browser can use this badge." : "Try a name to see your Noun. Save it here without email.";
  $("name-in").value = "";
  $("name-msg").textContent = "";
  portrait();
  invitations.refresh();
}
function saved(p) {
  people = [p, ...people.filter(q => q.address !== p.address)];
  render(p);
  $("name-msg").textContent = "ready for the office. make a private picture if you want to take this badge with you.";
  if (!$("accept").hidden) $("accept").focus();
  P?.init();
}
restoreForm($("restore"), saved);
if (fragment.startsWith("#restore")) {
  $("restore").open = true;
  $("restore").querySelector("summary").focus();
}
if (fragment === "#invite") {
  $("invite").open = true;
  $("invite").querySelector("summary").focus();
}
$("switch").onclick = () => {
  if (saving || !person) return;
  if (!$("name-form").hidden) { render(person); return; }
  const choices = people.filter(p => p.address !== person.address);
  $("saved-badges").replaceChildren(...choices.map(p => new Option(p.name + " · " + p.address.slice(-8), p.address)));
  $("chooser").hidden = !choices.length;
  $("name-form").hidden = false;
  $("switch").textContent = "cancel";
  $("switch").setAttribute("aria-expanded", "true");
  $("name-msg").textContent = "choose a saved badge or make another. your current badge stays selected until then.";
  $(choices.length ? "saved-badges" : "name-in").focus();
};
$("select-badge").onclick = async () => {
  const next = people.find(p => p.address === $("saved-badges").value);
  if (saving || !next) return;
  saving = true;
  try { saved(await rememberBadge(next)); }
  catch (error) {
    if (error.message === "badge-removed") await load();
    $("name-msg").textContent = "couldn’t change badges on this device.";
  }
  finally { saving = false; }
};
$("forget-pointcast").onclick = async () => {
  if (saving || !person?.pointcast) return;
  saving = true;
  try {
    const removed = await Me.forgetPointCast(person);
    await load();
    $("name-msg").textContent = removed ? "shortcut forgotten. your badge stays here." : "the badges here have changed. check your selection.";
    $(person ? "switch" : "name-in").focus();
  } catch { $("name-msg").textContent = "couldn’t forget this shortcut. try again."; }
  finally { saving = false; }
};
$("remove").onclick = async () => {
  if (!person || saving) return;
  saving = true;
  try {
    if (!await Me.forget(person)) {
      await load();
      $("name-msg").textContent = "couldn’t remove this badge. check the badges saved here.";
      return;
    }
    await load();
    P?.init();
    $("name-msg").textContent = "badge removed from this browser.";
    $(person ? "switch" : "name-in").focus();
  } finally { saving = false; }
};
$("name-form").addEventListener("submit", async e => {
  e.preventDefault();
  if (saving) return;
  const value = $("name-in").value, name = deskName(value), message = $("name-msg");
  if (!name) {
    const why = checkIn(value).why;
    message.textContent = typeof SAY[why] === "string" ? SAY[why] : "choose a short nickname for this badge.";
    $("name-in").focus();
    return;
  }
  saving = true;
  try {
    const fresh = await Me.start(name);
    if (!fresh.address) { message.textContent = "this browser can’t make a badge. you can still visit the office."; return; }
    saved(await rememberBadge(fresh));
  } catch { message.textContent = "this browser couldn’t keep the badge. you can still take a desk."; }
  finally { saving = false; }
});
$("passkey-btn").onclick = async () => {
  if (saving) return;
  saving = true;
  try {
    const p = await Me.comeBack();
    if (!p) throw Error();
    saved(await rememberBadge(p));
  } catch (err) {
    $("name-msg").textContent = err.name === "NotAllowedError" ? "passkey cancelled." : "couldn’t open that passkey. you can use a private picture instead.";
  } finally { saving = false; }
};
Me.canGoFar().then(ok => { $("passkey-btn").hidden = !ok; });
if (P) {
  const show = snap => { $("passport-json").textContent = JSON.stringify(snap, null, 2); };
  P.onChange(show);
  show(P.get());
}

let room = null;
function leave() {
  room?.close();
  room = null;
  $("room").hidden = true;
  $("wave-msg").textContent = "";
  $("join").textContent = "look in";
}
$("join").onclick = () => {
  if (room) return leave();
  if (!window.TownPresence) { $("wave-msg").textContent = "the room is unavailable. you can still take a desk."; return; }
  $("room").hidden = false;
  room = window.TownPresence.mount($("room"), { floor: true });
  room.onPulse(({ nounId }) => { $("wave-msg").textContent = "№ " + nounId + " waved to you 👋"; });
  room.onState(({ peer }) => { if (!peer) $("wave-msg").textContent = ""; });
  $("join").textContent = "leave the room";
};
$("neighbours").addEventListener("toggle", () => { if (!$("neighbours").open) leave(); });
window.addEventListener("pagehide", leave);

async function load(refresh = false) {
  const before = person;
  const list = await Me.everybody();
  if (refresh && (before !== person || saving)) return;
  const next = list.filter(p => p.address && p.keys?.privateKey);
  // Returning from a file picker or password manager should leave the current form intact.
  if (refresh && next.length === people.length && next.every((p, i) => p.address === people[i].address && p.name === people[i].name && p.pointcast === people[i].pointcast)) return;
  people = next;
  render(people[0] || null);
  if (!person && list[0]) { $("name-in").value = list[0].name; portrait(list[0].name); }
}
await load();
await invitations.open();
Me.watchBadges(() => load(true));
import("./pointcast.js").then(m => m.offerPointCast("passport", () => job.value)).catch(() => { /* optional */ });
