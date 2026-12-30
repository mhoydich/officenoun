// When did each page last really change? Git knows, if it's asked for the whole story: GitHub hands the build one commit, and in
// that every file looks as if it changed today. Where nobody knows, there's no date. None is better than a wrong one.
import { execFileSync } from "node:child_process";
import { routesOf } from "./indexnow.mjs";

/* every file and the time of the newest commit that touched it */
export function fileDates(root, fetch = Boolean(process.env.CI)) {
  const git = (...args) => execFileSync("git", ["-c", "core.quotepath=off", ...args], { cwd: root, encoding: "utf8", maxBuffer: 2 ** 27, timeout: 60000, stdio: ["ignore", "pipe", "ignore"] });
  try {
    if (git("rev-parse", "--is-shallow-repository").trim() === "true") {
      if (!fetch) return new Map(); // never on somebody's own computer
      git("fetch", "--quiet", "--no-tags", "--unshallow", "--filter=blob:none", "origin", "main"); // history without media
      if (git("rev-parse", "--is-shallow-repository").trim() === "true") return new Map();
    }
    const dates = new Map(); let at = "";
    for (const line of git("log", "--no-renames", "--name-only", "--format=%x01%cI").split("\n")) {
      if (line[0] === "\x01") at = line.slice(1); else if (line && !dates.has(line)) dates.set(line, at);
    }
    return dates;
  } catch { return new Map(); }
}

/* the same, page by page. `daily` pages really are new every day, so they say today */
export function changed(dates, routes, daily = [], today = "") {
  const out = new Map();
  for (const [file, at] of dates) for (const r of routesOf(file, routes)) if (!out.has(r) || Date.parse(out.get(r)) < Date.parse(at)) out.set(r, at);
  if (dates.size && today) for (const r of daily) if (routes.includes(r)) out.set(r, today);
  return out;
}
