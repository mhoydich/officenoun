// Checks Tools/connect.mjs against a small stand-in for App Store Connect. Never contacts Apple.
import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, verify } from "node:crypto";
import { AppleError, connect, credentials, findApp, findBundleId, finish, prepare, project, status, token } from "../Tools/connect.mjs";

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const pem = privateKey.export({ type: "pkcs8", format: "pem" });
const creds = { keyId: "KEY1234567", issuerId: "11111111-2222-3333-4444-555555555555", key: privateKey };
const settings = { bundleId: "xyz.officenoun.tv", inside: ["xyz.officenoun.tv.widget"], version: "1.0.0" };
const bundleIds = () => [settings.bundleId, ...settings.inside].map((identifier, i) => ({ id: `b${i}`, attributes: { identifier } }));
const app = { type: "apps", id: "900", attributes: { name: "Office Noun", bundleId: "xyz.officenoun.tv" } };
const group = { type: "betaGroups", id: "g1", attributes: { name: "The office" } };
const owner = { type: "users", id: "u1", attributes: { username: "Owner@Example.com", firstName: "Pat", lastName: "Example" } };
const build = (processingState, internalBuildState, version = "301", platform = "IOS") =>
  ({ type: "builds", id: `build-${version}`, attributes: { version, processingState }, platform, internalBuildState });

/** Just enough of Apple's API to tell a right call from a wrong one. `builds` may change from look to look. */
function apple({ bundleIds = [], apps = [], betaGroups = [], testers = [], builds = () => [], uploads = [], notes = [], fail = [] } = {}) {
  const calls = [];
  const state = { bundleIds, apps, betaGroups, testers, notes };
  let looks = 0;
  const reply = (code, body) => new Response(body === undefined ? null : JSON.stringify(body), { status: code });
  const fetcher = async (url, { method, headers, body }) => {
    const { pathname, searchParams: query } = new URL(url);
    const sent = body ? JSON.parse(body) : null;
    calls.push({ method, path: pathname, query: Object.fromEntries(query), sent, headers });
    const broken = fail.shift();
    if (broken instanceof Error) throw broken;
    if (broken) return reply(broken, { errors: [{ status: String(broken), code: "TEST", detail: "made to fail for owner@example.com" }] });
    const { data } = sent ?? {};
    const keep = (list, id) => { const made = { type: data.type, id, attributes: data.attributes }; list.push(made); return reply(201, { data: made }); };
    switch (`${method} ${pathname}`) {
      // Apple matches the start of the identifier, not the whole of it.
      case "GET /v1/bundleIds": return reply(200, { data: state.bundleIds.filter(b => b.attributes.identifier.startsWith(query.get("filter[identifier]"))) });
      case "POST /v1/bundleIds": return keep(state.bundleIds, "b1");
      case "GET /v1/apps": return reply(200, { data: state.apps });
      case "GET /v1/betaGroups": return reply(200, { data: state.betaGroups });
      case "POST /v1/betaGroups": return keep(state.betaGroups, "g1");
      case "GET /v1/users": return reply(200, { data: query.get("filter[roles]") === "ACCOUNT_HOLDER" ? [owner] : [] });
      case "GET /v1/betaTesters": return reply(200, { data: state.testers.filter(t =>
        (!query.get("filter[email]") || t.attributes.email.toLowerCase().includes(query.get("filter[email]").toLowerCase()))
        && (!query.get("filter[betaGroups]") || t.groups.includes(query.get("filter[betaGroups]")))) });
      case "POST /v1/betaTesters":
        state.testers.push({ type: "betaTesters", id: "t1", attributes: { ...data.attributes, state: "NOT_INVITED" }, groups: data.relationships.betaGroups.data.map(g => g.id) });
        return reply(201, { data: state.testers.at(-1) });
      case "POST /v1/betaGroups/g1/relationships/betaTesters":
        for (const { id } of data) state.testers.find(t => t.id === id).groups.push("g1");
        return reply(204);
      case "GET /v1/builds": {
        const list = builds(++looks).filter(b => b.platform === query.get("filter[preReleaseVersion.platform]")
          && (!query.get("filter[version]") || b.attributes.version === query.get("filter[version]")));
        const included = query.get("include") !== "buildBetaDetail" ? undefined
          : list.map(b => ({ type: "buildBetaDetails", id: b.id, attributes: { internalBuildState: b.internalBuildState } }));
        return reply(200, { data: list.slice(0, Number(query.get("limit"))), included });
      }
      case "GET /v1/apps/900/buildUploads": return reply(200, { data: uploads });
      case "GET /v1/builds/build-301/betaBuildLocalizations": return reply(200, { data: state.notes });
      case "POST /v1/betaBuildLocalizations": return reply(201, { data });
      case "PATCH /v1/betaBuildLocalizations/n1": return reply(200, { data });
      default: return reply(404, { errors: [{ code: "NOT_FOUND", detail: `${method} ${pathname}` }] });
    }
  };
  const said = [];
  const waits = [];
  return {
    client: connect({ creds, fetcher, wait: async () => {} }), calls, state, said, waits,
    say: line => said.push(line),
    wait: async ms => { waits.push(ms); },
    writes: () => calls.filter(c => c.method !== "GET"),
  };
}
const ready = { apps: [app], betaGroups: [group] };

test("the token is signed the way Apple asks and lasts under 20 minutes", () => {
  const now = Date.UTC(2026, 11, 28);
  const [head, body, signature] = token(creds, now).split(".");
  const read = part => JSON.parse(Buffer.from(part, "base64url"));
  assert.deepEqual(read(head), { alg: "ES256", kid: "KEY1234567", typ: "JWT" });
  const claims = read(body);
  assert.equal(claims.iss, creds.issuerId);
  assert.equal(claims.aud, "appstoreconnect-v1");
  assert.equal(claims.iat, now / 1000);
  assert(claims.exp - claims.iat <= 20 * 60);
  const raw = Buffer.from(signature, "base64url");
  assert.equal(raw.length, 64);
  assert(verify("sha256", Buffer.from(`${head}.${body}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, raw));
});

test("credentials name what is missing and never repeat the key", () => {
  assert.throws(() => credentials({}), /ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH or ASC_KEY_P8/);
  const env = { ASC_KEY_ID: "K", ASC_ISSUER_ID: "I" };
  assert.throws(() => credentials({ ...env, ASC_KEY_P8: "s3cret-not-a-key" }), error =>
    /isn't a readable/.test(error.message) && !error.message.includes("s3cret"));
  assert.equal(credentials({ ...env, ASC_KEY_P8: pem }).key.asymmetricKeyType, "ec");
  assert.equal(credentials({ ...env, ASC_KEY_P8: pem.replace(/\n/g, "\\n") }).key.asymmetricKeyType, "ec");
  assert.equal(credentials({ ...env, ASC_KEY_PATH: "/somewhere.p8" }, () => pem).keyId, "K");
  // The path has the key's number in it, and somebody's name.
  assert.throws(() => credentials({ ...env, ASC_KEY_PATH: "/Users/somebody/AuthKey_ABC123.p8" }), { message: "There's no readable App Store Connect .p8 key where ASC_KEY_PATH says." });
  const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" });
  assert.throws(() => credentials({ ...env, ASC_KEY_P8: rsa }), /isn't an App Store Connect key/);
});

test("a longer identifier that starts the same way is not ours", async () => {
  const ids = apple({ bundleIds: [{ id: "x", attributes: { identifier: "xyz.officenoun.tv.tests" } }] });
  assert.equal(await findBundleId(ids.client, settings.bundleId), null);
  const apps = apple({ apps: [{ id: "1", attributes: { bundleId: "xyz.officenoun.tvx" } }] });
  assert.equal(await findApp(apps.client, settings.bundleId), null);
});

test("prepare registers the app and its widget, then stops where Apple needs a person", async () => {
  const fake = apple();
  assert.equal(await prepare(fake.client, settings, fake.say), false);
  assert.deepEqual(fake.writes().map(c => c.path), ["/v1/bundleIds", "/v1/bundleIds"]);
  assert.deepEqual(fake.writes().map(c => c.sent.data.attributes), [
    { identifier: "xyz.officenoun.tv", name: "Office Noun", platform: "IOS" },
    { identifier: "xyz.officenoun.tv.widget", name: "Office Noun widget", platform: "IOS" },
  ]);
  assert.match(fake.said.join("\n"), /Apple only lets a person make one/);
  // Somebody made only the app's by hand, so only the widget's is missing.
  const half = apple({ bundleIds: bundleIds().slice(0, 1) });
  await prepare(half.client, settings, half.say);
  assert.deepEqual(half.writes().map(c => c.sent.data.attributes.identifier), ["xyz.officenoun.tv.widget"]);
});

test("prepare makes one group that gets every build, invites the owner, and changes nothing the second time", async () => {
  const fake = apple({ apps: [app] });
  assert.equal(await prepare(fake.client, settings, fake.say), true);
  const made = fake.writes().find(c => c.path === "/v1/betaGroups").sent.data;
  assert.deepEqual(made.attributes, { name: "The office", isInternalGroup: true, hasAccessToAllBuilds: true });
  assert.deepEqual(made.relationships.app.data, { type: "apps", id: "900" });
  const invited = fake.writes().find(c => c.path === "/v1/betaTesters").sent.data;
  assert.deepEqual(invited.attributes, { email: "Owner@Example.com", firstName: "Pat", lastName: "Example" });
  assert.deepEqual(invited.relationships.betaGroups.data, [{ type: "betaGroups", id: "g1" }]);
  const before = fake.writes().length;
  assert.equal(await prepare(fake.client, settings, fake.say), true);
  assert.equal(fake.writes().length, before);
});

test("an owner who already tests something else joins the group instead of being made twice", async () => {
  const fake = apple({ ...ready, bundleIds: bundleIds(),
    testers: [{ type: "betaTesters", id: "t9", attributes: { email: "owner@example.com", state: "INSTALLED" }, groups: [] }] });
  await prepare(fake.client, settings, fake.say);
  assert.deepEqual(fake.writes().map(c => c.path), ["/v1/betaGroups/g1/relationships/betaTesters"]);
  assert.deepEqual(fake.writes()[0].sent, { data: [{ type: "betaTesters", id: "t9" }] });
});

test("status only reads, and is ready once a build would reach someone", async () => {
  const both = { bundleIds: bundleIds() }, noWidget = { bundleIds: bundleIds().slice(0, 1) };
  for (const [world, expected] of [[{}, false], [both, false], [{ ...both, apps: [app] }, false], [{ ...noWidget, ...ready }, false], [{ ...both, ...ready }, true]]) {
    const fake = apple({ ...world, builds: () => [build("VALID", "IN_BETA_TESTING")],
      testers: [{ type: "betaTesters", id: "t1", attributes: { email: "owner@example.com", state: "NOT_INVITED" }, groups: ["g1"] }] });
    assert.equal(await status(fake.client, settings, fake.say), expected);
    assert.equal(fake.writes().length, 0);
    if (world.bundleIds?.length === 1) assert.match(fake.said.join("\n"), /widget isn't registered yet/);
    if (expected) assert.match(fake.said.join("\n"), /The office, 1 not invited\.[^]*Newest ios build: 301, valid/);
  }
});

test("finish waits for Apple, writes the notes once, and ends when testers can install it", async () => {
  const story = [[], [build("PROCESSING", "PROCESSING")], [build("PROCESSING", "PROCESSING")],
    [build("VALID", "READY_FOR_BETA_TESTING")], [build("VALID", "IN_BETA_TESTING")]];
  const fake = apple({ ...ready, builds: look => story[look - 1] });
  await finish(fake.client, settings, "ios", "301", "Try The Walls.", fake.say, { wait: fake.wait });
  assert.equal(fake.waits.length, 4);
  assert.equal(fake.writes().length, 1);
  const [note] = fake.writes();
  assert.equal(note.path, "/v1/betaBuildLocalizations");
  assert.deepEqual(note.sent.data.attributes, { locale: "en-US", whatsNew: "Try The Walls." });
  assert.deepEqual(note.sent.data.relationships.build.data, { type: "builds", id: "build-301" });
  const ask = fake.calls.find(c => c.path === "/v1/builds").query;
  assert.deepEqual([ask["filter[preReleaseVersion.platform]"], ask["filter[preReleaseVersion.version]"], ask["filter[version]"]], ["IOS", "1.0.0", "301"]);
  assert.deepEqual(fake.said, [
    "ios 1.0.0 (301): Apple hasn't listed it yet.",
    "ios 1.0.0 (301): Apple is processing it.",
    "ios 1.0.0 (301): processed, going out to testers.",
    "ios 1.0.0 (301) is in TestFlight.",
  ]);
});

test("finish rewrites notes that are already there", async () => {
  const fake = apple({ ...ready, builds: () => [build("VALID", "IN_BETA_TESTING")],
    notes: [{ id: "n1", attributes: { locale: "en-US", whatsNew: "" } }] });
  await finish(fake.client, settings, "ios", "301", "New words.", fake.say);
  assert.deepEqual(fake.writes().map(c => `${c.method} ${c.path}`), ["PATCH /v1/betaBuildLocalizations/n1"]);
});

test("the build with our own coin in it says so, and has to stay with our own testers", async () => {
  const sent = async audience => {
    const kept = build("VALID", "IN_BETA_TESTING");
    if (audience) kept.attributes.buildAudienceType = audience;
    const fake = apple({ ...ready, builds: () => [kept] });
    await finish(fake.client, settings, "ios", "301", "Try the coin.", fake.say, { coin: true });
    return fake.writes()[0].sent.data.attributes.whatsNew;
  };
  assert.match(await sent("INTERNAL_ONLY"), /^For our own phones only\.[^]*\n\nTry the coin\.$/);
  await assert.rejects(sent("APP_STORE_ELIGIBLE"), /would let it go further[^]*Don't send it/);
  await assert.rejects(sent(), /doesn't say it stops there/);
});

test("finish gives Apple's own reason when an upload is turned away", async () => {
  const failed = [{ attributes: { state: { state: "FAILED", errors: [{ code: "90683", description: "Missing purpose string. Write to help@apple.com." }] } } }];
  for (const builds of [() => [], () => [build("INVALID", "PROCESSING_EXCEPTION")]]) {
    const fake = apple({ ...ready, builds, uploads: failed });
    await assert.rejects(finish(fake.client, settings, "ios", "301", "", fake.say), error => {
      assert.equal(error.message, "Apple turned down ios 1.0.0 (301).\n90683: Missing purpose string. Write to (an email address)");
      return true;
    });
  }
  const silent = apple({ ...ready, builds: () => [build("FAILED", "PROCESSING")] });
  await assert.rejects(finish(silent.client, settings, "ios", "301", "", silent.say), /turned down[^]*sent the account holder an email/);
});

test("finish stops for anything waiting won't fix, and gives up without calling a build lost", async () => {
  const options = fake => ({ wait: fake.wait, every: 10, limit: 30 });
  const stuck = apple({ ...ready, builds: () => [build("VALID", "MISSING_EXPORT_COMPLIANCE")] });
  await assert.rejects(finish(stuck.client, settings, "ios", "301", "", stuck.say), /answer about encryption/);
  const slow = apple({ ...ready, builds: () => [build("PROCESSING", "PROCESSING")] });
  await assert.rejects(finish(slow.client, settings, "ios", "301", "", slow.say, options(slow)), /isn't lost/);
  assert.equal(slow.waits.length, 3);
  const nobody = apple({ apps: [app] });
  await assert.rejects(finish(nobody.client, settings, "ios", "301", "", nobody.say), /tester group/);
  await assert.rejects(finish(slow.client, settings, "watch", "301", "", slow.say), /ios, tvos or macos/);
  await assert.rejects(finish(slow.client, settings, "constructor", "301", "", slow.say), /ios, tvos or macos/);
});

test("reads are retried, and a write that may have landed is not sent twice", async () => {
  const flaky = apple({ ...ready, fail: [429, 503, new TypeError("fetch failed")] });
  assert.equal((await findApp(flaky.client, settings.bundleId)).id, "900");
  assert.equal(flaky.calls.length, 4);
  for (const broken of [new TypeError("fetch failed"), 500]) {
    const fake = apple({ fail: [broken] });
    await assert.rejects(fake.client.post("/v1/bundleIds", { attributes: {} }));
    assert.equal(fake.calls.length, 1);
  }
});

test("nothing printed carries a token, a name or an email address", async () => {
  const fake = apple({ apps: [app] });
  await prepare(fake.client, settings, fake.say);
  await prepare(fake.client, settings, fake.say);
  await status(fake.client, settings, fake.say);
  const errors = [];
  const refused = apple({ fail: [403] });
  await findApp(refused.client, settings.bundleId).catch(error => errors.push(error));
  assert(errors[0] instanceof AppleError);
  assert.match(errors[0].message, /403 to GET \/v1\/apps: TEST: made to fail for \(an email address\)/);
  assert.doesNotMatch([...fake.said, ...errors.map(e => e.message)].join("\n"), /eyJ|Pat|example\.com/i);
});

test("the project file has the settings the uploader needs", () => {
  const found = project();
  assert.equal(found.bundleId, "xyz.officenoun.tv");
  assert.deepEqual(found.inside, ["xyz.officenoun.tv.widget"]);
  assert.match(found.version, /^\d+\.\d+\.\d+$/);
});
