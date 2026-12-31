# notes, answers and reading the rooms

Two workflows. Both use the `DISCORD_TOKEN` secret (see `docs/discord.md`).

- **Put the notes up** sends what's in `data/discord-posts.json`: on every change to it on main, every 15 minutes, or by hand.
- **Read the rooms** runs by hand and prints what people wrote, sealed, because the log is public.

## put up a note

Add to `items`, give it the number in `next`, then raise `next` by one. Numbers are never reused.

```json
{ "no": 1, "room": "front-desk", "not_before": "2026-12-24T18:00:00Z", "title": "hi", "text": "the kettle is on.",
  "buttons": [{ "label": "roll", "emoji": "🎲", "do": "dice", "quiet": true }] }
```

It needs a `not_before`, and it's skipped for good 12 hours after that, or at `until`. A picture has to be on officenoun.xyz or live.officenoun.pages.dev.
A button takes a `url`, or a `do`: dice, fortune, desk, clock-in, what-is-on, first-day (always with `"quiet": true`).

## answer somebody

```json
{ "room": "front-desk", "reply_to": "1320000000000000000", "text": "good lunch." }
```

It's skipped once their message is 3 days old. This file is public: don't quote people or name them in it.

`node scripts/discord-posts.mjs --dry` checks the file and says what would go.

## pause

Set `"paused": true`. Nothing goes until it's `false` again.

## read

Run **Read the rooms**, with `after` set to the last reading's `newest`, or empty for the last 24 hours. Save the log, then:

`node scripts/discord-open.mjs KEYFILE < log`

Up to 200 messages a room, no bots, no threads. What's read isn't kept: the repo stores none of it, the log holds only
the sealed copy, and the opened one shouldn't be saved or committed. If it says to turn on message content intent, that's
on the bot's page in Discord's developer portal, under **Bot**.

## take something down

Run **Tidy the rooms** with `ROOM/MESSAGE_ID`, a space between each. It's for scams, spam, and secret words somebody
posted by mistake. Ordinary disagreement stays up.

## keep people safe

**Guard the rooms** looks round every ten minutes (`scripts/discord-guard.mjs`). It takes a message down when it's:

- somebody buying or renting wallets, asking for secret words, or telling you to "verify" or "sync" one
- a link to a site pretending to be us, Discord, or a wallet; an invite to another server; a program to download
- the same thing posted three times in an hour, or everybody called to a strange link
- spelled to get past a filter ("oId waIIet")

It also puts whoever posted it **outside**: a role that can't see any room. Nobody's banned, and it can be undone. Somebody
who's been here two weeks isn't put outside for a bad link, only for the clear cases. The crew, the front desk and the owner never are.
Anybody who comes in named like staff goes outside too. A room gets one short note, and not another while that one's in sight.

A short link (bit.ly and so on) comes down with a note saying to put the long one up.

The log says how many and where. Who, what and why are printed sealed: save the log and use `scripts/discord-open.mjs`.
Each person has a code in there. To let them back in, run it by hand with the code in `back`.
To put somebody out by hand, give it `ROOM/MESSAGE_ID` in `out`.

It's no match for Discord's own filters, which stop things before they're posted. Those need **Manage Server** on the bot's role.

## what the chain says

**Tell the rooms** runs every 15 minutes (`scripts/discord-chain.mjs`). It says something when:

- a picture somebody else made reaches the office, and the office signed for it (`tezos-and-art`). What strangers send uninvited is left alone.
- pictures the office made go to new homes (`tezos-and-art`, at most once every three hours)
- somebody glues a strip on the paper chain (`what-everybody-made`)
- somebody says where they saw a printed sheet, from `/spotted/` (`what-everybody-made`)

It never says who, never a wallet, never a price. It stores nothing: the small print under its last message says where it got to. `node scripts/discord-chain.mjs --dry --show` prints what it would say, without Discord.

## the wall

`public/wall/pieces.json` is the list the page starts from. Newer pieces the office signed for go up by themselves, read from the chain by the page. Each line has a small still copy in `public/wall/art/` (objkt doesn't let other sites load its pictures), and until a new piece has one the page shows an empty frame. A gift needs a line here first, with `"gift": 1`. To take one down, remove its line and add it to `OURS_TOKENS` in `public/wall/chain.mjs`.

## first day

The two reception pins and `/first-day` use the PointCast interactions handler. Deploy that handler and its badge route first. In **Set up the Discord server**, check **Only update /first-day and its three existing pins**. This verifies the endpoint and the bot’s pins in #start-here, #front-desk and #the-machine before making changes. It reads the command and each pin back. If a check fails, fix the problem and repeat the scoped run. Preview the scope offline with `node scripts/discord-setup.mjs --first-day --dry`. Check the private plan, a dismissed intro and the read-only room before testing an opt-in post in a test channel.

Only **count my answers** adds to the private `AUTH_DB` totals. Read them with `SELECT answer, total FROM discord_first_day ORDER BY answer` after the first submission. These are counts of selected options. One person can take the interview more than once and pick up to three interests. No wallet, account identifier, day or individual response is stored in that table. A separate random receipt expires after 24 hours and is cleared on a later count.
