# Office Noun, from here to the App Store

**Version** `1.1.0`, and every upload gets its own build number.
**Bundle identifiers** `xyz.officenoun.tv` for the app and `xyz.officenoun.tv.widget` for its widget. Both are permanent after the first upload.
**First** iPhone only, iOS 17 or later. An app can add iPad later but can never take it away again, so it isn't in the first build. Apple TV and Mac join the same record.
**Together** The fourth game, look up, happens on the television. Don't put out an iPhone version that has it before the Apple TV or Mac app is out as well, or it's a door that opens onto nothing.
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

Add `-f coin=true` for a build with our own coin in the gift shop, and channel one on the television, which has that coin's numbers on it for most of the day. Apple is told it's for internal testing only and won't let it go to outside testers or the store, and the notes testers read say so at the top. Leave it out for anything that might go further: that build has the owl on the coin and only The Walls on the television, and the script stops if it finds our coin's address in it.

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

- `https://officenoun.xyz/support/` is live, with a way to reach us, and the privacy page says what the app does.
- Don't give testers coins, free cards or anything else for testing.

## Before the App Store

- **The artists.** The pictures are theirs. Ask before this goes further than our own testers. If somebody would rather not be in it, their picture comes out the same day.
- **Countries.** Start with the United States. Links to sites that sell art are only allowed there, so take out "more of theirs" (`Phone/Card.swift`) before adding others. Leave China unticked.
- **Age checks.** From January 1, 2027, California wants an app from a store to ask the phone for an age range when it's first opened, with or without a sign-in. Texas has a law like it. Apple's `AgeRangeService.isEligibleForAgeFeatures` says when to ask. It needs its own entitlement. This isn't built yet, and it wants a lawyer's eye first.
- **The magazine.** It's about work and money, and it says so on the cover. Page 3 says some of what you can collect costs money, page 11 is about getting your money back out of a $100 pack of cards, and page 14 opens our five longer guides on the web, which are for grown-ups and cover money, crypto and odds. Nothing in it tells anybody to buy anything, and it's fine for our own testers. Decide whether all of it stays for the store. If Apple minds, the links on page 14 go first, "where to get in" before the others, and the magazine is whole without them.
- **Seller.** With a personal account the store shows the account holder's legal name. Changing to a company later is slow, and once people sign in with Apple it means moving every account.
- **EU.** The account holder answers the trader question under **Business → Compliance**. A trader's address, phone and email are shown to customers there.
- **Dates.** New age-rating questions are due by January 12, 2027. From April 2027, uploads need the iOS 27 SDK and submissions need iPhone Duo screenshots. Opened out, a Duo is wider than it's tall. The app takes that for a bigger room, and the television stays behind its button. It hasn't been in anybody's hands yet.
- **What it says about money.** The review notes and the description say there's no cryptocurrency in the app, and in the store's version there isn't. Anything that changes that has to change them in the same submission. Channel one would: the coin's price and address are on the screen most of the time. So the store's version hasn't got it (`Lobby.everything`). A story in the office paper with money anywhere in it is left out of every version.

## The listing

- **Name** (30 letters at most): `Office Noun`
- **Subtitle** (30): `A small museum with an owl`
- **Category**: Entertainment, then Education
- **Price**: free
- **Support**: `https://officenoun.xyz/support/`
- **Marketing**: `https://officenoun.xyz/`
- **Privacy policy**: `https://officenoun.xyz/privacy/`
- **Copyright**: the year and the account holder's name. Apple adds the ©.
- **Content rights**: yes, it shows other people's work and we have the right to. That's only true once the artists have said so.
- **Apple's contact for the review**: a name, an email address and a phone number with its country code. Type them into App Store Connect and nowhere in here. This repository is public.

**Promotional text** (170)
> It's dark, and an owl finds the switch. Walk round a small museum with him, all day and all night. After hours there are four games for whoever's in the room.

**Keywords** (100)
> museum,art,gallery,owl,pixel art,nouns,night,party game,charades,air hockey,widget,el segundo

**Description**
> It's dark. An owl finds the switch, and you're standing in front of a picture.
>
> Office Noun is a small museum on your phone, and it's open all night. The pictures are by people who make things on computers. There are cats, frogs, skeletons and more office clerks than you'd expect. The owl does his rounds by the clock, one picture after another. Walk with him, or wander off.
>
> THE ROOMS
> Swipe to walk. Tap a picture to step closer, and pinch to step closer still. Every note of the music moves the light. The pictures hang whole, with their names and who made them. Tap the owl for his map.
>
> YOUR PASS
> You're somebody new every day, from midnight in El Segundo, California. Send your visitor's pass to a friend, or keep today's visitor on your Home Screen.
>
> THE FRONT DESK
> Pull down and you've taken a step back, to where the night guard sits. You can see what's on, who's clocked in today and what's in the office paper, and look in on four more rooms: everybody who's ever worked here, a class that never stops, some short films, and a horse race every five minutes. Touch a bell if you'd like to be told each morning who's clocked in.
>
> THE TELEVISION
> Turn the phone on its side and it's a channel, with the same pictures on it all day and all night.
>
> AFTER HOURS
> Tap the moon. There are four games for people in the same room, and three of them only need the one phone. Stand it on a shelf and try to creep up on the owl. Lay it flat between two of you and play air hockey in the dark, with one lamp for a puck. Or hold it to your forehead and guess who you are while everybody else acts.
>
> The fourth is on your television. With Office Noun on an Apple TV or a Mac, everybody's phone gets a part in it. Pick a horse and drum on the glass, and he runs up there.
>
> THE WAY OUT
> Take a magazine. It has sixteen pages about work and money in 2027, it turns like paper, and there's something to play with in every story. Next to it is a gift shop with one thing in it, and it isn't for sale. Flick it when you can't decide.
>
> No sign-in, no ads, nothing to buy, and nobody's tracking you.

**App privacy**: "No, we do not collect data from this app." No tracking. What look up sends stays on your own Wi-Fi, between the phone and the television. The one required-reason API is `UserDefaults` (`CA92.1`), for what you've chosen in the app and when you were last in.

**Notifications** are local, and they don't change that answer. The phone makes them itself, a week at a time, from the roster and the timetable it already has. It only asks once somebody's touched a bell. There's no server behind them, nothing about them leaves the phone, and they need no entitlement. The race at the track is run from a public random number (drand), and asking for one says nothing about who's asking. The privacy page has to say all of this before the build goes to outside testers.

## Age rating: 13+

Answer from the walls as they are on the day, and from the films and the paper, which come from the site as well. As of December 28, 2026:

| Question | Answer |
| --- | --- |
| Parental controls, age assurance | No |
| Unrestricted web access, user content, social media, messaging, shared location, advertising | No |
| Profanity or crude humor | None |
| Horror or fear | Infrequent (skeletons, "Pigment Descent", "Dystopic #2") |
| Alcohol, tobacco or drugs | Infrequent ("Wind Unknown", "Tez Dozen" #212 and #358, "Still Life n.1"). This one makes it 13+. |
| Dating and relationships | No |
| Medical information, health and wellness | None, No |
| Mature or suggestive themes | Infrequent ("Love Burns") |
| Sexual content or nudity | Look at "The Anatomy of Control" and "Quam COL2" before saying None |
| Graphic sexual content | None |
| Cartoon, realistic and graphic violence | None |
| Guns or other weapons | Infrequent (a sword in "Arpijeez Pirate #015", the dive-bomber postcard) |
| Gambling, simulated gambling, contests, loot boxes | No, None, None, No (Sunset Downs is a horse race with no bets, odds or prizes) |

Screenshots have to suit a four-year-old whatever the rating is, so nothing with smoking in it, and nothing whose artist hasn't said yes.

## Notes for Apple's reviewer

> There's no sign-in and no demo account.
>
> 1. The app opens in front of a picture. Swipe to walk, or wait and the owl walks you round. Tap a picture to step closer.
> 2. Tap the owl for his map: the rooms, the pictures, 36 free postcards, a free magazine, help and privacy. The magazine is ours, nobody paid to be in it, and nothing in it is for sale. One of its pages links to five longer guides on our own site. Those are for adults, and they talk about collecting, money and crypto. At the foot of the map is a gift shop with a drawing of a brass coin, for heads or tails. Nothing is sold there and nothing is bet on it.
> 3. Tap the visitor, bottom right, for today's pass. There's a new visitor at midnight in Los Angeles.
> 4. Turn the phone on its side, or tap the TV button, for the channel (https://walls-tv.officenoun.pages.dev/walls.m3u8). Go to the Home Screen and it carries on in a small window.
> 5. Tap the moon for four games. The first three are played by people in the same room on one phone, and nothing is sent anywhere. New here is held to the forehead: tip it down for a right answer and up for a miss, or tap the bottom and top halves of the screen.
> 6. The fourth, look up, needs Office Noun on an Apple TV or a Mac on the same Wi-Fi. Open its games there, then "look up" on the phone, and type the six digits from the television. That's when iOS asks about the local network. The phone tells the television a name you've chosen and what your fingers are doing, and it talks to nothing else. Nobody bets on the horses and there's nothing to win.
> 7. The widget shows today's visitor.
> 8. Pull down in the room, or tap "desk" at the top right, for the front desk. It shows what's on now, today's visitor, the office paper, and four rooms: colleagues, a lecture hall, short films, and a race between eight cartoon horses every five minutes. Nobody bets on them and there's nothing to win. Swipe up, or tap the small picture of the room, to go back.
> 9. After the first time you open it, the app starts with a time card, for three seconds at most. Tap to skip it.
> 10. The bells at the front desk are for notifications, and tapping one is the only thing that asks for permission. There aren't any the first time the app's opened. One sends a notification each morning with that day's visitor, and the others a minute before something starts. They're scheduled on the phone and there's no server.
>
> Background audio is used for Picture in Picture and AirPlay. Start the channel and go to the Home Screen to see it.
>
> The app works the same in every region. It's for a general audience and isn't aimed at children.
>
> There are no accounts, purchases, ads or wallets. Some labels on the wall name the network an artwork was made on, such as Tezos or Solana, and one picture has joke prices drawn into it. None of it can be bought in the app. The Nouns artwork is CC0, and the works on the walls belong to the artists named beside them.
