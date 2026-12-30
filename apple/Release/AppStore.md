# Office Noun, from here to the App Store

**Version** `1.2.0`, and every upload gets its own build number.
**Bundle identifiers** `xyz.officenoun.tv` for the app and `xyz.officenoun.tv.widget` for its widget. Both are permanent after the first upload.
**First** iPhone only, iOS 17 or later. An app can add iPad later but can never take it away again, so it isn't in the first build. Apple TV and Mac join the same record.
**Together** The fourth game, look up, happens on the television. Until the Apple TV or Mac app is in the store as well it's a door that opens onto nothing, so the store's copy hasn't got it (`Game.out` in `Phone/Hours.swift`). When one of them goes out, put it back, with a few words about it in `Release/Listing/` (they were there until December 29, 2026) and a short film of the two together for Apple's reviewer.
**Encryption** `ITSAppUsesNonExemptEncryption = NO`. It only uses ordinary HTTPS.

## Getting a build to TestFlight

GitHub builds, signs and uploads. The Mac you work from doesn't need Xcode.

### Set up once

1. **Agreement.** In App Store Connect → **Business**, the account holder accepts the latest agreement.
2. **Key.** In App Store Connect → **Users and Access → Integrations**, the account holder presses **Request Access** as soon as the membership is active. Then, under **Team Keys**, make a key with **Admin** access and download its `.p8` file. Apple allows one download, and a key's role can't be changed later.
3. **Identifiers.** Run `node Tools/connect.mjs prepare` with `ASC_KEY_ID`, `ASC_ISSUER_ID` and `ASC_KEY_PATH` set. It registers the app and the widget.
4. **App record.** Apple only lets a person make this. App Store Connect → **Apps → + → New App**: iOS, `Office Noun`, English (U.S.), `xyz.officenoun.tv`, SKU `office-noun`.
5. **Testers.** Run `prepare` again. It makes an internal group called The office, which gets every build without a review, and adds the account holder to it.
6. **Secrets.** Keep them in a GitHub environment that only the release branch can use, and make that environment before the first upload. Don't add them as repository secrets too.

```sh
gh api -X PUT repos/mhoydich/officenoun/environments/testflight --input - <<< '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}'
gh api -X POST repos/mhoydich/officenoun/environments/testflight/deployment-branch-policies -f name='apple/testflight'
for name in APPLE_TEAM_ID ASC_KEY_ID ASC_ISSUER_ID; do gh secret set "$name" --env testflight -R mhoydich/officenoun; done
gh secret set ASC_KEY_P8 --env testflight -R mhoydich/officenoun < AuthKey_KEYID.p8
```

### Send a build

Say what's new in `Release/WhatToTest.txt`, push `apple/testflight`, then:

```sh
gh workflow run office-noun-apple-release.yml --ref apple/testflight -f platform=ios -f mode=upload-testflight
```

The run goes green when testers can install the build. Leave out `mode` for a practice run that stops before signing. The build number is the run number × 100, plus the attempt.

Add `-f coin=true` for a build with our own coin in the gift shop, and channel one on the television, which has that coin's numbers on it for most of the day. Apple is told it's for internal testing only and won't let it go to outside testers or the store, and the notes testers read say so at the top. Leave it out for anything that might go further: that build has the owl on the coin, only The Walls on the television, three games after hours, and books on page 14 of the magazine that go back to its own stories and not to the web. The script stops if it finds our coin's address in it. On the iPhone it gets the note in `Release/Outside/` instead of ours, because Apple shows everybody who has a build the same one.

GitHub is often short of Macs, and gives up on a run that has waited 15 minutes. Add `-f mac=macos-26-intel` then. Those are slower but nearly always free, and what they build is the same.

It won't send a version whose tests haven't passed on GitHub. If you've tested it another way, add `-f untested=true`.

Keep the first builds internal. Nobody at Apple reviews those. A build for outside testers is reviewed, and every rule below applies to it.

### When it doesn't work

| The run says | What it means |
| --- | --- |
| `isn't registered yet`, `no app record`, `no "The office" tester group` | A setup step above is missing. |
| `Cloud signing permission error` | Usually the key isn't an Admin team key. If it is, open a case with Apple Developer Support and attach the log. |
| `Error Downloading App Information` | The app record is missing, or the key can't see it because it isn't Admin. Apple also says this by mistake sometimes, so run it once more first. |
| `bundle version must be higher` | That build number has been used. Start a new run. |
| `Apple turned down …` | Apple's own reason is on the next line. |

Run `node Tools/connect.mjs status` after an upload. If a build is in TestFlight and a tester is stuck at Invited, send the invitation once more, then open a case under TestFlight. Developers have reported this on accounts opened since October 2026.

### When the app needs a permission from Apple

The iPhone app doesn't have any of what Apple calls entitlements yet. The first one goes in a file named after the part it's for: `Configuration/OfficeNoun.entitlements` for the app, `Configuration/OfficeNounWidget.entitlements` for the widget. Point `CODE_SIGN_ENTITLEMENTS` at it in `project.yml` too, so a build from Xcode has it. Write real values in it, not `$(…)`, because nothing fills those in.

The archive isn't signed, and Apple's signing copies permissions from the signature it finds, so they'd be lost without a word. `Tools/allowed.sh` puts them in first. With one in there, an upload signs a copy to keep on that machine, looks at what came out, and stops if anything's missing. The simulators don't check any of this, so try it on a phone.

Apple has to know about it as well, before the upload. A key can switch most of them on, but only a person who's signed in can make an app group (`group.xyz.officenoun.tv`), under **Certificates, Identifiers & Profiles**.

## Before outside testers

They're a group called Visitors, and they come in by a link. What they're told is in `Release/Outside/`. These use the same key as `connect.mjs`, and this is the order they go in:

```sh
node Tools/outside.mjs look                  # what's ready, what's missing, and which builds can go
node Tools/outside.mjs put                   # make the test information match the files
node Tools/outside.mjs send <build>          # says what would happen, and sends nothing
node Tools/outside.mjs link                  # whether the link's open, and what it is
```

Run `look` again after each one, and do what it says next. Who Apple's reviewers can ring is under **The listing** below. Sending a build for real takes a person's yes each time, and so does opening the link, with `link on 100` for 100 people. Both say how. Open it once `look` says the build has a yes from Apple, and then `link` has the address to give people. `link off` shuts it.

`look` knows whether our two pages answer, and nothing more about them. The rest is up to a person:

- **The artists.** The pictures are theirs. Ask before this goes further than our own testers. If somebody would rather not be in it, their picture comes out the same day.
- **Our two pages.** `https://officenoun.xyz/support/` needs a way to reach us, and the privacy page has to say everything under **App privacy** and **Notifications** below.
- **Presents.** Don't give testers coins, free cards or anything else for testing.

## Before the App Store

The artists and our two pages come first, as above. Then:

- **Countries.** Start with the United States. Links to sites that sell art are only allowed there. So before adding others, take out "more of theirs" and "send it" (`Phone/Card.swift`), because our own page about a picture says where it's listed. Leave China unticked.
- **Age checks.** From January 1, 2027, California wants an app from a store to ask the phone for an age range when it's first opened, with or without a sign-in. Texas has a law like it. Apple's `AgeRangeService.isEligibleForAgeFeatures` says when to ask. It needs its own entitlement. This isn't built yet, and it wants a lawyer's eye first.
- **The magazine.** It's about work and money, and it says so on the cover. Page 3 says some of what you can collect costs money, page 11 is about getting your money back out of a $100 pack of cards, and page 14 is about our five longer guides, which are for grown-ups and cover money, crypto and odds. In our own copy they open on the web. Each of those pages says we made a coin, so in the store's copy each book goes back to that story in here (`Phone/LeavesBackPile.swift`), and the magazine is whole without them. Nothing in it tells anybody to buy anything.
- **Seller.** With a personal account the store shows the account holder's legal name. Changing to a company later is slow, and once people sign in with Apple it means moving every account.
- **EU.** The account holder answers the trader question under **Business → Compliance**. A trader's address, phone and email are shown to customers there.
- **Dates.** New age-rating questions are due by January 12, 2027. From April 2027, uploads need the iOS 27 SDK and submissions need iPhone Duo screenshots. Opened out, a Duo is wider than it's tall. The app takes that for a bigger room, and the television stays behind its button. It hasn't been in anybody's hands yet.
- **What it says about money.** The app sells nothing, prices nothing and has no wallet, and the review notes say so. There is cryptocurrency on its walls: ONE ETH and ONE BTC hang in rooms one and two, the tree in room seven lists tez and NFTs, and MC SANTA in room eight has a MINT button. The notes name them, and nothing drawn in them does anything. The store's copy leaves out channel one (`Lobby.everything`), which has our own coin's price and address on the screen most of the time. Anything that changes this has to change the notes in the same submission. A story in the office paper with money anywhere in it is left out of every version.

## The listing

The words and answers live in `Release/Listing/`, and nowhere else. There's a text file for each thing people read, and `answers.json` has the name, categories, addresses, price, countries, age rating and how it's released. Change them there. These use the same key as `connect.mjs`:

```sh
node Tools/listing.mjs look                  # what Apple has against what's in the files, and what's left to do
node Tools/listing.mjs put                   # make the page match the files. "put rating" does the age rating by itself
node Tools/listing.mjs pictures <folder>     # put up the pictures in a folder, in the order of their names
node Tools/listing.mjs choose <build>        # pick the build that goes to the store
node Tools/listing.mjs send                  # says what would go to Apple's reviewers, and sends nothing
```

They're about the iPhone unless you add `tvos` or `macos`. `pictures` also writes down which ones belong there, in `Release/Listing/pictures.json`. Commit that file with the rest, because `look` and `send` go by it. Sending it for real takes a person's yes each time, and `send` says how. After Apple says yes it waits for somebody to press Release.

- **Copyright**: the year and the account holder's name. Apple adds the ©.
- **Content rights**: yes, it shows other people's work and we have the right to. That's only true once the artists have said so.
- **Apple's contact for the review**: a name, an email address and a phone number with its country code. Type them into App Store Connect and nowhere in here. This repository is public. The copyright line is the same. The top of `Tools/listing.mjs` says how to give them to one run instead. TestFlight has its own place for the contact, and `outside.mjs put` copies it from either one to the other, so it's only typed once.
- **What's new** stays empty for the first version, because Apple won't take it. Every one after that needs it.

**App privacy**: "No, we do not collect data from this app." No tracking. What look up sends, in the copies that have it, stays on your own Wi-Fi, between the phone and the television. The one required-reason API is `UserDefaults` (`CA92.1`), for what you've chosen in the app and when you were last in.

**Notifications** are local, and they don't change that answer. The phone makes them itself, a week at a time, from the roster and the timetable it already has. It only asks once somebody's touched a bell. There's no server behind them, nothing about them leaves the phone, and they need no entitlement. The race at the track is run from a public random number (drand), and asking for one says nothing about who's asking.

## Age rating: 13+

This is why each answer in `Release/Listing/answers.json` is what it is. Answer from the walls as they are on the day, and from the films and the paper, which come from the site as well. As of December 28, 2026:

| Question | Answer |
| --- | --- |
| Parental controls, age assurance | No |
| Unrestricted web access, user content, social media, messaging, shared location, advertising | No |
| Profanity or crude humor | None |
| Horror or fear | Infrequent (skeletons, "Pigment Descent", "Dystopic #2") |
| Alcohol, tobacco or drugs | Infrequent ("Wind Unknown", "Tez Dozen" #185, #212 and #358, "Still Life n.1"). This one makes it 13+. |
| Dating and relationships | No |
| Medical information, health and wellness | None, No |
| Mature or suggestive themes | Infrequent ("Love Burns", "The Anatomy of Control") |
| Sexual content or nudity | None. "The Anatomy of Control" is a body like a shadow, with nothing to see on it. Apple calls that implied nudity, and it goes under mature themes above. "Quam COL2" is somebody walking, made of flat shapes. Look again if the list of pictures changes. |
| Graphic sexual content | None |
| Cartoon, realistic and graphic violence | None |
| Guns or other weapons | Infrequent (a sword in "Arpijeez Pirate #015", the dive-bomber postcard) |
| Contests | Infrequent (the quiz has a podium, the horses have places and air hockey has a winner, and Apple counts those even with nothing to win). This doesn't change the 13+. |
| Gambling, simulated gambling, loot boxes | No, None, No (Sunset Downs is a horse race with no bets, odds or prizes) |

Screenshots have to suit a four-year-old whatever the rating is, so nothing with smoking in it, and nothing whose artist hasn't said yes.

## Notes for Apple's reviewer

They're in `Release/Listing/ReviewNotes.txt`. If the app changes, change them with it.
