// Fill in Office Noun's page in the App Store from the files in Release/Listing, say how the page differs from them,
// and send the app to Apple's reviewers. Needs Node 20 or later and nothing else.
//
//   node Tools/listing.mjs look [ios|tvos|macos]                 what Apple has against what's in the files (changes nothing)
//   node Tools/listing.mjs put [ios|tvos|macos] [part…]          make the page match the files. The parts are words, contact, rating and price
//   node Tools/listing.mjs pictures <folder> [ios|tvos|macos]    put up the pictures in a folder, in the order of their names
//   node Tools/listing.mjs choose <build> [ios|tvos|macos]       pick the build in TestFlight that goes to the store
//   node Tools/listing.mjs send [ios|tvos|macos] --yes-send-it   send it to Apple's reviewers, once a person has said yes
//
// It's the iPhone's page unless you say. It signs in the way connect.mjs does. If it stops halfway, run it again.
// "pictures" also writes down which ones belong there, in Release/Listing/pictures.json, so "look" can tell if others are up.
//
// The copyright line and the reviewer's contact are private, so they're in no file. Type them on Apple's page, or give them
// to one run of "put contact" as COPYRIGHT, REVIEW_FIRST_NAME, REVIEW_LAST_NAME, REVIEW_EMAIL and REVIEW_PHONE.
// What Apple has already is left alone. Nothing here prints them, or anything else a person typed on Apple's page.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { LOCALE, NO_APP, PLATFORMS, connect, credentials, findApp, hideEmails, project } from "./connect.mjs";

// What Apple calls each screen, and the picture sizes it takes for it. Ours come first. The iPhone app needs a permission as well, or it can't ask the phone about ages.
const DEVICES = {
  ios: { called: "iPhone", needs: "com.apple.developer.declared-age-range", screen: "APP_IPHONE_67", sizes: ["1320 x 2868", "2868 x 1320", "1290 x 2796", "2796 x 1290", "1260 x 2736", "2736 x 1260"] },
  tvos: { called: "Apple TV", screen: "APP_APPLE_TV", sizes: ["1920 x 1080", "3840 x 2160"] },
  macos: { called: "Mac", screen: "APP_DESKTOP", sizes: ["2560 x 1600", "2880 x 1800", "1440 x 900", "1280 x 800"] },
};
const LISTING = new URL("../Release/Listing/", import.meta.url);
const ROOM = 10;
const YES = "--yes-send-it";
const AGAIN = "Nothing's lost. Run it again and it carries on.";
const USAGE = `Usage: node Tools/listing.mjs look [ios|tvos|macos]
       node Tools/listing.mjs put [ios|tvos|macos] [words] [contact] [rating] [price]
       node Tools/listing.mjs pictures <folder> [ios|tvos|macos]
       node Tools/listing.mjs choose <build> [ios|tvos|macos]
       node Tools/listing.mjs send [ios|tvos|macos] ${YES}`;

// A version can be changed while it's in one of these states.
const OPEN = ["PREPARE_FOR_SUBMISSION", "READY_FOR_REVIEW", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "INVALID_BINARY"];
// These have been out in the store. In any other state it's in Apple's hands.
const OUT = ["READY_FOR_DISTRIBUTION", "REPLACED_WITH_NEW_VERSION", "REPLACED_WITH_NEW_INFO"];
const WHERE = {
  PREPARE_FOR_SUBMISSION: "hasn't been sent to Apple's reviewers yet",
  READY_FOR_REVIEW: "is packed for Apple's reviewers, and hasn't been sent yet",
  DEVELOPER_REJECTED: "was taken back from Apple's reviewers",
  REJECTED: "was turned down by Apple's reviewers. Their reasons are on Apple's page",
  METADATA_REJECTED: "was turned down by Apple's reviewers for something on its page. Their reasons are there",
  INVALID_BINARY: "has a build Apple couldn't use",
  WAITING_FOR_REVIEW: "is waiting for Apple's reviewers",
  IN_REVIEW: "is with Apple's reviewers",
  WAITING_FOR_EXPORT_COMPLIANCE: "is waiting while Apple looks at its answer about encryption",
  ACCEPTED: "has a yes from Apple",
  PENDING_DEVELOPER_RELEASE: "has a yes from Apple, and waits for a person to press Release on Apple's page",
  PENDING_APPLE_RELEASE: "has a yes from Apple, and waits for Apple to put it out",
  PROCESSING_FOR_DISTRIBUTION: "is on its way into the store",
  READY_FOR_DISTRIBUTION: "is in the store",
  REPLACED_WITH_NEW_VERSION: "was in the store until a newer one took its place",
};
const IN_WORDS = {
  "": "nothing", true: "yes", false: "no",
  MANUAL: "by hand", AFTER_APPROVAL: "by itself", SCHEDULED: "on a set day",
  USES_THIRD_PARTY_CONTENT: "other people's work", DOES_NOT_USE_THIRD_PARTY_CONTENT: "all our own work",
};

const stateOf = ({ attributes }) => attributes.appVersionState ?? attributes.state;
const inApplesHands = item => ![...OPEN, ...OUT].includes(stateOf(item));
const plain = value => IN_WORDS[value] ?? String(value).toLowerCase().replaceAll("_", " ");
const list = names => names.length > 16 ? `${names.length} of them` : names.join(", ") || "none";
const cue = ({ name }, command) => `"${command}${name === "ios" ? "" : ` ${name}`}"`;
const to = (type, id) => ({ data: { type, id } });

/** The words and answers in Release/Listing. An empty file is something nobody's written yet. */
export function listing(read = name => readFileSync(new URL(name, LISTING), "utf8")) {
  const words = name => read(`${name}.txt`).trim() || null;
  const answers = name => {
    const text = read(name);
    try {
      return JSON.parse(text);
    } catch (error) {
      throw new Error(`Release/Listing/${name} can't be read. There may be a comma or a quote missing. ${error.message}`);
    }
  };
  return {
    ...answers("answers.json"),
    pictures: answers("pictures.json"),
    subtitle: words("Subtitle"),
    promotionalText: words("PromotionalText"),
    description: words("Description"),
    keywords: words("Keywords"),
    whatsNew: words("WhatsNew"),
    notes: words("ReviewNotes"),
  };
}

const keep = pictures => writeFileSync(new URL("pictures.json", LISTING), `${JSON.stringify(pictures, null, 2)}\n`);

// --- asking Apple ---

// What's private on the page, and what each is called when it's given to one run.
const PRIVATE = { copyright: "COPYRIGHT", contactFirstName: "REVIEW_FIRST_NAME", contactLastName: "REVIEW_LAST_NAME", contactEmail: "REVIEW_EMAIL", contactPhone: "REVIEW_PHONE" };
const given = env => Object.fromEntries(Object.entries(PRIVATE).map(([key, name]) => [key, env[name]?.trim()]).filter(([, value]) => value));

/** The same line to Apple, except that its errors never repeat anything private. pageFor reads all of that before anything's changed. */
function careful(apple, env) {
  const known = new Set();
  const numbers = new Set();
  const inside = item => Object.keys(PRIVATE).map(key => item?.attributes?.[key]).filter(Boolean);
  const learn = items => {
    for (const value of items.flatMap(inside)) {
      // One name out of a whole line is private too.
      for (const words of [value, ...value.match(/\p{L}\S*\p{L}/gu) ?? []]) known.add(words);
      // Apple may write a phone number another way, or leave the country off. Its last seven digits are still there.
      const digits = value.replace(/\D/g, "");
      if (digits.length >= 7) numbers.add([...digits.slice(-7)].join("[ ().-]*"));
    }
  };
  learn([{ attributes: given(env) }]);
  const dialled = text => [...numbers].reduce((text, tail) => text.replace(new RegExp(`\\+?(?:\\d[ ().-]*)*${tail}`, "g"), "(a phone number)"), text.replace(/\+\d[\d ().-]{6,}\d/g, "(a phone number)"));
  const hide = text => [...known].reduce((text, words) => {
    const exactly = words.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
    return text.replace(new RegExp(`(?<![\\p{L}\\d])${exactly}(?![\\p{L}\\d])`, "giu"), "(private)");
  }, dialled(hideEmails(text)));
  const ask = verb => async (path, sent, included) => {
    try {
      const answer = await apple[verb](path, sent, included);
      learn([answer.data, answer.included].flat());
      return answer;
    } catch (error) {
      if (!error.status) throw error;
      // Until the page has been read nobody knows what's private on it, so a read only passes on Apple's code for what's wrong.
      if (verb === "get") error.message = error.message.match(/^[^:]*(: [A-Z\d_.]+(?=:|$))?/)[0];
      else if (inside(sent).length) {
        error.message = `Apple answered ${error.status}, and didn't take the contact or the copyright line. What it said isn't shown, in case it repeats them. A phone number has to start with + and the country code.`;
      }
      error.message = hide(error.message);
      throw error;
    }
  };
  return { get: ask("get"), post: ask("post"), patch: ask("patch"), remove: ask("remove"), hide };
}

/** Apple's lists come in pages, and each page says where the next one is. */
async function all(apple, path, query) {
  const found = { data: [], included: [] };
  for (let page = await apple.get(path, { limit: "200", ...query }); ; page = await apple.get(page.links.next.replace(/^https?:\/\/[^/]+/, ""))) {
    found.data.push(...page.data);
    found.included.push(...page.included ?? []);
    if (!page.links?.next) return found;
  }
}

/** Something that might not be there. Apple says so with a 404, or with nothing in its answer. */
async function maybe(apple, path) {
  try {
    return (await apple.get(path)).data ?? null;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

/** A list that might not be there. A new app has a place for its price and nothing in it, and then Apple answers 404 for what's inside. */
async function any(apple, path, query) {
  try {
    return await all(apple, path, query);
  } catch (error) {
    if (error.status === 404) return { data: [], included: [] };
    throw error;
  }
}

/** Apple answers 409 if there's one already, and then that one will do. */
async function make(apple, path, data, find) {
  try {
    return (await apple.post(path, data)).data;
  } catch (error) {
    const there = error.status === 409 && await find();
    if (there) return there;
    throw error;
  }
}

/** One device's page: its version that's on the way to the store, and what every device shares. */
async function pageFor(apple, settings, name) {
  const app = await findApp(apple, settings.bundleId);
  if (!app) throw new Error(NO_APP(settings.bundleId));
  const everyone = (await all(apple, `/v1/apps/${app.id}/appStoreVersions`, { include: "appStoreReviewDetail" })).data;
  const versions = everyone.filter(({ attributes }) => attributes.platform === PLATFORMS[name]);
  const infos = (await all(apple, `/v1/apps/${app.id}/appInfos`, { include: "primaryCategory,secondaryCategory" })).data;
  const onItsWay = items => items.find(item => !OUT.includes(stateOf(item)));
  const version = onItsWay(versions) ?? versions.find(({ attributes }) => attributes.versionString === settings.version);
  const info = onItsWay(infos) ?? infos.find(item => stateOf(item) === "READY_FOR_DISTRIBUTION");
  if (!info) throw new Error("Apple hasn't made this app's page yet. Give it a few minutes, and run it again.");
  return {
    settings, name, app, version, info,
    called: `${DEVICES[name].called} ${version?.attributes.versionString ?? settings.version}`,
    first: !versions.some(item => item !== version && OUT.includes(stateOf(item))),
    // Apple has another device's version, and not this one's.
    busy: !(version && inApplesHands(version)) && everyone.some(inApplesHands),
  };
}

/** How far a version's got. */
function where({ called, version }) {
  const state = stateOf(version);
  const odd = state ? `is what Apple calls "${plain(state)}"` : "is there, but Apple doesn't say how far it's got";
  return `${called} ${WHERE[state] ?? `${odd}. Look at it on Apple's page`}.`;
}

/** Why the version can't be changed, if it can't. */
function shut(page) {
  if (!page.version) return `There's no ${page.called} on Apple's page yet. ${cue(page, "put words")} makes it.`;
  if (OPEN.includes(stateOf(page.version))) return null;
  return `${where(page)} Nothing's been changed.${inApplesHands(page.version) ? "" : " The next version needs its own number in project.yml first."}`;
}

/** Pictures and a build go on a page that has our number on it already. */
function notReady(page) {
  if (shut(page)) return shut(page);
  if (page.version.attributes.versionString === page.settings.version) return null;
  return `Apple's page is still for ${page.called}. ${cue(page, "put words")} makes it ${page.settings.version}.`;
}

// --- what's on the page, against what's in the files ---

// The older INFREQUENT_OR_MILD is the same answer as INFREQUENT.
const tidy = value => typeof value === "string" ? value.replaceAll("\r\n", "\n").trim().replace(/_OR_(MILD|INTENSE)$/, "") : value ?? "";

/** One thing on the page: what a person calls it, what Apple calls it, and what the files say. */
const thing = (what, key, ours, differs) => theirs => {
  const has = tidy(theirs[key]);
  const state = ours == null ? "undecided" : has === tidy(ours) ? "same" : has === "" ? "missing" : "different";
  return { what, key, ours, state, how: state === "different" ? differs(has) : "" };
};

const against = (theirs, ours) => `. Apple has ${theirs}, the files say ${ours}`;
// Apple's own answers are one word long. Anything else was typed by a person, so it isn't repeated.
const choice = (what, key, ours) => thing(what, key, ours, theirs => against(/^[\w.]+$/.test(theirs) ? plain(theirs) : "something there", plain(ours)));

/** Says where Apple's words part from ours, and in ours. Somebody may have typed Apple's, and there could be a name in them. */
const text = (what, key, ours) => thing(what, key, ours, theirs => {
  const at = ours.split("").findIndex((letter, i) => letter !== theirs[i]);
  if (at < 0) return ". Apple has more at the end";
  const word = ours.slice(0, at).search(/[^\s,]*$/);
  const [start] = ours.slice(word).trim().match(/^.{1,40}(?=[\s,]|$)/m) ?? [ours];
  return `, from "${start}" on`;
});

/** Things Apple keeps in one place, and a way to fill them in. If there's no such place yet, it's made. */
async function group(apple, type, find, things, { shared, start, parent } = {}) {
  const item = await find();
  const change = ({ id }, attributes) => apple.patch(`/v1/${type}/${id}`, { type, id, attributes });
  return {
    shared,
    things: things.map(compare => compare(item?.attributes ?? {})),
    async fill(wrong) {
      const attributes = Object.fromEntries(wrong.map(({ key, ours }) => [key, ours === "" ? null : ours]));
      if (item) return change(item, attributes);
      if (!parent) throw new Error("Apple hasn't made a place for these yet. Give it a few minutes, and run it again.");
      try {
        await apple.post(`/v1/${type}`, { type, attributes: { ...start, ...attributes }, relationships: parent });
      } catch (error) {
        // Apple makes some of these itself, a moment after the version.
        const there = error.status === 409 && await find();
        if (!there) throw error;
        await change(there, attributes);
      }
    },
  };
}

const inOurs = words => words.find(({ attributes }) => attributes.locale === LOCALE);
const frontOf = async (apple, info) => (await all(apple, `/v1/appInfos/${info.id}/appInfoLocalizations`)).data;
const wordsOf = async (apple, version) => version ? (await all(apple, `/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations`)).data : [];
const reviewOf = (apple, version) => version && maybe(apple, `/v1/appStoreVersions/${version.id}/appStoreReviewDetail`);
const buildOf = (apple, version) => version && maybe(apple, `/v1/appStoreVersions/${version.id}/build`);

async function readWords(apple, { settings, app, info, version, first }, files) {
  const start = { locale: LOCALE };
  const parent = { appStoreVersion: to("appStoreVersions", version?.id) };
  return [
    await group(apple, "appStoreVersions", () => version, [
      choice("version number", "versionString", settings.version),
      choice("how it's released", "releaseType", files.release),
    ]),
    await group(apple, "apps", () => app, [choice("content rights", "contentRightsDeclaration", files.contentRights)], { shared: true }),
    categories(apple, info, files.categories),
    await group(apple, "appInfoLocalizations", async () => inOurs(await frontOf(apple, info)), [
      text("name", "name", files.name),
      text("subtitle", "subtitle", files.subtitle),
      text("privacy policy address", "privacyPolicyUrl", files.privacyPolicyUrl),
    ], { shared: true, start, parent: { appInfo: to("appInfos", info.id) } }),
    await group(apple, "appStoreVersionLocalizations", async () => inOurs(await wordsOf(apple, version)), [
      text("promotional text", "promotionalText", files.promotionalText),
      text("description", "description", files.description),
      text("keywords", "keywords", files.keywords),
      text("support address", "supportUrl", files.supportUrl),
      text("marketing address", "marketingUrl", files.marketingUrl),
      // Apple won't have this one until there's been a version before.
      ...first ? [] : [text("what's new", "whatsNew", files.whatsNew)],
    ], { start, parent }),
    await group(apple, "appStoreReviewDetails", () => reviewOf(apple, version), [
      text("notes for the reviewer", "notes", files.notes),
      choice("sign-in needed", "demoAccountRequired", files.signInNeeded),
    ], { parent }),
  ];
}

/** Apple keeps these as links to a list of its own. */
function categories(apple, info, [first, second]) {
  const has = Object.fromEntries(["primaryCategory", "secondaryCategory"].map(slot => [slot, info.relationships?.[slot]?.data?.id]));
  return {
    shared: true,
    things: [choice("first category", "primaryCategory", first)(has), choice("second category", "secondaryCategory", second)(has)],
    fill: wrong => apple.patch(`/v1/appInfos/${info.id}`, {
      type: "appInfos", id: info.id,
      relationships: Object.fromEntries(wrong.map(({ key, ours }) => [key, to("appCategories", ours)])),
    }),
  };
}

/** What Apple has stays as it is, and what it hasn't got can only come from a person. */
const personal = (what, key, ours) => theirs => ({ what, key, ours: ours[key], state: theirs[key] ? "same" : ours[key] ? "missing" : "person" });

/** Somebody Apple's reviewers can ring. */
const contactWith = ours => [
  personal("first name", "contactFirstName", ours),
  personal("last name", "contactLastName", ours),
  personal("email address", "contactEmail", ours),
  personal("phone number", "contactPhone", ours),
];
const contactOn = (apple, version, ours) => group(apple, "appStoreReviewDetails", () => reviewOf(apple, version), contactWith(ours), { parent: { appStoreVersion: to("appStoreVersions", version?.id) } });

const readContact = async (apple, { version }, files, env) => [
  await group(apple, "appStoreVersions", () => version, [personal("copyright line", "copyright", given(env))]),
  await contactOn(apple, version, given(env)),
];

async function readRating(apple, { info }, files) {
  const spaced = key => key.replace(/[A-Z]/g, letter => ` ${letter.toLowerCase()}`);
  return [await group(apple, "ageRatingDeclarations", () => maybe(apple, `/v1/appInfos/${info.id}/ageRatingDeclaration`),
    Object.entries(files.rating).map(([key, ours]) => choice(spaced(key), key, ours)), { shared: true })];
}

const readPrice = async (apple, { app }, files) => [await cost(apple, app, files), await countries(apple, app, files)];

async function cost(apple, app, files) {
  const schedule = await maybe(apple, `/v1/apps/${app.id}/appPriceSchedule`);
  const { data, included } = schedule ? await any(apple, `/v1/appPriceSchedules/${schedule.id}/manualPrices`, { include: "appPricePoint" }) : { data: [] };
  // A price that's booked for later counts as well, so it can't come as a surprise.
  const today = new Date().toISOString().slice(0, 10);
  const prices = data.filter(({ attributes }) => !attributes.endDate || attributes.endDate > today)
    .map(({ relationships }) => Number(included.find(({ id }) => id === relationships.appPricePoint.data.id)?.attributes.customerPrice));
  const wrong = prices.find(price => price !== files.price);
  const said = price => price === 0 ? "free" : price;
  return {
    shared: true,
    things: [{ what: "price", state: !prices.length ? "missing" : wrong === undefined ? "same" : "different", how: against(said(wrong), said(files.price)) }],
    async fill() {
      const [home] = files.countries;
      const { data: points } = await all(apple, `/v1/apps/${app.id}/appPricePoints`, { "filter[territory]": home });
      const point = points.find(({ attributes }) => Number(attributes.customerPrice) === files.price);
      if (!point) throw new Error(`Apple's list of prices hasn't got ${files.price} in it.`);
      // Something new is named like this until Apple's given it a name.
      const id = "${price}";
      await apple.post("/v1/appPriceSchedules", {
        type: "appPriceSchedules",
        relationships: { app: to("apps", app.id), baseTerritory: to("territories", home), manualPrices: { data: [{ type: "appPrices", id }] } },
      }, [{ type: "appPrices", id, attributes: { startDate: null }, relationships: { appPricePoint: to("appPricePoints", point.id) } }]);
    },
  };
}

async function countries(apple, app, files) {
  const made = await maybe(apple, `/v1/apps/${app.id}/appAvailabilityV2`);
  const spots = made ? (await any(apple, `/v2/appAvailabilities/${made.id}/territoryAvailabilities`, { include: "territory" })).data : [];
  // A list with no countries on it at all, on or off, hasn't been made yet.
  const there = spots.length ? made : null;
  const country = spot => spot.relationships.territory.data.id;
  const wanted = id => files.countries.includes(id);
  const wrong = spots.filter(spot => spot.attributes.available !== wanted(country(spot)));
  const on = spots.filter(({ attributes }) => attributes.available).map(country);
  const later = choice("adding new countries by itself", "availableInNewTerritories", files.newCountriesByThemselves)(there?.attributes ?? {});
  // Apple only takes an answer to that with a new list of countries. Once there's a list, it's a box on its page.
  if (there && later.state !== "same") later.state = "box";
  return {
    shared: true,
    things: [{ what: "countries", state: !there ? "missing" : wrong.length ? "different" : "same", how: against(list(on), list(files.countries)) }, later],
    async fill() {
      if (there) {
        for (const { id, attributes } of wrong) {
          await apple.patch(`/v1/territoryAvailabilities/${id}`, { type: "territoryAvailabilities", id, attributes: { available: !attributes.available } });
        }
        return;
      }
      const { data: world } = await all(apple, "/v1/territories");
      const spot = ({ id }) => ({ type: "territoryAvailabilities", id: `\${${id}}` });
      await apple.post("/v2/appAvailabilities", {
        type: "appAvailabilities",
        attributes: { availableInNewTerritories: files.newCountriesByThemselves },
        relationships: { app: to("apps", app.id), territoryAvailabilities: { data: world.map(spot) } },
      }, world.map(one => ({ ...spot(one), attributes: { available: wanted(one.id) }, relationships: { territory: to("territories", one.id) } })));
    },
  };
}

// Some of it is written on a version, so there has to be one that can be changed.
const PARTS = {
  words: { title: "Words", read: readWords, onVersion: true },
  contact: { title: "Contact and copyright", read: readContact, onVersion: true },
  rating: { title: "Age rating", read: readRating },
  price: { title: "Price and countries", read: readPrice },
};

/** What's in the way of changing a part of the page, if anything is. */
const inTheWay = (page, part) => PARTS[part].onVersion || page.version && inApplesHands(page.version) ? shut(page) : null;

const names = things => list(things.map(({ what }) => what));
const isWrong = ({ state }) => state === "missing" || state === "different";
// What every device shares has to wait while Apple has another one's version.
const ready = (page, { shared, things }) => shared && page.busy ? [] : things.filter(isWrong);
const waiting = (page, { shared, things }) => shared && page.busy ? things.filter(isWrong) : [];

/** What no script can settle, or not yet. */
function leftOver(page, groups, command = cue(page, "put contact")) {
  const those = wanted => groups.flatMap(({ things }) => things.filter(({ state }) => state === wanted));
  const [stuck, undecided, personal, box] = [groups.flatMap(group => waiting(page, group)), those("undecided"), those("person"), those("box")];
  return [
    stuck.length && `Has to wait: ${names(stuck)}. Every device shares that, and another one's version is with Apple.`,
    undecided.length && `Still for somebody to decide: ${names(undecided)}. The answer goes in Release/Listing.`,
    personal.length && `Only a person has these: ${names(personal)}. Type them on Apple's page, or give them to one run of ${command}.`,
    box.length && `Only a person can change this: ${names(box)}${box[0].how}. It's under Pricing and Availability on Apple's page.`,
  ].filter(Boolean);
}

/** Says how one part of a page stands, and what to do about it. True if that's nothing. */
function tell(title, things, same, todo, say) {
  if (things.every(({ state }) => state === "same")) {
    say(`${title}: ${same}.`);
    return true;
  }
  say(`${title}:`);
  for (const { what, how } of things.filter(({ state }) => state === "different")) say(`  Different: ${what}${how}.`);
  const missing = things.filter(({ state }) => state === "missing");
  if (missing.length) say(`  Missing: ${names(missing)}.`);
  for (const line of todo) say(`  ${line}`);
  if (things.some(({ state }) => state === "same")) say(`  The rest is ${same}.`);
  return false;
}

// --- the commands ---

/** Says what Apple has against what's in the files. True when there's nothing left to do. */
async function look(apple, page, files, say) {
  say(page.version ? where(page) : shut(page));
  let done = Boolean(page.version && WHERE[stateOf(page.version)]);
  for (const [part, { title, read }] of Object.entries(PARTS)) {
    const groups = await read(apple, page, files, {});
    const able = groups.some(group => ready(page, group).length) && !(page.version && inTheWay(page, part));
    const todo = [...able ? [`${cue(page, `put ${part}`)} puts that right.`] : [], ...leftOver(page, groups)];
    done = tell(title, groups.flatMap(({ things }) => things), part === "contact" ? "there" : "the same as the files", todo, say) && done;
  }
  for (const [title, read] of [["Pictures", lookAtPictures], ["Build", lookAtBuild]]) {
    const { fine, line } = await read(apple, page, files);
    say(`${title}: ${line}`);
    done &&= fine;
  }
  const others = await lookAround(apple, page);
  if (others.length) say(`Also on the page, and not in the files: ${others.join(", and ")}. They go out with the rest, so somebody should look at them on Apple's page.`);
  say(`App privacy: this can't be seen from here, and only a person can answer it. It should say "No, we do not collect data from this app", and be published.`);
  return done;
}

async function lookAtPictures(apple, page, files) {
  const words = inOurs(await wordsOf(apple, page.version));
  const set = words && await setOf(apple, page, words);
  const there = set ? await inSet(apple, set) : [];
  const failed = there.filter(item => progress(item) === "FAILED").length;
  const rest = there.filter(item => progress(item) !== "COMPLETE").length;
  const sums = there.map(item => item?.attributes.sourceFileChecksum);
  const command = cue(page, "pictures <folder>");
  if (!there.length) return { fine: false, line: `none yet. ${command} puts them up.` };
  if (failed) return { fine: false, line: `${there.length}, and Apple couldn't use ${failed} of them. ${failed === 1 ? "That file has" : "Those files have"} to change, and then ${command} finishes the job.` };
  if (sums.join() !== Object.values(files.pictures[page.name] ?? {}).join()) {
    return { fine: false, line: `${there.length}, and they aren't the ones in the files.${shut(page) ? "" : ` ${command} puts that right.`}` };
  }
  if (rest) return { fine: false, line: `${there.length}, and Apple hasn't finished with ${rest} of them. Give it a few minutes.` };
  return { fine: true, line: `${there.length}, the same as the files.` };
}

async function lookAtBuild(apple, page) {
  const builds = await buildsOf(apple, page);
  const best = builds.find(build => !unfit(build))?.attributes.version;
  const next = best ? `${cue(page, `choose ${best}`)} picks the newest one the store can have.` : `There's no build of ${page.settings.version} in TestFlight that the store can have yet.`;
  const build = await buildOf(apple, page.version);
  if (!build) return { fine: false, line: `none chosen yet. ${next}` };
  const { version, buildAudienceType } = build.attributes;
  if (!OPEN.includes(stateOf(page.version))) {
    // It's been sent, and only our own coin would be worth taking it back for.
    if (buildAudienceType === "INTERNAL_ONLY") return { fine: false, line: `${version} ${unfit(build)}. Take it back on Apple's page, now.` };
    return { fine: true, line: `${version}.` };
  }
  const known = builds.find(({ id }) => id === build.id);
  const why = known ? unfit(known) : `isn't a build of ${page.settings.version}`;
  if (why) return { fine: false, line: `${version} ${why}. ${next}` };
  return { fine: true, line: best === version ? `${version}.` : `${version}. There's a newer one, ${best}.` };
}

/** What else is on the page. It isn't ours to change, but it goes out with the rest. */
async function lookAround(apple, page) {
  const words = await wordsOf(apple, page.version);
  const sets = inOurs(words) ? await setsOf(apple, inOurs(words)) : [];
  const languages = new Set([...await frontOf(apple, page.info), ...words].map(({ attributes }) => attributes.locale));
  languages.delete(LOCALE);
  const called = new Intl.DisplayNames("en", { type: "language" });
  return [
    languages.size && `words in ${list([...languages].map(locale => called.of(locale)))}`,
    sets.some(set => !isOurs(page, set) && set.relationships?.appScreenshots?.data?.length) && "pictures for another screen",
  ].filter(Boolean);
}

/** Makes the page match the files. True unless something was in the way. */
async function put(apple, page, files, parts, say, env) {
  const asked = parts.length ? parts : Object.keys(PARTS);
  if (!page.version && asked.includes("words")) {
    page = await start(apple, page, files);
    say(`Made ${page.called} on Apple's page.`);
  }
  const able = asked.filter(part => !inTheWay(page, part));
  if (able.length < asked.length) say(shut(page));
  let clear = able.length === asked.length;
  for (const part of able) {
    say(`${PARTS[part].title}:`);
    const groups = await PARTS[part].read(apple, page, files, env);
    for (const group of groups) {
      const wrong = ready(page, group);
      if (!wrong.length) continue;
      await group.fill(wrong);
      say(`  Sent: ${names(wrong)}.`);
    }
    if (groups.every(({ things }) => things.every(({ state }) => state === "same"))) say(part === "contact" ? "  There already, and left alone." : "  The same already.");
    for (const line of leftOver(page, groups)) say(`  ${line}`);
    clear &&= !groups.some(group => waiting(page, group).length);
  }
  return clear;
}

/** Makes the version on Apple's page. Apple fills some of a new one in from the last. */
async function start(apple, { settings, name, app }, files) {
  const again = () => pageFor(apple, settings, name);
  const made = await make(apple, "/v1/appStoreVersions", {
    type: "appStoreVersions",
    attributes: { platform: PLATFORMS[name], versionString: settings.version, releaseType: files.release },
    relationships: { app: to("apps", app.id) },
  }, async () => (await again()).version);
  const page = await again();
  return { ...page, version: page.version ?? made };
}

// --- the build ---

/** The builds of this version for this device, newest first. Apple's filters aren't always exact, so it's checked here as well. */
async function buildsOf(apple, { settings, name, app }) {
  const { data, included } = await all(apple, "/v1/builds", {
    "filter[app]": app.id,
    "filter[preReleaseVersion.platform]": PLATFORMS[name],
    "filter[preReleaseVersion.version]": settings.version,
    include: "preReleaseVersion,buildBundles",
    sort: "-uploadedDate",
  });
  const named = ({ id }) => included.find(item => item.id === id)?.attributes ?? {};
  return data.filter(({ relationships }) => {
    const { version, platform } = named(relationships.preReleaseVersion.data);
    return version === settings.version && platform === PLATFORMS[name];
  }).map(build => ({
    ...build,
    needs: DEVICES[name].needs,
    // What Apple found in its signature: a list for each program inside, and every answer's a word.
    allowed: (build.relationships.buildBundles?.data ?? []).flatMap(bundle => Object.values(named(bundle).entitlements ?? {})),
  }));
}

/** Why the store can't have a build, if it can't. */
function unfit({ attributes: { buildAudienceType: audience, processingState, expired }, needs, allowed }) {
  if (audience === "INTERNAL_ONLY") return "is for our own phones only. It has the office's coin in it, so it must never get near the store";
  if (processingState === "PROCESSING") return "isn't ready. Apple's still working on it";
  if (processingState !== "VALID") return "was turned down by Apple";
  if (expired) return "has expired";
  if (audience !== "APP_STORE_ELIGIBLE") return "might not be one the store can have. Apple doesn't say";
  if (!needs || allowed.some(one => String(one[needs] ?? false) !== "false")) return null;
  if (!allowed.length) return `might not be allowed to ask the phone about ages. Apple doesn't say. Look for ${needs} under that build on Apple's page`;
  return `isn't allowed to ask the phone about ages, and the law wants that. It has to be signed with ${needs}`;
}

/** Picks the build that goes to the store. */
async function choose(apple, page, number, say) {
  const build = (await buildsOf(apple, page)).find(({ attributes }) => attributes.version === number);
  const trouble = !build ? `There's no build ${number} of ${page.called} in TestFlight` : unfit(build) && `Build ${number} ${unfit(build)}`;
  if (notReady(page) || trouble) {
    say(notReady(page) ?? `${trouble}. Nothing's been changed.`);
    return false;
  }
  if ((await buildOf(apple, page.version))?.id === build.id) {
    say(`${page.called} has build ${number} already.`);
    return true;
  }
  await apple.patch(`/v1/appStoreVersions/${page.version.id}/relationships/build`, { type: "builds", id: build.id });
  say(`${page.called} has build ${number} now.`);
  return true;
}

// --- the pictures ---

const setsOf = async (apple, words) => (await all(apple, `/v1/appStoreVersionLocalizations/${words.id}/appScreenshotSets`, { include: "appScreenshots" })).data;
const isOurs = ({ name }, { attributes }) => attributes.screenshotDisplayType === DEVICES[name].screen;
const setOf = async (apple, page, words) => (await setsOf(apple, words)).find(set => isOurs(page, set));

/** The pictures in a set, in the order people see them. */
async function inSet(apple, set) {
  const { data, included = [] } = await apple.get(`/v1/appScreenshotSets/${set.id}`, { include: "appScreenshots", "limit[appScreenshots]": "50" });
  return (data.relationships?.appScreenshots?.data ?? []).map(({ id }) => included.find(item => item.id === id));
}

const progress = item => item?.attributes.assetDeliveryState?.state;
const sound = item => ["UPLOAD_COMPLETE", "COMPLETE"].includes(progress(item));

/** How big a picture is, and whether it has a see-through layer. Null if it isn't a PNG or a JPEG. */
export function measure(bytes) {
  try {
    if (bytes.toString("latin1", 0, 8) === "\x89PNG\r\n\x1a\n") {
      let clear = [4, 6].includes(bytes[25]);
      // A picture without the layer can still name a colour that's see-through, somewhere before its first dots.
      for (let at = 8, block = ""; block !== "IDAT"; at += 12 + bytes.readUInt32BE(at)) {
        block = bytes.toString("latin1", at + 4, at + 8);
        clear ||= block === "tRNS";
      }
      return { size: `${bytes.readUInt32BE(16)} x ${bytes.readUInt32BE(20)}`, clear };
    }
    if (bytes.readUInt16BE(0) === 0xffd8) {
      // Each block says how long it is. The size is in the one marked C0 to CF, apart from C4, C8 and CC.
      let at = 2;
      while (bytes[at + 1] < 0xc0 || bytes[at + 1] > 0xcf || [0xc4, 0xc8, 0xcc].includes(bytes[at + 1])) at += 2 + bytes.readUInt16BE(at + 2);
      return { size: `${bytes.readUInt16BE(at + 7)} x ${bytes.readUInt16BE(at + 5)}`, clear: false };
    }
  } catch { /* it ended before it said how big it is */ }
  return null;
}

/** The pictures in a folder, in the order of their names. If any of them won't do, it says all that's wrong and stops. */
function gather(folder, { called, sizes }) {
  let names;
  try {
    names = readdirSync(folder).filter(name => !name.startsWith("."));
  } catch {
    throw new Error("That folder isn't there.");
  }
  const problems = [];
  const files = names.sort(new Intl.Collator("en", { numeric: true }).compare).map(file => {
    let bytes = Buffer.alloc(0);
    try { bytes = readFileSync(join(folder, file)); } catch { /* a folder inside the folder */ }
    const found = measure(bytes);
    if (!found) problems.push(`${file} isn't a PNG or a JPEG.`);
    if (found && !sizes.includes(found.size)) problems.push(`${file} is ${found.size}, and Apple won't take that. ${called} pictures are ${sizes[0]}.`);
    if (found?.clear) problems.push(`${file} has a see-through layer (an alpha channel), and Apple won't take that. Save it without one, or as a JPEG.`);
    return { file, bytes, sum: createHash("md5").update(bytes).digest("hex") };
  });
  if (!files.length) problems.push("There are no pictures in that folder.");
  if (files.length > ROOM) problems.push(`There are ${files.length} pictures, and Apple takes ten at most.`);
  if (problems.length) throw new Error([...problems, "Nothing's been touched."].join("\n"));
  return files;
}

/** Keeps which pictures belong on a page. Apple can only say what's there, and a run that stopped halfway leaves some of each. */
function writeDown({ name }, shots, files, say, { write }) {
  const ours = Object.fromEntries(shots.map(({ file, sum }) => [file, sum]));
  if (JSON.stringify(ours) === JSON.stringify(files.pictures[name])) return;
  write({ ...files.pictures, [name]: ours });
  say("Wrote down which pictures belong there, in Release/Listing/pictures.json. Keep that with the project.");
}

/** Puts up new pictures. The old ones stay until Apple's finished with the new ones. */
async function pictures(apple, page, shots, files, say, outside) {
  const words = notReady(page) ? null : inOurs(await wordsOf(apple, page.version));
  if (!words) {
    say(notReady(page) ?? `There are no words on ${page.called} yet, and Apple keeps the pictures with them. ${cue(page, "put words")} comes first.`);
    return false;
  }
  writeDown(page, shots, files, say, outside);
  const set = await setOf(apple, page, words) ?? await make(apple, "/v1/appScreenshotSets", {
    type: "appScreenshotSets",
    attributes: { screenshotDisplayType: DEVICES[page.name].screen },
    relationships: { appStoreVersionLocalization: to("appStoreVersionLocalizations", words.id) },
  }, () => setOf(apple, page, words));
  let there = await inSet(apple, set);
  const old = [...there];
  for (const shot of shots) {
    const at = old.findIndex(item => sound(item) && item.attributes.sourceFileChecksum === shot.sum);
    if (at >= 0) shot.id = old.splice(at, 1)[0].id;
  }
  const count = ({ length }) => length === 1 ? "1 picture" : `${length} pictures`;
  if (there.length === shots.length && shots.every(({ id }, i) => id === there[i].id && progress(there[i]) === "COMPLETE")) {
    say(`${page.called} has the same ${count(shots)} already.`);
    return true;
  }
  const takeDown = async item => {
    await apple.remove(`/v1/appScreenshots/${item.id}`);
    old.splice(old.indexOf(item), 1);
  };
  // What a stopped run left half done is no use to anybody.
  for (const item of old.filter(item => !sound(item))) await takeDown(item);
  const fresh = shots.filter(({ id }) => !id);
  let room = ROOM - (shots.length - fresh.length) - old.length;
  if (fresh.length) say(`Putting up ${count(fresh)}, and waiting until Apple's finished.`);
  if (fresh.length > room) say("Apple takes ten at most, so the old ones make way one at a time, as the new ones are ready.");
  for (;;) {
    for (; fresh.length && room; --room) {
      const shot = fresh.shift();
      shot.id = await putUp(apple, set, shot, outside);
      say(`  ${shot.file} is up.`);
    }
    there = await settle(apple, set, shots.filter(({ id }) => id), outside);
    if (!fresh.length) break;
    await takeDown(old.at(-1));
    room = 1;
  }
  const order = [...shots, ...old].map(({ id }) => id);
  if (there.map(({ id }) => id).join() !== order.join()) {
    await apple.patch(`/v1/appScreenshotSets/${set.id}/relationships/appScreenshots`, order.map(id => ({ type: "appScreenshots", id })));
  }
  for (const item of [...old]) await takeDown(item);
  say(`${page.called} has its ${count(shots)} now.`);
  return true;
}

/** Makes a place for a picture, sends its bytes where Apple says, and tells Apple that's all of them. */
async function putUp(apple, set, { file, bytes, sum }, outside) {
  const { data: { id, attributes } } = await apple.post("/v1/appScreenshots", {
    type: "appScreenshots",
    attributes: { fileName: file, fileSize: bytes.length },
    relationships: { appScreenshotSet: to("appScreenshotSets", set.id) },
  });
  for (const operation of attributes.uploadOperations) await deliver(file, bytes, operation, outside);
  await apple.patch(`/v1/appScreenshots/${id}`, { type: "appScreenshots", id, attributes: { uploaded: true, sourceFileChecksum: sum } });
  return id;
}

/** Sends some of a picture to an address Apple gave for it. Our token doesn't go there. It's safe to send the same bytes twice. */
async function deliver(file, bytes, { method, url, offset, length, requestHeaders = [] }, { fetcher, wait }) {
  for (let attempt = 1; ; ++attempt) {
    const response = await fetcher(url, {
      method,
      headers: Object.fromEntries(requestHeaders.map(({ name, value }) => [name, value])),
      body: bytes.subarray(offset, offset + length),
      signal: AbortSignal.timeout(60_000),
    }).catch(() => null);
    if (response?.ok) return;
    if (attempt >= 4) throw new Error(`${file} didn't get through to Apple. ${AGAIN}`);
    await wait(2_000 * attempt);
  }
}

/** Waits until Apple's finished with these pictures, and answers with everything in the set. */
async function settle(apple, set, shots, { wait }, every = 5_000, limit = 15 * 60_000) {
  for (let waited = 0; ; waited += every) {
    const there = await inSet(apple, set);
    const now = shots.map(({ file, id }) => ({ file, item: there.find(item => item.id === id) }));
    const failed = now.find(({ item }) => progress(item) === "FAILED");
    if (failed) {
      const why = (failed.item.attributes.assetDeliveryState.errors ?? []).map(({ code, description }) => [code, description].filter(Boolean).join(": "));
      throw new Error(`Apple couldn't use ${failed.file}. ${apple.hide(why.join(" / ")) || "It didn't say why."}`);
    }
    if (now.every(({ item }) => progress(item) === "COMPLETE")) return there;
    if (waited >= limit) throw new Error(`Apple's still working on the pictures. ${AGAIN}`);
    await wait(every);
  }
}

// --- sending it ---

/** Sends it to Apple's reviewers. A person says yes to this each time, so nothing but main ever calls it. */
async function send(apple, page, files, yes, say, { wait }) {
  // If nobody can say how far it's got, look says so, and it isn't sent.
  if (page.version && inApplesHands(page.version) && WHERE[stateOf(page.version)]) {
    say(`${where(page)} There's nothing to send.`);
    return true;
  }
  const done = await look(apple, page, files, say);
  if (!done || shut(page)) {
    say(done ? shut(page) : "Nothing's been sent. There's something to do first.");
    return false;
  }
  const { id } = page.version;
  const { attributes: { version: number } } = await buildOf(apple, page.version);
  say(`This sends ${page.called}, build ${number}, to Apple's reviewers.`);
  say(files.release === "MANUAL" ? "If they say yes, it waits until a person presses Release on Apple's page." : "If they say yes, it goes into the store by itself.");
  say(`It also tells Apple we have the right to show every picture in it. That's only true once every artist has said so. Read "Before the App Store" in Release/AppStore.md first.`);
  if (!yes) {
    say(`Nothing's been sent. Once a person has said yes, it's ${cue(page, "send")} with ${YES} after it.`);
    return false;
  }
  const itemsIn = async pile => (await all(apple, `/v1/reviewSubmissions/${pile.id}/items`, { include: "appStoreVersion" })).data
    .filter(({ attributes }) => attributes.state !== "REMOVED");
  const { data: piles } = await all(apple, "/v1/reviewSubmissions", {
    "filter[app]": page.app.id, "filter[platform]": PLATFORMS[page.name], "filter[state]": "READY_FOR_REVIEW,UNRESOLVED_ISSUES",
  });
  let [pile] = piles;
  let item;
  for (const one of piles) {
    for (const found of await itemsIn(one)) {
      if (found.relationships?.appStoreVersion?.data?.id !== id) {
        say("Nothing's been sent. Something else is packed to go to Apple's reviewers too. Look at it on Apple's page first, under App Review.");
        return false;
      }
      [pile, item] = [one, found];
    }
  }
  try {
    pile ??= (await apple.post("/v1/reviewSubmissions", {
      type: "reviewSubmissions", attributes: { platform: PLATFORMS[page.name] }, relationships: { app: to("apps", page.app.id) },
    })).data;
    if (item?.attributes.state === "REJECTED") {
      await apple.patch(`/v1/reviewSubmissionItems/${item.id}`, { type: "reviewSubmissionItems", id: item.id, attributes: { resolved: true } });
    }
    if (!item) {
      await make(apple, "/v1/reviewSubmissionItems", {
        type: "reviewSubmissionItems",
        relationships: { reviewSubmission: to("reviewSubmissions", pile.id), appStoreVersion: to("appStoreVersions", id) },
      }, async () => (await itemsIn(pile))[0]);
    }
    // Apple takes a moment to pack something new.
    const packed = async () => stateOf((await apple.get(`/v1/appStoreVersions/${id}`)).data) === "READY_FOR_REVIEW";
    for (let i = 0; pile.attributes.state === "READY_FOR_REVIEW" && i < 24 && !await packed(); ++i) await wait(5_000);
    await apple.patch(`/v1/reviewSubmissions/${pile.id}`, { type: "reviewSubmissions", id: pile.id, attributes: { submitted: true } });
  } catch (error) {
    if (error.status < 500) say("Apple won't take it yet, so nothing's been sent. This is what it said.");
    throw error;
  }
  say(`${page.called}, build ${number}, has gone to Apple's reviewers.`);
  return true;
}

/** What to tell somebody when it stops short. */
function explain(error) {
  // The whole path would have somebody's name in it.
  if (error.path) return `${basename(error.path)} can't be opened.`;
  const cut = /^(fetch failed|terminated)$/.test(error.message) || error.name === "TimeoutError";
  const said = cut ? "The line to Apple dropped." : error.message.replace(/[^.]$/, "$&.");
  return cut || error.status === 429 || error.status >= 500 ? `${said} ${AGAIN}` : said;
}

export async function main([command, ...rest], { say = line => console.log(line), env = process.env, fetcher = fetch, wait = pause, write = keep, settings, files } = {}) {
  const target = command === "pictures" || command === "choose" ? rest.shift() : undefined;
  const devices = rest.filter(word => Object.hasOwn(DEVICES, word));
  const others = rest.filter(word => !Object.hasOwn(DEVICES, word));
  const understood = devices.length < 2 && (
    command === "look" ? !others.length
    : command === "put" ? others.every(word => Object.hasOwn(PARTS, word))
    : command === "pictures" ? target && !others.length
    : command === "choose" ? /^\d+$/.test(target) && !others.length
    : command === "send" && others.every(word => word.startsWith("-")));
  if (!understood) {
    say(USAGE);
    return 2;
  }
  const [name = "ios"] = devices;
  const outside = { fetcher, wait, write };
  try {
    settings ??= project();
    files ??= listing();
    const shots = command === "pictures" && gather(target, DEVICES[name]);
    const apple = careful(connect({ creds: credentials(env), fetcher, wait }), env);
    const page = await pageFor(apple, settings, name);
    let done;
    if (command === "look") {
      done = await look(apple, page, files, say);
      say(done ? "Everything that can be seen from here is done." : "There's something left to do.");
    }
    if (command === "put") done = await put(apple, page, files, others, say, env);
    if (command === "pictures") done = await pictures(apple, page, shots, files, say, outside);
    if (command === "choose") done = await choose(apple, page, target, say);
    if (command === "send") done = await send(apple, page, files, others.length === 1 && others[0] === YES, say, outside);
    return done ? 0 : 1;
  } catch (error) {
    say(explain(error));
    return 1;
  }
}

// For outside.mjs, which reads and writes the same kinds of things for people who aren't in the store yet.
export {
  DEVICES, PRIVATE, WHERE, YES, all, buildsOf, careful, choice, contactOn, contactWith, cue, explain, given, group, inOurs,
  isWrong, leftOver, make, maybe, names, pageFor, plain, reviewOf, shut, tell, text, thing, to,
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
