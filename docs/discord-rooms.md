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
A button takes a `url`, or a `do`: dice, fortune, desk, clock-in, what-is-on.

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
