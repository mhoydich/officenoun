// Talk to App Store Connect about Office Noun: is the account ready for a build,
// and can testers install the one we sent? Needs Node 20 or later and nothing else.
//
//   node Tools/connect.mjs status                     what exists and what's missing (changes nothing)
//   node Tools/connect.mjs prepare                    register the app IDs, make the tester group, invite the owner
//   node Tools/connect.mjs finish <platform> <build>  add "What to Test" and wait until testers can install it
//
// With OFFICE_COIN=1, finish expects the build that has our own coin in it, and checks Apple is keeping it to our own testers.
// An iPhone build without it can go to people outside, so that one gets the note in Release/Outside.
//
// Reads ASC_KEY_ID, ASC_ISSUER_ID and either ASC_KEY_PATH or ASC_KEY_P8. This repository's run logs
// are public, so nothing here prints the key, a tester's name or an email address.
import { createPrivateKey, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as pause } from "node:timers/promises";

const API = "https://api.appstoreconnect.apple.com";
const GROUP = "The office";
export const LOCALE = "en-US";
export const PLATFORMS = { ios: "IOS", tvos: "TV_OS", macos: "MAC_OS" };

const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");

/** Apple wants an ES256 token that lasts 20 minutes at most. */
export function token({ keyId, issuerId, key }, now = Date.now()) {
  const issued = Math.floor(now / 1000);
  const head = encode({ alg: "ES256", kid: keyId, typ: "JWT" });
  const body = encode({ iss: issuerId, iat: issued, exp: issued + 15 * 60, aud: "appstoreconnect-v1" });
  const signature = sign("sha256", Buffer.from(`${head}.${body}`), { key, dsaEncoding: "ieee-p1363" });
  return `${head}.${body}.${signature.toString("base64url")}`;
}

/** Read the three credentials, and say which one is missing without repeating any of them. */
export function credentials(env = process.env, read = path => readFileSync(path, "utf8")) {
  const missing = ["ASC_KEY_ID", "ASC_ISSUER_ID"].filter(name => !env[name]?.trim());
  if (!env.ASC_KEY_PATH && !env.ASC_KEY_P8?.trim()) missing.push("ASC_KEY_PATH or ASC_KEY_P8");
  if (missing.length) throw new Error(`Missing ${missing.join(", ")}.`);
  let key;
  try {
    const pem = env.ASC_KEY_PATH ? read(env.ASC_KEY_PATH) : env.ASC_KEY_P8;
    key = createPrivateKey(pem.replace(/\\n/g, "\n").trim() + "\n");
  } catch {
    // The path isn't repeated either. Apple puts the key's number in the file's name.
    throw new Error(env.ASC_KEY_PATH ? "There's no readable App Store Connect .p8 key where ASC_KEY_PATH says." : "That isn't a readable App Store Connect .p8 key.");
  }
  if (key.asymmetricKeyType !== "ec") throw new Error("That key isn't an App Store Connect key.");
  return { keyId: env.ASC_KEY_ID.trim(), issuerId: env.ASC_ISSUER_ID.trim(), key };
}

export const hideEmails = text => text.replace(/[^\s"'<>@]+@[^\s"'<>@]+/g, "(an email address)");

export class AppleError extends Error {
  constructor(status, method, path, errors) {
    // When it turns a version down, what's really wrong is tucked inside the error.
    const all = errors.flatMap(e => [e, ...Object.values(e.meta?.associatedErrors ?? {}).flat()]);
    const said = all.map(e => [e.code, e.detail || e.title].filter(Boolean).join(": ")).join(" / ");
    super(`Apple answered ${status} to ${method} ${path.split("?")[0]}${said ? `: ${hideEmails(said)}` : ""}`);
    this.status = status;
  }
}

export function connect({ creds, api = API, fetcher = fetch, wait = pause, tries = 4 }) {
  async function call(method, path, body) {
    for (let attempt = 1; ; ++attempt) {
      let response;
      let text;
      try {
        response = await fetcher(api + path, {
          method,
          headers: { authorization: `Bearer ${token(creds)}`, ...(body ? { "content-type": "application/json" } : {}) },
          body: body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(30_000),
        });
        text = await response.text();
      } catch (error) {
        // A write may have landed before the line dropped, so only a read is asked again.
        if (method !== "GET" || attempt >= tries) throw error;
        await wait(2_000 * attempt);
        continue;
      }
      let json = {};
      try { json = text ? JSON.parse(text) : {}; } catch { /* a gateway page, not an answer */ }
      if (response.ok) return json;
      const again = response.status === 429 || (method === "GET" && response.status >= 500);
      if (again && attempt < tries) {
        await wait(2_000 * attempt);
        continue;
      }
      throw new AppleError(response.status, method, path, json.errors ?? []);
    }
  }
  return {
    get: (path, query) => call("GET", query ? `${path}?${new URLSearchParams(query)}` : path),
    post: (path, data, included) => call("POST", path, { data, included }),
    patch: (path, data) => call("PATCH", path, { data }),
    remove: path => call("DELETE", path),
  };
}

// --- looking things up ---

export async function findBundleId(apple, identifier) {
  // The filter also returns longer identifiers that start the same way.
  const { data } = await apple.get("/v1/bundleIds", { "filter[identifier]": identifier, limit: "200" });
  return data.find(item => item.attributes.identifier === identifier) ?? null;
}

export async function findApp(apple, bundleId) {
  const { data } = await apple.get("/v1/apps", { "filter[bundleId]": bundleId, limit: "200" });
  return data.find(item => item.attributes.bundleId === bundleId) ?? null;
}

export async function findGroup(apple, app) {
  const { data } = await apple.get("/v1/betaGroups", { "filter[app]": app.id, "filter[isInternalGroup]": "true", limit: "200" });
  return data.find(item => item.attributes.name === GROUP) ?? null;
}

async function findTester(apple, email, query = {}) {
  const { data } = await apple.get("/v1/betaTesters", { "filter[email]": email, limit: "200", ...query });
  return data.find(item => item.attributes.email?.toLowerCase() === email.toLowerCase()) ?? null;
}

// --- the project's own settings ---

export function project(text = readFileSync(fileURLToPath(new URL("../project.yml", import.meta.url)), "utf8")) {
  const field = name => {
    const found = text.match(new RegExp(`^\\s+${name}:\\s*"?([^"\\n]+?)"?\\s*$`, "m"));
    if (!found) throw new Error(`project.yml has no ${name}.`);
    return found[1];
  };
  const bundleId = field("PRODUCT_BUNDLE_IDENTIFIER");
  // Anything that travels inside the app, like the widget, needs an identifier of its own at Apple. Tests don't.
  const all = [...text.matchAll(/^\s+PRODUCT_BUNDLE_IDENTIFIER:\s*"?([^"\n]+?)"?\s*$/gm)].map(found => found[1]);
  const inside = [...new Set(all)].filter(id => id.startsWith(`${bundleId}.`) && !id.endsWith(".tests"));
  return { bundleId, inside, version: field("MARKETING_VERSION") };
}

/** Every identifier Apple has to know before it will sign the app, with the name it's listed under. */
const identifiers = ({ bundleId, inside = [] }) => [
  [bundleId, "Office Noun"],
  ...inside.map(id => [id, `Office Noun ${id.slice(bundleId.length + 1).replaceAll(".", " ")}`]),
];

const platformOf = name => {
  if (!Object.hasOwn(PLATFORMS, name ?? "")) throw new Error("Say which platform: ios, tvos or macos.");
  return PLATFORMS[name];
};

export const NO_APP = bundleId =>
  `There's no app record for ${bundleId} yet. Apple only lets a person make one: App Store Connect, Apps, +, New App.`;
const NO_GROUP = `There's no "${GROUP}" tester group yet. "prepare" makes it.`;

// --- the commands ---

/** Says what's there, and answers true once a build would reach someone. */
export async function status(apple, settings, say) {
  let registered = true;
  for (const [identifier] of identifiers(settings)) {
    const found = await findBundleId(apple, identifier);
    say(found ? `App ID: ${identifier} is registered.` : `App ID: ${identifier} isn't registered yet. "prepare" does it.`);
    registered &&= Boolean(found);
  }
  const app = await findApp(apple, settings.bundleId);
  if (!app) {
    say(NO_APP(settings.bundleId));
    return false;
  }
  say(`App record: ${app.attributes.name}.`);
  const group = await findGroup(apple, app);
  if (!group) {
    say(NO_GROUP);
    return false;
  }
  const { data: testers } = await apple.get("/v1/betaTesters", { "filter[betaGroups]": group.id, limit: "200" });
  const counts = {};
  for (const { attributes } of testers) {
    const state = (attributes.state ?? "unknown").toLowerCase().replaceAll("_", " ");
    counts[state] = (counts[state] ?? 0) + 1;
  }
  say(`Tester group: ${GROUP}, ${Object.entries(counts).map(([state, count]) => `${count} ${state}`).join(", ") || "nobody in it yet"}.`);
  for (const [name, platform] of Object.entries(PLATFORMS)) {
    const { data: [latest] } = await apple.get("/v1/builds", {
      "filter[app]": app.id, "filter[preReleaseVersion.platform]": platform, sort: "-uploadedDate", limit: "1",
    });
    if (latest) say(`Newest ${name} build: ${latest.attributes.version}, ${latest.attributes.processingState.toLowerCase()}.`);
  }
  return registered;
}

export async function prepare(apple, settings, say) {
  for (const [identifier, name] of identifiers(settings)) {
    if (await findBundleId(apple, identifier)) {
      say(`App ID: ${identifier} is already registered.`);
      continue;
    }
    // Apple's own list has a UNIVERSAL value, but developers report it's refused here. IOS covers every platform.
    await apple.post("/v1/bundleIds", { type: "bundleIds", attributes: { identifier, name, platform: "IOS" } });
    say(`App ID: registered ${identifier}.`);
  }
  const app = await findApp(apple, settings.bundleId);
  if (!app) {
    say(NO_APP(settings.bundleId));
    return false;
  }
  let group = await findGroup(apple, app);
  if (group) {
    say(`Tester group: ${GROUP} is already there.`);
  } else {
    ({ data: group } = await apple.post("/v1/betaGroups", {
      type: "betaGroups",
      attributes: { name: GROUP, isInternalGroup: true, hasAccessToAllBuilds: true },
      relationships: { app: { data: { type: "apps", id: app.id } } },
    }));
    say(`Tester group: made ${GROUP}. Every new build goes to it by itself.`);
  }
  await inviteOwner(apple, group, say);
  return true;
}

/** Internal testers have to be people on the account, and the account holder always is. */
async function inviteOwner(apple, group, say) {
  const { data: [owner] } = await apple.get("/v1/users", { "filter[roles]": "ACCOUNT_HOLDER", limit: "1" });
  if (!owner) throw new Error("Apple didn't say who the account holder is.");
  const { username: email, firstName, lastName } = owner.attributes;
  if (await findTester(apple, email, { "filter[betaGroups]": group.id })) {
    say("Tester: the account holder is already in the group.");
    return;
  }
  const known = await findTester(apple, email);
  if (known) {
    await apple.post(`/v1/betaGroups/${group.id}/relationships/betaTesters`, [{ type: "betaTesters", id: known.id }]);
  } else {
    await apple.post("/v1/betaTesters", {
      type: "betaTesters",
      attributes: { email, firstName, lastName },
      relationships: { betaGroups: { data: [{ type: "betaGroups", id: group.id }] } },
    });
  }
  say("Tester: added the account holder. Apple emails the invitation when a build is ready.");
}

/** What Apple holds against an upload it turned away, in its own words. */
async function reasons(apple, app, platform, settings, build) {
  try {
    const { data: [upload] } = await apple.get(`/v1/apps/${app.id}/buildUploads`, {
      "filter[platform]": platform,
      "filter[cfBundleShortVersionString]": settings.version,
      "filter[cfBundleVersion]": build,
      sort: "-uploadedDate",
      limit: "1",
    });
    const result = upload?.attributes.state;
    if (result?.state !== "FAILED") return null;
    return (result.errors ?? []).map(e => hideEmails([e.code, e.description].filter(Boolean).join(": ")));
  } catch {
    return null; // Extra detail only. Not having it isn't a reason to stop waiting.
  }
}

async function writeNotes(apple, build, notes) {
  const { data } = await apple.get(`/v1/builds/${build.id}/betaBuildLocalizations`, { limit: "50" });
  const existing = data.find(item => item.attributes.locale === LOCALE);
  if (existing) {
    await apple.patch(`/v1/betaBuildLocalizations/${existing.id}`, {
      type: "betaBuildLocalizations", id: existing.id, attributes: { whatsNew: notes },
    });
  } else {
    await apple.post("/v1/betaBuildLocalizations", {
      type: "betaBuildLocalizations",
      attributes: { locale: LOCALE, whatsNew: notes },
      relationships: { build: { data: { type: "builds", id: build.id } } },
    });
  }
}

/** Goes at the top of the notes, so nobody picks this one for the store by mistake. */
export const OURS = "For our own phones only. This one has the office's coin in the gift shop, so it never goes to outside testers or the store.";

const STUCK = {
  MISSING_EXPORT_COMPLIANCE: "Apple wants an answer about encryption. ITSAppUsesNonExemptEncryption should have given it.",
  IN_EXPORT_COMPLIANCE_REVIEW: "Apple is reviewing its encryption answer.",
  PROCESSING_EXCEPTION: "Apple hit a problem processing it.",
  EXPIRED: "It has already expired.",
};

export async function finish(apple, settings, platformName, build, notes, say, { wait = pause, every = 30_000, limit = 60 * 60_000, coin = false } = {}) {
  const platform = platformOf(platformName);
  const app = await findApp(apple, settings.bundleId);
  if (!app) throw new Error(NO_APP(settings.bundleId));
  if (!await findGroup(apple, app)) throw new Error(NO_GROUP);
  const name = `${platformName} ${settings.version} (${build})`;
  let noted = !notes;
  let last = "";
  for (let waited = 0; ; waited += every) {
    const { data: [found], included = [] } = await apple.get("/v1/builds", {
      "filter[app]": app.id,
      "filter[preReleaseVersion.platform]": platform,
      "filter[preReleaseVersion.version]": settings.version,
      "filter[version]": build,
      include: "buildBetaDetail",
      limit: "1",
    });
    const processing = found?.attributes.processingState;
    if (!found || processing === "FAILED" || processing === "INVALID") {
      const why = await reasons(apple, app, platform, settings, build);
      if (why || found) {
        throw new Error([`Apple turned down ${name}.`, ...(why?.length ? why : ["It sent the account holder an email saying why."])].join("\n"));
      }
    }
    const state = included.find(item => item.type === "buildBetaDetails")?.attributes.internalBuildState;
    if (processing === "VALID") {
      if (!noted) {
        await writeNotes(apple, found, coin ? `${OURS}\n\n${notes}` : notes);
        noted = true;
      }
      if (state === "IN_BETA_TESTING") {
        const audience = found.attributes.buildAudienceType;
        if (coin && audience !== "INTERNAL_ONLY") {
          throw new Error(`${name} is in TestFlight, but Apple ${audience ? "would let it go further" : "doesn't say it stops there"}, and it has our own coin in it. Don't send it to outside testers or the store.`);
        }
        break;
      }
      if (Object.hasOwn(STUCK, state ?? "")) throw new Error(`${name} can't be tested yet. ${STUCK[state]}`);
    }
    const now = !found ? "Apple hasn't listed it yet" : processing === "VALID" ? "processed, going out to testers" : "Apple is processing it";
    if (waited >= limit) throw new Error(`Gave up waiting for ${name}: ${now}. It isn't lost. Run "finish" again later.`);
    if (now !== last) say(`${name}: ${now}.`);
    last = now;
    await wait(every);
  }
  say(`${name} is in TestFlight.`);
}

async function main([command, platformName, build]) {
  const say = line => console.log(line);
  const settings = project();
  if (!["status", "prepare", "finish"].includes(command)) {
    console.error("Usage: node Tools/connect.mjs status | prepare | finish <platform> <build>");
    return 2;
  }
  const apple = connect({ creds: credentials() });
  if (command === "status") return await status(apple, settings, say) ? 0 : 1;
  if (command === "prepare") return await prepare(apple, settings, say) ? 0 : 1;
  if (!/^\d+$/.test(build ?? "")) throw new Error("Say which build number to wait for.");
  const coin = Boolean(process.env.OFFICE_COIN);
  // Apple shows everybody who gets a build the same note, so ours can't go on one that might leave the office.
  const note = platformName === "ios" && !coin ? "Outside/WhatToTest.txt" : "WhatToTest.txt";
  const notes = readFileSync(fileURLToPath(new URL(`../Release/${note}`, import.meta.url)), "utf8").trim();
  await finish(apple, settings, platformName, build, notes, say, { coin });
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(code => { process.exitCode = code; }, error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
