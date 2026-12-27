/* this branch is one small station and nothing else, so building it is a copy */
import { cp, rm } from "node:fs/promises";
const root = new URL("../", import.meta.url);
await rm(new URL("dist/", root), { recursive: true, force: true });
await cp(new URL("public/", root), new URL("dist/", root), { recursive: true });
