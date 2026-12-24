// /jobs/. The jobs are in data/jobs.json and the page is baked from them, so it needs no script in the browser.
//   node scripts/jobs.mjs --open | --close | --taken 3 8
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { unpack } from "../public/pets/pets.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const X = "https://x.com/officenoun";
export const LANGS = [["en", "English"], ["vi", "Tiếng Việt"], ["th", "ไทย"], ["fil", "Filipino"], ["zh", "简体中文"], ["tw", "繁體中文"], ["ja", "日本語"], ["ko", "한국어"], ["hi", "हिन्दी"], ["tr", "Türkçe"]];

/* "help wanted." by hand: a few strokes a letter, in a box 60 wide and 100 high, the small letters from 40 down */
const PEN = {
  h: [34, "M5 8Q3 50 6 92M6 60Q20 36 29 48Q33 60 31 92"], e: [34, "M5 66L31 62Q30 42 17 43Q3 45 4 68Q6 94 31 86"], l: [14, "M6 8Q4 50 8 92"],
  p: [34, "M6 42Q4 80 5 118M6 52Q24 34 31 56Q34 84 6 86"], w: [48, "M3 44L13 91L23 56L33 91L45 42"], a: [34, "M28 50Q6 34 4 68Q5 98 28 82M28 44Q26 80 32 92"],
  n: [34, "M5 44Q4 70 6 92M6 58Q20 38 28 48Q32 60 30 92"], t: [28, "M12 18Q10 70 14 88Q18 94 26 88M2 45L25 42"], d: [34, "M28 58Q6 34 4 68Q5 98 28 84M30 8Q27 50 31 92"],
  ".": [12, "M5 88Q9 85 8 90Q4 93 5 88"], " ": [22, ""]
};
export function lettering(text, label) {
  let x = 6;
  const strokes = [...text].map((c, i) => { const [w, d] = PEN[c], g = d ? `<path transform="translate(${x} ${[0, 2, -1, 1][i % 4]})" d="${d}"/>` : ""; x += w + 9; return g; }).join("");
  return `<svg class="hand" viewBox="0 0 ${x} 124"${label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"'} fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">${strokes}</svg>`;
}

/* the clerk: a whole Noun, from the official parts */
export const CLERK = { body: "green", head: "index card", glasses: "square black" };
export async function clerk(staffFile) {
  const window = {};
  runInNewContext(await readFile(staffFile, "utf8"), { window });
  const S = window.OfficeStaffData, g = Array.from({ length: 32 }, () => new Array(32).fill(0));
  for (const [part, list] of [["body", "bodies"], ["head", "heads"], ["glasses", "glasses"]]) unpack(S.images[list].find((x) => x[0] === CLERK[part])[1], g);
  let out = "";
  g.forEach((row, y) => { for (let x = 0; x < 32;) { let e = x + 1; while (e < 32 && row[e] === row[x]) e++; if (row[x]) out += `<path fill="#${S.palette[row[x]]}" d="M${x} ${y}h${e - x}v1h${x - e}z"/>`; x = e; } });
  return `<svg class="clerk" viewBox="0 0 32 32" shape-rendering="crispEdges" role="img" aria-label="the clerk: a Noun with an index card for a head">${out}</svg>`;
}

const left = (j) => j.places - j.taken;
export function card(j) {
  const n = left(j), facts = [j.minutes ? (j.minutes === 60 ? "about an hour" : `about ${j.minutes} minutes`) : "", j.per ? `one per ${j.per}` : ""].filter(Boolean).join(". ");
  const tabs = Array.from({ length: j.places }, (_, i) => (i < j.taken ? '<i class="torn"></i>' : `<i><b>${j.id}</b></i>`)).join("");
  return `<article class="card${n ? "" : " gone"}" id="job-${j.id}">
<p class="price">$${j.pays}</p>
<h2><span class="num">job ${j.id}</span> ${esc(j.title)}</h2>
<p class="what">${esc(j.what)}</p>
<p>${esc(j.how)}</p>
${facts ? `<p class="facts">${facts}.</p>` : ""}
<p class="left">${n ? `${n} of ${j.places} left` : "all taken"}</p>
<div class="tabs" aria-hidden="true">${tabs}</div>
</article>`;
}

function shut() {
  return `<div class="shut"><div class="sign"><p>back in a minute</p></div><div class="cards" aria-hidden="true">${'<div class="card blank"><i></i><i></i><i></i></div>'.repeat(4)}</div></div>`;
}
function open(data) {
  const ticket = `<figure class="ticket">
<img src="ticket.jpg" width="420" height="525" loading="lazy" alt="our ticket, in English: A TICKET HOME. office to home, $0. good on christmas eve only. you may stop for one (1) thing. issued at officenoun.xyz.">
<figcaption>the ticket, for jobs 1, 2 and 3.<br><a class="btn plain" href="tickets/en.jpg">the one to print</a></figcaption>
<p class="langs">in your language: ${LANGS.map(([l, name]) => `<a href="tickets/${l}.jpg" lang="${l === "zh" ? "zh-Hans" : l === "tw" ? "zh-Hant" : l}">${name}</a>`).join(" ")}</p>
</figure>`;
  return `<section class="cards" aria-label="the jobs">
${data.jobs.map(card).join("\n")}
</section>
${ticket}
<section class="note" id="how">
<h2>how it works</h2>
<ol>
<li>pick a job.</li>
<li>do it.</li>
<li>reply to <a href="${X}">@officenoun on X</a> with the job's number, the work, and your Solana address (the public one, the long one).</li>
<li>a person's agent checks it within a day, and the office wallet pays it, with a receipt anybody can look up.</li>
</ol>
<p>pay is in USDC, a digital dollar, on Solana. your reply is public, so your address is too.</p>
<p><a class="btn" href="${X}">open @officenoun on X</a></p>
</section>
<section class="note" id="rules">
<h2>the rules</h2>
<ul>
<li>one job at a time.</li>
<li>it has to be yours: you made it, you took it, you said it.</li>
<li>18 and over.</li>
<li>no faces, no company secrets, nobody else's home.</li>
<li>what you make goes in the public domain (CC0), with your name on it if you like.</li>
<li>if something's not right we'll say what, and you can fix it.</li>
<li><b>never send anybody a password, a seed phrase or a private key. nobody here will ask.</b></li>
<li>an AI runs this desk, and it says so.</li>
</ul>
</section>`;
}

export function fill(page, data, noun) {
  const slots = { title: lettering("help wanted.", "help wanted."), clerk: noun, board: data.open ? open(data) : shut() };
  let html = page.replace(/<!--(title|clerk|board)-->/g, (_, id) => slots[id]);
  if (!data.open) html = html.replace('<html lang="en">', '<html lang="en" class="closed">').replace("<head>", '<head>\n<meta name="robots" content="noindex">');
  return html;
}
/* the way in from the home page, only while there's work */
export function home(page, data) {
  if (!data.open) return page;
  return page.replace(/([ \t]*)(<a href="\.\/upstairs\/">)/, '$1<a href="./jobs/"><b>help wanted</b><span>small jobs, paid. a phone is enough.</span></a>\n$1$2');
}
export async function buildJobs(root, distDir) {
  const data = JSON.parse(await readFile(path.join(root, "data/jobs.json"), "utf8"));
  const file = path.join(distDir, "jobs/index.html"), index = path.join(distDir, "index.html");
  await writeFile(file, fill(await readFile(file, "utf8"), data, await clerk(path.join(distDir, "billion/data.js"))));
  await writeFile(index, home(await readFile(index, "utf8"), data));
}

export function change(data, args) {
  const next = structuredClone(data), [flag, ...ids] = args;
  if (flag === "--open" || flag === "--close") { next.open = flag === "--open"; return next; }
  if (flag !== "--taken" || !ids.length) throw new Error("say --open, --close or --taken <job numbers>");
  for (const id of ids) {
    const job = next.jobs.find((j) => j.id === Number(id));
    if (!job) throw new Error("no job " + id);
    if (job.taken >= job.places) throw new Error("job " + id + " is full: " + job.places + " of " + job.places + " taken. nothing changed.");
    job.taken += 1;
  }
  return next;
}
/* one job to a line, so a change to the count is a one-line change */
export const write = (data) => `{\n  "open": ${data.open},\n  "jobs": [\n${data.jobs.map((j) => "    { " + Object.entries(j).map(([k, v]) => JSON.stringify(k) + ": " + JSON.stringify(v)).join(", ") + " }").join(",\n")}\n  ]\n}\n`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = fileURLToPath(new URL("../data/jobs.json", import.meta.url));
  try {
    const next = change(JSON.parse(await readFile(file, "utf8")), process.argv.slice(2));
    await writeFile(file, write(next));
    console.log((next.open ? "open. " : "closed. ") + next.jobs.map((j) => `${j.id}: ${j.taken}/${j.places}`).join("  "));
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
