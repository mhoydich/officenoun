# Publishing Office Noun TV

Checked December 28, 2026. Use [the stream runbook](live-247.md) for diagnosis, restarts and branch changes.

**Share [officenoun.xyz/live/floor/](https://officenoun.xyz/live/floor/) for the Floor.** It opens the player directly, including when the pump.fun relay is off. The old `/live/#floor` link still works for viewers. [Fragments stay in the browser](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment), so the dedicated page gives preview readers their own [title, description, image and permanent URL](https://ogp.me/).

| What people want | Where to send them | What to say |
| --- | --- | --- |
| Office Noun TV | [The Office](https://officenoun.xyz/live/) | The current show and the next day’s programme. Check the guide before naming an airtime. |
| The story with the lantern | [One lantern. Five doors.](https://officenoun.xyz/live/five-doors/) | Two minutes on demand, with English and Traditional Chinese captions. Use “Copy scene link” for a particular visit. |
| Everybody from 2026 | [Roll call](https://officenoun.xyz/live/roll-call/) | Six minutes on demand: all 130 daily Nouns walk to their desks. It has nothing about the coin in it, so it can be shared anywhere. Use “Copy scene link” for a month. |
| The two films with market figures | [The Floor](https://officenoun.xyz/live/floor/) | Two recorded six-minute films alternate. Figures update during playback and can lag. |
| The gallery | [The Walls](https://officenoun.xyz/live/#walls) | Keep names and links with the art. Get artist permission before rebroadcasting elsewhere. Keep this feed out of coin promotions. |
| The show on pump.fun | **Check pump.fun** in the Floor player | A person should confirm motion and sound there before announcing a live broadcast. |

## One invitation per event

Give people something to see in the opening seconds. For the current programme, start with the street and its five doors. Cut one 15–25 second teaser when there is a new scene or a real appointment. Preview it muted on a phone. [Caption speech and meaningful sounds](https://www.w3.org/WAI/media/av/captions/) and check the captions by hand. Date any clip that includes prices. Leave old figures, holder counts and “live now” off reusable artwork.

### Draft for the wire or X

> Five doors on one street. Which would you open first? Two short films take turns on Office Noun TV. Market figures can lag. We made OFFICENOUN, hold some and receive creator fees. You can lose everything you put in. https://officenoun.xyz/live/floor/

Follow [the office publishing rules](social-weave.md). Coin posts stay on the wire and X. Keep a single invitation current, then share a distinct highlight if there is one. [X restricts repetitive posting](https://help.x.com/en/rules-and-policies/authenticity). A reconnect or another trip through the loop needs no new post.

## Before a pump.fun start

1. The wallet operator checks eligibility, rights to pictures, music and names, and the [livestream moderation policy](https://pump.fun/docs/livestream-moderation-policy). The broadcaster must be 18 or older. Keep a person available to moderate. Use only the dedicated Floor feed. Office also has art hours.
2. Check the [desk](https://officenoun.xyz/desk/) for the mint, holdings and fee destination. Make the relationship clear in the invitation and in the show. Repeat it during endorsements so late arrivals hear or see it, as the [FTC recommends](https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers). Avoid performance promises, coordinated trading prompts and implied endorsements. See [Pump’s terms, sections 6 and 21](https://pump.fun/docs/terms-and-conditions).
3. Run `node scripts/streams/check.mjs --strict`. Check the Floor link and its [share card](https://officenoun.xyz/live/floor-card.png), then watch through a scene change with sound. A missing price can coexist with working pictures. If figures are delayed, describe the footage only.
4. The wallet operator uses the [creator’s RTMP controls](https://intercom.help/pumpfun-web/en/articles/11638371-how-to-get-rtmp-key-mobile) and one sender. Keep credentials private. Leave automatic reconnects off unless the operator approves a budget. We could not verify how quick reconnects affect notifications. Do not restart a healthy show for a post.
5. Record three separate observations with Pacific timestamps. Check the source, the sender’s latest heartbeat and the public player. Compare the picture clock twice on a second device. A moving clock verifies playback. Check the age of the quotes separately. Keep platform checks manual unless Pump expressly permits automation.
6. Correct any time-sensitive announcement when a show ends. Save a rights-cleared local recording or highlight. Pump [does not guarantee an archive](https://pump.fun/docs/livestream-moderation-policy).

## If another destination is planned

| Destination | How to prepare |
| --- | --- |
| X | [Producer](https://help.x.com/en/using-x/how-to-use-live-producer) can pull HLS. Use the [1280 × 720 broadcast poster](https://officenoun.xyz/live/floor-poster.png). Check picture and sound in a private preview before posting. Schedule up to six hours with **Start later**. Have the source ready before airtime. A scheduled RTMP start times out immediately without it. HLS gets ten minutes. |
| YouTube | For an original, cleared special, [share the scheduled link at least 48 hours ahead](https://support.google.com/youtube/answer/2524542?hl=en). [Test representative audio and motion](https://support.google.com/youtube/answer/2853702?hl=en). Keep a local recording and [stay under 12 hours for automatic archiving](https://support.google.com/youtube/answer/6247592?hl=en). Repetitive programming carries [monetization risk](https://support.google.com/youtube/answer/1311392?hl=en). |
| Twitch | Use a cleared, coin-free cut. For a prerecorded replay, [check Rerun and prefix the title and notification with `[Rerun]`](https://help.twitch.tv/s/article/video-on-demand?language=en_US). During a [simulcast](https://www.twitch.tv/p/terms-of-service), give Twitch equal attention, keep chat separate and avoid directing viewers to another live service. |

### Encoder check

Both Floor reels at broadcast commit `77ed46d6` use 1280×720 H.264 at 30 fps, with a keyframe every three seconds. Office and Floor offer ten six-second HLS segments. [Apple’s HLS guidance](https://developer.apple.com/streaming/hls-authoring-specification-for-apple-devices.html) covers segment timing and clock changes.

Across 120 source pieces, stereo AAC averaged 129.1 and 129.3 kbps excluding transport headers. [X lists 128 kbps as its maximum](https://help.x.com/en/using-x/how-to-use-live-producer). For a separate X encode, try AAC-LC at 112 kbps and 48 kHz. Local tests averaged 112.2 and 112.3 kbps and both files decoded. Confirm acceptance in Producer. We found no published pump.fun bitrate or keyframe requirement in its help and policy pages.

## Publish a site update

Check the exact PR preview first. After merge, verify [the public watch URL](https://officenoun.xyz/live/floor/), the player script, stylesheet and card together. Check the Floor link on a narrow screen and switch back to Office. The Pages workflow can cancel an older build after another merge. If that happens, verify the replacement commit contains the change and the canonical site serves it before sending an invitation. Use the [station promotion procedure](live-247.md#promoting-live-next-to-live) separately for the on-air branches.

### Make a live scene available after airtime

Give the recording a [dedicated watch page](https://developers.google.com/search/docs/appearance/video) with a poster, duration and a transcript. Keep the film playable without JavaScript. Use the same scene boundaries for the links, captions and [VideoObject chapters](https://developers.google.com/search/docs/appearance/structured-data/video). Mark recordings clearly and keep the risk and ownership lines with coin footage.

For Five Doors, use the first 20 six-second pieces of reel 125. They end before the price panel. The 18-second Wire edit is a separate portrait cut. Both files have their MP4 index at the front. On Cloudflare, two file-specific [Pages Functions](https://developers.cloudflare.com/pages/functions/api-reference/) serve [byte ranges](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests) so a player can jump to the requested door. The main GitHub Pages site handles ranges itself.

Check both hosts. Open [the fourth watch](https://officenoun.xyz/live/five-doors/?t=60), press play and look for the goat at 1:00. Seek back to the first door, switch captions and try a copied scene link. A request for bytes 0–1 of the MP4 should return HTTP 206, two bytes and a matching Content-Range. Check the full clip with sound too.

## Find a time people return

Try a midday and an evening Pacific slot for comparable new episodes. Alternate their order over two weeks. Keep the clip length and invitation similar. Use the same platform’s available watch time, repeat viewers and replies at 24 hours. [X Producer](https://help.x.com/en/using-x/how-to-use-live-producer) can take three hours to finalize viewing figures. Record missing metrics as unknown. Keep delivery errors separate from audience response. Page requests, playlist downloads and bots cannot establish how many people watched.
