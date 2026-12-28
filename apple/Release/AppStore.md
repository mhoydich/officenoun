# Office Noun · App Store Connect Release Pack

**Version:** `1.0.0` (Build `3`)  
**Bundle Identifier:** `xyz.officenoun.tv` (register under your Apple Developer Team before uploading)  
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
- **Price:** Free
- **Support URL:** `https://officenoun.xyz/about/`
- **Marketing URL:** `https://officenoun.xyz/`
- **Privacy Policy URL:** `https://officenoun.xyz/privacy/`

### Promotional Text (170 chars max)
> Watch The Office and The Walls live, browse the local-time guide with artist filters, meet a new El Segundo Noun every morning, and explore 36 picture lessons offline.

### Keywords (100 chars max)
> live tv,art gallery,pixel art,nouns,short films,el segundo,picture lessons,tv guide,apple tv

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

## Publishing Steps

### Option A: Automated Upload via GitHub Actions (`Publish Apple Release`)
1. In Apple Developer Portal, register bundle ID `xyz.officenoun.tv` (or choose your own in `apple/project.yml`).
2. In App Store Connect, create the **Office Noun** app record with platforms iOS, tvOS, and macOS.
3. In App Store Connect → **Users and Access → Integrations → App Store Connect API**, create a key with **App Manager** access and download the `.p8` file.
4. Add four repository secrets to `mhoydich/officenoun`:
   - `APPLE_TEAM_ID` — 10-character Apple Developer Team ID
   - `ASC_KEY_ID` — App Store Connect API Key ID
   - `ASC_ISSUER_ID` — App Store Connect Issuer UUID
   - `ASC_KEY_P8` — Contents of the `AuthKey_<KEY_ID>.p8` file
5. In GitHub Actions, run **Publish Apple Release** (`office-noun-apple-release.yml`) with `destination: testflight` and select `all` (or `ios`, `tvos`, `macos`).

### Option B: Local Xcode Archive & Upload
```sh
cd apple
xcodegen generate --spec project.yml
open OfficeNoun.xcodeproj
```
1. Select your **Team** under **Signing & Capabilities** on `OfficeNoun`, `OfficeNounTV`, and `OfficeNounMac`.
2. Choose **Product → Archive** for each scheme (`Any iOS Device (arm64)`, `Any tvOS Device (arm64)`, `Any Mac (Apple Silicon, Intel)`).
3. In **Organizer**, click **Distribute App → App Store Connect → Upload**.
