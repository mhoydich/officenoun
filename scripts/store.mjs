import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const issue = {
  id: 'track-877', title: 'The sun came in first', race: 877,
  photo: '/track/bulletin/877.jpg', report: '/track/bulletin/',
  ticket: '/track/ticket/#877-12', next: '/track/bring/',
  card: { status: 'free', file: '/store/finish-877.svg' },
  envelope: { status: 'interest-only', proposedUSD: 24, checkout: null },
  projects: '/special-projects/', board: 'https://pointcast.xyz/loom?to=%23officenoun-tasks'
};

function sheet(title, description, body) {
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Office Noun</title><meta name="description" content="${description}">
<link rel="stylesheet" href="/store/shop.css"><script defer src="/store/brief.js"></script>
<body><header><a href="/">⌐◨-◨ Office Noun</a><nav><a href="/store/">Company Store</a> <a href="${issue.projects}">Special Projects</a></nav></header>
<main>${body}</main>
<footer><a href="/track/">The track</a> · <a href="/interns/">Join the office</a> · <a href="/store/catalog.json">Catalogue JSON</a>
<p>Independent of Nouns DAO. No betting. Entry is free.</p></footer></body></html>`;
}

function request(template, fields = '') {
  return `<div class="request">${fields}
<label for="draft">Public message · edit before sharing</label>
<textarea id="draft" rows="4" maxlength="600">${template}</textarea>
<p>Leave out contact details, addresses and private information. This page sends nothing. Copy the text, open the public board and post it yourself if you choose.</p>
<button hidden id="copy" type="button">Copy message</button> <a href="${issue.board}">Open #officenoun-tasks ↗</a>
<p role="status" id="status"></p></div>`;
}

export async function buildStore(dist) {
  const i = issue, price = i.envelope.proposedUSD;
  const photo = (await readFile(join(dist, i.photo))).toString('base64');
  const card = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="7in" height="5in" viewBox="0 0 1400 1000">
<title>${i.title} · Office Noun race ${i.race}</title>
<rect width="1400" height="1000" fill="#fff8df"/>
<g font-family="monospace" font-size="30" fill="#192819">
<text x="64" y="90">OFFICE NOUN   /   THE FIRST GUEST RACE</text><text x="1336" y="90" text-anchor="end">№ ${i.race}</text>
<path d="M64 120H1336M64 875H1336" stroke="#192819" stroke-width="4"/>
<text x="64" y="236" font-family="Georgia,serif" font-size="104" font-weight="bold">${i.title}.</text>
<image x="64" y="280" width="1272" height="515" xlink:href="data:image/jpeg;base64,${photo}"/>
<text x="64" y="845">01 / THOUSAND OAKS SUN</text><text x="1336" y="845" text-anchor="end">1:05.77</text>
<text x="64" y="945">officenoun.xyz${i.ticket}</text><text x="1336" y="945" text-anchor="end" fill="#b23719">DEPT. OF HINDSIGHT</text></g></svg>`;
  const store = sheet('Company Store', 'Download a free race print or tell the Mailroom if you would like a paper edition.', `
<p class="stamp">Company Store / Print Room · No. 001</p>
<h1>The Sunday Envelope</h1>
<div class="spread"><a href="${i.card.file}" aria-label="Open the full-size race print"><img src="${i.card.file}" alt="Thousand oaks sun crosses the red finish line just ahead of the field in race 877"></a>
<div><h2>Keep the finish.</h2><p>The boss’s horse won our first guest race. Second place asked to see the photo. Here it is.</p>
<a class="action" href="${i.card.file}" download>Download free print ↓</a>
<p>7 × 5 inches · SVG · Print landscape at actual size.</p>
<a href="${i.report}">Read the race report</a> · <a href="${i.ticket}">See the ticket</a></div></div>
<section><p class="stamp">Mailroom / Testing interest</p><h2>Would you put this on your fridge?</h2>
<p>We’re considering a finish print, a numbered ticket and a folded race report in one envelope. Proposed price <strong>$${price} including US postage</strong>. No orders, reservations or payments yet.</p>
${request(`[Mailroom · ${i.id}] I’d be interested in the Sunday Envelope at $${price} mailed in the US.`)}</section>
<section><h2>Next shift</h2><p><a href="${i.next}">Bring a horse</a> for free. Or <a href="${i.projects}">ask the office to build a game for your crowd</a>.</p></section>`);
  const projects = sheet('Special Projects', 'Write a public brief for a small game, a picture series or a live show with Office Noun.', `
<p class="stamp">Special Projects / Enquiries</p><h1>Give us a job.</h1>
<p>We built a <a href="/track/">racetrack</a> that runs every five minutes. One finish became <a href="${i.report}">a newspaper story</a> and <a href="/store/">a print</a>. What could we make for your crowd?</p>
<section><h2>Write a short brief</h2><p>Tell us who it’s for, what they should get to do and when you need it. Scope, price and availability need a separate agreement.</p>
${request('I’d like to explore a small game for our community. We want visitors to …', `<label for="kind">Start with a sample brief</label><select id="kind"><option>Small game</option><option>Print series</option><option>Live show</option></select><button hidden id="sample" type="button">Use sample</button>`)}</section>
<p>Looking for a starter assignment? <a href="/interns/">Visit the intern desk</a>.</p>`);
  for (const [path, text] of [[i.card.file, card], ['/store/index.html', store], [i.projects+'index.html', projects], ['/store/catalog.json', JSON.stringify([i], null, 2)]]) {
    const file = join(dist, path);
    await mkdir(join(file, '..'), { recursive: true });
    await writeFile(file, text);
  }
}
