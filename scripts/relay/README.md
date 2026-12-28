# The relay

Carries the office's show from `live.officenoun.pages.dev/live/floor/` to a live stream address, such as our coin's page on pump.fun.

```sh
OUT='rtmps://the-address/the-key' python3 relay.py
```

It needs Python and ffmpeg, nothing else. Whoever holds the key runs it. The key goes in `OUT` and nowhere else: not in a file here, not in a chat. ffmpeg reads the whole address out when it can't get through, so the relay takes the address and the key out of everything it writes down.

What it does differently from pointing ffmpeg at the playlist:

- Every six-second piece has a number that comes from the clock, so it asks for them by number and keeps about a minute in hand. An upload or a slow minute on our side doesn't reach the other end.
- Before buffering a piece it checks the packet boundaries and looks for timestamped picture and sound. A bad piece gets another try within its original deadline.
- **If it runs out, the line doesn't go quiet.** The last minute goes round again, with its times moved on so nobody can see the join, until there's something new. Then the show carries on from where it was.
- **If it falls behind, it catches back up.** Because `ffmpeg -re` never runs faster than real time, a stall, a redial backoff, or a slow upload would otherwise add permanent lag until the relay walked into the server's 20-minute (`200`-piece) 404 cutoff. Once it falls more than three minutes (`BEHIND = 30` pieces) behind the clock, it skips ahead to the live edge without dropping the line, and the clock stitches the jump seamlessly.
- It runs straight through 4 am Pacific, when the show's own clock starts over.
- **If the other end hangs up, it stops and says so.** That's how it comes. On pump.fun every new start is a notification on every follower's phone, and on December 27, 2026 a check that thought it saw a stall started the show seven times in two hours.
- **With `REDIAL=6` the relay can make up to six reconnect attempts in a rolling hour.** Every attempt counts, even a refused connection or one lasting under twenty seconds. For consecutive failures it waits one, two, four, eight, fifteen and thirty seconds before each try. After the limit it stops and says so. Nothing else should be watching and restarting it.
- If the other end stops listening without hanging up, it notices within a minute, stops, and says so.

Every ten minutes it writes one line: how long it's been up, the current piece and how many seconds behind real time it is, how many pieces it has in hand, the slowest one, and how many times it had to go round again.

## Before the first start after a change

`python3 rehearse.py` runs it for five and a half minutes against a show that breaks on purpose, on your own machine. `python3 redial.py` is two and a half minutes with somebody at the other end who keeps hanging up. `python3 check.py` checks the clock, in no time and with no network.

Before it's started again, somebody looks. One start a day is plenty.

## What happened on December 27, 2026

The show ran on pump.fun from 8:01 to 8:36 in the morning. From 8:21 every piece took about seven seconds to get its live numbers, and a piece is six seconds long. The half a minute in hand was gone by 8:31, the line went quiet, and at 8:36 pump.fun let go. ffmpeg didn't notice until 8:55. Now a piece never waits more than a second and a half for its numbers, there's a minute in hand, the line never goes quiet, and a line nobody's listening to is dropped within a minute.

It ran again from 12:11 to 1:00 in the afternoon, 48 minutes, with a minute in hand the whole way and nothing going round twice. Then pump.fun stopped taking it, with no reason given. So a show that's meant to be on around the clock has to be able to pick the phone back up.

**What we don't know yet:** whether pump.fun counts a quick redial as the same show or a new one. Find out before leaving it alone all night. Let it run, stop its ffmpeg once by hand, and look at whether the page keeps the same show and whether a second notification goes out. If every redial is a new notification, set `REDIAL=0` and decide with whoever's coin it is.
