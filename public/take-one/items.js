/* what's on the sign. three sheets of six. id goes in the link, words go on the tab, small's the small print, says is what he says when you take it */
const I = (id, words, small, says) => ({ id, words, small, says, name: words.join(" ") });
export const SHEETS = [
  [I("minutes", ["five minutes"], "They’re yours. Nobody can book over them.", "take ten."), I("no", ["one free no"], "Good for one no. You don’t have to say why.", "no. see? easy."), I("again", ["a second go"], "The first one was practice.", "i’m on my ninth."), I("lunch", ["somebody to", "have lunch with"], "Ask whoever’s nearest. They’ve been hoping.", "i’m free at 12:30."), I("doubt", ["the benefit", "of the doubt"], "Works on anybody, and you can give it away.", "i’m sure you’re right."), I("pen", ["a pen"], "It’s a loan. It’s never been a loan.", "i’d like that back.")],
  [I("quiet", ["some quiet"], "Hold this up. People will understand.", "…"), I("early", ["an early night"], "Nobody’s checking. Go at nine.", "good night."), I("yes", ["permission"], "Granted.", "go on, then."), I("excuse", ["a good excuse"], "“My bus.” It works even if you drove.", "i never saw you."), I("plan", ["half a plan"], "The other half turns up once you’ve started.", "i’ve got the other half."), I("doughnut", ["the last", "doughnut"], "Somebody had to.", "i wasn’t going to have it.")],
  [I("subject", ["a change", "of subject"], "“Anyway.”", "so, staples."), I("nap", ["a nap"], "Twenty minutes. We’ll say you’re in a meeting.", "shh."), I("window", ["a window seat"], "It’s yours until lunch.", "mind the plant."), I("mug", ["a clean mug"], "It’s the only one. Tell nobody.", "where did you find that?"), I("time", ["more time"], "We’re out. Take five minutes instead.", "we’re out of those."), I("side", ["somebody", "on your side"], "That’s us. Hello.", "hello.")],
];
export const ALL = SHEETS.flat(), one = (id) => ALL.find((i) => i.id === id) || null, N = 6, up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/* what he says once you've had a few. he lets the first two go */
export const after = (n, item) => n === 3 ? "one of those weeks?" : n === 5 ? "leave one for dave." : n >= N ? "all of them? ok." : item.says;
export const MORE = ["i’ve got more.", "still more.", "these are the same as the first ones."];
export const fromLink = (hash) => one(String(hash || "").replace(/^#/, "").toLowerCase()), toLink = (item) => "https://officenoun.xyz/take-one/" + (item ? "#" + item.id : "");
export const text = (item) => `i tore this off a sign for you: ${item.name}.`;
