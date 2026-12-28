/* The private copy and the public picture have different canvases, filenames and click paths. CC0. */
import { make } from "./copied/badge.js";
import { checkIn } from "./rules.js";
import { rememberBadge, stillHere } from "./me.js";
export { rememberBadge };
import "../kit/keepsake-key.js";

const K = globalThis.TownKeepsake;
const minimum = 12; // Existing v1 pictures with shorter phrases can still be read.
export function deskName(raw) {
  const { name, why } = checkIn(typeof raw === "string" ? raw : "");
  return !why && name && !/^desk \d+$/i.test(name) ? name : "";
}

export async function sealPicture(bytes, person, phrase) {
  if (!person?.address || person.seed?.length !== 32 || deskName(person.name) !== person.name) throw Error("no-badge");
  if (typeof phrase !== "string" || phrase.trim().length < minimum) throw Error("short");
  const { address, seed, name } = person;
  if ((await make(seed)).address !== address) throw Error("no-badge");
  return K.embed(bytes, { name, address, seed }, phrase);
}

/* The address in PNG metadata is only a hint. Prove the decrypted seed matches before touching the drawer. */
export async function openPicture(bytes, phrase) {
  const raw = await K.extract(bytes, phrase);
  try {
    const name = deskName(raw.name);
    if (!name || name !== raw.name) throw Error("bad-name");
    const badge = await make(raw.seed.slice());
    if (!raw.address || badge.address !== raw.address) throw Error("bad-keepsake");
    return { ...badge, name, far: false, days: [], on: [], last: Date.now() };
  } finally {
    raw.seed.fill(0);
  }
}

async function privateCanvas(source) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 755;
  const g = canvas.getContext("2d");
  g.fillStyle = "#ffb81f";
  g.fillRect(0, 0, 1200, 80);
  g.fillStyle = "#0b1533";
  g.font = "700 35px Jost, system-ui, sans-serif";
  g.fillText("PRIVATE  /  badge backup", 40, 52);
  g.textAlign = "right";
  g.fillText("keep this file to yourself", 1160, 52);
  g.drawImage(source, 0, 80, 1200, 675);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw Error("no-picture");
  return new Uint8Array(await blob.arrayBuffer());
}

function node(tag, text, attrs = {}) {
  const el = Object.assign(document.createElement(tag), attrs);
  if (text) el.textContent = text;
  return el;
}

function phraseField(form, id, label, fresh) {
  const field = node("input", "", { type: "password", id, required: true, maxLength: 256,
    minLength: fresh ? minimum : K.MIN_PASS, autocomplete: fresh ? "new-password" : "off" });
  form.append(node("label", label, { htmlFor: id }), field);
  return field;
}

function status() {
  const out = node("p", "", { className: "told" });
  out.setAttribute("role", "status");
  return out;
}

/* Make the download an explicit tap after encryption. This also works on phones that drop delayed clicks. */
export function backupForm(panel, current) {
  const form = node("form", "", { className: "stack" });
  const phrase = phraseField(form, "keepsake-pass", "new passphrase · at least 12 characters", true);
  const repeat = phraseField(form, "keepsake-again", "type it once more", true);
  const submit = node("button", "make private copy", { type: "submit", className: "main" });
  const link = node("a", "save private png", { className: "main", hidden: true, download: "office-badge-private.png" });
  const out = status();
  let url = "", revision = 0;
  function clear() {
    revision++;
    if (url) URL.revokeObjectURL(url);
    url = "";
    link.removeAttribute("href");
    link.hidden = true;
    submit.disabled = submit.hidden = false;
    out.textContent = "";
    form.reset();
  }
  form.append(submit, out, link);
  panel.append(form);
  panel.addEventListener("toggle", () => { if (!panel.open) clear(); });
  window.addEventListener("pagehide", clear);
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (submit.disabled || submit.hidden) return;
    if (phrase.value !== repeat.value) {
      out.textContent = "those two phrases differ. try again.";
      repeat.value = "";
      repeat.focus();
      return;
    }
    const pass = phrase.value, turn = ++revision;
    form.reset();
    submit.disabled = true;
    out.textContent = "locking your private picture…";
    try {
      const { person, canvas } = current();
      const sealed = await sealPicture(await privateCanvas(canvas), person, pass);
      if (!await stillHere(person)) throw Error("badge-removed");
      if (turn !== revision || !panel.open) return;
      url = URL.createObjectURL(new Blob([sealed], { type: "image/png" }));
      link.href = url;
      link.hidden = false;
      submit.hidden = true;
      out.textContent = "save the original file. screenshots and edited copies lose the badge.";
      link.focus();
    } catch (err) {
      if (turn === revision) out.textContent = err.message === "short" ? "use 12 or more characters, without counting spaces at either end." : "couldn’t lock this badge. your original picture is unchanged.";
    } finally {
      if (turn === revision) submit.disabled = false;
    }
  });
  return clear;
}

export function restoreForm(panel, onRestore) {
  const form = node("form", "", { className: "stack" });
  const pick = node("input", "", { id: "keepsake-file", type: "file", accept: "image/png,.png" });
  const fileName = node("p", "", { className: "small" });
  form.append(node("label", "choose or drop the original private png", { htmlFor: pick.id }), pick, fileName);
  const phrase = phraseField(form, "keepsake-unlock", "passphrase for this picture", false);
  const check = node("button", "open picture", { type: "submit", className: "plain" });
  const accept = node("button", "use this badge", { type: "button", className: "main", hidden: true });
  const cancel = node("button", "cancel", { type: "button", className: "link", hidden: true });
  const out = status();
  let file, pending, revision = 0, committing = false;
  function clear(keepFile = false) {
    revision++;
    if (pending) pending.seed.fill(0);
    pending = file = null;
    fileName.textContent = out.textContent = "";
    if (keepFile) phrase.value = "";
    else form.reset();
    accept.hidden = cancel.hidden = true;
    check.disabled = check.hidden = pick.disabled = phrase.disabled = false;
  }
  function select(chosen, fromPicker = false) {
    clear(fromPicker);
    if (!chosen) return;
    if (chosen.size > K.MAX_BYTES) { out.textContent = "that file is over 8 mb. choose a smaller png."; return; }
    file = chosen;
    if (!fromPicker) fileName.textContent = chosen.name;
  }
  pick.addEventListener("change", () => select(pick.files[0], true));
  form.addEventListener("dragover", e => e.preventDefault());
  form.addEventListener("drop", e => {
    e.preventDefault();
    if (!pick.disabled) select(e.dataTransfer.files[0]);
  });
  panel.addEventListener("toggle", () => { if (!panel.open && !committing) clear(); });
  window.addEventListener("pagehide", () => { if (!committing) clear(); });
  cancel.addEventListener("click", () => { clear(); pick.focus(); });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (check.disabled || check.hidden || committing) return;
    if (!file) { out.textContent = "choose a private png first."; pick.focus(); return; }
    const turn = ++revision, pass = phrase.value;
    phrase.value = "";
    pick.disabled = phrase.disabled = check.disabled = true;
    out.textContent = "opening the picture on this device…";
    try {
      const p = await openPicture(new Uint8Array(await file.arrayBuffer()), pass);
      if (turn !== revision || !panel.open) { p.seed.fill(0); return; }
      pending = p;
      out.textContent = "use " + p.name + " · " + p.address.slice(-8) + " here? other badges stay on this device.";
      check.hidden = true;
      accept.hidden = cancel.hidden = false;
      accept.focus();
    } catch (err) {
      if (turn !== revision) return;
      out.textContent = err.message === "wrong-pass" ? "this phrase didn’t open the picture. check the phrase and the file." :
        err.message === "bad-name" ? "the name in this backup doesn’t fit an office desk." :
        "no usable badge in that picture. choose the original private png.";
      pick.disabled = phrase.disabled = check.disabled = false;
      phrase.focus();
    }
  });
  accept.addEventListener("click", async () => {
    if (!pending || committing) return;
    committing = accept.disabled = cancel.disabled = true;
    try {
      const person = await rememberBadge(pending);
      pending = null;
      clear();
      out.textContent = person.name + " is ready on this device. choose a job when you’re ready.";
      onRestore(person);
    } catch {
      clear();
      out.textContent = "this browser couldn’t keep the badge. keep the original file and try a regular window.";
    } finally { committing = accept.disabled = cancel.disabled = false; }
  });
  form.append(check, out, accept, cancel);
  panel.append(form);
  return clear;
}
