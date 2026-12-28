/* A visitor chooses when to contact GitHub and when to publish a board note. */
import { checkBio } from "./github-check.js";
import { githubName, pass } from "./copied/badge.js";
import { linkTo, rude } from "./rules.js";

export const validLogin = value => {
  const name = githubName(value);
  return name && !rude(name) ? name : "";
};
export const matches = (answer, name) => answer?.ok === true && answer.on === "github" &&
  answer.id === "bio" && answer.who === name && !!name && validLogin(name) === name;

/* A signed note is a claim. Check it before showing a link, and never send
   someone to GitHub just because they opened the board. */
export function profileLinks(redraw) {
  const checked = new Map();
  const key = (name, badge) => badge + "/" + name;
  async function check(name, badge) {
    const answer = await checkBio(name, badge);
    if (matches(answer, name)) {
      const id = key(name, badge), until = Date.now() + 60_000;
      checked.set(id, until);
      setTimeout(() => {
        if (checked.get(id) !== until) return;
        checked.delete(id);
        redraw();
      }, 60_000);
    }
    return answer;
  }
  function line(person, claim, entry) {
    if (checked.get(key(claim.who, person.badge)) > Date.now()) return entry(person, claim);
    const li = document.createElement("li"), button = document.createElement("button");
    button.className = "link";
    button.type = "button";
    button.textContent = "check " + person.name + "’s profile with GitHub";
    const message = document.createElement("span");
    message.setAttribute("role", "status");
    button.onclick = async () => {
      if (button.hasAttribute("aria-disabled")) return;
      button.setAttribute("aria-disabled", "true");
      message.textContent = "checking the public bio…";
      const answer = await check(claim.who, person.badge);
      if (!li.isConnected) return;
      if (matches(answer, claim.who)) {
        const next = entry(person, claim), focused = document.activeElement === button;
        li.replaceWith(next);
        if (focused) next.querySelector("a").focus();
      } else {
        button.removeAttribute("aria-disabled");
        message.textContent = answer.why === "no badge" || answer.why === "gone"
          ? "couldn’t match this profile to the badge." : "couldn’t check GitHub just now. try again later.";
      }
    };
    li.append(button, message);
    return li;
  }
  return { check, line };
}

export function setupProfile({ check, publish }) {
  const $ = id => document.getElementById(id);
  const box = $("github"), input = $("gh-name"), status = $("gh-status");
  const step = $("gh-step"), ready = $("gh-ready"), checkBtn = $("gh-check");
  let visit = null, revision = 0, verified = "", expires = 0;

  function clear() {
    ++revision;
    verified = "";
    step.hidden = ready.hidden = true;
    $("gh-url").textContent = $("gh-result").textContent = status.textContent = "";
    input.removeAttribute("aria-invalid");
    checkBtn.disabled = false;
  }

  function show(current) {
    clear();
    if (current !== visit) box.open = false;
    visit = current;
    input.value = "";
    box.hidden = !visit;
    const linked = visit?.github;
    $("gh-title").textContent = linked ? "GitHub · @" + linked : "link a GitHub profile";
    $("gh-form").hidden = !!linked;
    $("gh-active").hidden = !linked;
  }
  box.addEventListener("toggle", () => { if (!box.open) show(visit); });

  input.addEventListener("input", async () => {
    clear();
    const name = validLogin(input.value), turn = revision;
    if (!name || !visit) {
      if (input.value.trim()) {
        input.setAttribute("aria-invalid", "true");
        status.textContent = "enter a GitHub username or a link to your profile.";
      }
      return;
    }
    try {
      const letters = await pass(visit.badge, "github", name);
      if (revision !== turn || !letters) return;
      $("gh-url").textContent = linkTo("", letters);
      step.hidden = false;
    } catch {
      if (revision === turn) status.textContent = "couldn’t make a link here. try again.";
    }
  });
  $("gh-copy").onclick = async () => {
    const turn = revision;
    try {
      await navigator.clipboard.writeText($("gh-url").textContent);
      if (revision === turn) status.textContent = "copied. save the link in your bio, then check it here.";
    } catch {
      if (revision === turn) status.textContent = "select the link above and copy it.";
    }
  };
  $("gh-form").onsubmit = async event => {
    event.preventDefault();
    const name = validLogin(input.value), turn = revision;
    if (!name || !box.open || !visit || visit.github || step.hidden || checkBtn.disabled) return;
    checkBtn.disabled = true;
    status.textContent = "checking the public bio…";
    let answer;
    try { answer = await check(name, visit.badge); } catch { /* unavailable */ }
    if (turn !== revision || !box.open) return;
    checkBtn.disabled = false;
    if (!matches(answer, name)) {
      status.textContent = answer?.why === "gone" ? "couldn’t find that GitHub profile." :
        answer?.why === "no badge" ? "the link isn’t in that bio yet. check the username and save the whole link on its own line." :
        "couldn’t check GitHub just now. try again later.";
      return;
    }
    verified = name;
    expires = Date.now() + 60_000;
    step.hidden = true;
    ready.hidden = false;
    status.textContent = "";
    $("gh-result").textContent = "the link matches @" + name + ". choose whether to show it on your desk.";
    $("gh-show").focus();
  };
  $("gh-show").onclick = () => {
    if (!visit || !box.open || !verified || verified !== validLogin(input.value)) return;
    if (Date.now() >= expires) {
      verified = "";
      ready.hidden = true;
      step.hidden = false;
      status.textContent = "check your bio again before sharing.";
      checkBtn.focus();
      return;
    }
    publish(visit, verified);
    show(visit);
    $("gh-title").focus();
  };
  $("gh-hide").onclick = () => {
    if (!visit?.github) return;
    publish(visit, "");
    show(visit);
    status.textContent = "future desk notes will leave out your GitHub profile.";
    $("gh-title").focus();
  };
  return show;
}
