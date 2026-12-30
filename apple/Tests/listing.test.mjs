// Checks Tools/listing.mjs, and the words and answers in Release/Listing, against a pretend Apple. Never contacts Apple.
//
// With ASC_SPEC=<openapi.oas.json>, which is Apple's own description of its API, every request is checked against that too.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createHash, generateKeyPairSync } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { project } from "../Tools/connect.mjs";
import { listing, main, measure } from "../Tools/listing.mjs";
import { QUESTIONS, SOMEBODY, pretend, questionsInDescription, roomLeft } from "./pretend-apple.mjs";

const here = path => fileURLToPath(new URL(path, import.meta.url));
const key = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" });
const env = { ASC_KEY_ID: "KEY1234567", ASC_ISSUER_ID: "11111111-2222-3333-4444-555555555555", ASC_KEY_P8: key };
const contact = { COPYRIGHT: SOMEBODY.copyright, REVIEW_FIRST_NAME: SOMEBODY.first, REVIEW_LAST_NAME: SOMEBODY.last, REVIEW_EMAIL: SOMEBODY.email, REVIEW_PHONE: SOMEBODY.phone };
const settings = { ...project(), version: "1.1.0" };
const written = listing();
// The files as they'll be once somebody's looked at the two pictures.
const files = { ...written, rating: { ...written.rating, sexualContentOrNudity: "NONE" } };
const undecided = { ...files, rating: { ...files.rating, sexualContentOrNudity: null } };

/** Runs a command the way a person would. Everything it prints, in every test, is checked for what it must never say. */
async function run(apple, command, options = {}) {
  const said = [];
  const args = Array.isArray(command) ? command : command.split(" ");
  const code = await main(args, { say: line => said.push(line), fetcher: apple.fetcher, wait: async () => {}, settings, files, ...options, env: { ...env, ...options.env } });
  const text = said.join("\n");
  assert.deepEqual(apple.problems, []);
  assert.doesNotMatch(text, /pat\b|example|owner|@|555|0199|KEY1234567|11111111|eyJ|BEGIN/i, "something private was printed");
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
  for (const [name, text] of texts) assert.doesNotMatch(text, /[—–]|\S@\S|\+\d[\d ()-]{6}|©/, name);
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
  assert.equal(listing(name => name === "answers.json" ? "{}" : " \n").subtitle, null);
});

// --- look ---

test("on an empty page, look says what's missing, what fixes it and what only a person can do", async () => {
  const apple = pretend({ version: null });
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
    const apple = await finished({ nothing });
    const { code, text } = await run(apple, "look");
    assert.equal(code, 0);
    assert.deepEqual(apple.writes(), []);
    assert.equal(text, `iPhone 1.1.0 hasn't been sent to Apple's reviewers yet.
Words: the same as the files.
Contact and copyright: there.
Age rating: the same as the files.
Price and countries: the same as the files.
Pictures: 8, and Apple's finished with all of them.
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
    "Different: adding new countries by itself. Apple has yes, the files say no.",
  ]) assert(text.includes(`\n  ${line}\n`), `${line}\nisn't in\n${text}`);
});

test("Apple's older way of saying infrequent is the same answer", async () => {
  const apple = await finished();
  Object.assign(apple.infos[0].rating.attributes, { horrorOrFearThemes: "INFREQUENT_OR_MILD" });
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
  for (const options of [{}, { version: null }, { version: null, late: true }, { nothing: "empty" }]) {
    const apple = pretend(options);
    const { code, text } = await run(apple, "put", { files: undecided });
    assert.equal(code, 0, text);
    assert.match(text, /Still for somebody to decide: sexual content or nudity\./);
    const page = apple.page();
    assert.equal(page.versions, 1);
    assert.partialDeepStrictEqual(page, {
      rights: files.contentRights, shelves: files.categories, shop: { prices: [0], countries: ["USA"], newOnes: false },
      version: { versionString: "1.1.0", platform: "IOS", releaseType: "MANUAL", copyright: null },
      review: { notes: files.notes, demoAccountRequired: false, contactPhone: null },
    });
    assert.partialDeepStrictEqual(page.front[1], { locale: "en-US", name: files.name, subtitle: files.subtitle, privacyPolicyUrl: files.privacyPolicyUrl });
    const { promotionalText, description, keywords, supportUrl, marketingUrl } = files;
    assert.partialDeepStrictEqual(page.words[1], { locale: "en-US", promotionalText, description, keywords, supportUrl, marketingUrl, whatsNew: null });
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
  apple.infos[0].rating.attributes.gambling = true;
  assert.equal((await run(apple, "put")).text, `Words:
  Sent: keywords.
Contact and copyright:
  There already, and left alone.
Age rating:
  Sent: gambling.
Price and countries:
  The same already.`);
  assert.deepEqual(apple.calls.filter(({ method }) => method !== "GET").map(({ sent }) => sent.data.attributes), [{ keywords: files.keywords }, { gambling: false }]);
});

test("while Apple has it, nothing's changed, and it says so", async () => {
  const apple = await finished();
  Object.assign(apple.words().attributes, { keywords: "clocks" });
  apple.sell([[0.99]], "all", true);
  for (const [state, said] of [["WAITING_FOR_REVIEW", "is waiting for Apple's reviewers"], ["IN_REVIEW", "is with Apple's reviewers"], ["PENDING_DEVELOPER_RELEASE", "has a yes from Apple, and waits for a person to press Release on Apple's page"], ["ACCEPTED", "has a yes from Apple"],
    // Apple might add one. Its description hasn't got it, so this isn't tried against that.
    ...questionsInDescription ? [] : [["SOMETHING_NEW", 'is what Apple calls "something new"']]]) {
    apple.move(apple.version(), state);
    const before = apple.page();
    for (const command of ["put", "put words", "put rating", "put price", "put contact", ["pictures", eight], "choose 4501"]) {
      assert.deepEqual(await run(apple, command, { env: contact }), { code: 1, text: `iPhone 1.1.0 ${said}. Nothing's been changed.` });
    }
    assert.doesNotMatch((await run(apple, "look")).text, /puts that right/);
    assert.deepEqual(apple.writes(), []);
    assert.deepEqual(apple.page(), before);
  }
});

test("what every device shares is left alone while another device's version is with Apple", async () => {
  const apple = await finished();
  apple.move(apple.newVersion("TV_OS", "1.1.0"), "IN_REVIEW");
  apple.front().attributes.subtitle = "Clocks";
  apple.words().attributes.keywords = "clocks";
  const { code, text } = await run(apple, "put words");
  assert.equal(code, 1);
  assert.match(text, /Left alone: subtitle\. Every device shares that, and another one's version is with Apple\.\n {2}Sent: keywords\./);
  assert.equal(apple.front().attributes.subtitle, "Clocks");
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
  assert.equal((await run(apple, ["pictures", folder({ "1.png": png(1, { width: 1920, height: 1080 }) }), "tvos"])).code, 0);
  assert.equal(apple.pictures("TV_OS", "APP_APPLE_TV").length, 1);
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

test("a version that's out in the store is left as it is, and the next one needs a number", async () => {
  const apple = await finished();
  apple.move(apple.version(), "READY_FOR_DISTRIBUTION");
  apple.words().attributes.keywords = "clocks";
  const { code, text } = await run(apple, "put");
  assert.equal(code, 1);
  assert.match(text, /^iPhone 1\.1\.0 is in the store\. Nothing's been changed\. The next version needs its own number in project\.yml first\.\nAge rating:/);
  assert.deepEqual(apple.writes(), []);
});

test("it ends up free and only in the United States, wherever it starts from", async () => {
  const starts = [[null, null], [[[0.99]], "all", true], [[[0], [0.99, "2027-03-01"]], ["USA", "CAN"], false], [[[1.99, null, "2026-01-01"], [0]], ["GBR"], false], [[[0]], [], true]];
  for (const start of starts) for (const oneListOfCountries of [true, false]) {
    const apple = pretend({ oneListOfCountries });
    apple.sell(...start);
    const { code, text } = await run(apple, "put price");
    const { prices, countries, newOnes } = apple.shop();
    assert(prices.at(-1) === 0 && countries.join() === "USA", text);
    // If Apple won't take a second list, the box for new countries is the one thing left, and a person's told.
    const stuck = oneListOfCountries && start[2] === true;
    assert.equal(code, stuck ? 1 : 0);
    assert.equal(newOnes, stuck);
    assert.equal(/only a person can stop Apple adding new ones by itself/.test(text), stuck);
    if (stuck) continue;
    assert.equal((await run(apple.fresh(), "put price")).code, 0);
    assert.deepEqual(apple.writes(), []);
  }
});

test("the contact and the copyright line go in when they're given, and are left alone once they're there", async () => {
  const apple = await finished();
  assert.equal(apple.version().attributes.copyright, SOMEBODY.copyright);
  assert.partialDeepStrictEqual(apple.version().review.attributes, { contactFirstName: SOMEBODY.first, contactLastName: SOMEBODY.last, contactEmail: SOMEBODY.email, contactPhone: SOMEBODY.phone });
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
  // It can come up in what Apple says about something else, too.
  const later = await finished();
  later.dislikes = () => null;
  const { fetcher } = later;
  later.fetcher = async (url, request) => request.method !== "PATCH" ? fetcher(url, request)
    : new Response(JSON.stringify({ errors: [{ code: "ODD", detail: `${SOMEBODY.first} (${SOMEBODY.phone}) wrote ${SOMEBODY.copyright}` }] }), { status: 409 });
  later.words().attributes.keywords = "clocks";
  assert.match((await run(later, "put")).text, /ODD: \(private\) \(\(private\)\) wrote \(private\)$/);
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
  assert.equal(text, "Putting up 3 pictures, and waiting until Apple's finished.\n  1-owl.jpg is up.\n  2-room.png is up.\n  10-out.png is up.\niPhone 1.1.0 has its 3 pictures now.");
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
});

test("pictures and a build wait for a page with our number on it", async () => {
  const apple = pretend({ version: "1.0" });
  for (const command of [["pictures", eight], "choose 4501"]) {
    assert.deepEqual(await run(apple, command), { code: 1, text: `Apple's page is still for iPhone 1.0. "put words" makes it 1.1.0.` });
    assert.match((await run(pretend({ version: null }), command)).text, /^There's no iPhone 1\.1\.0 on Apple's page yet\. "put words" makes it\.$/);
  }
  assert.deepEqual(apple.writes(), []);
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
  await run(apple, ["pictures", pictures(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)]);
  apple.watch = () => assert(apple.pictures().filter(done).length >= 9 && apple.pictures().length <= 10);
  const fresh = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  const { code, text } = await run(apple, ["pictures", pictures(...fresh)]);
  assert.equal(code, 0);
  assert.match(text, /Apple takes ten at most, so the old ones make way one at a time, as the new ones are ready\./);
  assert.deepEqual(inside(apple), fresh);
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
  await run(apple, ["pictures", pictures(1, 2, 3)]);
  apple.dislikes = ({ bytes }) => bytes.includes("picture 12") && { code: "IMAGE_TOO_ODD", description: `The picture is too odd. Ask ${SOMEBODY.email}.` };
  const { code, text } = await run(apple, ["pictures", pictures(11, 12)]);
  assert.equal(code, 1);
  assert.match(text, /Apple couldn't use 2-room\.png\. IMAGE_TOO_ODD: The picture is too odd\. Ask \(an email address\)$/m);
  assert.deepEqual(inside(apple).slice(0, 3), [1, 2, 3]);
  assert.match((await run(apple, "look")).text, /Pictures: 5, and Apple hasn't finished with 1 of them\. Give it a few minutes, or put them up again\./);
  apple.dislikes = () => null;
  assert.equal((await run(apple, ["pictures", pictures(11, 13)])).code, 0);
  assert.deepEqual(inside(apple), [11, 13]);
});

test("if Apple takes too long over them, running it again later picks up where it was", async () => {
  const apple = await finished();
  apple.slow = true;
  const at = pictures(21, 22);
  const { code, text } = await run(apple, ["pictures", at]);
  assert.equal(code, 1);
  assert.match(text, /Apple's still working on the pictures\. Nothing's lost\. Run it again and it carries on\.$/);
  assert.deepEqual(inside(apple).slice(0, 8), [1, 2, 3, 4, 5, 6, 7, 8]);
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
  assert.match((await run(apple, "send", { files: { ...files, release: "AFTER_APPROVAL" } })).text, /There's something to do first/);
});

test("it isn't sent while anything's missing, different or undecided, or the build's the wrong kind", async () => {
  const build = version => apple => { apple.version().build = apple.builds.find(({ attributes }) => attributes.version === version); };
  const wrongs = [
    [apple => { apple.words().attributes.supportUrl = null; }], [apple => { apple.front().attributes.subtitle = "Clocks"; }], [() => {}, undecided],
    [build("4502")], [build("4503")], [build("4401")], [apple => { apple.version().build = null; }], [apple => { apple.version().build.attributes.expired = true; }],
    [apple => { apple.words().sets = []; }], [apple => { apple.pictures()[3].attributes.assetDeliveryState.state = "UPLOAD_COMPLETE"; apple.slow = true; }],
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
  await run(apple.fresh(), "send --yes-send-it", { files: { ...files, keywords: "clocks" } });
  assert.deepEqual(apple.writes(), ["PATCH /v1/reviewSubmissionItems/:", "PATCH /v1/reviewSubmissions/:"]);
  assert.deepEqual(apple.page().piles, [["WAITING_FOR_REVIEW", ["READY_FOR_REVIEW"]]]);
  apple.reviewed(true);
  assert.match((await run(apple.fresh(), "send --yes-send-it")).text, /^iPhone 1\.1\.0 has a yes from Apple, and waits for a person to press Release/);
});

test("nothing else goes along with it", async () => {
  const apple = await finished();
  apple.pack();
  const { code, text } = await run(apple, "send --yes-send-it");
  assert.equal(code, 1);
  assert.match(text, /\nNothing's been sent\. Something else is packed to go to Apple's reviewers too\. Look at it on Apple's page first, under App Review\.$/);
  assert.deepEqual(apple.writes(), []);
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
    for (const name of readdirSync(place)) if (name !== "listing.mjs") assert.doesNotMatch(readFileSync(join(place, name), "utf8"), /listing\.mjs send|yes-send-it/, name);
  }
});

// --- when it goes wrong ---

/** Has the line go dead at every request in turn, before and after Apple's heard it, and runs the same command again. */
async function cutOffEverywhere(start, command, check, options) {
  let cuts = 0;
  for (const how of [{ heard: false }, { heard: true }, { heard: true, how: 500 }]) for (let at = 1; ; ++at, ++cuts) {
    const apple = await start();
    apple.dead = { at, ...how };
    const { code, text } = await run(apple, command, options);
    if (apple.calls.length < at) break;
    assert.equal(code, 1, `request ${at}`);
    assert.match(text, /Nothing's lost\. Run it again and it carries on\.$/);
    apple.dead = null;
    apple.watch = null;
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
  await cutOffEverywhere(start, ["pictures", at], apple => {
    assert.deepEqual(inside(apple), [3, 11, 12]);
    assert(apple.pictures().every(done));
  });
});

test("wherever choose or send is cut off, running it again finishes it, and it only goes once", async () => {
  await cutOffEverywhere(async () => Object.assign(await finished(), {}).fresh(), "choose 4501", apple => assert.equal(apple.version().build.attributes.version, "4501"));
  await cutOffEverywhere(finished, "send --yes-send-it", apple => assert.deepEqual(apple.page().piles, [["WAITING_FOR_REVIEW", ["READY_FOR_REVIEW"]]]));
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

test("without an app record, it says the one thing a person has to do", async () => {
  for (const command of ["look", "put", "send --yes-send-it"]) {
    assert.deepEqual(await run(pretend({ record: false }), command), { code: 1, text: "There's no app record for xyz.officenoun.tv yet. Apple only lets a person make one: App Store Connect, Apps, +, New App." });
  }
});

test("a word it doesn't know is never guessed at", async () => {
  const apple = await finished();
  for (const command of ["", "help", "constructor", "look watchos", "look ios tvos", "look words", "put everything", "put --yes-send-it", "pictures", "choose", "choose ios", "choose 4501 now", "choose 45x", "send tvso --yes-send-it", "send yes-send-it", "submit --yes-send-it"]) {
    const { code, text } = await run(apple, command);
    assert.equal(code, 2, command);
    assert.match(text, /^Usage: node Tools\/listing\.mjs look/);
  }
  assert.deepEqual(apple.calls, []);
});
