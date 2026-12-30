// Let people outside the office try Office Noun. This fills in what TestFlight tells them and Apple's reviewers, gives a build
// to a group of their own, and opens or shuts the link they come in by. Needs Node 20 or later and nothing else.
//
//   node Tools/outside.mjs look [ios|tvos|macos]                         what's ready and what's missing (changes nothing)
//   node Tools/outside.mjs put [ios|tvos|macos]                          make TestFlight's test information match the files
//   node Tools/outside.mjs send <build> [ios|tvos|macos] --yes-send-it   send a build to Apple's reviewers, and on to everybody outside, once a person has said yes
//   node Tools/outside.mjs link                                          whether people can come in by a link, and what it is
//   node Tools/outside.mjs link on <how many people> --yes-open-it       open it to that many, once a person has said yes
//   node Tools/outside.mjs link off                                      shut it
//
// It's the iPhone's app unless you say. It signs in the way connect.mjs does. If it stops halfway, run it again.
// The words are in Release/Outside. The notes for the reviewers and our web addresses are the store page's, in Release/Listing.
//
// Apple keeps somebody its reviewers can ring in two places, in TestFlight and on the store's page. Once either has it, "put"
// copies it to the other. It can also be given to one run of "put", the way the top of listing.mjs says. What Apple has already
// is left alone. Nothing here prints any of it, and nobody's ever invited from here by name or address.
import { readFileSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { LOCALE, OURS, connect, credentials, project } from "./connect.mjs";
import {
  DEVICES, PRIVATE, WHERE, YES, all, buildsOf, careful, choice, contactOn, contactWith, cue, explain, given, group, inOurs,
  isWrong, leftOver, listing, make, maybe, names, pageFor, plain, reviewOf, shut, tell, text, thing, to,
} from "./listing.mjs";

const VISITORS = "Visitors";
const OPEN_IT = "--yes-open-it";
// The office's own address, the one on our support page. Nobody's private one goes here.
const FEEDBACK = "hello@officenoun.xyz";
const USAGE = `Usage: node Tools/outside.mjs look [ios|tvos|macos]
       node Tools/outside.mjs put [ios|tvos|macos]
       node Tools/outside.mjs send <build> [ios|tvos|macos] ${YES}
       node Tools/outside.mjs link
       node Tools/outside.mjs link on <how many people, 10000 at most> ${OPEN_IT}
       node Tools/outside.mjs link off`;

const written = name => readFileSync(new URL(`../Release/Outside/${name}.txt`, import.meta.url), "utf8").trim();
const isSame = ({ state }) => state === "same";
const people = many => many === 1 ? "1 person" : `${many} people`;

// --- what there is ---

/** What people are told before they've installed it, and what Apple's reviewers are told. Every device shares it. */
const readWords = async (apple, { app, review }, files) => [
  await group(apple, "betaAppLocalizations", async () => inOurs((await all(apple, `/v1/apps/${app.id}/betaAppLocalizations`)).data), [
    text("description", "description", files.invitation),
    thing("address for feedback", "feedbackEmail", FEEDBACK, () => ""),
    text("web address", "marketingUrl", files.marketingUrl),
    text("privacy policy address", "privacyPolicyUrl", files.privacyPolicyUrl),
  ], { start: { locale: LOCALE }, parent: { app: to("apps", app.id) } }),
  await group(apple, "betaAppReviewDetails", () => review, [
    text("notes for the reviewer", "notes", files.notes),
    choice("sign-in needed", "demoAccountRequired", files.signInNeeded),
  ]),
];

/** Somebody Apple's reviewers can ring, in TestFlight and then on the store's page. What one hasn't got comes from this run, or else from the other. */
async function readContact(apple, { review, version }, env) {
  const [here, store] = [review, await reviewOf(apple, version)].map(item => item?.attributes ?? {});
  // If they differ anywhere they're two people, and half of each is nobody.
  const agree = Object.keys(PRIVATE).every(key => !here[key] || !store[key] || here[key] === store[key]);
  const from = other => ({ ...agree && other, ...given(env) });
  return [await group(apple, "betaAppReviewDetails", () => review, contactWith(from(store))), await contactOn(apple, version, from(here))];
}

/** One of our own pages, if it's there itself. Followed, a redirect to somewhere else would look like an answer. It isn't Apple's, so our key doesn't go with this. */
async function pageAt(url, fetcher) {
  try {
    const response = await fetcher(url, { redirect: "manual", signal: AbortSignal.timeout(30_000) });
    const page = await response.text();
    return response.status === 200 ? page : "";
  } catch {
    return "";
  }
}

/** What has to be right before any build can go. */
async function readFirst(apple, page, files, fetcher) {
  const words = (await readWords(apple, page, files)).flatMap(({ things }) => things);
  const [{ things: contact }] = await readContact(apple, page, {});
  // A site can send its front page for anything it hasn't got, and that's no answer either.
  const front = await pageAt(new URL("/", files.marketingUrl).href, fetcher);
  const pages = [];
  for (const [name, url] of [["support", files.supportUrl], ["privacy", files.privacyPolicyUrl], ["app", files.marketingUrl]]) {
    const found = await pageAt(url, fetcher);
    pages.push({ name, url, there: Boolean(found) && found !== front });
  }
  return { words, contact, pages };
}

/** The group for people outside. Apple's filters aren't always exact, and our own testers' group must never be taken for this one, so Apple has to say it isn't. */
const findVisitors = async (apple, { app }) => (await all(apple, "/v1/betaGroups", { "filter[app]": app.id, "filter[isInternalGroup]": "false" })).data
  .find(({ attributes }) => attributes.name === VISITORS && attributes.isInternalGroup === false);

/** How many are in it, and whether more can come. In this list people are only numbers, so nobody's name is even asked for. */
async function crowd(apple, visitors) {
  const { length } = visitors ? (await all(apple, `/v1/betaGroups/${visitors.id}/relationships/betaTesters`)).data : [];
  const { publicLinkEnabled, publicLinkLimitEnabled, publicLinkLimit } = visitors?.attributes ?? {};
  return `${length ? people(length) : "nobody yet"}, and its link's ${publicLinkEnabled ? `open to ${publicLinkLimitEnabled ? publicLinkLimit : "anybody"}` : "shut"}`;
}

const noteOn = async (apple, build) => inOurs((await all(apple, `/v1/builds/${build.id}/betaBuildLocalizations`)).data);

/** Why a build has to stay in the office, if it does. */
async function kept(apple, build) {
  const { buildAudienceType: audience, processingState, expired } = build.attributes;
  if (audience === "INTERNAL_ONLY") return "Apple keeps it to our own testers, because it has the office's coin in it";
  if (processingState === "PROCESSING") return "Apple's still working on it";
  if (processingState !== "VALID") return "Apple turned it down";
  if (expired) return "it has expired";
  if (audience !== "APP_STORE_ELIGIBLE") return "Apple doesn't say whether it may go outside";
  // connect.mjs writes that on every build with our coin in it, even one that Apple would let go further.
  if ((await noteOn(apple, build))?.attributes.whatsNew?.startsWith(OURS)) return "the note on it says it has the office's coin in it";
  return null;
}

/** What Apple calls the state of its review, or null if nobody's asked for one. */
async function reviewed(apple, build) {
  const found = await maybe(apple, `/v1/builds/${build.id}/betaAppReviewSubmission`);
  return found && (found.attributes.betaReviewState ?? "UNKNOWN");
}
const isAsked = state => state !== null && state !== "REJECTED";
/** The store's words do for this as well. It's only the yes that Apple calls something else. */
const STANDS = { ...WHERE, APPROVED: WHERE.ACCEPTED };
const standing = state => state === null ? WHERE.PREPARE_FOR_SUBMISSION : STANDS[state] ?? `is what Apple calls "${plain(state)}"`;

// --- the commands ---

/** Says what's ready and what's missing. True when there's nothing to do first. */
async function look(apple, page, files, say, fetcher) {
  const { words, contact, pages } = await readFirst(apple, page, files, fetcher);
  const put = cue(page, "put");
  let done = tell("Test information", words, "the same as the files",
    [...words.some(isWrong) ? [`${put} puts that right.`] : [], ...leftOver(page, [{ things: words }])], say);
  done = tell("Contact for Apple's reviewers", contact, "there",
    [...contact.some(isWrong) ? [`${put} copies that across from the store's page.`] : [], ...leftOver(page, [{ things: contact }], put)], say) && done;
  for (const { name, url, there } of pages) {
    say(`Our ${name} page: ${there ? "it answers" : `it doesn't answer. It should be at ${url}`}.`);
    done &&= there;
  }
  const visitors = await findVisitors(apple, page);
  say(`${VISITORS}: ${visitors ? await crowd(apple, visitors) : `there's no such group yet. ${cue(page, "send <build>")} makes it`}.`);

  const builds = (await buildsOf(apple, page)).slice(0, 5);
  say(builds.length ? `Newest builds of ${page.called}:` : `There's no build of ${page.called} in TestFlight yet.`);
  let next;
  for (const build of builds) {
    const why = await kept(apple, build);
    const state = why ? null : await reviewed(apple, build);
    say(`  ${build.attributes.version}: ${why ?? `it may go outside, and ${standing(state)}`}.`);
    if (!why) next ??= { build, state };
  }
  if (!next) say(`${builds.length ? "None of those can go outside. " : ""}"Send a build" in Release/AppStore.md says how to make one that can.`);
  if (!done || !next || next.state === "REJECTED") {
    say("There's something left to do.");
    return false;
  }
  const steps = await stepsFor(apple, page, next.build, files, visitors, next.state);
  say(steps.length ? `Everything's ready. ${cue(page, `send ${next.build.attributes.version}`)} says what would happen, and sends nothing.` : "Everything that can be seen from here is done.");
  return true;
}

/** Makes the test information match the files, and sees that both of Apple's places have the contact. */
async function put(apple, page, files, say, env) {
  const putRight = async ({ things, fill }) => {
    const wrong = things.filter(isWrong);
    if (wrong.length) await fill(wrong);
    return wrong;
  };
  // This goes first: Apple won't take the notes for its reviewers until there's somebody to call.
  say("Contact for Apple's reviewers:");
  const typed = given(env);
  const [here, store] = await readContact(apple, page, env);
  const places = [["TestFlight", here], ...shut(page) ? [] : [["the store's page", store]]];
  if (here.things.every(isSame) && !places.some(([, { things }]) => things.some(isWrong))) say("  There already, and left alone.");
  // It has to have all four in TestFlight, or it takes none of them.
  const somebody = here.things.every(thing => isSame(thing) || isWrong(thing));
  for (const [place, group] of places) {
    if (group === here && !somebody) continue;
    const sent = await putRight(group);
    for (const [how, those] of [["Sent", sent.filter(({ key }) => typed[key])], ["Copied across", sent.filter(({ key }) => !typed[key])]]) {
      if (those.length) say(`  ${how} to ${place}: ${names(those)}.`);
    }
  }
  if (shut(page) && store.things.some(isWrong)) say("  The store's page can't take it yet. Run this again once it can.");
  for (const line of leftOver(page, [here], cue(page, "put"))) say(`  ${line}`);

  say("Test information:");
  const groups = await readWords(apple, page, files);
  for (const group of groups) {
    if (!somebody && group === groups[1] && group.things.some(isWrong)) {
      say(`  Apple takes these once it has the contact: ${names(group.things.filter(isWrong))}.`);
      continue;
    }
    const sent = await putRight(group);
    if (sent.length) say(`  Sent: ${names(sent)}.`);
  }
  if (groups.every(({ things }) => things.every(isSame))) say("  The same already.");
  for (const line of leftOver(page, groups)) say(`  ${line}`);
  return true;
}

/** What's still to be done with a build, in order. Without a person's yes this is only said. */
async function stepsFor(apple, page, build, files, visitors, state) {
  const note = await group(apple, "betaBuildLocalizations", () => noteOn(apple, build), [text("note for testers", "whatsNew", files.note)],
    { start: { locale: LOCALE }, parent: { build: to("builds", build.id) } });
  const byItself = await group(apple, "buildBetaDetails", () => maybe(apple, `/v1/builds/${build.id}/buildBetaDetail`), [choice("going out by itself", "autoNotifyEnabled", true)]);
  const has = async () => visitors && (await all(apple, `/v1/betaGroups/${visitors.id}/relationships/builds`)).data.some(({ id }) => id === build.id);
  return [
    !visitors && [`makes a group called ${VISITORS}, with nobody in it and its link shut`, async () => {
      visitors = await make(apple, "/v1/betaGroups", {
        type: "betaGroups",
        // Apple only gives every build by itself to a group of our own, so there's nothing to switch off here.
        // The note says how to send a screenshot, and that has to be on.
        attributes: { name: VISITORS, isInternalGroup: false, publicLinkEnabled: false, feedbackEnabled: true },
        relationships: { app: to("apps", page.app.id) },
      }, () => findVisitors(apple, page));
    }],
    note.things.some(isWrong) && [`puts the outside note on the build${page.name === "ios" ? "" : ", though that's about the iPhone"}`, () => note.fill(note.things)],
    byItself.things.some(isWrong) && ["lets the build out by itself once Apple says yes", () => byItself.fill(byItself.things)],
    !await has() && [`adds the build to ${VISITORS}`, () => make(apple, `/v1/betaGroups/${visitors.id}/relationships/builds`, [{ type: "builds", id: build.id }], has)],
    !isAsked(state) && ["asks Apple's reviewers to look at the build", () => make(apple, "/v1/betaAppReviewSubmissions", {
      type: "betaAppReviewSubmissions", relationships: { build: to("builds", build.id) },
    }, async () => isAsked(await reviewed(apple, build)))],
  ].filter(Boolean);
}

/** Sends a build to Apple's reviewers, and on to people outside. A person says yes to this each time, so nothing but main ever calls it. */
async function send(apple, page, number, files, yes, say, fetcher) {
  const called = `${page.called}, build ${number}`;
  const build = (await buildsOf(apple, page)).find(({ attributes }) => attributes.version === number);
  const why = build ? await kept(apple, build) : `there's no such build of ${page.called} in TestFlight`;
  const visitors = await findVisitors(apple, page);
  const state = why ? null : await reviewed(apple, build);
  const steps = why ? [] : await stepsFor(apple, page, build, files, visitors, state);
  if (state) say(`${called}, ${standing(state)}.`);
  if (!why && !steps.length) {
    say("There's nothing to send.");
    return true;
  }
  const { words, contact, pages } = await readFirst(apple, page, files, fetcher);
  const troubles = [
    why && `Build ${number} can't go: ${why}.`,
    !words.every(isSame) && `The test information isn't the same as the files: ${names(words.filter(thing => !isSame(thing)))}.`,
    !contact.every(isSame) && "The contact for Apple's reviewers isn't all there.",
    ...pages.map(({ name, there }) => !there && `Our ${name} page doesn't answer.`),
  ].filter(Boolean);
  if (troubles.length) {
    for (const trouble of troubles) say(trouble);
    say(`Nothing's been sent. ${cue(page, "look")} says what to do first.`);
    return false;
  }
  say(`This lets people outside the office have ${called}.`);
  say(`Everybody in ${VISITORS} gets it ${state === "APPROVED" ? "straight away" : "once Apple says yes"}. That's ${await crowd(apple, visitors)}.`);
  try {
    for (const [does, act] of steps) {
      say(`  It ${does}.`);
      if (yes) await act();
    }
  } catch (error) {
    if (error.status < 500) say("Apple won't take that yet. Once it's put right, run this again and it carries on. This is what it said.");
    throw error;
  }
  if (!yes) {
    say(`Nothing's been sent. Read "Before outside testers" in Release/AppStore.md first. Once a person has said yes, it's ${cue(page, `send ${number}`)} with ${YES} after it.`);
    return false;
  }
  say(isAsked(state) ? "That's done." : `${called}, has gone to Apple's reviewers.`);
  return true;
}

/** Says who can come in by the link, opens it, or shuts it. A person says yes to opening it each time, so nothing but main ever calls it. */
async function link(apple, page, [turn, most], yes, say) {
  let visitors = await findVisitors(apple, page);
  if (!visitors) {
    say(`There's no group called ${VISITORS} yet, so there's no link. "send <build>" makes it.`);
    return false;
  }
  const wanted = { on: { publicLinkEnabled: true, publicLinkLimitEnabled: true, publicLinkLimit: Number(most) }, off: { publicLinkEnabled: false } }[turn] ?? {};
  const already = Object.entries(wanted).every(([key, value]) => visitors.attributes[key] === value);
  const able = turn === "off" || yes;
  if (!already && able) visitors = (await apple.patch(`/v1/betaGroups/${visitors.id}`, { type: "betaGroups", id: visitors.id, attributes: wanted })).data;
  const { publicLinkEnabled, publicLinkLimitEnabled, publicLinkLimit, publicLink } = visitors.attributes;
  say(publicLinkEnabled ? `${VISITORS} is open to ${publicLinkLimitEnabled ? people(publicLinkLimit) : "anybody"} by this link: ${publicLink ?? "Apple hasn't said what it is yet"}` : `${VISITORS} isn't open by a link.`);
  if (already || able) return true;
  say(`This would let in anybody who has the link, up to ${people(Number(most))}.`);
  say(`Nothing's been changed. Once a person has said yes, it's "link on ${most}" with ${OPEN_IT} after it.`);
  return false;
}

export async function main([command, ...rest], { say = line => console.log(line), env = process.env, fetcher = fetch, wait = pause, settings, files } = {}) {
  const flags = rest.filter(word => word.startsWith("-"));
  const words = rest.filter(word => !word.startsWith("-"));
  const number = command === "send" ? words.shift() : undefined;
  const name = command !== "link" && words.length ? words.shift() : "ios";
  const understood = command === "link" ? /^(|off|on ([1-9]\d{0,3}|10000))$/.test(words.join(" ")) && (!flags.length || words[0] === "on")
    : Object.hasOwn(DEVICES, name) && !words.length && (command === "send" ? /^\d+$/.test(number) : ["look", "put"].includes(command) && !flags.length);
  if (!understood) {
    say(USAGE);
    return 2;
  }
  // Those exact letters and nothing else. Anything else that starts with a dash only says what would happen.
  const yes = flags.length === 1 && flags[0] === (command === "link" ? OPEN_IT : YES);
  try {
    settings ??= project();
    files ??= { ...listing(), invitation: written("Description"), note: written("WhatToTest") };
    const apple = careful(connect({ creds: credentials(env), fetcher, wait }), env);
    const page = await pageFor(apple, settings, name);
    // Read before anything's changed, so careful knows all that's private by the time Apple can repeat it.
    page.review = await maybe(apple, `/v1/apps/${page.app.id}/betaAppReviewDetail`);
    // The store's page can still be for another version than the builds are.
    page.called = `${DEVICES[name].called} ${settings.version}`;
    let done;
    if (command === "look") done = await look(apple, page, files, say, fetcher);
    if (command === "put") done = await put(apple, page, files, say, env);
    if (command === "send") done = await send(apple, page, number, files, yes, say, fetcher);
    if (command === "link") done = await link(apple, page, words, yes, say);
    return done ? 0 : 1;
  } catch (error) {
    say(explain(error));
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
