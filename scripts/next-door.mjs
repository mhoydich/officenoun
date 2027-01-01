// The strip at the bottom of a page with two other pages on it. data/next-door.json says which.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export const strip = (rooms, doors) => `<aside class="next-door" aria-labelledby="next-door"><h2 id="next-door">Next door</h2><div>${doors.map((d) => `<a href="/${d}/"><img src="/${d}/card.jpg" width="1200" height="630" alt="" loading="lazy" decoding="async"><b>${escape(rooms[d])}</b></a>`).join("")}</div></aside>`;

// after the page's own main, so it can't get in the way of how the page is laid out
export function nextDoor(html, rooms, doors) {
  const end = html.lastIndexOf("</main>");
  if (end < 0 || html.includes('class="next-door"')) return html;
  const at = end + "</main>".length;
  return (html.slice(0, at) + "\n" + strip(rooms, doors) + html.slice(at)).replace("</head>", '<link rel="stylesheet" href="/next-door.css">\n</head>');
}

export async function buildNextDoor(dist, { rooms, doors }) {
  for (const [page, to] of Object.entries(doors)) {
    const file = path.join(dist, page, "index.html"), html = await readFile(file, "utf8"), next = nextDoor(html, rooms, to);
    if (next === html) throw new Error(`no room for a strip on /${page}/`);
    await writeFile(file, next);
  }
}
