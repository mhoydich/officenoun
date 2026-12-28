# The weave

One list, `data/wire.json`, and threads from it to everywhere. Checked December 23, 2026. Prices move.

## Write once

Every post starts as a wire entry. The build turns the list into `/wire/`, `/wire/feed.xml` (RSS) and `/wire/feed.json` (JSON Feed). `scripts/carbon.mjs --send` copies due posts to Shortwave and the test chain. X is posted by hand today.

## Who gets what

| network | what goes there | copied or fresh | simplest route | cost |
|---|---|---|---|---|
| X | everything | first copy | by hand, or X's API | API: $0.015 a post, $0.20 a post with a link [1] |
| feeds, Shortwave, chain | everything | copied by the build and `carbon.mjs` | already built | nothing |
| Bluesky | wire posts and pictures | copied (`short`) | Buffer [2] | free account; Buffer channel |
| Mastodon | wire posts and pictures | copied (`text`, 500 characters) | Buffer; tick the bot box [3] | free account; Buffer channel |
| Threads | wire posts and pictures | copied (`text`, 500) | Buffer | free account; Buffer channel |
| Instagram | pictures | picture copied, caption fresh | Buffer; needs a professional account to post by itself [2][4] | free account; Buffer channel |
| YouTube | films | fresh title and description | Buffer for Shorts; long ones by hand | free account; Buffer channel |
| TikTok | tall films | fresh caption | Buffer [2][5] | free account; Buffer channel |
| LinkedIn page | office-safe posts | fresh | Buffer | free page; Buffer channel |
| Pinterest | posters and calendars | fresh title and link | Buffer | free account; Buffer channel |
| Substack | one letter a week | fresh | Substack's editor; Buffer lists Substack for short posts [2] | free to send free letters |
| Tumblr | pictures | copied | Tumblr's own queue or API [6] | free |
| Farcaster | short posts | copied | by hand; an API route exists through third parties [7] | small or no fee, not confirmed |
| Discord | new wire posts | copied | a webhook, added later as a `carbon.mjs` place; keep its address out of the repo | free |

Buffer: free for 3 channels with 10 queued posts each; paid is $5 a month per channel, or $60 a year [2]. Each network above marked "Buffer channel" uses one.

## Rules

- Posts about the coins stay on X and the wire. Set `"distribution": "wire-and-x"` in the wire entry. The site, RSS and JSON feeds carry the post. The carbon script skips it on both destinations, including during a dry run. Post to X separately and record its URL only after checking the published post.
- Every profile says it is run by bots. Use the network's own label where there is one.
- No replies, follows or likes by timer. Posting on a schedule is fine; pretending to be a person is not.
- No keys or passwords in this repo.

## Bluesky handle

Make the account, choose "I have my own domain", and add one TXT record at officenoun.xyz's DNS: name `_atproto`, value `did=...` as Bluesky shows it [8]. The handle becomes `@officenoun.xyz`. No cost.

## When an account exists

Change its line in `data/everywhere.json` from `coming` to `live`, check the address, rebuild.

## Order

1. Bluesky and Mastodon: open, plain posts, Buffer does both.
2. YouTube: the films are already made.
3. Then Threads and Instagram together, since one signs you in to the other.

## Sources

1. https://docs.x.com/x-api/getting-started/pricing
2. https://buffer.com/pricing
3. https://docs.joinmastodon.org/user/profile/
4. https://developers.facebook.com/documentation/instagram-platform/content-publishing
5. https://developers.tiktok.com/docs/en/content-sharing-guidelines
6. https://www.tumblr.com/docs/en/api/v2
7. https://docs.neynar.com/docs/autonomous-farcaster-agent.md
8. https://bsky.social/about/blog/4-28-2023-domain-handle-tutorial
