// /magazine/: Office Noun Quarterly · Issue 01 ("The 2027 Desk")
// 16-page press-ready print magazine (8.5x11in trim, 0.125in bleed, saddle-stitch, CC0).
// Whole Office Nouns only (zero standalone noggles).
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { paths, staffData } from "./new-starters.mjs";
import { ISSUE_META } from "./magazine-render.mjs";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const noun = (staff, n, cls = "noun") =>
  `<svg class="${cls}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${paths(staff, n)}</svg>`;

export function openMagazine(meta = ISSUE_META, sizes = {}) {
  return {
    page: "https://officenoun.xyz/magazine/",
    title: meta.title,
    subtitle: meta.subtitle,
    issue: meta.issue,
    checked: meta.checked,
    pages: meta.pages,
    trimInches: meta.trimInches,
    bleedInches: meta.bleedInches,
    binding: meta.binding,
    license: meta.license,
    downloads: [
      {
        id: "press-bleed",
        label: "Press-ready full-bleed PDF (8.75 x 11.25 in, 16 pp)",
        url: "https://officenoun.xyz/magazine/office-noun-issue-01-press-bleed.pdf",
        bytes: sizes.bleed ?? null,
        for: "Mixam, Lulu and commercial saddle-stitch printers (0.125 in bleed on all sides)"
      },
      {
        id: "us-letter",
        label: "US Letter home-print PDF (8.5 x 11 in, 16 pp)",
        url: "https://officenoun.xyz/magazine/office-noun-issue-01-letter.pdf",
        bytes: sizes.letter ?? null,
        for: "Home printers, iPad reading and local copy shops"
      }
    ],
    toc: meta.toc
  };
}

export function renderMagazinePage(template, staff, sizes = {}) {
  const host = { head: "index card", body: "blue sky", glasses: "square-teal" };
  const coverNouns = [
    { label: "Exits", noun: { head: "wallsafe", body: "red", glasses: "square-black" } },
    { label: "Get in", noun: { head: "paintbrush", body: "green", glasses: "square-teal" } },
    { label: "9-to-5", noun: { head: "watch", body: "computerblue", glasses: "square-honey" } },
    { label: "Pathways", noun: { head: "earth", body: "purple", glasses: "square-orange" } },
    { label: "Squads", noun: { head: "owl", body: "blue sky", glasses: "square-teal" } },
    { label: "Markdown", noun: { head: "pencil tip", body: "grayscale 8", glasses: "square-fullblack" } }
  ];
  const kb = (b) => b ? `${Math.round(b / 1024)} KB` : "PDF";

  const slots = {
    HOSTNOUN: noun(staff, host, "noun brand-noun"),
    COVERTILES: coverNouns.map((c) => `<div class="cover-tile">${noun(staff, c.noun)}<span>${esc(c.label)}</span></div>`).join(""),
    BLEEDKB: esc(kb(sizes.bleed)),
    LETTERKB: esc(kb(sizes.letter)),
    TOCITEMS: ISSUE_META.toc.map((t) =>
      `<li><span class="pnum">${esc(t.page)}</span><div><a href="${esc(t.route)}">${esc(t.title)}</a><span class="psec">${esc(t.section)}</span></div></li>`
    ).join("\n")
  };

  const html = template.replace(/\{\{([A-Z0-9]+)\}\}/g, (all, name) => {
    if (!Object.hasOwn(slots, name)) throw new Error(`magazine: unknown slot ${all}`);
    return slots[name];
  });
  if (/\{\{|undefined|NaN/.test(html)) throw new Error("magazine: unfinished page");
  return html;
}

export async function buildMagazine(root, dist) {
  const [template, billion, bleedStat, letterStat] = await Promise.all([
    readFile(path.join(root, "src/magazine.template.html"), "utf8"),
    readFile(path.join(root, "public/billion/data.js"), "utf8"),
    stat(path.join(root, "public/magazine/office-noun-issue-01-press-bleed.pdf")),
    stat(path.join(root, "public/magazine/office-noun-issue-01-letter.pdf"))
  ]);
  const sizes = { bleed: bleedStat.size, letter: letterStat.size };
  await mkdir(path.join(dist, "magazine"), { recursive: true });
  await writeFile(path.join(dist, "magazine/index.html"), renderMagazinePage(template, staffData(billion), sizes));
  await writeFile(path.join(dist, "magazine/magazine.json"), JSON.stringify(openMagazine(ISSUE_META, sizes), null, 2) + "\n");
}
