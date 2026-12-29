# Office Noun · App Store Connect Release Pack

**Version:** `1.0.0` (each upload gets its own build number)  
**Bundle Identifier:** `xyz.officenoun.tv` (permanent once the first build is uploaded)  
**Platforms:** iPhone, iPad, Apple TV, Mac  
**Minimum OS:** iOS 17.0, iPadOS 17.0, tvOS 17.0, macOS 14.0  
**Export Compliance:** `ITSAppUsesNonExemptEncryption = NO` (standard HTTPS only)

---

## Listing Copy

- **App Name (30 chars max):** `Office Noun`
- **Subtitle (30 chars max):** `Live TV, Daily Nouns & School`
- **Primary Category:** `Entertainment`
- **Secondary Category:** `Education`
- **Age Rating:** `4+` (No objectionable content, no user-generated feeds, no accounts, no ads, no in-app purchases)
- **Newer age questions:** Social media: No. Shared Location: No. Dating and Relationships: No. (Check these against the finished app before submitting.)
- **Price:** Free
- **Support URL:** `https://officenoun.xyz/about/`
- **Marketing URL:** `https://officenoun.xyz/`
- **Privacy Policy URL:** `https://officenoun.xyz/privacy/`

### Promotional Text (170 chars max)
> Watch The Office and The Walls live, browse the local-time guide with artist filters, meet a new El Segundo Noun every morning, and explore 36 picture lessons offline.

### Keywords (100 chars max)
> live tv,art gallery,pixel art,nouns,short films,el segundo,picture lessons

### Description
> Office Noun brings the El Segundo broadcast desk, gallery wall, daily roster, and picture school to iPhone, iPad, Apple TV, and Mac.
>
> **TWO LIVE CHANNELS**
> - **01 The Office:** Short films and bumpers from El Segundo around the clock.
> - **02 The Walls:** Art from the collection, one piece at a time, with playhead-accurate artist credits and an optional Auto-ID mode.
> - Flip channels directly inside the player, set a sleep timer (15, 30, or 60 minutes, or end of programme), stream with AirPlay, watch in Picture in Picture on iPhone and iPad, or pin the player on top on Mac.
>
> **LOCAL-TIME PROGRAMME GUIDE**
> - Grouped into On Now, Coming Up, Later Today, and Tomorrow in your local time zone (with optional El Segundo Pacific time in details).
> - Filter The Walls by featured artist chips, search upcoming slots, and set local 1-minute reminders before a programme starts.
> - A dated local cache keeps listings available during brief outages.
>
> **DAILY NOUNS ROSTER (WORKS OFFLINE)**
> - A new colleague joins every midnight Pacific time, matching officenoun.xyz pixel for pixel.
> - Browse back to Day 1, filter by department, trait, originals (Days 1–10), or saved favorites, and export crisp PNG portraits or framed collector cards.
>
> **UNIVERSITY OF EL SEGUNDO SCHOOL (WORKS OFFLINE)**
> - Explore all 36 bundled illustrated picture lessons synced to the shared 32-second projector clock (Look, Story, Try it) or hold any card at your own pace.
> - Track completed lessons, search by era or topic, and tap any card to inspect it full screen.
>
> **PRIVATE BY DESIGN**
> - No sign-in, no accounts, no analytics SDKs, no ads, and no wallet integration. Saved Nouns, completed lessons, reminders, and the schedule cache stay on your device.

---

## App Privacy (App Store Connect Nutrition Labels)

- **Data Not Collected:** Yes — check **"No, we do not collect data from this app."**
- **Tracking:** No (`NSPrivacyTracking = false`, declared in `PrivacyInfo.xcprivacy`).
- **Required Reason APIs:** `UserDefaults` (`CA92.1` — app-only local preferences and saved lists, declared in `PrivacyInfo.xcprivacy`).

---

## App Review Notes

> No sign-in or demo account is required.
>
> 1. Launch on **Live TV** and tap **The Office** or **The Walls** to watch the public HLS broadcasts (`live.officenoun.pages.dev` and `walls-tv.officenoun.pages.dev`).
> 2. While watching **The Walls**, tap **Artist** (or swipe down on Apple TV to open the **Artist** tab) to look up the artist for the current broadcast frame.
> 3. Open **Guide** to browse local-time listings, filter The Walls by artist chips, or expand an upcoming programme to test local **Remind me** notifications.
> 4. Open **Nouns** and **School** to verify full offline functionality, including portrait/collector-card PNG sharing and lesson completion tracking.
>
> The app contains no account creation, no subscriptions, no ads, and no cryptocurrency or wallet functionality. Original Nouns artwork is CC0; works shown on The Walls remain credited to their respective artists via public stream metadata.

---

## Getting a build to TestFlight

GitHub builds, signs and uploads. The Mac you work from doesn't need Xcode.

### Set up once

1. **Agreement.** In App Store Connect → **Business**, the account holder accepts the latest agreement.
2. **Key.** In App Store Connect → **Users and Access → Integrations**, the account holder presses **Request Access** if it's there. Then, under **Team Keys**, make a key with **Admin** access and download its `.p8` file. Apple allows one download, and a key's role can't be changed later.
3. **App ID.** Run `node Tools/connect.mjs prepare` with `ASC_KEY_ID`, `ASC_ISSUER_ID` and `ASC_KEY_PATH` set. It registers `xyz.officenoun.tv`.
4. **App record.** Apple only lets a person make this. App Store Connect → **Apps → + → New App**: iOS, `Office Noun`, English (U.S.), `xyz.officenoun.tv`, SKU `office-noun`. Add Apple TV and Mac to the same record later.
5. **Testers.** Run `prepare` again. It makes an internal group called The office, which gets every build without a review, and adds the account holder to it.
6. **Secrets.** Keep them in a GitHub environment that only the release branch can use. Don't add them as repository secrets too.

```sh
gh api -X PUT repos/mhoydich/officenoun/environments/testflight --input - <<< '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}'
gh api -X POST repos/mhoydich/officenoun/environments/testflight/deployment-branch-policies -f name='apple/testflight'
for name in APPLE_TEAM_ID ASC_KEY_ID ASC_ISSUER_ID ASC_KEY_P8; do gh secret set "$name" --env testflight -R mhoydich/officenoun; done
```

### Send a build

Say what's new in `Release/WhatToTest.txt`, push `apple/testflight`, then:

```sh
gh workflow run office-noun-apple-release.yml --ref apple/testflight -f platform=ios -f mode=upload-testflight
```

The run goes green when testers can install the build. Leave out `mode` for a practice run that stops before signing. The build number is the run number × 100, plus the attempt.

### When it doesn't work

| The run says | What it means |
| --- | --- |
| `isn't registered yet`, `no app record`, `no "The office" tester group` | A setup step above is missing. |
| `Cloud signing permission error` | The key isn't an Admin team key. |
| `Error Downloading App Information` | The app record is missing or the key can't see it. Apple also says this by mistake sometimes, so run it once more first. |
| `bundle version must be higher` | That build number has been used. Start a new run. |
| `Apple turned down …` | Apple's own reason is on the next line. |

If a build is in TestFlight but no invitation arrives, open a case with Apple Developer Support under TestFlight. Developers have reported this on accounts opened since October 2026.

### Before the App Store

- The account holder answers the EU trader question under **Business → Compliance**. A trader's address, phone and email are shown to customers in the EU.
- From April 2027, uploads need the iOS 27 SDK and submissions need iPhone Duo screenshots.
