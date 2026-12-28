// The home desk borrows the site's Nouns, stamp carvings and public bulletin.
// Only the homepage loads this script. The small dock needs none of the artwork.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Script } from "node:vm";
import { svgToGrid } from "./png.mjs";

export async function buildLongDesk(root) {
  const read = (name) => readFile(path.join(root, name), "utf8");
  const source = (name) => read("src/long-desk/" + name);
  // The first ten Nouns are SVGs. Pack their 32x32 cells as rows of letters.
  const handmade = {};
  for (let day = 1; day <= 10; day++) {
    const noun = globalThis.OfficeNoun.forDay(day);
    const grid = svgToGrid(await read("public/" + noun.svgPath));
    const palette = [...new Set(grid.flat().filter(Boolean))];
    if (!palette.length) throw new Error("Missing office art for " + noun.name);
    const rows = grid.map((row) => row.map((c) => c ? String.fromCharCode(65 + palette.indexOf(c)) : ".").join(""));
    handmade[noun.name] = [palette, rows];
  }

  const { blocks } = JSON.parse(await read("data/block.json"));
  const news = blocks.find((b) => b.id === "officenoun").things
    .filter((t) => t.say && !t.hold && /^https:\/\/officenoun\.xyz\//.test(t.url))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14)
    .map(({ name, url, date, opens }) => ({ name, url, date, opens }));

  // /stamps/ is self-contained. Reuse just the canvas drawings, never its app or input handlers.
  const page = await read("public/stamps/index.html");
  const start = page.indexOf("function petal("), end = page.indexOf("const TRAYS=", start);
  const carving = page.slice(start, end).replace('month:"short",day:"numeric",year:"numeric"', 'month:"short",day:"numeric",year:"numeric",timeZone:"UTC"');
  if (start < 0 || end < start || !carving.includes("const LIB=[]")) throw new Error("Check the stamp drawing library");
  const stamps = `(() => {\n${carving}\nreturn LIB;\n})()`;
  const files = ["kit", "window", "nouns", "things", "stamps", "duet", "room", "desk", "card", "start"];
  const parts = await Promise.all(files.map((file) => source(file + ".js")));
  const body = parts.join("\n")
    .replace("/*{handmade}*/{}", () => JSON.stringify(handmade))
    .replace("/*{stamps}*/[]", () => stamps)
    .replace("/*{news}*/[]", () => JSON.stringify(news));
  if (body.includes("/*{") || !news.length) throw new Error("Incomplete long desk");
  const script = `(() => {\n"use strict";\n${body}\n})();\n`;
  new Script(script, { filename: "long-desk.js" });
  const template = `<template id="long-desk-template">\n<style>\n${await source("desk.css")}</style>\n${await source("page.html")}</template>`;
  return { template, script };
}
