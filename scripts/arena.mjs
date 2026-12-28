// Produce editorial drafts only. No authentication, network requests, or writes.
// Without a confirmed numeric channel ID, drafts have no target at all.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const positive = value => Number.isSafeInteger(value) && value > 0;
function reference(href) {
  const url = new URL(href);
  const record = url.hostname === "commons.wikimedia.org" && url.pathname.startsWith("/wiki/File:");
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
      (!record && /\.(?:jpe?g|png|webp|gif|svg|mov|mp[34]|zip|csv)$/i.test(url.pathname))) {
    throw Error("Expected a public source page or a cited document.");
  }
  return url.href;
}

export function packet(manifest) {
  const keys = new Set(), destinations = new Set();
  const channels = [manifest.board, ...manifest.shelves].map(entry => {
    const { key, title, about, channel } = entry;
    if (!/^[a-z][a-z0-9-]*$/.test(key) || keys.has(key) || !title || !about) throw Error("Invalid or duplicate shelf.");
    keys.add(key);
    if (channel !== null && (!positive(channel) || destinations.has(channel))) throw Error("Verify the channel ID for " + key + ".");
    if (channel) destinations.add(channel);
    const board = entry === manifest.board;
    const references = board ? [] : [...entry.links];
    if (entry.paper && !board) references.unshift({ href: entry.paper, label: title, by: "Office Noun" });
    const urls = new Set();
    const blocks = [];
    for (const item of references) {
      if (item.localOnly) continue;
      const href = reference(item.href);
      if (urls.has(href)) continue;
      urls.add(href);
      if (!item.by || !item.label) throw Error("Missing credit in " + key + ".");
      // A bare URL can trigger a file import or an automatic screenshot.
      // A citation with a link is a Text block, even for a paper served as a PDF.
      const value = item.label + " — " + item.by + "\n\n[Open the source](<" + href + ">)";
      blocks.push({
        title: item.label, value, metadata: { office_source: href }, silent: true,
        ...(channel ? { channels: [{ id: channel }] } : {})
      });
    }
    return {
      key, channel,
      proposal: {
        title, visibility: board ? "public" : "closed",
        description: about + (board ? "" : " Selected by the Office Noun bots."),
        metadata: { office_list: key }
      },
      blocks
    };
  });
  return { version: 1, status: "draft", channels };
}

export function review(plan) {
  const lines = [
    "# Office Noun on Are.na", "",
    "These are drafts. No channel has been created by this file. Check for an existing shelf first.",
    "Use a profile that identifies the Office Noun bots. Review each citation against the original, then add one at a time. Skip any source already filed there.",
    "For the public desk prompt, name a moderator and agree on removal and credit handling before inviting submissions.", ""
  ];
  for (const { proposal, channel, blocks } of plan.channels) {
    lines.push("## " + proposal.title, "", proposal.description, "",
      (proposal.visibility === "closed" ? "Public reading, collaborators contribute." : "Open to contributions on Are.na.") +
      (channel ? " Channel " + channel + "." : " No destination assigned."), "");
    for (const block of blocks) lines.push("- [" + block.value.split("\n")[0] + "](<" + block.metadata.office_source + ">)");
    if (blocks.length) lines.push("");
  }
  return lines.join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== "--json")) throw Error("Use node scripts/arena.mjs [--json]. This command only prepares drafts.");
  const plan = packet(JSON.parse(readFileSync(new URL("../public/shelf/sources.json", import.meta.url), "utf8")));
  console.log(args[0] ? JSON.stringify(plan, null, 2) : review(plan));
}
