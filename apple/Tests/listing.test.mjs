// Checks Tools/listing.mjs, and the words and answers in Release/Listing, against a pretend Apple. Never contacts Apple.
//
// With ASC_SPEC=<openapi.oas.json>, which is Apple's own description of its API, every request is checked against that too.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createHash, generateKeyPairSync } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { project } from "../Tools/connect.mjs";
import { listing, main, measure } from "../Tools/listing.mjs";
import { QUESTIONS, SOMEBODY, pretend, questionsInDescription, roomLeft } from "./pretend-apple.mjs";

const here = path => fileURLToPath(new URL(path, import.meta.url));
const key = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" });
const env = { ASC_KEY_ID: "KEY1234567", ASC_ISSUER_ID: "11111111-2222-3333-4444-555555555555", ASC_KEY_P8: key };
// With a space nobody meant to type.
const contact = { COPYRIGHT: `${SOMEBODY.copyright} `, REVIEW_FIRST_NAME: SOMEBODY.first, REVIEW_LAST_NAME: SOMEBODY.last, REVIEW_EMAIL: SOMEBODY.email, REVIEW_PHONE: SOMEBODY.phone };
const settings = { ...project(), version: "1.1.0" };
const written = listing();
// The files as they'll be once somebody's looked at the two pictures.
const files = { ...written, rating: { ...written.rating, sexualContentOrNudity: "NONE" } };
const undecided = { ...files, rating: { ...files.rating, sexualContentOrNudity: null } };

/** Runs a command the way a person would. Everything it prints, in every test, is checked for what it must never say. */
async function run(apple, command, options = {}) {
  const said = [];
  const args = Array.isArray(command) ? command : command.split(" ");
  const code = await main(args, {
    say: line => said.push(line), fetcher: apple.fetcher, wait: async () => {}, settings,
    // Every pretend Apple goes with a project of its own, and this is what it has in pictures.json.
    write: pictures => { apple.wanted = pictures; }, ...options,
    files: { ...files, ...options.files, pictures: apple.wanted ?? {} }, env: { ...env, ...options.env },
  });
  const text = said.join("\n");
  assert.deepEqual(apple.problems, []);
  assert.doesNotMatch(text, /pat\b|example|robin|sample|owner|@|555|0199|KEY1234567|11111111|eyJ|BEGIN/i, "something private was printed");
  assert.doesNotMatch(text, /undefined|null|NaN|\[object|[!—–]|\p{Extended_Pictographic}/u);
  if (args[0] !== "send") assert(!apple.calls.some(({ path }) => path.includes("reviewSubmission")), "only send may go near the reviewers");
  return { code, text };
}

const room = mkdtempSync(join(tmpdir(), "officenoun-listing-"));
after(() => rmSync(room, { recursive: true }));
/** A folder with these files in it. */
function folder(files) {
  const at = mkdtempSync(join(room, "pictures-"));
  for (const [name, bytes] of Object.entries(files)) writeFileSync(join(at, name), bytes);
  return at;
}
const block = (type, bytes) => {
  const all = Buffer.alloc(bytes.length + 12);
  all.writeUInt32BE(bytes.length);
  all.write(type, 4, "latin1");
  bytes.copy(all, 8);
  return all;
};
/** A picture as far as anybody's going to look: the right size at the front, and something of its own inside. */
function png(inside, { width = 1320, height = 2868, colour = 2, extra = [] } = {}) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width);
  head.writeUInt32BE(height, 4);
  head.set([8, colour], 8);
  return Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), block("IHDR", head), ...extra, block("IDAT", Buffer.from(`picture ${inside}`)), block("IEND", Buffer.alloc(0))]);
}
function jpeg(width, height, start = 0xc0) {
  const frame = Buffer.from([0xff, start, 0, 17, 8, 0, 0, 0, 0, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]);
  frame.writeUInt16BE(height, 5);
  frame.writeUInt16BE(width, 7);
  // A block of its own first, and a table that's marked almost like the size.
  return Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xc4, 0, 5, 9, 9, 9]), frame, Buffer.from([0xff, 0xda, 0, 2])]);
}
const pictures = (...numbers) => folder(Object.fromEntries(numbers.map((number, i) => [`${i + 1}-room.png`, png(number)])));
/** Which pictures are up, in order. One that hasn't arrived yet is 0. */
const inside = apple => apple.pictures().map(({ bytes }) => Number(bytes.toString("latin1").match(/picture (\d+)/)?.[1] ?? 0));
const eight = pictures(1, 2, 3, 4, 5, 6, 7, 8);
/** Checks some of what's in a thing, and leaves the rest. */
const has = (thing, some) => assert.deepEqual({ ...thing, ...some }, thing);

/** A page with nothing left to do. */
async function finished(options) {
  const apple = pretend(options);
  for (const command of ["put", ["pictures", eight], "choose 4501"]) {
    const { code, text } = await run(apple, command, { env: contact });
    assert.equal(code, 0, text);
  }
  return apple.fresh();
}

// --- the words and answers themselves ---

test("everything that's written fits in Apple's boxes, with no long dashes and nothing private in it", () => {
  const folder = here("../Release/Listing/");
  const texts = readdirSync(folder).map(name => [name, readFileSync(join(folder, name), "utf8")]);
  // A picture can be called room@3x.png, and that isn't anybody's address.
  for (const [name, text] of texts) assert.doesNotMatch(text.replace(/@\dx/g, ""), /[—–]|\S@\S|\+\d[\d ()-]{6}|©/, name);
  for (const box of ["name", "subtitle", "keywords", "promotionalText", "description", "notes"]) {
    assert(written[box], `${box} is empty`);
    assert(roomLeft(box, written[box]) >= 0, `${box} is ${-roomLeft(box, written[box])} too long`);
  }
  assert(roomLeft("whatsNew", written.whatsNew ?? "") >= 0);
  for (const address of [written.supportUrl, written.marketingUrl, written.privacyPolicyUrl]) assert.match(address, /^https:\/\/\S+$/);
  assert.doesNotMatch(JSON.stringify(Object.keys(written)), /contact|copyright|phone|email/i);
});

test("every age-rating question Apple has is answered, or marked as one somebody still has to decide", () => {
  assert.deepEqual(Object.keys(written.rating).sort(), Object.keys(QUESTIONS).sort());
  for (const [question, answer] of Object.entries(written.rating)) {
    const mayBeEmpty = !QUESTIONS[question] || question === "kidsAgeBand";
    assert(answer === null || (answer === "" && mayBeEmpty) || QUESTIONS[question]?.includes(answer), `${question} can't be ${answer}`);
  }
});

test("the questions are the ones in Apple's own description", { skip: !questionsInDescription && "ASC_SPEC isn't set" }, () => {
  assert.deepEqual(questionsInDescription, QUESTIONS);
});

test("it's free, only in the United States, and nothing comes out until we say so", () => {
  assert.deepEqual([written.price, written.countries, written.newCountriesByThemselves, written.release], [0, ["USA"], false, "MANUAL"]);
});

test("each word has one home, and AppStore.md says where", () => {
  const notes = readFileSync(here("../Release/AppStore.md"), "utf8").replace(/^> ?/gm, "");
  assert(notes.includes("Release/Listing"));
  for (const words of [written.subtitle, written.keywords, ...[written.promotionalText, written.description, written.notes].flatMap(text => text.split("\n").filter(line => line.length > 40))]) {
    assert(!notes.includes(words), `"${words.slice(0, 40)}" is in AppStore.md as well`);
  }
});

test("a comma missing from the answers is said in words", () => {
  assert.throws(() => listing(name => name === "answers.json" ? '{ "price": 0 "name": "x" }' : "words"), /answers\.json can't be read\. There may be a comma/);
  assert.equal(listing(name => name.endsWith(".json") ? "{}" : " \n").subtitle, null);
});

// --- look ---

test("on an empty page, look says what's missing, what fixes it and what only a person can do", async () => {
  const apple = pretend({ version: null, languages: ["en-US"] });
  const { code, text } = await run(apple, "look", { files: undecided });
  assert.equal(code, 1);
  assert.deepEqual(apple.writes(), []);
  assert.equal(text, `There's no iPhone 1.1.0 on Apple's page yet. "put words" makes it.
Words:
  Missing: version number, how it's released, content rights, first category, second category, subtitle, privacy policy address, promotional text, description, keywords, support address, marketing address, notes for the reviewer, sign-in needed.
  "put words" puts that right.
  The rest is the same as the files.
Contact and copyright:
  Only a person has these: copyright line, first name, last name, email address, phone number. Type them on Apple's page, or give them to one run of "put contact".
Age rating:
  Missing: 27 of them.
  "put rating" puts that right.
  Still for somebody to decide: sexual content or nudity. The answer goes in Release/Listing.
  The rest is the same as the files.
Price and countries:
  Missing: price, countries, adding new countries by itself.
  "put price" puts that right.
Pictures: none yet. "pictures <folder>" puts them up.
Build: none chosen yet. "choose 4501" picks the newest one the store can have.
App privacy: this can't be seen from here, and only a person can answer it. It should say "No, we do not collect data from this app", and be published.
There's something left to do.`);
});

test("on a finished page, look finds nothing left to do", async () => {
  for (const nothing of [404, "empty"]) {
    const apple = await finished({ nothing, languages: ["en-US"] });
    const { code, text } = await run(apple, "look");
    assert.equal(code, 0);
    assert.deepEqual(apple.writes(), []);
    assert.equal(text, `iPhone 1.1.0 hasn't been sent to Apple's reviewers yet.
Words: the same as the files.
Contact and copyright: there.
Age rating: the same as the files.
Price and countries: the same as the files.
Pictures: 8, the same as the files.
Build: 4501.
App privacy: this can't be seen from here, and only a person can answer it. It should say "No, we do not collect data from this app", and be published.
Everything that can be seen from here is done.`);
  }
});

test("look says where the words part in ours, because Apple's might have a name in them", async () => {
  const apple = await finished();
  const words = apple.words().attributes;
  words.description = words.description.replace("Walk with him", `Walk with ${SOMEBODY.first}`);
  words.promotionalText += ` Ring ${SOMEBODY.phone}.`;
  words.keywords = "museum";
  words.supportUrl = null;
  apple.front().attributes.name = `${SOMEBODY.first}'s museum`;
  const { code, text } = await run(apple, "look");
  assert.equal(code, 1);
  assert.match(text, new RegExp(`Words:
  Different: name, from "Office Noun" on\\.
  Different: promotional text\\. Apple has more at the end\\.
  Different: description, from "him, or wander off\\." on\\.
  Different: keywords, from "museum,[^"]{1,33}" on\\.
  Missing: support address\\.
  "put words" puts that right\\.
  The rest is the same as the files\\.`));
  // Two of the age-rating answers are typed as well.
  apple.infos[0].rating.attributes.developerAgeRatingInfoUrl = `https://example.com/${SOMEBODY.first}`;
  const ages = { ...files, rating: { ...files.rating, developerAgeRatingInfoUrl: "https://officenoun.xyz/ages/" } };
  assert.match((await run(apple, "look", { files: ages })).text, /Different: developer age rating info url\. Apple has something there, the files say https:\/\/officenoun\.xyz\/ages\/\./);
});

test("look puts every other kind of difference in words", async () => {
  const apple = await finished();
  apple.version().attributes.releaseType = "AFTER_APPROVAL";
  apple.version().review.attributes.demoAccountRequired = true;
  apple.app.attributes.contentRightsDeclaration = "DOES_NOT_USE_THIRD_PARTY_CONTENT";
  apple.shelve("GAMES", "EDUCATION");
  Object.assign(apple.infos[0].rating.attributes, { advertising: true, horrorOrFearThemes: "FREQUENT", developerAgeRatingInfoUrl: `https://example.com/${SOMEBODY.first}`, lootBox: null });
  apple.sell([[0.99]], ["CAN", "USA"], true);
  const { text } = await run(apple, "look");
  for (const line of [
    "Different: how it's released. Apple has by itself, the files say by hand.",
    "Different: sign-in needed. Apple has yes, the files say no.",
    "Different: content rights. Apple has all our own work, the files say other people's work.",
    "Different: first category. Apple has games, the files say entertainment.",
    "Different: advertising. Apple has yes, the files say no.",
    "Different: horror or fear themes. Apple has frequent, the files say infrequent.",
    "Different: developer age rating info url. Apple has something there, the files say nothing.",
    "Missing: loot box.",
    "Different: price. Apple has 0.99, the files say free.",
    "Different: countries. Apple has CAN, USA, the files say USA.",
    "Only a person can change this: adding new countries by itself. Apple has yes, the files say no. It's under Pricing and Availability on Apple's page.",
  ]) assert(text.includes(`\n  ${line}\n`), `${line}\nisn't in\n${text}`);
});

test("the same thing written another way is still the same", async () => {
  const apple = await finished();
  // Apple's older way of saying infrequent, and other line ends.
  Object.assign(apple.infos[0].rating.attributes, { horrorOrFearThemes: "INFREQUENT_OR_MILD" });
  Object.assign(apple.words().attributes, { description: `${files.description.replaceAll("\n", "\r\n")}\r\n` });
  assert.equal((await run(apple, "look")).code, 0);
});

test("look mentions a newer build, and says when the one that's chosen can't go", async () => {
  const apple = await finished();
  apple.addBuild("4504");
  assert.match((await run(apple, "look")).text, /Build: 4501\. There's a newer one, 4504\.\n[^]*is done\.$/);
  for (const [version, why] of [["4502", "4502 is for our own phones only. It has the office's coin in it, so it must never get near the store."], ["4401", "4401 isn't a build of 1.1.0."]]) {
    apple.version().build = apple.builds.find(({ attributes }) => attributes.version === version);
    const { code, text } = await run(apple, "look");
    assert.equal(code, 1);
    assert(text.includes(`Build: ${why} "choose 4504" picks the newest one the store can have.`), text);
  }
});

test("other languages, and pictures for other screens, are mentioned, because they go out with the rest", async () => {
  const apple = await finished();
  const said = async command => (await run(apple, command)).text.match(/^Also on the page.*$/m)?.[0];
  const rest = "They go out with the rest, so somebody should look at them on Apple's page.";
  assert.equal(await said("look"), `Also on the page, and not in the files: words in French (France). ${rest}`);
  // Apple can have an empty place for another screen, and that's nothing to look at.
  const other = apple.newSet(apple.words(), { screenshotDisplayType: "APP_IPHONE_65" });
  assert.equal(await said("look"), `Also on the page, and not in the files: words in French (France). ${rest}`);
  other.to.appScreenshots = apple.pictures().slice(0, 2);
  assert.equal(await said("look"), `Also on the page, and not in the files: words in French (France), and pictures for another screen. ${rest}`);
  // The name and subtitle are kept in one place, and the rest of the words in another. French can be in either.
  const [french] = apple.infos[0].words.splice(0, 1);
  assert.match(await said("look"), /French/);
  apple.infos[0].words.push(french);
  apple.version().words.shift();
  assert.match(await said("look"), /French/);
  apple.infos[0].words.pop();
  assert.equal(await said("send"), `Also on the page, and not in the files: pictures for another screen. ${rest}`);
  assert.deepEqual(apple.writes(), []);
});

test("our own coin is noticed even when the app's with Apple already, or in the store", async () => {
  for (const state of ["WAITING_FOR_REVIEW", "IN_REVIEW", "PENDING_DEVELOPER_RELEASE", "READY_FOR_DISTRIBUTION"]) {
    const apple = await finished();
    apple.version().build = apple.builds.find(({ attributes }) => attributes.version === "4502");
    apple.move(apple.version(), state);
    const { code, text } = await run(apple, "look");
    assert.equal(code, 1, state);
    assert.match(text, /^Build: 4502 is for our own phones only\. It has the office's coin in it, so it must never get near the store\. Take it back on Apple's page, now\.$/m);
  }
});

test("a version in the store has nothing left to do, and nobody's asked what's new about the first one", async () => {
  const apple = await finished();
  apple.move(apple.version(), "READY_FOR_DISTRIBUTION");
  apple.builds.forEach(({ attributes }) => { attributes.expired = true; });
  const { code, text } = await run(apple, "look");
  assert.equal(code, 0, text);
  assert.match(text, /^iPhone 1\.1\.0 is in the store\./);
});

// --- put ---

test("put fills in the whole page from the files, and the second time it does nothing", async () => {
  // Apple may make a new version's words a moment after the version.
  const behind = ["GET /v1/appStoreVersions/:/appStoreVersionLocalizations"];
  for (const options of [{}, { version: null }, { version: null, behind }, { nothing: "empty" }]) {
    const apple = pretend(options);
    const { code, text } = await run(apple, "put", { files: undecided });
    assert.equal(code, 0, text);
    assert.match(text, /Still for somebody to decide: sexual content or nudity\./);
    const page = apple.page();
    assert.equal(page.versions, 1);
    has(page, { rights: files.contentRights, shelves: files.categories, shop: { prices: [0], countries: ["USA"], newOnes: false } });
    has(page.version, { versionString: "1.1.0", platform: "IOS", releaseType: "MANUAL", copyright: null });
    has(page.review, { notes: files.notes, demoAccountRequired: false, contactPhone: null });
    has(page.front[1], { locale: "en-US", name: files.name, subtitle: files.subtitle, privacyPolicyUrl: files.privacyPolicyUrl });
    const { promotionalText, description, keywords, supportUrl, marketingUrl } = files;
    has(page.words[1], { locale: "en-US", promotionalText, description, keywords, supportUrl, marketingUrl, whatsNew: null });
    for (const [question, answer] of Object.entries(undecided.rating)) assert.equal(page.rating[question], answer === "" ? null : answer, question);
    const again = await run(apple.fresh(), "put", { files: undecided });
    assert.equal(again.code, 0);
    assert.deepEqual(apple.writes(), []);
    assert.deepEqual(apple.page(), page);
  }
});

test("the new age-rating answers can go up by themselves, before there's any version", async () => {
  const apple = pretend({ version: null });
  const { code, text } = await run(apple, "put rating");
  assert.equal(code, 0);
  assert.equal(text, "Age rating:\n  Sent: 28 of them.");
  assert.deepEqual(apple.writes(), ["PATCH /v1/ageRatingDeclarations/:"]);
  assert.equal(apple.version(), undefined);
  assert.deepEqual([apple.page().rating.sharedLocation, apple.page().rating.datingAndRelationships], [false, false]);
});

test("the first version Apple makes by itself gets our number, and there's never a second one", async () => {
  const apple = pretend({ version: "1.0" });
  await run(apple, "put words");
  assert.deepEqual(apple.versions.map(({ attributes }) => attributes.versionString), ["1.1.0"]);
});

test("only what's different is sent", async () => {
  const apple = await finished();
  apple.words().attributes.keywords = "clocks";
  Object.assign(apple.infos[0].rating.attributes, { gambling: true, kidsAgeBand: "NINE_TO_ELEVEN" });
  assert.equal((await run(apple, "put")).text, `Words:
  Sent: keywords.
Contact and copyright:
  There already, and left alone.
Age rating:
  Sent: gambling, kids age band.
Price and countries:
  The same already.`);
  assert.deepEqual(apple.calls.filter(({ method }) => method !== "GET").map(({ sent }) => sent.data.attributes), [{ keywords: files.keywords }, { gambling: false, kidsAgeBand: null }]);
});

test("while Apple has it, nothing's changed, and it says so", async () => {
  const apple = await finished();
  Object.assign(apple.words().attributes, { keywords: "clocks" });
  apple.sell([[0.99]], "all", true);
  for (const [state, said] of [["WAITING_FOR_REVIEW", "is waiting for Apple's reviewers"], ["IN_REVIEW", "is with Apple's reviewers"], ["PENDING_DEVELOPER_RELEASE", "has a yes from Apple, and waits for a person to press Release on Apple's page"], ["ACCEPTED", "has a yes from Apple"],
    [undefined, "is there, but Apple doesn't say how far it's got. Look at it on Apple's page"],
    // Apple might add one. Its description hasn't got it, so this isn't tried against that.
    ...questionsInDescription ? [] : [["SOMETHING_NEW", 'is what Apple calls "something new". Look at it on Apple\'s page']]]) {
    apple.move(apple.version(), state);
    const before = [apple.page(), apple.wanted];
    for (const command of ["put", "put words", "put rating", "put price", "put contact", ["pictures", pictures(1, 2)], "choose 4501"]) {
      assert.deepEqual(await run(apple, command, { env: contact }), { code: 1, text: `iPhone 1.1.0 ${said}. Nothing's been changed.` });
    }
    assert.doesNotMatch((await run(apple, "look")).text, /puts that right|another one's/);
    assert.deepEqual(apple.writes(), []);
    assert.deepEqual([apple.page(), apple.wanted], before);
  }
});

test("nothing's done, and nothing's sent, while nobody can say how far the version's got", async () => {
  const apple = await finished();
  delete apple.version().attributes.appVersionState;
  for (const [command, last] of [["look", "There's something left to do."], ["send --yes-send-it", "Nothing's been sent. There's something to do first."]]) {
    const { code, text } = await run(apple, command);
    assert.equal(code, 1);
    assert(text.startsWith("iPhone 1.1.0 is there, but Apple doesn't say how far it's got. Look at it on Apple's page.\n") && text.endsWith(`\n${last}`), text);
  }
  assert.deepEqual(apple.writes(), []);
});

test("what every device shares is left alone while another device's version is with Apple", async () => {
  const why = "Every device shares that, and another one's version is with Apple.";
  // Apple might not say so about the shared part itself, only about the other device's version.
  for (const shared of ["IN_REVIEW", "PREPARE_FOR_SUBMISSION"]) {
    const apple = await finished();
    apple.move(apple.newVersion("TV_OS", "1.1.0"), "IN_REVIEW");
    apple.infos[0].attributes.state = shared;
    apple.front().attributes.subtitle = "Clocks";
    apple.words().attributes.keywords = "clocks";
    apple.infos[0].rating.attributes.gambling = true;
    const before = await run(apple, "look");
    assert(before.text.includes(`"put words" puts that right.\n  Has to wait: subtitle. ${why}\n`), before.text);
    assert(before.text.includes(`Age rating:\n  Different: gambling. Apple has yes, the files say no.\n  Has to wait: gambling. ${why}\n  The rest`), before.text);
    const { code, text } = await run(apple, "put");
    assert.equal(code, 1);
    assert(text.includes(`Words:\n  Sent: keywords.\n  Has to wait: subtitle. ${why}\n`), text);
    assert(text.includes(`Age rating:\n  Has to wait: gambling. ${why}\n`), text);
    assert.deepEqual(apple.writes(), ["PATCH /v1/appStoreVersionLocalizations/:"]);
  }
});

test("other languages, other devices, older versions and somebody else's app are never touched", async () => {
  const apple = pretend({ version: null });
  apple.move(apple.newVersion("IOS", "1.0.0"), "READY_FOR_DISTRIBUTION");
  const old = apple.version();
  const television = apple.newVersion("TV_OS", "1.0.0");
  const rest = () => structuredClone([old, television].map(({ attributes, words, review }) => [attributes, words.map(one => one.attributes), review?.attributes])
    .concat([[apple.front("fr-FR").attributes, apple.words("IOS", "fr-FR").attributes]]));
  await run(apple, "put");
  const before = rest();
  Object.assign(apple.words().attributes, { description: "Clocks.", keywords: "clocks" });
  await run(apple, "put", { env: contact });
  await run(apple, ["pictures", eight]);
  await run(apple, "choose 4501");
  assert.deepEqual(rest(), before);
  assert.deepEqual([old.attributes.copyright, television.attributes.copyright, television.build], [null, null, null]);
  assert.equal(apple.version().attributes.copyright, SOMEBODY.copyright);
});

test("the television and the Mac have pages of their own", async () => {
  const apple = await finished();
  assert.match((await run(apple, "look tvos")).text, /^There's no Apple TV 1\.1\.0 on Apple's page yet\. "put words tvos" makes it\.[^]*"choose 4601 tvos" picks/);
  assert.equal((await run(apple, "put tvos words")).code, 0);
  assert.equal((await run(apple, "put words macos")).code, 0);
  assert.deepEqual(apple.versions.map(({ attributes }) => attributes.platform), ["MAC_OS", "TV_OS", "IOS"]);
  for (const [name, width, height, platform, screen] of [["tvos", 1920, 1080, "TV_OS", "APP_APPLE_TV"], ["macos", 2560, 1600, "MAC_OS", "APP_DESKTOP"]]) {
    assert.equal((await run(apple, ["pictures", folder({ "1.png": png(1, { width, height }) }), name])).code, 0);
    assert.equal(apple.pictures(platform, screen).length, 1);
  }
  assert.equal(apple.pictures().length, 8);
});

test("what's new waits for the second version, and then somebody has to write it", async () => {
  const apple = await finished();
  assert.doesNotMatch((await run(apple, "look", { files: { ...files, whatsNew: "Clocks." } })).text, /what's new/);
  apple.move(apple.version(), "READY_FOR_DISTRIBUTION");
  const next = { settings: { ...settings, version: "1.2.0" }, files: { ...files, whatsNew: null } };
  assert.match((await run(apple, "put", next)).text, /^Made iPhone 1\.2\.0 on Apple's page\.\nWords:\n {2}Still for somebody to decide: what's new\. The answer goes in Release\/Listing\./);
  assert.equal((await run(apple, "look", next)).code, 1);
  next.files.whatsNew = "Clocks.";
  assert.match((await run(apple, "put", next)).text, /Sent: what's new\./);
  assert.equal(apple.words().attributes.whatsNew, "Clocks.");
  assert.equal(apple.versions.length, 2);
});

test("a version that's been out in the store is left as it is, and the next one needs a number", async () => {
  for (const [state, said] of [["READY_FOR_DISTRIBUTION", "is in the store"], ["REPLACED_WITH_NEW_VERSION", "was in the store until a newer one took its place"]]) {
    const apple = await finished();
    apple.move(apple.version(), "READY_FOR_DISTRIBUTION");
    apple.version().attributes.appVersionState = state;
    const why = `iPhone 1.1.0 ${said}. Nothing's been changed. The next version needs its own number in project.yml first.`;
    const sent = await run(apple, "send --yes-send-it");
    assert(sent.code === 1 && sent.text.endsWith(`\n${why}`), sent.text);
    apple.words().attributes.keywords = "clocks";
    const { code, text } = await run(apple, "put");
    assert(code === 1 && text.startsWith(`${why}\nAge rating:`), text);
    assert.deepEqual(apple.writes(), []);
  }
});

test("it ends up free and only in the United States, wherever it starts from", async () => {
  // A price has the day it starts and the day it ends, if there are any. One that's over doesn't count, and one that's booked does.
  const starts = [
    [["price", "countries, adding new countries by itself"], null, null],
    [["price", "countries, adding new countries by itself"], [], null],
    [["price", "countries"], [[0.99]], "all", true],
    [["price", "countries"], [[0], [0.99, "2999-01-01"]], ["USA", "CAN"], false],
    [["price"], [[0.99, null, "2999-01-01"], [0, "2999-01-01"]], ["USA"], false],
    [["countries"], [[1.99, null, "2026-01-01"], [0]], ["GBR"], false],
    [["countries"], [[0]], [], true],
  ];
  for (const [sent, ...start] of starts) {
    const apple = pretend();
    apple.sell(...start);
    const { code, text } = await run(apple, "put price");
    const { prices, countries, newOnes } = apple.shop();
    assert(code === 0 && prices.at(-1) === 0 && countries.join() === "USA", text);
    assert.deepEqual(text.match(/(?<=Sent: ).*(?=\.)/g), sent);
    // Once there's a list of countries, the box for new ones can only be changed on Apple's page. Look and put both say so.
    const box = "Only a person can change this: adding new countries by itself. Apple has yes, the files say no. It's under Pricing and Availability on Apple's page.";
    assert.equal(newOnes, start.at(-1) === true);
    assert.equal(text.includes(box), newOnes);
    const shop = (await run(apple.fresh(), "look")).text.match(/^Price and countries:(.*(?:\n {2}.*)*)/m)[1];
    assert.equal(shop, newOnes ? `\n  ${box}\n  The rest is the same as the files.` : " the same as the files.");
    assert.equal((await run(apple, "put price")).code, 0);
    assert.deepEqual(apple.writes(), []);
  }
  assert.deepEqual(await run(pretend(), "put price", { files: { ...files, price: 0.5 } }), { code: 1, text: "Price and countries:\nApple's list of prices hasn't got 0.5 in it." });
});

test("if Apple hasn't made a page yet, or a place for the age rating, it says to wait", async () => {
  const bare = pretend();
  bare.infos.length = 0;
  assert.deepEqual(await run(bare, "look"), { code: 1, text: "Apple hasn't made this app's page yet. Give it a few minutes, and run it again." });
  for (const nothing of [404, "empty"]) {
    const apple = pretend({ nothing });
    apple.infos[0].rating = null;
    assert.deepEqual(await run(apple, "put rating"), { code: 1, text: "Age rating:\nApple hasn't made a place for these yet. Give it a few minutes, and run it again." });
    assert.deepEqual(apple.writes(), []);
  }
});

test("the contact and the copyright line go in when they're given, and are left alone once they're there", async () => {
  const apple = await finished();
  assert.equal(apple.version().attributes.copyright, SOMEBODY.copyright);
  has(apple.version().review.attributes, { contactFirstName: SOMEBODY.first, contactLastName: SOMEBODY.last, contactEmail: SOMEBODY.email, contactPhone: SOMEBODY.phone });
  const { code, text } = await run(apple, "put contact", { env: { ...contact, REVIEW_PHONE: "+1 555 010 0100", COPYRIGHT: "Somebody else" } });
  assert.deepEqual([code, text, apple.writes()], [0, "Contact and copyright:\n  There already, and left alone.", []]);
  // One of them's missing, and nobody gave it.
  apple.version().review.attributes.contactPhone = null;
  assert.match((await run(apple, "put")).text, /Only a person has these: phone number\. Type them on Apple's page, or give them to one run of "put contact"\./);
  assert.deepEqual(apple.writes(), []);
  const early = pretend({ version: null });
  assert.deepEqual(await run(early, "put contact", { env: contact }), { code: 1, text: `There's no iPhone 1.1.0 on Apple's page yet. "put words" makes it.` });
});

test("when Apple won't take a phone number, what it said isn't repeated", async () => {
  const apple = pretend();
  const { code, text } = await run(apple, "put contact", { env: { ...contact, REVIEW_PHONE: "555 010 0199" } });
  assert.equal(code, 1);
  assert.match(text, /Apple answered 409, and didn't take the contact or the copyright line\. .* A phone number has to start with \+ and the country code\.$/);
});

// --- pictures ---

test("a picture's size and see-through layer are read from the file itself", () => {
  assert.deepEqual(measure(png(1)), { size: "1320 x 2868", clear: false });
  assert.deepEqual([4, 6].map(colour => measure(png(1, { colour })).clear), [true, true]);
  assert.equal(measure(png(1, { colour: 3, extra: [block("PLTE", Buffer.alloc(3)), block("tRNS", Buffer.alloc(1))] })).clear, true);
  for (const start of [0xc0, 0xc2]) assert.deepEqual(measure(jpeg(1290, 2796, start)), { size: "1290 x 2796", clear: false });
  for (const bytes of ["", "GIF89a", "\x89PNG\r\n\x1a\n", "\xff\xd8", "\xff\xd8\xff\xe0"]) assert.equal(measure(Buffer.from(bytes, "latin1")), null);
  assert.equal(measure(png(1).subarray(0, 40)), null);
});

test("pictures go up whole, in the order of their names", async () => {
  const apple = pretend();
  await run(apple, "put words");
  const names = ["10-out.png", "2-room.png", "1-owl.jpg"];
  const files = { "10-out.png": png(10), "2-room.png": png(2), "1-owl.jpg": jpeg(1320, 2868), ".DS_Store": Buffer.from("x") };
  const { code, text } = await run(apple.fresh(), ["pictures", folder(files)]);
  assert.equal(code, 0);
  assert.equal(text, `Wrote down which pictures belong there, in Release/Listing/pictures.json. Keep that with the project.
Putting up 3 pictures, and waiting until Apple's finished.
  1-owl.jpg is up.
  2-room.png is up.
  10-out.png is up.
iPhone 1.1.0 has its 3 pictures now.`);
  assert.deepEqual(apple.pictures().map(({ attributes }) => attributes.fileName), names.reverse());
  for (const { attributes, bytes } of apple.pictures()) assert(bytes.equals(files[attributes.fileName]));
});

test("the same pictures again change nothing", async () => {
  const apple = await finished();
  assert.deepEqual(await run(apple, ["pictures", eight]), { code: 0, text: "iPhone 1.1.0 has the same 8 pictures already." });
  assert.deepEqual(apple.writes(), []);
});

test("every file is checked before anything's touched, and all that's wrong is said at once", async () => {
  const apple = await finished();
  const { wanted } = apple;
  const at = folder({
    "1-fine.png": png(1), "2-small.png": png(2, { width: 1179, height: 2556 }), "3-clear.png": png(3, { colour: 6 }), "4-notes.txt": Buffer.from("notes"), "5-cut.png": png(5).subarray(0, 30),
  });
  mkdirSync(join(at, "6-more"));
  assert.deepEqual(await run(apple, ["pictures", at]), { code: 1, text: `2-small.png is 1179 x 2556, and Apple won't take that. iPhone pictures are 1320 x 2868.
3-clear.png has a see-through layer (an alpha channel), and Apple won't take that. Save it without one, or as a JPEG.
4-notes.txt isn't a PNG or a JPEG.
5-cut.png isn't a PNG or a JPEG.
6-more isn't a PNG or a JPEG.
Nothing's been touched.` });
  assert.match((await run(apple, ["pictures", pictures(...Array(11).keys())])).text, /There are 11 pictures, and Apple takes ten at most\./);
  assert.match((await run(apple, ["pictures", folder({})])).text, /There are no pictures in that folder\./);
  assert.match((await run(apple, ["pictures", join(room, "nowhere")])).text, /That folder isn't there\./);
  assert.match((await run(apple, ["pictures", eight, "tvos"])).text, /1-room\.png is 1320 x 2868, and Apple won't take that\. Apple TV pictures are 1920 x 1080\./);
  assert.deepEqual(apple.calls, []);
  assert.deepEqual(apple.wanted, wanted);
});

test("which pictures belong there is written down before any go up, and if it can't be, none do", async () => {
  const apple = await finished();
  const { ios } = apple.wanted;
  const at = pictures(1, 2);
  // The folder's name is private as far as this knows. Only the file's is said.
  const { code, text } = await run(apple, ["pictures", at], { write: () => readFileSync(join(room, "Pat", "pictures.json")) });
  assert.deepEqual([code, text, apple.writes()], [1, "pictures.json can't be opened.", []]);
  await run(apple, ["pictures", at], { write: pictures => { apple.wanted = pictures; assert.deepEqual(apple.writes(), []); } });
  assert.deepEqual(Object.keys(apple.wanted.ios), ["1-room.png", "2-room.png"]);
  assert.deepEqual(Object.values(apple.wanted.ios), Object.values(ios).slice(0, 2));
  // Every device has its own.
  await run(apple, "put words tvos");
  await run(apple, ["pictures", folder({ "1.png": png(1, { width: 1920, height: 1080 }) }), "tvos"]);
  assert.deepEqual(Object.entries(apple.wanted).map(([name, pictures]) => [name, Object.keys(pictures).length]), [["ios", 2], ["tvos", 1]]);
});

test("look notices pictures that were moved, taken down or put up by hand", async () => {
  const spoils = [apple => apple.pictures().reverse(), apple => apple.pictures().pop(), apple => apple.pictures().splice(3, 1), apple => { apple.wanted = {}; }];
  for (const spoil of spoils) {
    const apple = await finished();
    spoil(apple);
    const { code, text } = await run(apple, "look");
    assert.equal(code, 1);
    assert.match(text, /^Pictures: [78], and they aren't the ones in the files\. "pictures <folder>" puts that right\.$/m);
    assert.equal((await run(apple, ["pictures", eight])).code, 0);
    assert.equal((await run(apple, "look")).code, 0);
  }
  // Once Apple has the version it's too late to put any up.
  const apple = await finished();
  apple.pictures().reverse();
  apple.move(apple.version(), "IN_REVIEW");
  assert.match((await run(apple, "look")).text, /^Pictures: 8, and they aren't the ones in the files\.$/m);
});

test("pictures and a build wait for a page with our number on it", async () => {
  const apple = pretend({ version: "1.0" });
  for (const command of [["pictures", eight], "choose 4501"]) {
    assert.deepEqual(await run(apple, command), { code: 1, text: `Apple's page is still for iPhone 1.0. "put words" makes it 1.1.0.` });
    assert.match((await run(pretend({ version: null }), command)).text, /^There's no iPhone 1\.1\.0 on Apple's page yet\. "put words" makes it\.$/);
  }
  assert.deepEqual(apple.writes(), []);
  const french = pretend({ version: "1.1.0", languages: ["fr-FR"] });
  assert.deepEqual(await run(french, ["pictures", eight]), { code: 1, text: `There are no words on iPhone 1.1.0 yet, and Apple keeps the pictures with them. "put words" comes first.` });
});

const done = ({ attributes }) => attributes.assetDeliveryState.state === "COMPLETE";

test("the old pictures stay in front until Apple's finished with all the new ones", async () => {
  const apple = await finished();
  await run(apple, ["pictures", pictures(1, 2, 3, 4)]);
  const [old, fresh] = [[1, 2, 3, 4], [11, 12, 13, 14, 15]];
  const starts = (all, some) => some.every((one, i) => all[i] === one);
  let both = 0;
  apple.watch = () => {
    const there = inside(apple);
    assert(starts(there, old) || (starts(there, fresh) && apple.pictures().slice(0, 5).every(done)), `there's no whole set in ${there}`);
    both += there.length === 9;
  };
  assert.equal((await run(apple, ["pictures", pictures(...fresh)])).code, 0);
  assert(both);
  assert.deepEqual(inside(apple), fresh);
});

test("with no room for both, an old picture only makes way when a new one's ready to stand in for the last", async () => {
  const apple = await finished();
  const [old, fresh] = [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]];
  await run(apple, ["pictures", pictures(...old)]);
  apple.watch = () => {
    assert(apple.pictures().filter(done).length >= 9 && apple.pictures().length <= 10);
    // People see the front ones first, so those stay the longest.
    const left = inside(apple).filter(one => old.includes(one));
    assert.deepEqual(left, old.slice(0, left.length));
  };
  const { code, text } = await run(apple, ["pictures", pictures(...fresh)]);
  assert.equal(code, 0);
  assert.match(text, /Apple takes ten at most, so the old ones make way one at a time, as the new ones are ready\./);
  assert.deepEqual(inside(apple), fresh);
  // Those that are staying take up room as well.
  apple.watch = null;
  assert.equal((await run(apple, ["pictures", pictures(11, 12, 13, 21, 22)])).code, 0);
  assert.deepEqual(inside(apple), [11, 12, 13, 21, 22]);
});

test("only the pictures that changed go up again, and they all end up in order", async () => {
  const apple = await finished();
  await run(apple, ["pictures", pictures(8, 1, 30, 2)]);
  assert.deepEqual(inside(apple), [8, 1, 30, 2]);
  assert.equal(apple.writes().filter(write => write === "POST /v1/appScreenshots").length, 1);
  await run(apple.fresh(), ["pictures", pictures(2, 30, 1, 8)]);
  assert.deepEqual(inside(apple), [2, 30, 1, 8]);
  assert.deepEqual(apple.writes(), ["PATCH /v1/appScreenshotSets/:/relationships/appScreenshots"]);
});

test("if Apple can't use a picture, the old ones are still there and its reason is said", async () => {
  const apple = await finished();
  apple.dislikes = ({ bytes }) => bytes.includes("picture 12");
  const at = pictures(11, 12);
  const { code, text } = await run(apple, ["pictures", at]);
  assert.equal(code, 1);
  assert.match(text, /^Apple couldn't use 2-room\.png\. IMAGE_TOO_ODD: The picture is too odd\. Ask \(private\), .*\.$/m);
  assert.deepEqual(inside(apple).slice(0, 8), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.match((await run(apple, "look")).text, /^Pictures: 10, and Apple couldn't use 1 of them\. That file has to change, and then "pictures <folder>" finishes the job\.$/m);
  // It can be Apple's own mistake, so the same file gets another go. The refused one makes room for it, and the old ones don't have to.
  apple.dislikes = () => false;
  const again = await run(apple, ["pictures", at]);
  assert.equal(again.code, 0);
  assert.doesNotMatch(again.text, /ten at most/);
  assert.deepEqual(inside(apple), [11, 12]);
});

test("if Apple takes too long over them, running it again later picks up where it was", async () => {
  const apple = await finished();
  apple.slow = true;
  const at = pictures(21, 22);
  const { code, text } = await run(apple, ["pictures", at]);
  assert.equal(code, 1);
  assert.match(text, /Apple's still working on the pictures\. Nothing's lost\. Run it again and it carries on\.$/);
  assert.deepEqual(inside(apple).slice(0, 8), [1, 2, 3, 4, 5, 6, 7, 8]);
  // The right ones on their own, but not ready, only want a little time.
  const waiting = await finished();
  for (const { attributes } of waiting.pictures().slice(0, 2)) attributes.assetDeliveryState.state = "UPLOAD_COMPLETE";
  waiting.slow = true;
  assert.match((await run(waiting, "look")).text, /^Pictures: 8, and Apple hasn't finished with 2 of them\. Give it a few minutes\.$/m);
  assert.equal((await run(waiting, ["pictures", eight])).code, 1);
  apple.slow = false;
  assert.equal((await run(apple.fresh(), ["pictures", at])).code, 0);
  assert(!apple.writes().includes("POST /v1/appScreenshots"));
  assert.deepEqual(inside(apple), [21, 22]);
});

// --- the build ---

test("a build with our own coin in it never gets near the store, and neither does one that isn't ready", async () => {
  const apple = await finished();
  apple.version().build = null;
  for (const [version, options] of [["4701", { state: "FAILED" }], ["4702", { state: "INVALID" }], ["4703", { expired: true }], ["4704", { audience: null }]]) apple.addBuild(version, options);
  for (const [version, why] of [
    ["4502", "Build 4502 is for our own phones only. It has the office's coin in it, so it must never get near the store."],
    ["4503", "Build 4503 isn't ready. Apple's still working on it."],
    ["4701", "Build 4701 was turned down by Apple."],
    ["4702", "Build 4702 was turned down by Apple."],
    ["4703", "Build 4703 has expired."],
    ["4704", "Build 4704 might not be one the store can have. Apple doesn't say."],
    ["4601", "There's no build 4601 of iPhone 1.1.0 in TestFlight."],
    ["45", "There's no build 45 of iPhone 1.1.0 in TestFlight."],
  ]) assert.deepEqual(await run(apple, `choose ${version}`), { code: 1, text: `${why} Nothing's been changed.` });
  assert.deepEqual(apple.writes(), []);
  assert.deepEqual(await run(apple, "choose 4501"), { code: 0, text: "iPhone 1.1.0 has build 4501 now." });
  assert.equal(apple.version().build.number, "1.1.0");
  assert.deepEqual(await run(apple.fresh(), "choose 4501"), { code: 0, text: "iPhone 1.1.0 has build 4501 already." });
  assert.deepEqual(apple.writes(), []);
});

test("a build's device and version are checked here as well, whatever Apple's list has in it", async () => {
  const apple = await finished();
  apple.loose = true;
  // There's a 4401 of 1.0.0, a 4401 of 1.1.0 and a 4601 for the television.
  assert.deepEqual(await run(apple, "choose 4401"), { code: 0, text: "iPhone 1.1.0 has build 4401 now." });
  assert.equal(apple.version().build.number, "1.1.0");
  assert.deepEqual(await run(apple, "choose 4601"), { code: 1, text: "There's no build 4601 of iPhone 1.1.0 in TestFlight. Nothing's been changed." });
  assert.match((await run(apple, "look")).text, /^Build: 4401\. There's a newer one, 4501\.$/m);
});

// --- sending it ---

test("without the exact letters nothing's sent, and it says what would happen", async () => {
  const apple = await finished();
  for (const command of ["send", "send ios", "send --yes", "send --YES-SEND-IT", "send --yes-send-it-now", "send --yes-send-it --but-not-yet"]) {
    const { code, text } = await run(apple, command);
    assert.equal(code, 1);
    assert(text.endsWith(`
This sends iPhone 1.1.0, build 4501, to Apple's reviewers.
If they say yes, it waits until a person presses Release on Apple's page.
It also tells Apple we have the right to show every picture in it. That's only true once every artist has said so. Read "Before the App Store" in Release/AppStore.md first.
Nothing's been sent. Once a person has said yes, it's "send" with --yes-send-it after it.`), text);
  }
  assert.deepEqual(apple.writes(), []);
  // It has to say so if it wouldn't wait for us.
  apple.version().attributes.releaseType = "AFTER_APPROVAL";
  assert.match((await run(apple, "send", { files: { ...files, release: "AFTER_APPROVAL" } })).text, /\nIf they say yes, it goes into the store by itself\.\n/);
});

test("it isn't sent while anything's missing, different or undecided, or the build's the wrong kind", async () => {
  const build = version => apple => { apple.version().build = apple.builds.find(({ attributes }) => attributes.version === version); };
  const wrongs = [
    [apple => { apple.words().attributes.supportUrl = null; }], [apple => { apple.front().attributes.subtitle = "Clocks"; }], [() => {}, undecided],
    [build("4502")], [build("4503")], [build("4401")], [apple => { apple.version().build = null; }], [apple => { apple.version().build.attributes.expired = true; }],
    [apple => { apple.words().sets = []; }], [apple => { apple.pictures()[3].attributes.assetDeliveryState.state = "UPLOAD_COMPLETE"; apple.slow = true; }],
    [apple => { apple.pictures().pop(); }], [apple => { apple.wanted = {}; }],
    [apple => { apple.version().attributes.copyright = null; }], [apple => { apple.version().review.attributes.contactPhone = ""; }],
    [apple => { apple.version().attributes.versionString = "1.0"; }], [apple => apple.sell([[0.99]], ["USA"], false)], [apple => apple.sell([[0]], "all", false)],
    [apple => { apple.infos[0].rating.attributes.gambling = null; }],
  ];
  for (const [spoil, files] of wrongs) {
    const apple = await finished();
    spoil(apple);
    const { code, text } = await run(apple, "send --yes-send-it", files && { files });
    assert.equal(code, 1, spoil.toString());
    assert.match(text, /\nNothing's been sent\. There's something to do first\.$/);
    assert.deepEqual(apple.writes(), []);
  }
});

test("with a person's yes it goes once, and after that it says who's got it", async () => {
  const apple = await finished();
  const { code, text } = await run(apple, "send --yes-send-it");
  assert.equal(code, 0);
  assert.match(text, /\niPhone 1\.1\.0, build 4501, has gone to Apple's reviewers\.$/);
  assert.deepEqual(apple.writes(), ["POST /v1/reviewSubmissions", "POST /v1/reviewSubmissionItems", "PATCH /v1/reviewSubmissions/:"]);
  assert.deepEqual(apple.page().piles, [["WAITING_FOR_REVIEW", ["READY_FOR_REVIEW"]]]);
  assert.deepEqual(await run(apple.fresh(), "send --yes-send-it"), { code: 0, text: "iPhone 1.1.0 is waiting for Apple's reviewers. There's nothing to send." });
  assert.deepEqual(apple.writes(), []);
});

test("after a no from Apple, it's put right and goes back in the same pile", async () => {
  const apple = await finished();
  await run(apple, "send --yes-send-it");
  apple.reviewed(false);
  assert.match((await run(apple.fresh(), "send")).text, /^iPhone 1\.1\.0 was turned down by Apple's reviewers\. Their reasons are on Apple's page\./);
  await apple.fresh();
  await run(apple, "put words", { files: { ...files, keywords: "clocks" } });
  // There can be an empty one in front of it.
  apple.submissions.unshift(Object.assign(apple.pack(), { items: [] }));
  await run(apple.fresh(), "send --yes-send-it", { files: { ...files, keywords: "clocks" } });
  assert.deepEqual(apple.writes(), ["PATCH /v1/reviewSubmissionItems/:", "PATCH /v1/reviewSubmissions/:"]);
  assert.deepEqual(apple.page().piles, [["READY_FOR_REVIEW", []], ["WAITING_FOR_REVIEW", ["READY_FOR_REVIEW"]]]);
  apple.reviewed(true);
  assert.match((await run(apple.fresh(), "send --yes-send-it")).text, /^iPhone 1\.1\.0 has a yes from Apple, and waits for a person to press Release/);
});

test("nothing else goes along with it", async () => {
  const apple = await finished();
  apple.submissions.push(apple.pack());
  const { code, text } = await run(apple, "send --yes-send-it");
  assert.equal(code, 1);
  assert.match(text, /\nNothing's been sent\. Something else is packed to go to Apple's reviewers too\. Look at it on Apple's page first, under App Review\.$/);
  assert.deepEqual(apple.writes(), []);
  // Once somebody's taken it out again, ours can go.
  apple.submissions[0].items[0].attributes.state = "REMOVED";
  assert.equal((await run(apple, "send --yes-send-it")).code, 0);
  assert.deepEqual(apple.page().piles, [["WAITING_FOR_REVIEW", ["REMOVED", "READY_FOR_REVIEW"]]]);
});

test("if Apple won't take it, its real reasons are said", async () => {
  const apple = await finished();
  apple.privacyAnswered = false;
  const { code, text } = await run(apple, "send --yes-send-it");
  assert.equal(code, 1);
  assert.match(text, /\nApple won't take it yet, so nothing's been sent\. This is what it said\.\nApple answered 409 to POST \/v1\/reviewSubmissionItems: .* Answers to what data your app collects are required\./);
  assert.equal(apple.version().attributes.appVersionState, "PREPARE_FOR_SUBMISSION");
  apple.privacyAnswered = true;
  assert.equal((await run(apple, "send --yes-send-it")).code, 0);
  assert.equal(apple.submissions.length, 1);
});

test("nothing but a person's own command can send it", () => {
  const script = readFileSync(here("../Tools/listing.mjs"), "utf8");
  // The one line that sends it is in send, send isn't handed to anybody else, and only main calls it.
  const [, inSend] = script.split("async function send(");
  assert.equal(script.split("submitted: true").length, 2);
  assert(inSend.slice(0, inSend.indexOf("\n}\n")).includes("submitted: true"));
  assert.doesNotMatch(script, /export async function send/);
  assert.equal(script.match(/(?<!function )\bsend\(/g).length, 1);
  assert.match(script, /if \(command === "send"\) done = await send\(/);
  for (const place of ["../Tools/", "../../.github/workflows/"].map(here).filter(existsSync)) {
    for (const name of readdirSync(place, { recursive: true })) if (name !== "listing.mjs" && statSync(join(place, name)).isFile()) assert.doesNotMatch(readFileSync(join(place, name), "utf8"), /listing\.mjs send|yes-send-it/, name);
  }
});

// --- when it goes wrong ---

/** Has Apple go dead at every request in turn, before and after it's heard it, and runs the same command again. */
async function cutOffEverywhere(start, command, check, { between = () => {}, ...options } = {}) {
  let cuts = 0;
  for (const how of [{ heard: false }, { heard: true }, { heard: true, how: "timeout" }, { heard: true, how: 500 }, { heard: false, how: 429 }]) for (let at = 1; ; ++at, ++cuts) {
    const apple = await start();
    apple.dead = { at, ...how };
    const { code, text } = await run(apple, command, options);
    if (apple.calls.length < at) break;
    assert.equal(code, 1, `request ${at}`);
    assert.match(text, /Nothing's lost\. Run it again and it carries on\.$/);
    apple.dead = null;
    apple.watch = null;
    await between(apple, text);
    const again = await run(apple.fresh(), command, options);
    assert.equal(again.code, 0, `after request ${at}: ${again.text}`);
    check(apple);
  }
  assert(cuts > 5);
}

test("wherever put is cut off, running it again finishes the page", async () => {
  const whole = pretend({ version: null });
  await run(whole, "put", { env: contact });
  await cutOffEverywhere(() => pretend({ version: null }), "put", apple => assert.deepEqual(apple.page(), whole.page()), { env: contact });
});

test("wherever pictures are cut off, there's a whole set, and running it again finishes them", async () => {
  const at = pictures(3, 11, 12);
  const start = async () => {
    const apple = await finished();
    apple.watch = () => {
      const there = inside(apple).filter((_, i) => done(apple.pictures()[i]));
      assert([[1, 2, 3, 4, 5, 6, 7, 8], [3, 11, 12]].some(set => set.every((one, i) => there[i] === one)), `there's no whole set in ${there}`);
    };
    return apple;
  };
  // Until it's run again, look says there's something to do, unless it hadn't begun or it was only the last answer that got lost.
  const between = async apple => {
    const [now, sums] = [inside(apple).join(), Object.keys(apple.wanted.ios).length];
    if (sums === 8) assert.equal(now, "1,2,3,4,5,6,7,8");
    const right = sums === 8 || (now === "3,11,12" && apple.pictures().every(done));
    const { code, text } = await run(apple, "look");
    assert.equal(code, right ? 0 : 1, `${now}\n${text}`);
  };
  await cutOffEverywhere(start, ["pictures", at], apple => {
    assert.deepEqual(inside(apple), [3, 11, 12]);
    assert(apple.pictures().every(done));
  }, { between });
});

test("wherever choose or send is cut off, running it again finishes it, and it only goes once", async () => {
  const start = async () => {
    const apple = await finished();
    apple.version().build = null;
    return apple;
  };
  await cutOffEverywhere(start, "choose 4501", apple => assert.equal(apple.version().build.attributes.version, "4501"));
  // It can have gone without us hearing so, and then it mustn't say it hasn't.
  const between = ({ submissions }, text) => assert(submissions[0]?.attributes.state !== "WAITING_FOR_REVIEW" || !/nothing's been sent/i.test(text));
  await cutOffEverywhere(finished, "send --yes-send-it", apple => assert.deepEqual(apple.page().piles, [["WAITING_FOR_REVIEW", ["READY_FOR_REVIEW"]]]), { between });
});

test("if Apple says there's one already, that one will do", async () => {
  const [versions, sets, items] = ["GET /v1/apps/:/appStoreVersions", "GET /v1/appStoreVersionLocalizations/:/appScreenshotSets", "GET /v1/reviewSubmissions/:/items"];
  // Its list of versions can be behind before one's asked for, and after.
  const apple = pretend({ version: "1.1.0", behind: [versions] });
  assert.equal((await run(apple, "put words")).code, 0);
  const empty = pretend({ version: null });
  empty.watch = () => { empty.watch = null; empty.behind.add(versions); };
  assert.equal((await run(empty, "put words")).code, 0);
  assert.deepEqual([apple, empty].map(({ versions }) => versions.length), [1, 1]);
  assert.deepEqual([apple, empty].map(apple => apple.words().attributes.keywords), [files.keywords, files.keywords]);

  const full = await finished();
  full.behind.add(sets);
  assert.equal((await run(full, ["pictures", pictures(11, 12)])).code, 0);
  assert.deepEqual([inside(full), full.words().sets.length], [[11, 12], 1]);

  // The last run packed it, and stopped before it was sent.
  full.watch = () => { if (full.submissions[0].items.length) full.dead = { at: full.calls.length + 1 }; };
  assert.equal((await run(full.fresh(), "send --yes-send-it")).code, 1);
  Object.assign(full, { watch: null, dead: null }).behind.add(items);
  assert.equal((await run(full.fresh(), "send --yes-send-it")).code, 0);
  assert.deepEqual(full.page().piles, [["WAITING_FOR_REVIEW", ["READY_FOR_REVIEW"]]]);
});

test("whatever Apple says when it refuses something, nothing private comes out", async () => {
  // This pretend Apple repeats everything private in all its errors, and run looks for it in all that's printed.
  const commands = [
    ["look", () => {}], ["send --yes-send-it", () => {}], [["pictures", pictures(1, 11)], () => {}],
    ["choose 4505", apple => apple.addBuild("4505")],
    ["put", apple => { apple.words().attributes.keywords = "clocks"; apple.infos[0].rating.attributes.gambling = true; apple.sell(null, null); }],
  ];
  for (const [command, spoil] of commands) for (let at = 1; ; ++at) {
    const apple = await finished();
    spoil(apple);
    apple.dead = { at, how: 409 };
    const { code, text } = await run(apple, command);
    if (apple.calls.length < at) break;
    const { method } = apple.calls.at(-1);
    assert.equal(code, 1, `${command} ${at}`);
    // What it says about a change is worth reading. A read's only refused because of the key or the account, and the code says that.
    if (method !== "PUT") assert.match(text, method === "GET" ? /^Apple answered 409 to GET \/v\d\/\S+: UNEXPECTED_ERROR\.$/m
      : /^Apple answered 409 to (POST|PATCH|DELETE) \/v\d\/\S+: UNEXPECTED_ERROR: Something went wrong\. Ask \(private\), .*\.$/m);
  }
});

test("a busy Apple is waited for", async () => {
  const calm = await finished();
  for (const busy of [429, 503]) {
    const apple = pretend();
    apple.busy = busy;
    for (const command of ["put", ["pictures", eight], "choose 4501"]) assert.equal((await run(apple, command, { env: contact })).code, 0);
    assert.deepEqual(apple.page(), calm.page());
    assert.equal((await run(apple, "send --yes-send-it")).code, 0);
  }
});

test("a key that isn't where it should be is said without the path, which has the key's number in it", async () => {
  const at = join(room, "Pat", "AuthKey_KEY1234567.p8");
  assert.deepEqual(await run(pretend(), "look", { env: { ASC_KEY_PATH: at } }), { code: 1, text: "There's no readable App Store Connect .p8 key where ASC_KEY_PATH says." });
});

test("without an app record, it says the one thing a person has to do", async () => {
  for (const command of ["look", "put", "send --yes-send-it"]) {
    assert.deepEqual(await run(pretend({ record: false }), command), { code: 1, text: "There's no app record for xyz.officenoun.tv yet. Apple only lets a person make one: App Store Connect, Apps, +, New App." });
  }
});

test("a word it doesn't know is never guessed at", async () => {
  const apple = await finished();
  for (const command of ["", "help", "look constructor", "put constructor", "look watchos", "look ios tvos", "look words", "put everything", "put --yes-send-it", "pictures", "choose", "choose ios", "choose 4501 now", "choose 45x", "send tvso --yes-send-it", "send yes-send-it", "submit --yes-send-it"]) {
    const { code, text } = await run(apple, command);
    assert.equal(code, 2, command);
    assert.match(text, /^Usage: node Tools\/listing\.mjs look/);
  }
  assert.deepEqual(apple.calls, []);
});
