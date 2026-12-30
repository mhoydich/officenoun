// A pretend App Store Connect for listing.test.mjs and outside.test.mjs. It holds the store's page and TestFlight in memory, answers
// the way Apple's API does, refuses what Apple refuses, and can be busy or go dead halfway. Nothing here goes near the network.
//
// With ASC_SPEC=<openapi.oas.json>, which is Apple's own description of its API, everything that's asked and answered is
// checked against that as well. It's 8 MB, so it isn't in the repository.
import assert from "node:assert/strict";
import { createHash, generateKeyPairSync } from "node:crypto";
import { readFileSync } from "node:fs";

const API = "https://api.appstoreconnect.apple.com";
const UPLOADS = "https://uploads.example";
const OURS = "https://officenoun.xyz";
const OPEN = ["PREPARE_FOR_SUBMISSION", "READY_FOR_REVIEW", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "INVALID_BINARY"];
const OUT = ["READY_FOR_DISTRIBUTION", "REPLACED_WITH_NEW_VERSION", "REPLACED_WITH_NEW_INFO"];
const OUR_LANGUAGE = "en-US";

const BOXES = { name: 30, subtitle: 30, keywords: 100, promotionalText: 170, description: 4000, whatsNew: 4000, notes: 4000 };
/** How much room is left in one of Apple's boxes. It counts letters, and for keywords the space they take up. */
export const roomLeft = (box, words) => BOXES[box] - (box === "keywords" ? Buffer.byteLength(words) : [...words].length);

const YES_NO = [true, false];
const HOW_MUCH = ["NONE", "INFREQUENT_OR_MILD", "FREQUENT_OR_INTENSE", "INFREQUENT", "FREQUENT"];
/** Every age-rating question in version 4.6.1 of the API, and the answers it takes. The last two are boxes to type in. */
export const QUESTIONS = {
  ...Object.fromEntries(["advertising", "ageAssurance", "datingAndRelationships", "gambling", "healthOrWellnessTopics", "lootBox",
    "messagingAndChat", "parentalControls", "sharedLocation", "socialMedia", "socialMediaAgeRestricted", "unrestrictedWebAccess",
    "userGeneratedContent"].map(key => [key, YES_NO])),
  ...Object.fromEntries(["alcoholTobaccoOrDrugUseOrReferences", "contests", "gamblingSimulated", "gunsOrOtherWeapons", "horrorOrFearThemes",
    "matureOrSuggestiveThemes", "medicalOrTreatmentInformation", "profanityOrCrudeHumor", "sexualContentGraphicAndNudity",
    "sexualContentOrNudity", "violenceCartoonOrFantasy", "violenceRealistic", "violenceRealisticProlongedGraphicOrSadistic",
  ].map(key => [key, HOW_MUCH])),
  ageRatingOverrideV2: ["NONE", "NINE_PLUS", "THIRTEEN_PLUS", "SIXTEEN_PLUS", "EIGHTEEN_PLUS", "UNRATED"],
  koreaAgeRatingOverride: ["NONE", "ALL", "TWELVE_PLUS", "FIFTEEN_PLUS", "NINETEEN_PLUS"],
  kidsAgeBand: ["FIVE_AND_UNDER", "SIX_TO_EIGHT", "NINE_TO_ELEVEN"],
  gracRatingClassificationNumber: null,
  developerAgeRatingInfoUrl: null,
};

/** The reviewers' contact and the copyright line, with two people who don't exist. Nothing the script prints may have any of this in it. */
export const SOMEBODY = { first: "Pat", last: "Example", email: "Owner@Example.com", phone: "+1 555 010 0199", copyright: "2026 Robin Sample" };
/** Apple could repeat any of it in an error, and not always the way it was typed. So here it always does. */
const GOSSIP = [...Object.values(SOMEBODY), "ROBIN SAMPLE", "+15550100199", "(555) 010-0199", "1-555-010-0199"].join(", ");

const md5 = bytes => createHash("md5").update(bytes).digest("hex");

/**
 * What Apple has once a person's made the app record and a few builds have arrived. `version` is the one Apple makes by itself.
 * There are things about Apple only Apple knows, so it can be either way here: whether it says 404 for something that isn't there
 * or answers with nothing, and whether its lists are up to date. Those in `behind` have nothing in them the first time.
 * `invitations` are the languages TestFlight has a place for already.
 */
export function pretend({ record = true, version = "1.0", nothing = 404, behind = [], languages = ["fr-FR", OUR_LANGUAGE], invitations = ["fr-FR"] } = {}) {
  const known = new Map();
  let count = 0;
  const add = (type, attributes, to = {}, id = `${type}-${++count}`) => {
    const item = { type, id, attributes, to };
    known.set(id, item);
    return item;
  };

  const other = add("apps", { name: "Somebody else's", bundleId: "xyz.officenoun.tvguide", contentRightsDeclaration: null });
  const app = add("apps", { name: "Office Noun", bundleId: "xyz.officenoun.tv", contentRightsDeclaration: null });
  const apps = record ? [other, app] : [other];
  for (const id of ["GAMES", "ENTERTAINMENT", "EDUCATION"]) add("appCategories", {}, {}, id);
  const world = ["AUS", "BRA", "CAN", "CHN", "FRA", "GBR", "JPN", "USA"].map(id => add("territories", { currency: "USD" }, {}, id));
  // Every country has its own list of prices.
  const points = ["CAN", "USA"].flatMap(country => ["0.29", "0.99", "0.0", "1.99"].map(customerPrice => Object.assign(add("appPricePoints", { customerPrice, proceeds: "0.0" }), { country })));

  // The page. Newest first, the way Apple lists it.
  const infos = [];
  const versions = [];
  const submissions = [];
  let schedule = null;
  let availability = null;

  /** An error the way Apple writes one. */
  const complaint = (status, code, detail) => ({ id: "0", status: String(status), code, title: "Apple's title", detail: `${detail} Ask ${GOSSIP}.` });
  function refuse(status, code, detail, associatedErrors) {
    throw { status, body: { errors: [{ ...complaint(status, code, detail), ...associatedErrors && { meta: { associatedErrors } } }] } };
  }

  const newInfo = (state, from) => {
    const info = add("appInfos", { state }, { primaryCategory: null, secondaryCategory: null, ...from?.to });
    info.rating = add("ageRatingDeclarations", from ? { ...from.rating.attributes } : Object.fromEntries(Object.keys({ ...QUESTIONS, ageRatingOverride: null }).map(key => [key, null])));
    info.words = (from?.words ?? languages.map(locale => ({ attributes: { locale, name: locale === OUR_LANGUAGE ? "Office Noun" : "Le bureau", subtitle: null, privacyPolicyUrl: null, privacyChoicesUrl: null, privacyPolicyText: null } })))
      .map(({ attributes }) => Object.assign(add("appInfoLocalizations", { ...attributes }), { info }));
    infos.unshift(info);
    return info;
  };
  newInfo("PREPARE_FOR_SUBMISSION");

  const blank = { description: null, keywords: null, marketingUrl: null, promotionalText: null, supportUrl: null, whatsNew: null };
  const noReview = { contactFirstName: null, contactLastName: null, contactPhone: null, contactEmail: null, demoAccountName: null, demoAccountPassword: null, demoAccountRequired: true, notes: null };
  const newSet = (words, attributes, pictures = []) => {
    const set = Object.assign(add("appScreenshotSets", attributes, { appScreenshots: [] }), { words });
    set.to.appScreenshots = pictures.map(({ attributes }) => Object.assign(add("appScreenshots", { ...attributes }), { set, looks: 0 }));
    words.sets.push(set);
    return set;
  };
  /** A new version starts with what the last one had, apart from what's new and the build. */
  const newVersion = (platform, versionString, given) => {
    const last = versions.find(({ attributes }) => attributes.platform === platform);
    const version = add("appStoreVersions", {
      platform, versionString, appVersionState: "PREPARE_FOR_SUBMISSION", copyright: last?.attributes.copyright ?? null, reviewType: "APP_STORE",
      releaseType: "AFTER_APPROVAL", earliestReleaseDate: null, downloadable: true, createdDate: "2026-12-29T12:00:00-08:00", ...given,
    });
    version.words = (last?.words ?? languages.map(locale => ({ attributes: { locale, ...blank }, sets: [] }))).map(({ attributes, sets }) => {
      const words = Object.assign(add("appStoreVersionLocalizations", { ...attributes, whatsNew: null }), { version, sets: [] });
      for (const set of sets) newSet(words, { ...set.attributes }, set.to.appScreenshots);
      return words;
    });
    version.review = last?.review ? Object.assign(add("appStoreReviewDetails", { ...last.review.attributes }), { version }) : null;
    version.to = { get appStoreReviewDetail() { return version.review; } };
    version.build = null;
    versions.unshift(version);
    if (!infos.some(isOpen)) newInfo("PREPARE_FOR_SUBMISSION", infos[0]);
    return version;
  };

  // TestFlight. Every device shares the words, somebody to ring and the groups.
  const invitation = { description: null, feedbackEmail: null, marketingUrl: null, privacyPolicyUrl: null, tvOsPrivacyPolicy: null };
  const beta = { words: invitations.map(locale => add("betaAppLocalizations", { ...invitation, locale })), review: add("betaAppReviewDetails", { ...noReview }), groups: [] };
  /** A group with some people in it. They have names and addresses here, and nothing that's asked should ever bring those back. */
  const newGroup = (attributes, people = 0) => {
    const testers = Array.from({ length: people }, () => add("betaTesters", { firstName: SOMEBODY.first, lastName: SOMEBODY.last, email: SOMEBODY.email }));
    const group = Object.assign(add("betaGroups", {
      createdDate: "2026-12-29T12:00:00-08:00", isInternalGroup: false, hasAccessToAllBuilds: false, feedbackEnabled: true,
      publicLinkEnabled: false, publicLinkLimitEnabled: false, publicLinkLimit: null, publicLink: null, ...attributes,
    }), { testers, builds: [] });
    beta.groups.push(group);
    return group;
  };
  newGroup({ name: "The office", isInternalGroup: true, hasAccessToAllBuilds: true }, 1);

  const stateOf = item => item.attributes.appVersionState ?? item.attributes.state;
  const isOpen = item => OPEN.includes(stateOf(item));
  const isFirst = version => !versions.some(one => one.attributes.platform === version.attributes.platform && OUT.includes(stateOf(one)));
  const canChange = item => isOpen(item) || refuse(409, "STATE_ERROR", "This can't be edited in its current state.");
  const fits = attributes => {
    for (const [key, value] of Object.entries(attributes)) {
      if (value && BOXES[key] && roomLeft(key, value) < 0) refuse(409, "ENTITY_ERROR.ATTRIBUTE.INVALID.TOO_LONG", `${key} is too long.`);
      if (value && key.endsWith("Url") && !/^https?:\/\//.test(value)) refuse(409, "ENTITY_ERROR.ATTRIBUTE.INVALID", `${key} isn't an address.`);
      if (value && key.endsWith("Email") && !/^\S+@\S+$/.test(value)) refuse(409, "ENTITY_ERROR.ATTRIBUTE.INVALID", `${key} isn't an address.`);
    }
  };
  const change = (item, { attributes = {} }) => {
    fits(attributes);
    Object.assign(item.attributes, attributes);
    return item;
  };
  const taken = what => refuse(409, "ENTITY_ERROR.ATTRIBUTE.INVALID.DUPLICATE", `There's already ${what}.`);
  const linked = (data, name) => known.get(data.relationships[name].data.id) ?? refuse(409, "ENTITY_ERROR.RELATIONSHIP.INVALID", `There's no such ${name}.`);
  const phones = ({ contactPhone: phone, contactFirstName: name }) => {
    if (phone && !phone.startsWith("+")) refuse(409, "ENTITY_ERROR.ATTRIBUTE.INVALID", `'${phone}' for ${name} isn't a phone number. Tried ${phone.replace(/\D/g, "")}.`);
  };

  /** Only some builds may go to people outside. */
  const mayGo = ({ attributes: { buildAudienceType, processingState, expired } }) => buildAudienceType === "APP_STORE_ELIGIBLE" && processingState === "VALID" && !expired
    || refuse(409, "ENTITY_ERROR.RELATIONSHIP.INVALID", "That build can't go to people outside.");
  const isWith = (build, ...states) => states.includes(build.asked?.attributes.betaReviewState);

  /** What's still wrong with a version, the way Apple lists it when somebody tries to send it. */
  const complaints = version => {
    const words = version.words.find(({ attributes }) => attributes.locale === OUR_LANGUAGE);
    const info = infos[0];
    const review = version.review?.attributes ?? {};
    const needs = (item, keys) => keys.filter(key => (item[key] ?? "") === "").map(key => complaint(409, "ENTITY_ERROR.ATTRIBUTE.REQUIRED", `You must provide a value for '${key}'.`));
    const finished = ({ to: { appScreenshots } }) => appScreenshots.length && appScreenshots.every(({ attributes }) => attributes.assetDeliveryState.state === "COMPLETE");
    const all = {
      [`/v1/appStoreVersions/${version.id}`]: needs({ ...version.attributes, build: version.build }, ["copyright", "build"]),
      [`/v1/appStoreVersionLocalizations/${words.id}`]: [
        ...needs(words.attributes, ["description", "keywords", "supportUrl", ...isFirst(version) ? [] : ["whatsNew"]]),
        ...words.sets.some(finished) ? [] : [complaint(409, "STATE_ERROR.SCREENSHOT_REQUIRED", "It needs finished pictures.")],
      ],
      [`/v1/appStoreReviewDetails/${version.review?.id}`]: needs(review, ["contactFirstName", "contactLastName", "contactPhone", "contactEmail"]),
      [`/v1/ageRatingDeclarations/${info.rating.id}`]: needs(info.rating.attributes, Object.keys(QUESTIONS).filter(key => [YES_NO, HOW_MUCH].includes(QUESTIONS[key]))),
      [`/v1/appInfos/${info.id}`]: needs({ category: info.to.primaryCategory }, ["category"]),
      [`/v1/apps/${app.id}`]: needs({ ...app.attributes, price: schedule, countries: availability }, ["contentRightsDeclaration", "price", "countries"]),
      "/v1/appDataUsages/": apple.privacyAnswered ? [] : [complaint(409, "STATE_ERROR.APP_DATA_USAGES_REQUIRED", "Answers to what data your app collects are required.")],
    };
    return Object.fromEntries(Object.entries(all).filter(([, reasons]) => reasons.length));
  };

  /** Apple takes a few looks to finish with a picture. */
  const develop = set => {
    for (const picture of apple.slow ? [] : set.to.appScreenshots) {
      const now = picture.attributes.assetDeliveryState;
      if (now.state !== "UPLOAD_COMPLETE" || --picture.looks > 0) continue;
      const wrong = apple.dislikes(picture) && { code: "IMAGE_TOO_ODD", description: `The picture is too odd. Ask ${GOSSIP}.` };
      picture.attributes.assetDeliveryState = { errors: wrong ? [wrong] : [], warnings: [], state: wrong ? "FAILED" : "COMPLETE" };
    }
    return set;
  };

  // What can be asked. A colon stands for something's name, and what it's the name of comes first. A list goes back in pages.
  const routes = {
    // Apple matches the start of the identifier, not the whole of it.
    "GET /v1/apps": ({ query }) => apps.filter(({ attributes }) => attributes.bundleId.startsWith(query["filter[bundleId]"])),
    "PATCH /v1/apps/:": (app, { data }) => change(app, data),
    "GET /v1/apps/:/appInfos": () => infos,
    "GET /v1/apps/:/appStoreVersions": () => versions,

    "PATCH /v1/appInfos/:": (info, { data }) => {
      canChange(info);
      for (const name of Object.keys(data.relationships)) info.to[name] = linked(data, name);
      return info;
    },
    "GET /v1/appInfos/:/ageRatingDeclaration": info => info.rating,
    "PATCH /v1/ageRatingDeclarations/:": (rating, { data }) => {
      canChange(infos.find(info => info.rating === rating));
      for (const [key, value] of Object.entries(data.attributes)) {
        if (value !== null && QUESTIONS[key] && !QUESTIONS[key].includes(value)) refuse(409, "ENTITY_ERROR.ATTRIBUTE.TYPE", `${key} can't be ${value}.`);
      }
      return change(rating, data);
    },
    "GET /v1/appInfos/:/appInfoLocalizations": info => info.words,
    "PATCH /v1/appInfoLocalizations/:": (words, { data }) => canChange(words.info) && change(words, data),
    "POST /v1/appInfoLocalizations": ({ data }) => {
      const info = linked(data, "appInfo");
      canChange(info);
      if (info.words.some(({ attributes }) => attributes.locale === data.attributes.locale)) taken("one in that language");
      fits(data.attributes);
      info.words.push(Object.assign(add("appInfoLocalizations", { ...data.attributes }), { info }));
      return info.words.at(-1);
    },

    "POST /v1/appStoreVersions": ({ data: { attributes } }) => {
      const same = versions.filter(one => one.attributes.platform === attributes.platform);
      if (same.some(one => !OUT.includes(stateOf(one)))) refuse(409, "ENTITY_ERROR.RELATIONSHIP.INVALID", "You cannot create a new version of the App in the current state.");
      if (same.some(one => one.attributes.versionString === attributes.versionString)) taken("a version with that number");
      return newVersion(attributes.platform, attributes.versionString, attributes);
    },
    "GET /v1/appStoreVersions/:": version => {
      if (version.packing && !--version.packing) version.attributes.appVersionState = "READY_FOR_REVIEW";
      return version;
    },
    "PATCH /v1/appStoreVersions/:": (version, { data }) => canChange(version) && change(version, data),
    "GET /v1/appStoreVersions/:/build": version => version.build,
    "PATCH /v1/appStoreVersions/:/relationships/build": (version, { data }) => {
      canChange(version);
      const build = known.get(data.id);
      if (build.number !== version.attributes.versionString || build.attributes.processingState !== "VALID") refuse(409, "ENTITY_ERROR.RELATIONSHIP.INVALID", "That build can't go on this version.");
      version.build = build;
    },
    "GET /v1/appStoreVersions/:/appStoreVersionLocalizations": version => version.words,
    "PATCH /v1/appStoreVersionLocalizations/:": (words, { data }) => {
      canChange(words.version);
      if ("whatsNew" in data.attributes && isFirst(words.version)) refuse(409, "STATE_ERROR", "Attribute 'whatsNew' cannot be edited at this time.");
      return change(words, data);
    },
    "POST /v1/appStoreVersionLocalizations": ({ data }) => {
      const version = linked(data, "appStoreVersion");
      canChange(version);
      if (version.words.some(({ attributes }) => attributes.locale === data.attributes.locale)) taken("one in that language");
      if ("whatsNew" in data.attributes && isFirst(version)) refuse(409, "STATE_ERROR", "Attribute 'whatsNew' cannot be edited at this time.");
      fits(data.attributes);
      version.words.push(Object.assign(add("appStoreVersionLocalizations", { ...blank, ...data.attributes }), { version, sets: [] }));
      return version.words.at(-1);
    },
    "GET /v1/appStoreVersions/:/appStoreReviewDetail": version => version.review,
    "PATCH /v1/appStoreReviewDetails/:": (review, { data }) => {
      canChange(review.version);
      phones(data.attributes);
      return change(review, data);
    },
    "POST /v1/appStoreReviewDetails": ({ data }) => {
      const version = linked(data, "appStoreVersion");
      canChange(version);
      if (version.review) taken("one of those");
      phones(data.attributes);
      fits(data.attributes);
      version.review = Object.assign(add("appStoreReviewDetails", { ...noReview, ...data.attributes }), { version });
      return version.review;
    },

    "GET /v1/builds": ({ query }) => apple.builds.filter(build => apple.loose || query["filter[app]"] === app.id && build.platform === query["filter[preReleaseVersion.platform]"]
      && build.number === query["filter[preReleaseVersion.version]"] && [undefined, build.attributes.version].includes(query["filter[version]"]))
      .sort((a, b) => query.sort === "-uploadedDate" ? b.attributes.uploadedDate.localeCompare(a.attributes.uploadedDate) : 0),
    "GET /v1/builds/:/betaBuildLocalizations": build => build.notes,
    "PATCH /v1/betaBuildLocalizations/:": (note, { data }) => change(note, data),
    "POST /v1/betaBuildLocalizations": ({ data }) => {
      const { notes } = linked(data, "build");
      if (notes.some(({ attributes }) => attributes.locale === data.attributes.locale)) taken("one in that language");
      fits(data.attributes);
      notes.push(add("betaBuildLocalizations", { ...data.attributes }));
      return notes.at(-1);
    },
    "GET /v1/builds/:/buildBetaDetail": build => build.to.buildBetaDetail,
    "PATCH /v1/buildBetaDetails/:": (detail, { data }) => change(detail, data),

    "GET /v1/apps/:/betaAppLocalizations": () => beta.words,
    "PATCH /v1/betaAppLocalizations/:": (words, { data }) => change(words, data),
    "POST /v1/betaAppLocalizations": ({ data }) => {
      linked(data, "app");
      if (beta.words.some(({ attributes }) => attributes.locale === data.attributes.locale)) taken("one in that language");
      fits(data.attributes);
      beta.words.push(add("betaAppLocalizations", { ...invitation, ...data.attributes }));
      return beta.words.at(-1);
    },
    "GET /v1/apps/:/betaAppReviewDetail": () => beta.review,
    "PATCH /v1/betaAppReviewDetails/:": (review, { data }) => {
      phones(data.attributes);
      // The real one said this on December 30, 2026, to notes that came before there was anybody to call.
      const missing = ["contactFirstName", "contactLastName", "contactEmail", "contactPhone"].filter(key => !(data.attributes[key] ?? review.attributes[key]));
      if (missing.length) refuse(409, "ENTITY_ERROR.ATTRIBUTE.REQUIRED", `You must provide a value for the attribute '${missing[0]}' with this request`);
      return change(review, data);
    },

    "GET /v1/betaGroups": ({ query }) => beta.groups.filter(({ attributes }) => apple.loose || query["filter[app]"] === app.id && String(attributes.isInternalGroup) === query["filter[isInternalGroup]"]),
    "POST /v1/betaGroups": ({ data }) => {
      linked(data, "app");
      if (beta.groups.some(({ attributes }) => attributes.name === data.attributes.name)) taken("a group with that name");
      if (!data.attributes.isInternalGroup && data.attributes.hasAccessToAllBuilds) refuse(409, "ENTITY_ERROR.ATTRIBUTE.INVALID", "Only a group of your own can have every build.");
      // Apple doesn't say whether people in a new group can send feedback, so here they can't unless somebody asks for it.
      return newGroup({ feedbackEnabled: false, ...data.attributes });
    },
    "PATCH /v1/betaGroups/:": (group, { data }) => {
      const { publicLinkEnabled, publicLinkLimit } = data.attributes;
      if (publicLinkLimit !== undefined && !(publicLinkLimit >= 1 && publicLinkLimit <= 10_000)) refuse(409, "ENTITY_ERROR.ATTRIBUTE.INVALID", "The limit has to be from 1 to 10000.");
      if (publicLinkEnabled && group.attributes.isInternalGroup) refuse(409, "STATE_ERROR", "A group of your own can't have a link.");
      if (publicLinkEnabled) group.attributes.publicLink ??= "https://testflight.apple.com/join/AbCdEfGh";
      return change(group, data);
    },
    "GET /v1/betaGroups/:/relationships/betaTesters": group => group.testers,
    "GET /v1/betaGroups/:/relationships/builds": group => group.builds,
    "POST /v1/betaGroups/:/relationships/builds": (group, { data }) => {
      const builds = data.map(({ id }) => known.get(id));
      if (!group.attributes.isInternalGroup) builds.forEach(mayGo);
      if (builds.some(build => group.builds.includes(build))) taken("that build in the group");
      group.builds.push(...builds);
    },
    "GET /v1/builds/:/betaAppReviewSubmission": build => build.asked,
    "POST /v1/betaAppReviewSubmissions": ({ data }) => {
      const build = linked(data, "build");
      mayGo(build);
      if (build.asked && !isWith(build, "REJECTED")) taken("a review of that build");
      if (apple.builds.some(one => one.number === build.number && one.platform === build.platform && isWith(one, "WAITING_FOR_REVIEW", "IN_REVIEW"))) {
        refuse(422, "ENTITY_UNPROCESSABLE.BETA_CONTRACT.ANOTHER_BUILD_IN_REVIEW", "Another build of that version is with the reviewers.");
      }
      const words = beta.words.find(({ attributes }) => attributes.locale === OUR_LANGUAGE)?.attributes ?? {};
      const needs = { ...beta.review.attributes, description: words.description, feedbackEmail: words.feedbackEmail };
      for (const key of ["description", "feedbackEmail", "contactFirstName", "contactLastName", "contactPhone", "contactEmail"]) {
        if (!needs[key]) refuse(422, "ENTITY_UNPROCESSABLE.BETA_TEST_INFORMATION_MISSING", `You must provide a value for '${key}'.`);
      }
      build.asked = add("betaAppReviewSubmissions", { betaReviewState: "WAITING_FOR_REVIEW", submittedDate: "2026-12-29T12:00:00-08:00" });
      return build.asked;
    },

    "GET /v1/apps/:/appPriceSchedule": () => schedule,
    // The real one did this on December 29, 2026: a new app has a schedule with nothing in it, and asking what's in it is a 404.
    "GET /v1/appPriceSchedules/:/manualPrices": () => schedule.prices.length || nothing !== 404 ? schedule.prices : null,
    "GET /v1/apps/:/appPricePoints": (app, { query }) => points.filter(({ country }) => country === (query["filter[territory]"] ?? country)),
    "POST /v1/appPriceSchedules": ({ data, included }) => {
      const prices = data.relationships.manualPrices.data.map(({ id }) => {
        const price = included.find(item => item.id === id) ?? refuse(409, "ENTITY_ERROR.INCLUDED.INVALID_ID", "There's nothing by that name.");
        return add("appPrices", { manual: true, startDate: null, endDate: null, ...price.attributes }, { appPricePoint: linked(price, "appPricePoint") });
      });
      if (prices.some(({ to }) => to.appPricePoint.country !== linked(data, "baseTerritory").id)) refuse(409, "ENTITY_ERROR.RELATIONSHIP.INVALID", "That price is another country's.");
      schedule = Object.assign(add("appPriceSchedules", undefined), { prices });
      return schedule;
    },

    "GET /v1/territories": () => world,
    "GET /v1/apps/:/appAvailabilityV2": () => availability,
    "GET /v2/appAvailabilities/:/territoryAvailabilities": () => availability.spots.length || nothing !== 404 ? availability.spots : null,
    "PATCH /v1/territoryAvailabilities/:": (spot, { data }) => change(spot, data),
    "POST /v2/appAvailabilities": ({ data, included }) => {
      if (availability) refuse(409, "ENTITY_ERROR.RELATIONSHIP.INVALID", "The app already has a list of countries.");
      const spots = data.relationships.territoryAvailabilities.data.map(({ id }) => {
        const spot = included.find(item => item.id === id) ?? refuse(409, "ENTITY_ERROR.INCLUDED.INVALID_ID", "There's nothing by that name.");
        return add("territoryAvailabilities", { ...spot.attributes }, { territory: linked(spot, "territory") });
      });
      if (spots.length !== world.length) refuse(409, "ENTITY_ERROR.RELATIONSHIP.INVALID", "Every country has to be in the list.");
      availability = Object.assign(add("appAvailabilities", { ...data.attributes }), { spots });
      return availability;
    },

    "GET /v1/appStoreVersionLocalizations/:/appScreenshotSets": words => words.sets,
    "POST /v1/appScreenshotSets": ({ data }) => {
      const words = linked(data, "appStoreVersionLocalization");
      canChange(words.version);
      if (words.sets.some(({ attributes }) => attributes.screenshotDisplayType === data.attributes.screenshotDisplayType)) taken("a set for that screen");
      return newSet(words, { ...data.attributes });
    },
    "GET /v1/appScreenshotSets/:": develop,
    "PATCH /v1/appScreenshotSets/:/relationships/appScreenshots": (set, { data }) => {
      canChange(set.words.version);
      const order = data.map(({ id }) => known.get(id));
      if (order.length !== set.to.appScreenshots.length || order.some(picture => picture?.set !== set)) refuse(409, "ENTITY_ERROR.RELATIONSHIP.INVALID", "Those aren't the pictures in this set.");
      set.to.appScreenshots = order;
    },
    "POST /v1/appScreenshots": ({ data }) => {
      const set = linked(data, "appScreenshotSet");
      canChange(set.words.version);
      if (set.to.appScreenshots.length >= 10) refuse(409, "ENTITY_ERROR", "You can't have more than 10 screenshots in a set.");
      const { fileSize } = data.attributes;
      const picture = Object.assign(add("appScreenshots", { ...data.attributes, sourceFileChecksum: null, assetDeliveryState: { errors: [], warnings: [], state: "AWAITING_UPLOAD" } }), { set, bytes: Buffer.alloc(fileSize), got: 0 });
      // In two parts, like a big picture.
      const half = Math.ceil(fileSize / 2);
      picture.attributes.uploadOperations = [[0, half], [half, fileSize - half]].map(([offset, length]) => ({
        method: "PUT", url: `${UPLOADS}/${picture.id}?from=${offset}`, offset, length, requestHeaders: [{ name: "Content-Type", value: "image/png" }, { name: "x-part", value: String(offset) }],
      }));
      set.to.appScreenshots.push(picture);
      return picture;
    },
    "PATCH /v1/appScreenshots/:": (picture, { data: { attributes } }) => {
      canChange(picture.set.words.version);
      if (!attributes.uploaded || picture.got !== picture.attributes.fileSize) refuse(409, "STATE_ERROR", "The picture hasn't arrived.");
      if (attributes.sourceFileChecksum !== md5(picture.bytes)) refuse(409, "STATE_ERROR", "The picture isn't the one that was promised.");
      Object.assign(picture.attributes, { sourceFileChecksum: attributes.sourceFileChecksum, assetDeliveryState: { errors: [], warnings: [], state: "UPLOAD_COMPLETE" } });
      picture.looks = 2;
      return picture;
    },
    "DELETE /v1/appScreenshots/:": picture => {
      canChange(picture.set.words.version);
      picture.set.to.appScreenshots = picture.set.to.appScreenshots.filter(one => one !== picture);
      known.delete(picture.id);
    },

    "GET /v1/reviewSubmissions": ({ query }) => submissions.filter(({ attributes }) => query["filter[app]"] === app.id && attributes.platform === query["filter[platform]"] && query["filter[state]"].split(",").includes(attributes.state)),
    "POST /v1/reviewSubmissions": ({ data }) => {
      linked(data, "app");
      if (submissions.some(({ attributes }) => attributes.platform === data.attributes.platform && attributes.state === "READY_FOR_REVIEW")) taken("a pile that hasn't been sent");
      submissions.push(Object.assign(add("reviewSubmissions", { ...data.attributes, submittedDate: null, state: "READY_FOR_REVIEW" }), { items: [] }));
      return submissions.at(-1);
    },
    "GET /v1/reviewSubmissions/:/items": pile => pile.items,
    "POST /v1/reviewSubmissionItems": ({ data }) => {
      const pile = linked(data, "reviewSubmission");
      const version = linked(data, "appStoreVersion");
      if (submissions.some(({ items }) => items.some(item => item.to.appStoreVersion === version && item.attributes.state !== "REMOVED"))) taken("that version in a pile");
      const wrong = complaints(version);
      if (Object.keys(wrong).length) refuse(409, "STATE_ERROR.ENTITY_STATE_INVALID", "The version isn't in valid state.", wrong);
      version.packing = 2;
      pile.items.push(add("reviewSubmissionItems", { state: "READY_FOR_REVIEW" }, { appStoreVersion: version }));
      return pile.items.at(-1);
    },
    "PATCH /v1/reviewSubmissionItems/:": (item, { data }) => {
      if (data.attributes.resolved) item.attributes.state = "READY_FOR_REVIEW";
      return item;
    },
    "PATCH /v1/reviewSubmissions/:": (pile, { data }) => {
      const items = pile.items.filter(({ attributes }) => attributes.state !== "REMOVED");
      const [version] = items.map(({ to }) => to.appStoreVersion);
      if (!data.attributes.submitted || !version || version.packing || items.some(({ attributes }) => attributes.state !== "READY_FOR_REVIEW")) refuse(409, "STATE_ERROR", "This isn't ready to be sent.");
      Object.assign(pile.attributes, { submittedDate: "2026-12-29T12:00:00-08:00", state: "WAITING_FOR_REVIEW" });
      move(version, "WAITING_FOR_REVIEW");
      return pile;
    },
  };
  const patterns = Object.keys(routes).map(route => [route, new RegExp(`^${route.replaceAll(":", "([^/]+)")}$`)]);

  /** Puts a version, and what every device shares with it, in another state. */
  function move(version, state) {
    version.attributes.appVersionState = state;
    infos[0].attributes.state = state === "PENDING_DEVELOPER_RELEASE" ? "PENDING_RELEASE" : state;
  }

  const short = ({ type, id }) => ({ type, id });
  const full = ({ type, id, attributes, to }, include) => ({
    type, id, links: { self: `${API}/v1/${type}/${id}` }, ...attributes && { attributes },
    // Apple only says what's on the other end if it's asked to include it.
    ...Object.keys(to).length && { relationships: Object.fromEntries(Object.entries(to).map(([name, there]) => [name,
      include.includes(name) ? { data: Array.isArray(there) ? there.map(short) : there && short(there) } : {}])) },
  });

  function answer(method, path, query, body) {
    const [route, pattern] = patterns.find(([, pattern]) => pattern.test(`${method} ${path}`)) ?? [];
    if (!route) refuse(404, "PATH_ERROR", `There's no ${method} ${path}.`);
    const [, id] = `${method} ${path}`.match(pattern);
    const item = known.get(id);
    if (id && item?.type !== path.split("/")[2]) refuse(404, "NOT_FOUND", `There's no ${path}.`);
    if (item === other) apple.problems.push(`${method} ${path} is somebody else's app`);
    const found = apple.behind.delete(route) ? [] : id ? routes[route](item, { query, ...body }) : routes[route]({ query, ...body });
    if (found === undefined) return { route, status: 204 };
    if (found === null && nothing === 404) refuse(404, "NOT_FOUND", `There's no ${path}.`);
    const include = query.include?.split(",") ?? [];
    const included = items => {
      const all = new Set(items.flatMap(({ to }) => include.flatMap(name => to[name] ?? [])));
      return all.size ? { included: [...all].map(item => full(item, [])) } : {};
    };
    const links = { self: `${API}${path}` };
    if (!Array.isArray(found)) return { route, status: method === "POST" ? 201 : 200, body: { data: found && full(found, include), ...found && included([found]), links } };
    // Three at a time, whatever's asked for, so a list is never all there at once.
    const from = Number(query.cursor ?? 0);
    const items = found.slice(from, from + 3);
    if (from + 3 < found.length) links.next = `${API}${path}?${new URLSearchParams({ ...query, cursor: String(from + 3) })}`;
    // Asked only for what's on the other end, Apple sends the names it has for things and nothing else about them.
    const shown = path.includes("/relationships/") ? short : item => full(item, include);
    return { route, status: 200, body: { data: items.map(shown), ...included(items), links, meta: { paging: { total: found.length, limit: 3 } } } };
  }

  function upload(url, { method, headers, body }) {
    const { pathname, searchParams } = new URL(url);
    const picture = known.get(pathname.slice(1));
    const from = Number(searchParams.get("from"));
    const wanted = picture?.attributes.uploadOperations.find(({ offset }) => offset === from);
    if (!wanted || method !== wanted.method || body.length !== wanted.length) return new Response("<Error>Not what was agreed</Error>", { status: 400 });
    if (Object.keys(headers).some(name => name.toLowerCase() === "authorization")) apple.problems.push("our key went to the upload address");
    if (wanted.requestHeaders.some(({ name, value }) => headers[name] !== value)) apple.problems.push("an upload went without Apple's headers");
    if (!picture.parts?.has(from)) picture.got += body.length;
    picture.parts = new Set(picture.parts).add(from);
    picture.bytes.set(body, from);
    return new Response(null, { status: 200 });
  }

  const reply = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status });
  const broken = status => reply(status, { errors: [complaint(status, "UNEXPECTED_ERROR", "Something went wrong.")] });
  const asked = new Set();

  /** Our own pages. They aren't Apple's, so they aren't counted with what it's asked, and they don't go dead with it. */
  function site(url, { headers, redirect }) {
    const { pathname } = new URL(url);
    if (new Headers(headers).has("authorization")) apple.problems.push("our key went to our own site");
    const how = pathname === "/" ? 200 : apple.site[pathname] ?? 404;
    if (how === "dead") throw new TypeError("fetch failed");
    // Sent on to somewhere else. Unless it's told not to, fetch goes there and comes back with that page.
    if (how === "moved") return redirect === "manual" ? new Response(null, { status: 302, headers: { location: "https://example.com/" } }) : new Response("<h1>for sale</h1>");
    // Some sites send their front page for anything they haven't got, and call it a page.
    return new Response(`<h1>office noun${how === "front" ? "/" : pathname}</h1>`, { status: how === "front" ? 200 : how });
  }

  async function fetcher(url, request) {
    if (url.startsWith(`${OURS}/`)) return site(url, request);
    const at = apple.calls.length + 1;
    const { method, headers, body } = request;
    const call = { method, url, path: new URL(url).pathname, sent: typeof body === "string" ? JSON.parse(body) : undefined };
    apple.calls.push(call);
    // The line can go dead at one request, before or after Apple's heard it. Everything after that is dead as well.
    const { at: end = Infinity, heard = false, how = "drop" } = apple.dead ?? {};
    const dead = () => {
      if (how === "drop") throw new TypeError("fetch failed");
      if (how === "timeout") throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
      return broken(how);
    };
    if (at > end || (at === end && !heard)) return dead();
    // A busy Apple turns everything away the first time.
    const again = `${method} ${url} ${typeof body === "string" ? body : ""}`;
    const busy = apple.busy && !(apple.busy >= 500 && method !== "GET" && typeof body === "string");
    if (busy && !asked.delete(again)) {
      asked.add(again);
      return broken(apple.busy);
    }
    if (url.startsWith(UPLOADS)) {
      const response = upload(url, request);
      apple.watch?.();
      return at === end ? dead() : response;
    }
    if (!url.startsWith(`${API}/`)) throw new Error(`Something went to ${new URL(url).host}`);
    if (!/^Bearer \S+$/.test(headers.authorization)) apple.problems.push(`${method} ${call.path} went without a key`);
    const query = Object.fromEntries(new URL(url).searchParams);
    let given;
    try {
      given = answer(method, call.path, query, call.sent);
    } catch (error) {
      if (!error.body) throw error;
      given = { ...error, route: patterns.find(([, pattern]) => pattern.test(`${method} ${call.path}`))?.[0] ?? `${method} ${call.path}` };
    }
    call.status = given.status;
    // It's a copy that goes back. What happens here later mustn't change what's been said already.
    const response = reply(given.status, given.body);
    if (rules) apple.problems.push(...rules.request(given.route, query, call.sent), ...rules.answer(given.route, given.status, given.body && await response.clone().json()));
    if (method !== "GET") apple.watch?.();
    return at === end ? dead() : response;
  }

  const apple = {
    fetcher, calls: [], problems: [], builds: [], privacyAnswered: true, watch: null,
    // What can be wrong with it: dead at one request, busy, slow with pictures, against some of them, loose with its filters, or behind.
    dead: null, busy: 0, slow: false, dislikes: () => false, loose: false, behind: new Set(behind),
    // What our own pages answer: a status, or dead, moved somewhere else, or only the front page again.
    site: { "/support/": 200, "/privacy/": 200, "/app/": 200 },
    /** Everything that tried to change something, with a colon where a name was. */
    writes: () => apple.calls.filter(({ method }) => method !== "GET").map(({ method, path }) => `${method} ${path.replace(/\/\w+-\d+/g, "/:")}`),
    /** Forgets what's been asked, so the next thing can be counted by itself. */
    fresh: () => { apple.calls = []; return apple; },
    version: (platform = "IOS") => versions.find(({ attributes }) => attributes.platform === platform),
    versions, infos, submissions, app, beta, newVersion, newSet, newGroup, move,
    words: (platform, locale = OUR_LANGUAGE) => apple.version(platform).words.find(({ attributes }) => attributes.locale === locale),
    front: (locale = OUR_LANGUAGE) => infos[0].words.find(({ attributes }) => attributes.locale === locale),
    pictures: (platform, screen = "APP_IPHONE_67") => apple.words(platform).sets.find(({ attributes }) => attributes.screenshotDisplayType === screen)?.to.appScreenshots ?? [],
    /** `allowed` is what's in the app's signature. Apple hasn't looked inside one that it's still working on, and there are times it doesn't say. */
    addBuild(version, { number = "1.1.0", platform = "IOS", state = "VALID", audience = "APP_STORE_ELIGIBLE", expired = false, allowed = platform === "IOS" ? { "com.apple.developer.declared-age-range": "true" } : {} } = {}) {
      const entitlements = allowed && { "OfficeNoun.app/OfficeNoun": { "beta-reports-active": "true", ...allowed }, "OfficeNoun.app/PlugIns/OfficeNounWidget.appex/OfficeNounWidget": { "beta-reports-active": "true" } };
      const build = add("builds", { version, uploadedDate: `2026-12-29T12:00:00.${version.padStart(6, "0")}-08:00`, expired, processingState: state, buildAudienceType: audience }, {
        preReleaseVersion: add("preReleaseVersions", { version: number, platform }),
        buildBundles: state === "PROCESSING" ? [] : [add("buildBundles", { bundleId: "xyz.officenoun.tv", bundleType: "APP", ...entitlements && { entitlements } })],
        buildBetaDetail: add("buildBetaDetails", { autoNotifyEnabled: false, internalBuildState: state === "VALID" ? "IN_BETA_TESTING" : "PROCESSING" }),
      });
      apple.builds.push(Object.assign(build, { number, platform, notes: [], asked: null }));
      return build;
    },
    build: (version, number = "1.1.0") => apple.builds.find(build => build.attributes.version === version && build.number === number),
    visitors: () => beta.groups.find(({ attributes }) => attributes.name === "Visitors"),
    /** The builds people outside can install. Apple has to have said yes, and they have to go out by themselves, because nobody's there to press anything. */
    out: () => (apple.visitors()?.builds ?? []).filter(build => isWith(build, "APPROVED") && build.to.buildBetaDetail.attributes.autoNotifyEnabled).map(({ attributes }) => attributes.version),
    /** Everything that matters about TestFlight, without the names Apple gives things. */
    testFlight: () => structuredClone({
      words: beta.words.map(({ attributes }) => attributes), review: beta.review?.attributes,
      groups: beta.groups.map(({ attributes, testers, builds }) => ({ ...attributes, people: testers.length, builds: builds.map(({ attributes }) => attributes.version) })),
      builds: apple.builds.map(({ attributes, notes, to, asked }) => [attributes.version, notes.map(({ attributes }) => attributes), to.buildBetaDetail.attributes.autoNotifyEnabled, asked?.attributes.betaReviewState]),
    }),
    sell(prices, countries, newOnes) {
      schedule = prices && Object.assign(add("appPriceSchedules", undefined), { prices: prices.map(([price, startDate = null, endDate = null]) =>
        add("appPrices", { manual: true, startDate, endDate }, { appPricePoint: points.find(({ attributes }) => Number(attributes.customerPrice) === price) })) });
      availability = countries && Object.assign(add("appAvailabilities", { availableInNewTerritories: newOnes }), { spots: world.map(country =>
        add("territoryAvailabilities", { available: countries === "all" || countries.includes(country.id) }, { territory: country })) });
    },
    shelve: (...names) => Object.assign(infos[0].to, { primaryCategory: known.get(names[0]) ?? null, secondaryCategory: known.get(names[1]) ?? null }),
    /** Where it's sold, for how much, and whether new countries are added by themselves. */
    shop: () => ({
      prices: schedule?.prices.map(({ to }) => Number(to.appPricePoint.attributes.customerPrice)),
      countries: availability?.spots.filter(({ attributes }) => attributes.available).map(({ to }) => to.territory.id),
      newOnes: availability?.attributes.availableInNewTerritories,
    }),
    /** A pile to go to Apple's reviewers, with something in it that isn't a version of ours. */
    pack: () => Object.assign(add("reviewSubmissions", { platform: "IOS", submittedDate: null, state: "READY_FOR_REVIEW" }), { items: [add("reviewSubmissionItems", { state: "READY_FOR_REVIEW" }, { appStoreVersion: null })] }),
    /** What Apple's reviewers say. */
    reviewed(yes) {
      const pile = submissions.at(-1);
      const [item] = pile.items;
      item.attributes.state = yes ? "APPROVED" : "REJECTED";
      pile.attributes.state = yes ? "COMPLETE" : "UNRESOLVED_ISSUES";
      move(item.to.appStoreVersion, yes ? "PENDING_DEVELOPER_RELEASE" : "REJECTED");
    },
    /** Everything that matters about the page, without the names Apple gives things. */
    page: (platform = "IOS") => {
      const version = apple.version(platform);
      return structuredClone({
        rights: app.attributes.contentRightsDeclaration, shop: apple.shop(), rating: infos[0].rating.attributes,
        shelves: [infos[0].to.primaryCategory?.id, infos[0].to.secondaryCategory?.id], front: infos[0].words.map(({ attributes }) => attributes),
        versions: versions.length, version: version?.attributes, words: version?.words.map(({ attributes }) => attributes), review: version?.review?.attributes, build: version?.build?.attributes.version,
        pictures: version && apple.pictures(platform).map(({ attributes: { fileName, sourceFileChecksum, assetDeliveryState } }) => [fileName, sourceFileChecksum, assetDeliveryState.state]),
        piles: submissions.map(({ attributes, items }) => [attributes.state, items.map(item => item.attributes.state)]),
      });
    },
  };
  if (version) newVersion("IOS", version);
  apple.addBuild("4401", { number: "1.0.0" });
  apple.addBuild("4502", { audience: "INTERNAL_ONLY" });
  apple.addBuild("4501");
  apple.addBuild("4401");
  apple.addBuild("4503", { state: "PROCESSING", audience: null });
  apple.addBuild("4601", { platform: "TV_OS" });
  return apple;
}

// --- running a script against it ---

export const SIGN_IN = {
  ASC_KEY_ID: "KEY1234567", ASC_ISSUER_ID: "11111111-2222-3333-4444-555555555555",
  ASC_KEY_P8: generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" }),
};
/** What a person gives to one run, with a space nobody meant to type. */
export const CONTACT = {
  COPYRIGHT: `${SOMEBODY.copyright} `, REVIEW_FIRST_NAME: SOMEBODY.first, REVIEW_LAST_NAME: SOMEBODY.last, REVIEW_EMAIL: SOMEBODY.email, REVIEW_PHONE: SOMEBODY.phone,
};

/** Runs a command the way a person would. Everything it prints, in every test, is checked for what it must never say. */
export async function runWith(main, apple, command, { env, ...options }) {
  const said = [];
  const code = await main(Array.isArray(command) ? command : command.split(" "), {
    say: line => said.push(line), fetcher: apple.fetcher, wait: async () => {}, env: { ...SIGN_IN, ...env }, ...options,
  });
  const text = said.join("\n");
  assert.deepEqual(apple.problems, []);
  assert.doesNotMatch(text, /pat\b|example|robin|sample|owner|@|555|0199|KEY1234567|11111111|eyJ|BEGIN/i, "something private was printed");
  assert.doesNotMatch(text, /undefined|null|NaN|\[object|[!—–]|\p{Extended_Pictographic}/u);
  return { code, text };
}

/** Has Apple go dead at every request in turn, before and after it's heard it, and runs the same command again. */
export async function cutOffEverywhere(run, start, command, check, { between = () => {}, ...options } = {}) {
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

// --- Apple's own description of its API ---

const rules = process.env.ASC_SPEC ? rulebook(JSON.parse(readFileSync(process.env.ASC_SPEC, "utf8"))) : null;
/** The age-rating questions as the description has them, if it's here. */
export const questionsInDescription = rules?.questions();

/** What a request or an answer has in it that the description hasn't, or the other way round. */
function rulebook({ paths, components }) {
  const follow = rule => rule.$ref ? follow(components.schemas[rule.$ref.split("/").at(-1)]) : rule;
  const operation = route => {
    const [method, path] = route.split(" ");
    const item = paths[path.replaceAll("/:", "/{id}")];
    return item?.[method.toLowerCase()] && { parameters: [], ...item[method.toLowerCase()] };
  };

  function compare(rule, value, at, answer) {
    const { type, properties = {}, required = [], items, oneOf, enum: allowed, format, maximum = Infinity, nullable, additionalProperties: others, ...rest } = follow(rule);
    const unread = Object.keys(rest).filter(key => !["title", "deprecated", "discriminator", "description"].includes(key));
    if (unread.length) throw new Error(`The description says ${unread} about ${at}, and nothing here reads that.`);
    // Apple's own answers have nulls in them that the description doesn't mention.
    if (value === null) return nullable || rule.nullable || answer ? [] : [`${at} can't be null`];
    if (oneOf) {
      const one = oneOf.find(option => follow(option).properties.type.enum.includes(value.type));
      return one ? compare(one, value, at, answer) : [`${at} can't be one of the ${value.type}`];
    }
    if (allowed && !allowed.includes(value)) return [`${at} can't be ${value}`];
    if (type === "array") return Array.isArray(value) ? value.flatMap((one, i) => compare(items, one, `${at}[${i}]`, answer)) : [`${at} isn't a list`];
    if (type === "object") {
      if (typeof value !== "object") return [`${at} isn't an object`];
      return [
        ...required.filter(key => !(key in value)).map(key => `${at}.${key} is missing`),
        ...Object.entries(value).flatMap(([key, one]) => properties[key] ?? others ? compare(properties[key] ?? others, one, `${at}.${key}`, answer) : [`${at}.${key} doesn't exist`]),
      ];
    }
    const right = { string: typeof value === "string", boolean: typeof value === "boolean", integer: Number.isInteger(value) && value <= maximum }[type]
      && { date: () => /^\d{4}-\d\d-\d\d$/.test(value), "date-time": () => !Number.isNaN(Date.parse(value)), uri: () => URL.canParse(value) }[format]?.() !== false;
    return right ? [] : [`${at} is ${JSON.stringify(value)}, and it should be a ${format ?? type}`];
  }

  return {
    questions: () => Object.fromEntries(Object.entries(components.schemas.AgeRatingDeclarationUpdateRequest.properties.data.properties.attributes.properties)
      .filter(([, rule]) => !rule.deprecated).map(([key, rule]) => [key, follow(rule).enum ?? (follow(rule).type === "boolean" ? YES_NO : null)])),
    request(route, query, body) {
      const { parameters, requestBody } = operation(route) ?? {};
      if (!parameters) return [`there's no ${route}`];
      const problems = parameters.filter(({ name, in: place, required }) => place === "query" && required && !(name in query)).map(({ name }) => `${name} is missing`);
      for (const [name, value] of Object.entries(query)) {
        const rule = parameters.find(parameter => parameter.name === name)?.schema;
        // A cursor only ever comes from Apple, in its link to the next page.
        if (!rule && name !== "cursor") problems.push(`${name} doesn't exist`);
        if (rule?.type === "array") problems.push(...value.split(",").flatMap(one => compare(rule.items, one, name)));
        if (rule?.type === "integer") problems.push(...compare(rule, Number(value), name));
      }
      if (body) problems.push(...requestBody ? compare(requestBody.content["application/json"].schema, body, "body") : ["it doesn't take a body"]);
      else if (requestBody?.required) problems.push("the body is missing");
      return problems.map(problem => `${route}: ${problem}`);
    },
    answer(route, status, body) {
      const given = operation(route)?.responses[status];
      if (!given) return [`${route}: Apple never answers ${status}`];
      // The errors in here are made up, and so is what's in them.
      return body && status < 400 ? compare(given.content["application/json"].schema, body, "answer", true).map(problem => `${route}: ${problem}`) : [];
    },
  };
}
