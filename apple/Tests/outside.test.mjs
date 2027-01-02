// Checks Tools/outside.mjs, the words in Release/Outside, and which note a build gets, against a pretend Apple. Never contacts Apple.
//
// With ASC_SPEC=<openapi.oas.json>, which is Apple's own description of its API, every request is checked against that too.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { OURS, project } from "../Tools/connect.mjs";
import { listing } from "../Tools/listing.mjs";
import { main } from "../Tools/outside.mjs";
import { CONTACT, SIGN_IN, SOMEBODY, cutOffEverywhere, pretend, roomLeft, runWith } from "./pretend-apple.mjs";

const here = path => fileURLToPath(new URL(path, import.meta.url));
const read = path => readFileSync(here(path), "utf8").trim();
const settings = { ...project(), version: "1.1.0" };
const [invitation, note] = ["Description", "WhatToTest"].map(name => read(`../Release/Outside/${name}.txt`));
const { notes, marketingUrl, privacyPolicyUrl } = listing();

/** Runs a command the way a person would. In every test, nobody's invited, nothing's sent to the store, only send asks for a review, and look only looks. */
async function run(apple, command, options) {
  const before = apple.calls.length;
  const answer = await runWith(main, apple, command, { settings, ...options });
  for (const { method, path } of apple.calls.slice(before)) {
    assert.doesNotMatch(path, /^\/v1\/(betaTester|reviewSubmission)/);
    if (method === "GET") continue;
    assert.doesNotMatch(path, command.startsWith("send") ? /betaTester/ : /betaTester|betaAppReviewSubmission/);
    assert.doesNotMatch(command, /^look|^link$/);
  }
  return answer;
}

/** TestFlight with nothing filled in. The store's page has its copyright line by now, and there's a name in that. */
function start(options) {
  const apple = pretend(options);
  apple.version().attributes.copyright = SOMEBODY.copyright;
  return apple;
}

/** Everything's ready, and nothing's been sent. */
async function ready(options) {
  const apple = start(options);
  const { code, text } = await run(apple, "put", { env: CONTACT });
  assert.equal(code, 0, text);
  return apple.fresh();
}

/** Apple's reviewers have 4501, or they've said this about it. */
async function sent(state = "WAITING_FOR_REVIEW") {
  const apple = await ready();
  assert.equal((await run(apple, "send 4501 --yes-send-it")).code, 0);
  apple.build("4501").asked.attributes.betaReviewState = state;
  return apple.fresh();
}

const has = (thing, some) => assert.deepEqual({ ...thing, ...some }, thing);

// --- the words ---

test("the words are for somebody who's never been here, and true of the copy they get", () => {
  assert(roomLeft("description", invitation) >= 0 && roomLeft("whatsNew", note) >= 0);
  for (const words of [invitation, note]) {
    assert(words);
    assert.doesNotMatch(words, /[—–!©]|\S@\S|\+\d[\d ()-]{6}|\p{Extended_Pictographic}/u);
    // There's nothing to compare it with yet. "New here" is out as well, by that name.
    assert.doesNotMatch(words, /\bnew\b|\b(this|last|next) time\b|\bversion\b/i);
    // That copy has three games, and its coin's only a coin.
    assert.doesNotMatch(words, /look up|four games|channel|crypto|token|\bNFTs?\b|tezos|price/i);
    // Somebody may change the pictures, so none of them's named.
    assert.deepEqual((words.match(/["“][^"”]*["”]/g) ?? []).filter(name => name !== '"tv"'), []);
  }
  assert.match(note, /\n1\. In one sentence, what's it for\?\n/);
  assert.match(note, /take a screenshot[^]*Share Beta Feedback\.$/);
});

test("finish puts the outside note on an iPhone build without our coin in it, and ours on every other", () => {
  const ours = read("../Release/WhatToTest.txt");
  // The real script, in a process of its own, with a pretend Apple where the network would be.
  const noteOn = (platform, coin) => {
    const build = { number: project().version, platform: { ios: "IOS", tvos: "TV_OS", macos: "MAC_OS" }[platform], audience: coin ? "INTERNAL_ONLY" : "APP_STORE_ELIGIBLE" };
    const first = `import { pretend } from ${JSON.stringify(new URL("./pretend-apple.mjs", import.meta.url).href)};
      const apple = pretend();
      apple.addBuild("4801", ${JSON.stringify(build)});
      globalThis.fetch = apple.fetcher;
      process.on("exit", () => console.log(JSON.stringify([apple.problems, apple.build("4801", "${build.number}").notes.map(({ attributes }) => attributes)])));`;
    const { status, stdout, stderr } = spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(first)}`, here("../Tools/connect.mjs"), "finish", platform, "4801"],
      { encoding: "utf8", env: { ...process.env, ...SIGN_IN, OFFICE_COIN: coin } });
    assert.equal(status, 0, stderr);
    const [problems, [{ locale, whatsNew }, ...others]] = JSON.parse(stdout.trim().split("\n").at(-1));
    assert.deepEqual([problems, locale, others], [[], "en-US", []]);
    return whatsNew;
  };
  assert.equal(noteOn("ios", ""), note);
  assert.equal(noteOn("ios", "1"), `${OURS}\n\n${ours}`);
  assert.equal(noteOn("tvos", ""), ours);
  assert.equal(noteOn("macos", ""), ours);
});

// --- look ---

test("before anything's been done, look says what's missing, what fixes it and what only a person can do", async () => {
  const apple = pretend();
  assert.deepEqual(await run(apple, "look"), { code: 1, text: `Test information:
  Different: sign-in needed. Apple has yes, the files say no.
  Missing: description, address for feedback, web address, privacy policy address, notes for the reviewer.
  "put" puts that right.
Contact for Apple's reviewers:
  Only a person has these: first name, last name, email address, phone number. Type them on Apple's page, or give them to one run of "put".
Our support page: it answers.
Our privacy page: it answers.
Our app page: it answers.
Visitors: there's no such group yet. "send <build>" makes it.
Newest builds of iPhone 1.1.0:
  4503: Apple's still working on it.
  4502: Apple keeps it to our own testers, because it has the office's coin in it.
  4501: it may go outside, and hasn't been sent to Apple's reviewers yet.
  4401: it may go outside, and hasn't been sent to Apple's reviewers yet.
There's something left to do.` });
  assert.deepEqual(apple.writes(), []);
});

test("once it's all there, look says what's next, and after that it finds nothing left to do", async () => {
  for (const nothing of [404, "empty"]) {
    const apple = await ready({ nothing });
    const said = (visitors, state, last) => ({ code: 0, text: `Test information: the same as the files.
Contact for Apple's reviewers: there.
Our support page: it answers.
Our privacy page: it answers.
Our app page: it answers.
Visitors: ${visitors}.
Newest builds of iPhone 1.1.0:
  4503: Apple's still working on it.
  4502: Apple keeps it to our own testers, because it has the office's coin in it.
  4501: it may go outside, and ${state}.
  4401: it may go outside, and hasn't been sent to Apple's reviewers yet.
${last}` });
    const [next, done] = [`Everything's ready. "send 4501" says what would happen, and sends nothing.`, "Everything that can be seen from here is done."];
    assert.deepEqual(await run(apple, "look"), said(`there's no such group yet. "send <build>" makes it`, "hasn't been sent to Apple's reviewers yet", next));
    assert.deepEqual(apple.writes(), []);
    await run(apple, "send 4501 --yes-send-it");
    const { asked, to: { buildBetaDetail } } = apple.build("4501");
    for (const [state, words] of [["WAITING_FOR_REVIEW", "is waiting for Apple's reviewers"], ["IN_REVIEW", "is with Apple's reviewers"], ["APPROVED", "has a yes from Apple"]]) {
      asked.attributes.betaReviewState = state;
      assert.deepEqual(await run(apple, "look"), said("nobody yet, and its link's shut", words, done));
    }
    // Send would have something to do, so it isn't done after all.
    buildBetaDetail.attributes.autoNotifyEnabled = false;
    assert.deepEqual(await run(apple, "look"), said("nobody yet, and its link's shut", "has a yes from Apple", next));
  }
});

test("a no from Apple is something left to do", async () => {
  const { code, text } = await run(await sent("REJECTED"), "look");
  assert.equal(code, 1);
  assert.match(text, /\n {2}4501: it may go outside, and was turned down by Apple's reviewers\. Their reasons are on Apple's page\.\n[^]*\nThere's something left to do\.$/);
});

test("look says where the words part in ours, because Apple's might have a name in them", async () => {
  const apple = await ready();
  const { attributes } = apple.beta.words.at(-1);
  attributes.description = attributes.description.replace("Walk round with him", `Walk round with ${SOMEBODY.first}`);
  attributes.feedbackEmail = SOMEBODY.email;
  attributes.marketingUrl = `https://example.com/${SOMEBODY.last}`;
  apple.beta.review.attributes.notes += ` Ring ${SOMEBODY.phone}.`;
  const { code, text } = await run(apple, "look");
  assert.equal(code, 1);
  assert(text.startsWith(`Test information:
  Different: description, from "him, or wander off." on.
  Different: address for feedback.
  Different: web address, from "https://officenoun.xyz/app/" on.
  Different: notes for the reviewer. Apple has more at the end.
  "put" puts that right.
  The rest is the same as the files.
`), text);
});

test("look counts the people outside, and says how many the link's open to", async () => {
  for (const [people, link, said] of [
    [1, {}, "1 person, and its link's shut"],
    [7, { publicLinkEnabled: true, publicLinkLimitEnabled: true, publicLinkLimit: 100 }, "7 people, and its link's open to 100"],
    [0, { publicLinkEnabled: true, publicLinkLimit: 100 }, "nobody yet, and its link's open to anybody"],
  ]) {
    const apple = await ready();
    apple.newGroup({ name: "Visitors", ...link }, people);
    const { text } = await run(apple, "look");
    assert(text.includes(`\nVisitors: ${said}.\n`), text);
  }
});

test("look notices when one of our own pages isn't there, or sends people somewhere else, or is only the front page again", async () => {
  for (const answer of [404, 500, "dead", "moved", "front"]) for (const name of ["support", "privacy", "app"]) {
    const apple = await ready();
    apple.site[`/${name}/`] = answer;
    const { code, text } = await run(apple, "look");
    assert.equal(code, 1);
    assert(text.includes(`\nOur ${name} page: it doesn't answer. It should be at https://officenoun.xyz/${name}/.\n`) && text.endsWith("There's something left to do."), text);
  }
});

test("look stops at the newest five builds, and says so if none of them can go", async () => {
  const apple = await ready();
  const none = `"Send a build" in Release/AppStore.md says how to make one that can.\nThere's something left to do.`;
  for (const [version, options] of [["4701", { state: "FAILED" }], ["4702", { state: "INVALID" }], ["4703", { expired: true }], ["4704", { audience: null }], ["4705", { audience: "INTERNAL_ONLY" }]]) apple.addBuild(version, options);
  const { code, text } = await run(apple, "look");
  assert.equal(code, 1);
  assert(text.endsWith(`Newest builds of iPhone 1.1.0:
  4705: Apple keeps it to our own testers, because it has the office's coin in it.
  4704: Apple doesn't say whether it may go outside.
  4703: it has expired.
  4702: Apple turned it down.
  4701: Apple turned it down.
None of those can go outside. ${none}`), text);
  // The television has its own builds, and the Mac hasn't got any.
  assert.match((await run(apple, "look tvos")).text, /\nNewest builds of Apple TV 1\.1\.0:\n {2}4601: it may go outside, [^]*"send 4601 tvos" says/);
  assert((await run(apple, "look macos")).text.endsWith(`\nThere's no build of Mac 1.1.0 in TestFlight yet.\n${none}`));
});

// --- put ---

test("put makes the test information match the files, and the second time it does nothing", async () => {
  // Apple may have a place for our language already, and it may not have heard yet that it has.
  const behind = ["GET /v1/apps/:/betaAppLocalizations"];
  for (const options of [{}, { invitations: [] }, { invitations: ["fr-FR", "en-US"] }, { invitations: ["fr-FR", "en-US"], behind }, { nothing: "empty" }]) {
    const apple = pretend(options);
    const { code, text } = await run(apple, "put");
    assert.equal(code, 0);
    assert.equal(text, `Contact for Apple's reviewers:
  Only a person has these: first name, last name, email address, phone number. Type them on Apple's page, or give them to one run of "put".
Test information:
  Sent: description, address for feedback, web address, privacy policy address.
  Apple takes these once it has the contact: notes for the reviewer, sign-in needed.`);
    const { words, review } = apple.testFlight();
    assert.deepEqual(words.map(({ locale }) => locale), [...new Set([...options.invitations ?? ["fr-FR"], "en-US"])]);
    has(words.at(-1), { description: invitation, marketingUrl, privacyPolicyUrl });
    has(review, { notes: null, contactPhone: null });
    assert.match((await run(apple, "put", { env: CONTACT })).text, /\nTest information:\n {2}Sent: notes for the reviewer, sign-in needed\.$/);
    has(apple.testFlight().review, { notes, demoAccountRequired: false, contactPhone: SOMEBODY.phone });
    if (words.length > 1) has(words[0], { locale: "fr-FR", description: null, feedbackEmail: null });
    assert.match((await run(apple.fresh(), "put")).text, /\nTest information:\n {2}The same already\.$/);
    assert.deepEqual(apple.writes(), []);
  }
});

test("the address for feedback is the office's own, and nobody's", async () => {
  const apple = await ready();
  assert.match(apple.testFlight().words.at(-1).feedbackEmail, /^[a-z]+@officenoun\.xyz$/);
});

test("only what's different is sent", async () => {
  const apple = await ready();
  apple.beta.words.at(-1).attributes.description = "Clocks.";
  assert.equal((await run(apple, "put")).text, `Contact for Apple's reviewers:
  There already, and left alone.
Test information:
  Sent: description.`);
  assert.deepEqual(apple.calls.filter(({ method }) => method !== "GET").map(({ sent }) => sent.data.attributes), [{ description: invitation }]);
});

test("nobody types the contact twice: whichever of Apple's places has it gives it to the other", async () => {
  const contact = async (apple, options) => (await run(apple.fresh(), "put", options)).text.split("Contact for Apple's reviewers:\n")[1].split("\nTest information:")[0];
  const four = "first name, last name, email address, phone number";
  const whole = { contactFirstName: SOMEBODY.first, contactLastName: SOMEBODY.last, contactEmail: SOMEBODY.email, contactPhone: SOMEBODY.phone };
  const isWhole = apple => [apple.beta.review, apple.version().review].forEach(({ attributes }) => has(attributes, whole));

  // Given to one run, it goes to both.
  const given = pretend();
  assert.equal(await contact(given, { env: CONTACT }), `  Sent to TestFlight: ${four}.\n  Sent to the store's page: ${four}.`);
  isWhole(given);

  // Typed on the store's page, and then the other way round.
  Object.assign(given.beta.review.attributes, { contactFirstName: null, contactLastName: null, contactEmail: null, contactPhone: null });
  assert((await run(given, "look")).text.includes(`\nContact for Apple's reviewers:\n  Missing: ${four}.\n  "put" copies that across from the store's page.\nOur support page`));
  assert.equal(await contact(given), `  Copied across to TestFlight: ${four}.`);
  isWhole(given);
  given.version().review = null;
  assert.equal(await contact(given), `  Copied across to the store's page: ${four}.`);
  isWhole(given);

  // What's there already stays, whoever's given.
  assert.equal(await contact(given, { env: { ...CONTACT, REVIEW_PHONE: "+1 555 010 0100", REVIEW_FIRST_NAME: "Robin" } }), "  There already, and left alone.");
  assert.deepEqual(given.writes(), []);

  // Half of it there and half of it given.
  given.beta.review.attributes.contactPhone = null;
  given.version().review.attributes.contactPhone = null;
  given.beta.review.attributes.contactLastName = null;
  assert.equal(await contact(given), "  Only a person has these: phone number. Type them on Apple's page, or give them to one run of \"put\".");
  assert.equal(await contact(given, { env: { REVIEW_PHONE: SOMEBODY.phone } }), "  Sent to TestFlight: phone number.\n  Copied across to TestFlight: last name.\n  Sent to the store's page: phone number.");
  isWhole(given);
});

test("two people are never made into one", async () => {
  const apple = await ready();
  Object.assign(apple.beta.review.attributes, { contactFirstName: "Robin", contactLastName: null, contactPhone: null });
  const { text } = await run(apple, "put");
  assert(text.includes(`\n  Only a person has these: last name, phone number. Type them on Apple's page, or give them to one run of "put".\n`), text);
  assert.deepEqual(apple.writes(), []);
  // Two whole ones are fine as they are. One could be for the store, and the other for this.
  Object.assign(apple.beta.review.attributes, { contactLastName: "Sample", contactPhone: "+1 555 010 0100" });
  assert.match((await run(apple, "put")).text, /There already, and left alone\.\n/);
  assert.deepEqual(apple.writes(), []);
});

test("the store's page is left alone while it can't be changed, and gets the contact later", async () => {
  const early = pretend({ version: null });
  assert.match((await run(early, "put", { env: CONTACT })).text, /\n {2}Sent to TestFlight: [^\n]*\n {2}The store's page can't take it yet\. Run this again once it can\.\n/);
  early.newVersion("IOS", "1.1.0");
  assert.match((await run(early, "put")).text, /\n {2}Copied across to the store's page: first name, last name, email address, phone number\.\n/);
  const apple = await ready();
  apple.move(apple.version(), "IN_REVIEW");
  apple.version().review.attributes.contactPhone = null;
  assert.match((await run(apple, "put")).text, /can't take it yet/);
  assert.deepEqual(apple.writes(), []);
});

test("when Apple won't take a phone number, what it said isn't repeated", async () => {
  const apple = pretend();
  const { code, text } = await run(apple, "put", { env: { ...CONTACT, REVIEW_PHONE: "555 010 0199" } });
  assert.equal(code, 1);
  assert.match(text, /\nApple answered 409, and didn't take the contact or the copyright line\. .* A phone number has to start with \+ and the country code\.$/);
});

test("if Apple hasn't made a place for the reviewers' notes yet, it says to wait", async () => {
  for (const nothing of [404, "empty"]) {
    const apple = pretend({ nothing });
    apple.beta.review = null;
    const { code, text } = await run(apple, "put", { env: CONTACT });
    assert.equal(code, 1);
    assert.match(text, /\nApple hasn't made a place for these yet\. Give it a few minutes, and run it again\.$/);
  }
});

// --- send ---

test("without the exact letters nothing's sent, and it says exactly what would happen", async () => {
  const apple = await ready();
  for (const command of ["send 4501", "send 4501 ios", "send 4501 --yes", "send 4501 --YES-SEND-IT", "send 4501 --yes-open-it", "send 4501 --yes-send-it-now", "send 4501 --yes-send-it --but-not-yet"]) {
    assert.deepEqual(await run(apple, command), { code: 1, text: `This lets people outside the office have iPhone 1.1.0, build 4501.
Everybody in Visitors gets it once Apple says yes. That's nobody yet, and its link's shut.
  It makes a group called Visitors, with nobody in it and its link shut.
  It puts the outside note on the build.
  It lets the build out by itself once Apple says yes.
  It adds the build to Visitors.
  It asks Apple's reviewers to look at the build.
Nothing's been sent. Read "Before outside testers" in Release/AppStore.md first. Once a person has said yes, it's "send 4501" with --yes-send-it after it.` });
  }
  assert.deepEqual(apple.writes(), []);
  // What's done already isn't on the list.
  apple.newGroup({ name: "Visitors", publicLinkEnabled: true, publicLinkLimitEnabled: true, publicLinkLimit: 50 }, 12);
  apple.build("4501").to.buildBetaDetail.attributes.autoNotifyEnabled = true;
  assert((await run(apple, "send 4501")).text.startsWith(`This lets people outside the office have iPhone 1.1.0, build 4501.
Everybody in Visitors gets it once Apple says yes. That's 12 people, and its link's open to 50.
  It puts the outside note on the build.
  It adds the build to Visitors.
  It asks Apple's reviewers to look at the build.
Nothing's been sent.`));
});

test("with a person's yes it goes, in the order it said, and people outside have it as soon as Apple says yes", async () => {
  const apple = await ready();
  const { code, text } = await run(apple, "send 4501 --yes-send-it");
  assert.equal(code, 0);
  assert.match(text, /\n {2}It asks Apple's reviewers to look at the build\.\niPhone 1\.1\.0, build 4501, has gone to Apple's reviewers\.$/);
  assert.deepEqual(apple.writes(), ["POST /v1/betaGroups", "POST /v1/betaBuildLocalizations", "PATCH /v1/buildBetaDetails/:", "POST /v1/betaGroups/:/relationships/builds", "POST /v1/betaAppReviewSubmissions"]);
  const { groups, builds } = apple.testFlight();
  has(groups[1], { name: "Visitors", isInternalGroup: false, hasAccessToAllBuilds: false, publicLinkEnabled: false, feedbackEnabled: true, people: 0, builds: ["4501"] });
  assert.deepEqual(builds.filter(([, , byItself, state]) => byItself || state), [["4501", [{ locale: "en-US", whatsNew: note }], true, "WAITING_FOR_REVIEW"]]);
  assert.deepEqual(apple.out(), []);
  apple.build("4501").asked.attributes.betaReviewState = "APPROVED";
  assert.deepEqual(apple.out(), ["4501"]);
  // Our own testers' group is as it was.
  has(groups[0], { name: "The office", isInternalGroup: true, people: 1, builds: [] });
});

test("a build that's with Apple already, or has its yes, is never sent twice", async () => {
  const states = [["WAITING_FOR_REVIEW", "is waiting for Apple's reviewers"], ["IN_REVIEW", "is with Apple's reviewers"], ["APPROVED", "has a yes from Apple"],
    // Apple might add one. Its description hasn't got it, so this isn't tried against that.
    ...process.env.ASC_SPEC ? [] : [["SOMETHING_NEW", 'is what Apple calls "something new"']], [null, 'is what Apple calls "unknown"']];
  for (const [state, said] of states) {
    const apple = await sent(state);
    // It says so even with our own pages gone, because it's too late for that to matter.
    apple.site = {};
    for (const command of ["send 4501", "send 4501 --yes-send-it"]) {
      assert.deepEqual(await run(apple, command), { code: 0, text: `iPhone 1.1.0, build 4501, ${said}.\nThere's nothing to send.` });
    }
    assert.deepEqual(apple.writes(), []);
  }
});

test("a build with a yes that isn't in the group yet goes straight out, and nobody asks Apple again", async () => {
  const apple = await sent("APPROVED");
  apple.visitors().builds.pop();
  assert.match((await run(apple, "send 4501")).text, /^iPhone 1\.1\.0, build 4501, has a yes from Apple\.\nThis lets [^\n]*\nEverybody in Visitors gets it straight away\. That's nobody yet, and its link's shut\.\n {2}It adds the build to Visitors\.\nNothing's been sent\./);
  assert.match((await run(apple, "send 4501 --yes-send-it")).text, /\n {2}It adds the build to Visitors\.\nThat's done\.$/);
  assert.deepEqual(apple.writes(), ["POST /v1/betaGroups/:/relationships/builds"]);
  assert.deepEqual(apple.out(), ["4501"]);
});

test("our own note comes off when a build goes outside, and other languages stay", async () => {
  const apple = await ready();
  const { notes } = apple.build("4501");
  notes.push({ type: "betaBuildLocalizations", id: "x", attributes: { locale: "fr-FR", whatsNew: "Bonjour." }, to: {} });
  // A build from before there were two notes has ours on it.
  await runWith(main, apple, "send 4501 --yes-send-it", { settings, files: { ...listing(), invitation, note: "New this time: clocks." } });
  assert.equal(notes[1].attributes.whatsNew, "New this time: clocks.");
  assert.match((await run(apple.fresh(), "send 4501 --yes-send-it")).text, /\n {2}It puts the outside note on the build\.\nThat's done\.$/);
  assert.deepEqual(apple.writes(), ["PATCH /v1/betaBuildLocalizations/:"]);
  assert.deepEqual(notes.map(({ attributes }) => attributes.whatsNew), ["Bonjour.", note]);
});

test("it stops for anything that isn't ready, and says all of it, a sentence each", async () => {
  const last = `Nothing's been sent. "look" says what to do first.`;
  const cases = [
    ["4999", () => {}, "Build 4999 can't go: there's no such build of iPhone 1.1.0 in TestFlight."],
    ["4601", () => {}, "Build 4601 can't go: there's no such build of iPhone 1.1.0 in TestFlight."],
    ["4503", () => {}, "Build 4503 can't go: Apple's still working on it."],
    ["4502", () => {}, "Build 4502 can't go: Apple keeps it to our own testers, because it has the office's coin in it."],
    ["4501", apple => { apple.build("4501").attributes.expired = true; }, "Build 4501 can't go: it has expired."],
    ["4501", apple => { apple.build("4501").attributes.processingState = "INVALID"; }, "Build 4501 can't go: Apple turned it down."],
    ["4501", apple => { delete apple.build("4501").attributes.buildAudienceType; }, "Build 4501 can't go: Apple doesn't say whether it may go outside."],
    ["4501", apple => { apple.beta.words.at(-1).attributes.description = "Clocks."; }, "The test information isn't the same as the files: description."],
    ["4501", apple => { Object.assign(apple.beta.words.at(-1).attributes, { feedbackEmail: null, marketingUrl: "" }); }, "The test information isn't the same as the files: address for feedback, web address."],
    ["4501", apple => { apple.beta.review.attributes.notes = null; }, "The test information isn't the same as the files: notes for the reviewer."],
    ["4501", apple => { apple.beta.review.attributes.demoAccountRequired = true; }, "The test information isn't the same as the files: sign-in needed."],
    ["4501", apple => { apple.beta.review.attributes.contactPhone = ""; }, "The contact for Apple's reviewers isn't all there."],
    ["4501", apple => { apple.site["/support/"] = 404; }, "Our support page doesn't answer."],
    ["4501", apple => { apple.site["/privacy/"] = "dead"; }, "Our privacy page doesn't answer."],
    ["4501", apple => { apple.site["/support/"] = "moved"; }, "Our support page doesn't answer."],
    ["4501", apple => { apple.site["/privacy/"] = "front"; }, "Our privacy page doesn't answer."],
    ["4501", apple => { apple.site["/app/"] = 404; }, "Our app page doesn't answer."],
    ["4502", apple => { apple.beta.words.pop(); apple.beta.review.attributes.contactEmail = null; apple.site = {}; }, `Build 4502 can't go: Apple keeps it to our own testers, because it has the office's coin in it.
The test information isn't the same as the files: description, address for feedback, web address, privacy policy address.
The contact for Apple's reviewers isn't all there.
Our support page doesn't answer.
Our privacy page doesn't answer.
Our app page doesn't answer.`],
  ];
  for (const [build, spoil, said] of cases) for (const yes of ["", " --yes-send-it"]) {
    const apple = await ready();
    spoil(apple);
    assert.deepEqual(await run(apple, `send ${build}${yes}`), { code: 1, text: `${said}\n${last}` });
    assert.deepEqual(apple.writes(), []);
  }
});

test("a build whose note says it has our coin in it stays here, even if Apple would let it go", async () => {
  const apple = await ready();
  apple.addBuild("4506").notes.push({ type: "betaBuildLocalizations", id: "x", attributes: { locale: "en-US", whatsNew: `${OURS}\n\nTry the coin.` }, to: {} });
  const why = "the note on it says it has the office's coin in it";
  assert((await run(apple, "send 4506 --yes-send-it")).text.startsWith(`Build 4506 can't go: ${why}.\n`));
  const { text } = await run(apple, "look");
  assert(text.includes(`\n  4506: ${why}.\n`) && text.includes(`"send 4501" says`), text);
  assert.deepEqual(apple.writes(), []);
});

test("a build's version and device, and whose group it is, are checked here as well, whatever Apple's lists have in them", async () => {
  const apple = await ready();
  apple.loose = true;
  // There's a 4401 of 1.0.0 as well, a 4601 for the television, another group outside, and somebody's given our own testers the same name.
  const friends = apple.newGroup({ name: "Friends" }, 4);
  apple.beta.groups[0].attributes.name = "Visitors";
  assert.match((await run(apple, "send 4601 --yes-send-it")).text, /there's no such build of iPhone 1\.1\.0/);
  // Whether Apple says it's ours or doesn't say.
  for (const ours of [true, undefined]) {
    apple.beta.groups[0].attributes.isInternalGroup = ours;
    assert.match((await run(apple, "look")).text, /\nVisitors: there's no such group yet\./);
    for (const command of ["link off", "link on 100 --yes-open-it"]) assert.match((await run(apple, command)).text, /^There's no group called Visitors yet/);
  }
  Object.assign(apple.beta.groups[0].attributes, { name: "The office", isInternalGroup: true });
  assert.equal((await run(apple, "send 4401 --yes-send-it")).code, 0);
  assert.deepEqual(apple.visitors().builds, [apple.build("4401")]);
  assert.deepEqual([...apple.beta.groups[0].builds, ...friends.builds], []);
});

test("the television's builds go out the same way, and it says the note's about the iPhone", async () => {
  const apple = await ready();
  assert.match((await run(apple, "send 4601 tvos")).text, /have Apple TV 1\.1\.0, build 4601\.\n[^]*\n {2}It puts the outside note on the build, though that's about the iPhone\.\n[^]*it's "send 4601 tvos" with --yes-send-it after it\.$/);
  assert.match((await run(apple, "send 4601 tvos --yes-send-it")).text, /\nApple TV 1\.1\.0, build 4601, has gone to Apple's reviewers\.$/);
  assert.deepEqual(apple.visitors().builds.map(({ attributes }) => attributes.version), ["4601"]);
});

test("after a no from Apple the same build can be sent again, and it's never said to have gone if it hasn't", async () => {
  const apple = await sent("REJECTED");
  const no = "iPhone 1.1.0, build 4501, was turned down by Apple's reviewers. Their reasons are on Apple's page.\n";
  assert((await run(apple, "send 4501")).text.startsWith(`${no}This lets people outside the office have iPhone 1.1.0, build 4501.\nEverybody in Visitors gets it once Apple says yes. That's nobody yet, and its link's shut.\n  It asks Apple's reviewers to look at the build.\nNothing's been sent.`));
  // Apple could say there's a review of it already, and that one's the no.
  const { fetcher } = apple;
  apple.fetcher = async (url, request) => request.method === "POST" ? new Response('{"errors": [{"code": "STATE_ERROR"}]}', { status: 409 }) : fetcher(url, request);
  const refused = await run(apple, "send 4501 --yes-send-it");
  assert.equal(refused.code, 1);
  assert.match(refused.text, /This is what it said\.\nApple answered 409 to POST \/v1\/betaAppReviewSubmissions: STATE_ERROR\.$/);
  apple.fetcher = fetcher;
  assert.match((await run(apple.fresh(), "send 4501 --yes-send-it")).text, /has gone to Apple's reviewers\.$/);
  assert.deepEqual(apple.writes(), ["POST /v1/betaAppReviewSubmissions"]);
  assert.equal(apple.build("4501").asked.attributes.betaReviewState, "WAITING_FOR_REVIEW");
});

test("if Apple won't take it, its reason is said, and the next run carries on from there", async () => {
  const apple = await sent();
  const { code, text } = await run(apple, "send 4401 --yes-send-it");
  assert.equal(code, 1);
  assert.match(text, /\n {2}It asks Apple's reviewers to look at the build\.\nApple won't take that yet\. Once it's put right, run this again and it carries on\. This is what it said\.\nApple answered 422 to POST \/v1\/betaAppReviewSubmissions: [A-Z_.]+: Another build of that version is with the reviewers\. /);
  apple.build("4501").asked.attributes.betaReviewState = "APPROVED";
  assert.equal((await run(apple.fresh(), "send 4401 --yes-send-it")).code, 0);
  assert.deepEqual(apple.writes(), ["POST /v1/betaAppReviewSubmissions"]);
});

// --- the link ---

test("link says whether it's open, and only a person's yes opens it", async () => {
  const apple = await sent("APPROVED");
  const address = "https://testflight.apple.com/join/AbCdEfGh";
  const open = many => ({ code: 0, text: `Visitors is open to ${many} by this link: ${address}` });
  const shut = "Visitors isn't open by a link.";
  const dry = (now, many) => ({ code: 1, text: `${now}
This would let in anybody who has the link, up to ${many === 1 ? "1 person" : `${many} people`}.
Nothing's been changed. Once a person has said yes, it's "link on ${many}" with --yes-open-it after it.` });
  assert.deepEqual(await run(apple, "link"), { code: 0, text: shut });
  assert.deepEqual(await run(apple, "link off"), { code: 0, text: shut });
  for (const command of ["link on 100", "link on 100 --yes", "link on 100 --yes-send-it", "link on 100 --yes-open-it --later"]) assert.deepEqual(await run(apple, command), dry(shut, 100));
  assert.deepEqual(apple.writes(), []);

  assert.deepEqual(await run(apple, "link on 100 --yes-open-it"), open("100 people"));
  assert.deepEqual(apple.calls.at(-1).sent.data.attributes, { publicLinkEnabled: true, publicLinkLimitEnabled: true, publicLinkLimit: 100 });
  assert.deepEqual(await run(apple.fresh(), "link"), open("100 people"));
  for (const command of ["link on 100", "link on 100 --yes-open-it"]) assert.deepEqual(await run(apple, command), open("100 people"));
  for (const many of [1, 10000]) assert.deepEqual(await run(apple, `link on ${many}`), dry(open("100 people").text, many));
  assert.deepEqual(apple.writes(), []);
  assert.deepEqual(await run(apple, "link on 10000 --yes-open-it"), open("10000 people"));

  assert.deepEqual(await run(apple.fresh(), "link off"), { code: 0, text: shut });
  assert.deepEqual(apple.calls.at(-1).sent.data.attributes, { publicLinkEnabled: false });
  // Opened by hand, on Apple's page, with no limit. Asking for one puts it on.
  Object.assign(apple.visitors().attributes, { publicLinkEnabled: true, publicLinkLimitEnabled: false });
  assert.deepEqual(await run(apple, "link"), open("anybody"));
  assert.deepEqual(await run(apple, "link on 10000 --yes-open-it"), open("10000 people"));
  // Apple might take a moment to think of an address.
  apple.visitors().attributes.publicLink = null;
  assert.equal((await run(apple, "link")).text, "Visitors is open to 10000 people by this link: Apple hasn't said what it is yet");
});

test("only link says what the link is, and there's none before there's a group", async () => {
  const apple = await ready();
  for (const command of ["link", "link off", "link on 100", "link on 100 --yes-open-it"]) {
    assert.deepEqual(await run(apple, command), { code: 1, text: `There's no group called Visitors yet, so there's no link. "send <build>" makes it.` });
  }
  assert.deepEqual(apple.writes(), []);
  await run(apple, "send 4501 --yes-send-it");
  await run(apple, "link on 100 --yes-open-it");
  for (const command of ["look", "put", "send 4501", "send 4401"]) assert.doesNotMatch((await run(apple, command)).text, /testflight\.apple/);
});

test("nothing but a person's own command can send a build outside or open the link", () => {
  const script = read("../Tools/outside.mjs");
  const inside = name => script.split(`async function ${name}(`)[1].split("\n}\n")[0];
  // The line that asks Apple and the line that opens the link are each in one place. Without a yes, neither's reached.
  for (const [line, name] of [['"/v1/betaAppReviewSubmissions", {', "stepsFor"], ["publicLinkEnabled: true", "link"]]) {
    assert.equal(script.split(line).length, 2, line);
    assert(inside(name).includes(line), line);
  }
  assert.match(inside("send"), /\n {6}if \(yes\) await act\(\);\n/);
  assert.equal(script.match(/\bact\(\)/g).length, 1);
  // Neither's handed to anybody else, and only main calls them.
  assert.deepEqual(script.match(/^export .*$/gm).map(line => line.split("(")[0]), ["export async function main"]);
  for (const name of ["send", "link"]) assert.equal(script.match(new RegExp(`(?<!function )\\b${name}\\(`, "g")).length, 1);
  for (const place of ["../Tools/", "../../.github/workflows/"].map(here).filter(existsSync)) {
    const others = readdirSync(place, { recursive: true }).filter(name => name !== "outside.mjs" && statSync(join(place, name)).isFile());
    for (const name of others) assert.doesNotMatch(readFileSync(join(place, name), "utf8"), /outside\.mjs (send|link)|yes-open-it/, name);
  }
});

// --- when it goes wrong ---

test("wherever put, send or link is cut off, running it again finishes it, and it only goes once", async () => {
  const whole = { put: await ready(), send: await sent(), on: await sent(), off: await sent() };
  await run(whole.on, "link on 100 --yes-open-it");
  await run(whole.off, "link on 100 --yes-open-it");
  await run(whole.off, "link off");
  const same = name => apple => assert.deepEqual([apple.testFlight(), apple.page()], [whole[name].testFlight(), whole[name].page()]);
  await cutOffEverywhere(run, start, "put", same("put"), { env: CONTACT });
  // It can have gone without us hearing so, and then it mustn't say it hasn't.
  const between = (apple, text) => assert(!apple.build("4501").asked || !/nothing's been sent/i.test(text));
  await cutOffEverywhere(run, ready, "send 4501 --yes-send-it", same("send"), { between });
  await cutOffEverywhere(run, sent, "link on 100 --yes-open-it", same("on"));
  await cutOffEverywhere(run, async () => {
    const apple = await sent();
    await run(apple, "link on 100 --yes-open-it");
    return apple.fresh();
  }, "link off", same("off"));
});

test("if Apple says there's one already, that one will do", async () => {
  const apple = await sent();
  const before = apple.testFlight();
  // It hasn't heard about the group yet, so it doesn't know what's in it either.
  apple.behind.add("GET /v1/betaGroups");
  assert.match((await run(apple, "send 4501 --yes-send-it")).text, /\n {2}It makes a group called Visitors, [^\n]*\n {2}It adds the build to Visitors\.\nThat's done\.$/);
  assert.deepEqual(apple.writes(), ["POST /v1/betaGroups", "POST /v1/betaGroups/:/relationships/builds"]);
  assert.deepEqual(apple.testFlight(), before);
});

test("whatever Apple says when it refuses something, nothing private comes out", async () => {
  // This pretend Apple repeats everything private in all its errors, and run looks for it in all that's printed.
  const spoilt = async () => {
    const apple = await sent("REJECTED");
    apple.newGroup({ name: "Friends" }, 4);
    Object.assign(apple.beta.words.at(-1).attributes, { description: "Clocks." });
    Object.assign(apple.beta.review.attributes, { notes: "Clocks.", contactPhone: null });
    return apple;
  };
  for (const [prepare, command] of [[spoilt, "look"], [spoilt, "put"], [ready, "send 4501 --yes-send-it"], [sent, "link on 100 --yes-open-it"]]) for (let at = 1; ; ++at) {
    const apple = await prepare();
    apple.dead = { at, how: 409 };
    const { code, text } = await run(apple, command);
    if (apple.calls.length < at) break;
    const { method, sent: { data } = {} } = apple.calls.findLast(({ status }) => status === undefined);
    assert.equal(code, 1, `${command} ${at}`);
    if (data?.attributes?.contactPhone) assert.match(text, /Apple answered 409, and didn't take the contact/);
    // After a no to something that might be there already, it looks for it, and that's refused as well.
    else assert.match(text, method === "GET" ? /^Apple answered 409 to GET \/v\d\/\S+: UNEXPECTED_ERROR\.$/m
      : /^Apple answered 409 to (POST|PATCH) \/v\d\/\S+: UNEXPECTED_ERROR: Something went wrong\. Ask \(private\), .*\.$/m);
  }
});

test("a busy Apple is waited for", async () => {
  const calm = await sent();
  await run(calm, "link on 100 --yes-open-it");
  for (const busy of [429, 503]) {
    const apple = start();
    apple.busy = busy;
    for (const command of ["look", "put", "look", "send 4501", "send 4501 --yes-send-it", "link on 100 --yes-open-it", "link"]) await run(apple, command, { env: CONTACT });
    assert.deepEqual([apple.testFlight(), apple.page()], [calm.testFlight(), calm.page()]);
  }
});

test("a key that isn't there, or no app record, is said the way connect.mjs says it", async () => {
  assert.deepEqual(await run(pretend(), "look", { env: { ASC_KEY_PATH: join("Pat", "AuthKey_KEY1234567.p8") } }), { code: 1, text: "There's no readable App Store Connect .p8 key where ASC_KEY_PATH says." });
  for (const command of ["look", "put", "send 4501 --yes-send-it", "link on 100 --yes-open-it"]) {
    assert.deepEqual(await run(pretend({ record: false }), command), { code: 1, text: "There's no app record for xyz.officenoun.tv yet. Apple only lets a person make one: App Store Connect, Apps, +, New App." });
  }
});

test("a word it doesn't know is never guessed at", async () => {
  const apple = await sent();
  for (const command of ["", "help", "look constructor", "look watchos", "look ios tvos", "look 4501", "look --yes-send-it", "put words", "put --yes-send-it", "send", "send ios", "send ios 4501", "send 45x", "send 4501 now", "send 4501 tvso --yes-send-it",
    "send --yes-send-it", "link on", "link on 0", "link on -5", "link on 007", "link on ten", "link on 10001", "link on 1.5", "link on 100 200", "link on 100 ios", "link open 100", "link off now", "link off --yes-open-it", "link --yes-open-it", "link ios", "invite 4501"]) {
    const { code, text } = await run(apple, command);
    assert.equal(code, 2, command);
    assert.match(text, /^Usage: node Tools\/outside\.mjs look/);
  }
  assert.deepEqual(apple.calls, []);
});
