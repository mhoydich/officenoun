// Shared by the horse maker and the private practice page. The fragment stays in the browser.
(() => {
  // what it's called, the coat, the mane
  const COATS = [["sushi rice", "#fbf8f0", "#13204d"], ["beach towel", "#ffeecb", "#c9a978"], ["sticky note", "#ffe45c", "#b08a12"], ["cheese cracker", "#ffb81f", "#a86a10"], ["late afternoon", "#f58a2b", "#5b2f16"], ["exit sign", "#ff5f3f", "#8f2a18"], ["stapler red", "#d8281e", "#5c0f0b"], ["eraser pink", "#ff9fb0", "#b84a63"], ["polite violet", "#b79bff", "#5c3d8f"], ["grape soda", "#7a3fb0", "#35174f"],
    ["inbox blue", "#8fb4ff", "#33488f"], ["blueprint", "#2a5bd7", "#10265f"], ["midnight", "#4a5f8f", "#1b2442"], ["first frost", "#cfe4f2", "#6c8ea6"], ["soft mint", "#79d3bd", "#2f7f6d"], ["slime", "#8fdc3c", "#2f6b23"], ["manila folder", "#e8cf9a", "#a07c3e"], ["copper", "#c46a35", "#7a3a1c"], ["dark roast", "#6b4226", "#3b2214"], ["overcast", "#7f8ea8", "#46526b"]];
  // in the order they stand in nouns.png. the rest in there came with somebody else's horse
  const RIDERS = ["a fox", "a mug", "a speech bubble", "a crocodile in a hat", "an island", "a fax machine", "a mailbox", "an index card", "a fire hydrant", "a calendar", "a doughnut", "a lightning bolt", "an owl", "a panda", "a snowman", "a duck", "a robot", "a capybara", "a fir tree", "a zebra", "a frog", "a cloud", "a camcorder", "a hot dog", "a flamingo", "a bear", "a sunset", "a cat", "a goat", "a UFO", "an orca", "a birthday cake", "another horse", "the moon", "a tuba", "a rabbit", "a slice of pizza", "a whale", "a gnome", "a cow", "a pineapple", "a sailboat", "a beanie", "a mushroom", "a boombox", "a tiger", "a house", "a thumbs up"];
  // nobody wants these on a brass plate. a name isn't a place for an address either, or for something to buy
  const RUDE = /n[i1!]gg|f[a@]gg?[o0]t|k[i1]ke|\bch[i1]nks?\b|\bsp[i1]cs?\b|tr[a@]nn[iy]|h[i1]tler|\br[a@]p(?:e[ds]?|ist|ing)\b|\bcunt|\bped[o0]s?\b|pedoph|\bf+u+c+k|\bsh[i1]t|\bd[i1]ck\b|\bc[o0]ck\b|\bpuss|\bwhore|\bslut/i, SELLING = /[$#]|https?:|www\.|\.(?:com|xyz|io|fun|net|org)\b/i;
  const LONG = 22, tidy = (t, most) => [...String(t || "").normalize("NFC").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim()].slice(0, most).join("");
  const wrong = (name, by) => (!name ? "It needs a name first. “Give me one” will do it." : RUDE.test(name) || RUDE.test(by) ? "Let’s not put that on a plate. Try another one?" : SELLING.test(name) || /@/.test(name) || SELLING.test(by) ? "Just a name on the plate, please. No links, no coins and no @." : "");

  const slug = (text) => text.replace(/ /g, "-");
  function params({ name, coat, rider, by }) {
    return new URLSearchParams({ n: name, c: slug(COATS[coat][0]), r: rider, ...(by ? { b: by } : {}) });
  }
  function read(hash, strict = false) {
    const q = new URLSearchParams(hash.slice(1));
    const name = tidy(q.get("n"), LONG), by = tidy(q.get("b"), 24);
    if (wrong(name, by)) return null;
    const coat = COATS.findIndex(([n]) => slug(n) === q.get("c")), rider = Number(q.get("r"));
    const valid = Number.isInteger(rider) && rider >= 0 && rider < RIDERS.length;
    if (strict && (coat < 0 || !valid || String(rider) !== q.get("r"))) return null;
    return { name, by, coat: coat < 0 ? 4 : coat, rider: valid ? rider : 0 };
  }
  function horse({ name, by, coat, rider }) {
    const [hue, body, dark] = COATS[coat];
    return { name: name || "unnamed", from: by, hue, body, dark, rider, mine: true };
  }
  // The name alone is never evidence of an entry. A shared link has to match all four choices.
  function match(choice) {
    const h = horse(choice);
    return window.HORSES.findIndex(g => g.guest && g.name === h.name && g.from === h.from.replace(/^@/, "") &&
      g.body === h.body && g.dark === h.dark && g.rider === h.rider);
  }
  function path(choice, race = false) {
    const id = match(choice);
    return id >= 0 ? "/track/horse/" + (id + 1) + "/" + (race ? "#race" : "") :
      "/track/horse/yours/#" + params(choice) + (race ? "&race=1" : "");
  }
  window.CHOICES = { COATS, RIDERS, LONG, tidy, wrong, params, read, horse, match, path };
})();
