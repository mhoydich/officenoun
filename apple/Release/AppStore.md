# Office Noun, from here to the App Store

**Version** `1.2.0`, and every upload gets its own build number.
**Bundle identifiers** `xyz.officenoun.tv` for the app and `xyz.officenoun.tv.widget` for its widget. Both are permanent after the first upload.
**First** iPhone and iPad, iOS 17 or later. Build 2101 and everything before it is iPhone only. Once a version for iPad is out, Apple won't let it be taken away again, so somebody has to have held it on a real one first. Apple TV and Mac join the same record.
**Together** The fourth game, look up, happens on the television. Until the Apple TV or Mac app is in the store as well it's a door that opens onto nothing, so the store's copy hasn't got it. It's left out when that copy's built, not switched off in it, because Apple's rule 2.5.19 is about things in an app that nobody can get to. `Game` in `Phone/Hours.swift` says where the switch is, and `build-apple.sh` and `publish-apple.sh` both look for what's left of it in the finished app. When one of them goes out, put it back, with a few words about it in `Release/Listing/` (they were there until December 29, 2026) and a short film of the two together for Apple's reviewer.
**Encryption** `ITSAppUsesNonExemptEncryption = NO`. It only uses ordinary HTTPS.

## Two museums

There's one app and two copies of it, and `-f coin=true` is the only thing that says which you get.

| | Ours | Everybody else's |
| --- | --- | --- |
| How it's built | with `-f coin=true` | without it |
| Who gets it | the group called The office | outside testers, and the App Store |
| On the walls | nine rooms by people who are alive, read from our site | four rooms of old pictures that belong to everybody, inside the app (`Resources/Walls`) |
| Television | The Walls and channel one | none. The second set on the desk is the night guard's, and it shows where the owl is |
| An iPhone on its side | the television | the room lies down too (`Phone/Lying.swift`) |
| An iPad any way up | the same room, laid out for whatever shape the window is. The television's behind its button | the same room |
| The coin in the shop | ours | the owl's on it |
| After hours | four games | three. Look up needs a television |
| The books on page 14 | open on the web | go back to their own stories |

When one of the artists says yes to more than our own testers, their pictures can go up in the other copy too. Ask first, and write down what they said.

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

Add `-f coin=true` for our own copy. It has the artists' pictures in it, our coin in the gift shop, and channel one on the television, which has that coin's numbers on it for most of the day. Apple is told it's for internal testing only and won't let it go to outside testers or the store, and the notes testers read say so at the top. Leave it out for anything that might go further. Then the script stops if it finds our coin's address in there, and on the iPhone it gets the note in `Release/Outside/` instead of ours, because Apple shows everybody who has a build the same one.

If you're sending both, start everybody else's first and ours last. The office gets every build and TestFlight puts the newest one on the phone, so the other way round our own copy is swapped for theirs.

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
| `Nothing's been sent. The app asks Apple for a permission called Declared Age Range …` | Somebody has to switch it on, once. It's under **The age question** below. If it's on already, the reason is a few lines further up. |

Run `node Tools/connect.mjs status` after an upload. If a build is in TestFlight and a tester is stuck at Invited, send the invitation once more, then open a case under TestFlight. Developers have reported this on accounts opened since October 2026.

### When the app needs a permission from Apple

Apple calls them entitlements, and the iPhone app has one: `com.apple.developer.declared-age-range`, for the age question. They go in a file named after the part they're for: `Configuration/OfficeNoun.entitlements` for the app, `Configuration/OfficeNounWidget.entitlements` for the widget, which hasn't got any yet. `CODE_SIGN_ENTITLEMENTS` points at the app's in `project.yml`, so a build from Xcode has it, and the widget's would need the same. Write real values in it, not `$(…)`, because nothing fills those in.

The archive isn't signed, and Apple's signing copies permissions from the signature it finds, so they'd be lost without a word. `Tools/allowed.sh` puts them in first. With one in there, an upload signs a copy to keep on that machine, looks at what came out, and stops if anything's missing. The simulators don't check any of this, so try it on a phone.

Apple has to know about it as well, before the upload. A key can switch most of them on, but only a person who's signed in can switch on Declared Age Range or make an app group (`group.xyz.officenoun.tv`), under **Certificates, Identifiers & Profiles**.

## Before outside testers

They're a group called Visitors, and they come in by a link. What they're told is in `Release/Outside/`. These use the same key as `connect.mjs`, and this is the order they go in:

```sh
node Tools/outside.mjs look                  # what's ready, what's missing, and which builds can go
node Tools/outside.mjs put                   # make the test information match the files
node Tools/outside.mjs send <build>          # says what would happen, and sends nothing
node Tools/outside.mjs link                  # whether the link's open, and what it is
```

Run `look` again after each one, and do what it says next. Who Apple's reviewers can ring is under **The listing** below. Sending a build for real takes a person's yes each time, and so does opening the link, with `link on 100` for 100 people. Both say how. Open it once `look` says the build has a yes from Apple, and then `link` has the address to give people. `link off` shuts it.

`look` knows whether our three pages answer, and nothing more about them. The rest is up to a person:

- **The walls.** Every picture in the copy they get is in the public domain or CC0. `Release/Walls.csv` has the museum's own record for each of the 64, what it says about the rights, and the day somebody looked. If you swap one, look again and write it down there. The artists' pictures stay in our own copy until they've said yes. If somebody would rather not be in it, their picture comes out the same day.
- **Our three pages.** `https://officenoun.xyz/support/` needs a way to reach us, and the privacy page has to say everything under **App privacy**, the age range and the notifications included. `https://officenoun.xyz/app/` is where the magazine's back cover sends people, and it's the web address on the store's page too, so there's no coin on it.
- **Presents.** Don't give testers coins, free cards or anything else for testing.

## Before the App Store

The walls and our three pages come first, as above. Then:

- **Countries.** Start with the United States. Nothing in the store's copy opens a site that sells anything, so it can go further whenever somebody decides to. If the artists' rooms ever go up in it, look again: "more of theirs" and "send it" (`Phone/Card.swift`) lead to places that sell art, and Apple only allows that in the United States. Leave China unticked.
- **Age checks.** California and Texas want the app to ask the phone for an age range. It does, and before the first build with it goes up a person has to tick a box at Apple. See **The age question** below.
- **The magazine.** It's about work and money, and it says so on the cover. Page 3 says some of what you can collect costs money, page 11 is about getting your money back out of a $100 pack of cards, and page 14 is about our five longer guides, which are for grown-ups and cover money, crypto and odds. In our own copy they open on the web. Each of those pages says we made a coin, so in the store's copy each book goes back to that story in here (`Phone/LeavesBackPile.swift`), and the magazine is whole without them. Nothing in it tells anybody to buy anything.
- **Seller.** With a personal account the store shows the account holder's legal name. Changing to a company later is slow, and once people sign in with Apple it means moving every account.
- **EU.** The account holder answers the trader question under **Business → Compliance**. A trader's address, phone and email are shown to customers there.
- **iPad.** Apple wants pictures from a 13-inch one as well (2064 × 2752), of the store's copy and not ours. `Tools/listing.mjs` only knows the iPhone's, so it has to be taught before it can put them up. `UISupportedInterfaceOrientations~ipad` in `project.yml` has all four ways up, because an iPad gets turned round and its windows come in any shape.
- **Dates.** New age-rating questions are due by January 12, 2027. From April 2027, uploads need the iOS 27 SDK and submissions need iPhone Duo screenshots. Opened out, a Duo is wider than it's tall. The app takes that for a bigger room. It hasn't been in anybody's hands yet.
- **What it says about money.** The app sells nothing, prices nothing and has no wallet, and the review notes say so. In the store's copy there's no cryptocurrency on the walls and no channel one. In ours there is: ONE ETH and ONE BTC hang in rooms one and two, the tree in room seven lists tez and NFTs, MC SANTA in room eight has a MINT button, and channel one has our own coin's price and address on the screen most of the time. If any of that ever goes in the store's copy, the notes have to say so in the same submission. A story in the office paper with money anywhere in it is left out of every version.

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

**The day it comes out**, `https://officenoun.xyz/app/` still says "it’s on its way. you can’t get it yet." Change it the same hour: "it’s in the app store, and it’s free." It's said twice in `public/app/index.html`, once for people and once for search engines, and `test/app-pages.test.mjs` holds the page to it.

- **Copyright**: the year and the account holder's name. Apple adds the ©.
- **Content rights**: yes, it shows other people's work and we have the right to. All 64 pictures are in the public domain or CC0, and `Release/Walls.csv` says where each museum says so.
- **Apple's contact for the review**: a name, an email address and a phone number with its country code. Type them into App Store Connect and nowhere in here. This repository is public. The copyright line is the same. The top of `Tools/listing.mjs` says how to give them to one run instead. TestFlight has its own place for the contact, and `outside.mjs put` copies it from either one to the other, so it's only typed once.
- **What's new** stays empty for the first version, because Apple won't take it. Every one after that needs it.

**App privacy**: "No, we do not collect data from this app." No tracking. What look up sends, in the copies that have it, stays on your own Wi-Fi, between the phone and the television. The one required-reason API is `UserDefaults` (`CA92.1`), for what you've chosen in the app, when you were last in, and whether you've been asked about your age.

**The age range** doesn't change that answer either. To Apple, collecting is sending something off the phone and keeping it, and this never leaves the phone and isn't kept on it. The privacy page still has to mention it.

**Notifications** are local, and they don't change that answer. The phone makes them itself, a week at a time, from the roster and the timetable it already has. It only asks once somebody's touched a bell. There's no server behind them, nothing about them leaves the phone, and they need no entitlement. The race at the track is run from a public random number (drand), and asking for one says nothing about who's asking.

## The age question

From January 1, 2027, California wants every app from a store to ask the phone for an age range when it's first opened (AB 1043, as changed by AB 1856). There's no way out for being small, free or collecting nothing. Texas has a law like it (SB 2420). This is what the iPhone app does, and it's all in `Phone/Ages.swift`:

- The museum opens the way it always did. Beside that, the app asks the phone whether there's a law like that where this person is. Nearly everywhere the phone says no and nobody sees anything. It asks again every time the app's opened, because an update can change the phone's mind. From iOS 26.4 there are two ways of asking, and one yes is enough.
- If it's yes, Apple's own question goes up, once, with California's ages: 13, 16 and 18. It waits until you're standing in the room, so it's never over a game, the card you had stamped, or something a bell brought you to. Mostly the phone should answer by itself. If Apple does put a page up, the owl waits until it's gone.
- The answer is thrown away. It's the same museum for everybody. All that's written down is that they've been asked. That note's an empty file that isn't copied in a backup, because the law's about each phone. If the phone couldn't answer, it's tried again another day. After three of those it's left alone until the phone or the app is a newer one.
- Nothing waits for any of this. Before iOS 26.2 a phone can't be asked, and isn't. The simulators aren't asked either: they've no age to give, and some of them say yes to everything.

Nobody's asked "just in case". California's law says not to ask where no law wants it, and Apple's agreement only allows it for a law or for something that suits an age.

**The one thing for a person, before the first upload with this in it.** Sign in at [developer.apple.com](https://developer.apple.com/account/resources/identifiers/list), go to **Certificates, Identifiers & Profiles → Identifiers → `xyz.officenoun.tv`**, tick **Declared Age Range** and press **Save**. There's no form to fill in that we could find. The widget doesn't need it. Apple won't let a key do it by name. Without it the upload stops and says so. If it ever got through without, the phone might never answer the question at all, so `Tools/listing.mjs` looks at what Apple found in the build, and won't choose or send one that hasn't got it.

**To try on a real phone.** The tests use a stand-in, so nobody has seen the real thing yet. It needs a phone with iOS 26.4 or later and Developer Mode on. Two other developers found that TestFlight takes no notice of the age picked here, so use a build signed for development if there is one.

1. Settings → Developer → Sandbox Apple Account. Sign in, then Manage → Age Assurance, and pick one of the ages.
2. Take the app off, put it back and open it. The museum should open just as fast. If a page comes up, the owl should say nothing until it's gone, and then carry on.
3. Close the app and open it again, today and tomorrow. It shouldn't ask twice.
4. Do it again with another age, and once more saying no if it lets you. It should be the same museum every time.
5. With no sandbox account, and in aeroplane mode, there should be nothing to see.
6. Open it on something older than iOS 26 too. It has to open.

**For a lawyer:**

1. The phone decides who's asked, which is the way Apple describes it. But Apple says California's answers are for accounts made from the end of December 2026 on, and the law talks about every download. Is it enough to go by the phone when it says no to somebody with an older account?
2. If Apple's plain check says there's a law and its list doesn't mention an age range, we ask. Is that right, when the law says not to ask where nobody wants it?
3. Texas wants a store's app to check the age and, for somebody under 18, that a parent agreed. Apple gets the parent's yes before the download. We ask, drop the answer and open for everybody. Is that enough, for a museum that's 13+?
4. Once we've asked, the law takes it that we know. We collect nothing, so nothing follows from it today. What would have to change first if that ever did?
5. Which of our updates is a "significant change" in Texas? A new rating is. A parent may have to say yes again.

Look at all this again in the spring. Utah's law starts on May 6, 2027 and Louisiana's on July 1, and Apple's [own page](https://developer.apple.com/support/age-assurance/) says which phones can answer for which state.

## Age rating: 13+

This is why each answer in `Release/Listing/answers.json` is what it is. They're about the store's copy. Its walls only change with a new version, but the films and the paper come from the site, so look at those again on the day. As of December 30, 2026:

| Question | Answer |
| --- | --- |
| Parental controls | No |
| Age assurance | No. Apple means something that checks an age before it lets you at something. We ask only where a law says to, and nothing in here depends on the answer. Its examples do include the age range, so the review notes say why it's there. A yes wouldn't change the rating |
| Unrestricted web access, user content, social media, messaging, shared location, advertising | No |
| Profanity or crude humor | None |
| Horror or fear | None. There are two bats and a cobra, and none of them mean it. |
| Alcohol, tobacco or drugs | None |
| Dating and relationships | No |
| Medical information, health and wellness | None, No |
| Mature or suggestive themes | Infrequent (the magazine's for grown-ups. It's about work and money, and one story's about how much of a $100 pack of cards you'd ever get back) |
| Sexual content or nudity | None |
| Graphic sexual content | None |
| Cartoon, realistic and graphic violence | None |
| Guns or other weapons | Infrequent (the dive-bomber postcard) |
| Contests | Infrequent (the quiz has a podium, the horses have places and air hockey has a winner, and Apple counts those even with nothing to win) |
| Gambling, simulated gambling, loot boxes | No, None, No (Sunset Downs is a horse race with no bets, odds or prizes) |

Those answers come to 9+ by themselves, and we ask for 13+ on top (`ageRatingOverrideV2`). It's made for grown-ups, and so is the magazine. If the artists' rooms go up in the store later, some of their pictures make it 13+ anyway. A rating that goes up after people have the app can mean asking every parent again, so it's better to start there.

Screenshots have to suit a four-year-old whatever the rating is. Take them from the store's copy, never from ours: nothing whose artist hasn't said yes.

## Notes for Apple's reviewer

They're in `Release/Listing/ReviewNotes.txt`. If the app changes, change them with it.
