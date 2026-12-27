# The relay

Carries the office's show from `live.officenoun.pages.dev/live/floor/` to a live stream address, such as our coin's page on pump.fun.

```sh
OUT='rtmps://the-address/the-key' python3 relay.py
```

It needs Python and ffmpeg, nothing else. Whoever holds the key runs it. The key goes in `OUT` and nowhere else: not in a file here, not in a chat.

What it does differently from pointing ffmpeg at the playlist:

- Every six-second piece has a number that comes from the clock, so it asks for them by number and keeps about half a minute in hand. An upload or a slow minute on our side doesn't reach the other end.
- A piece that never comes is a six-second freeze. The line stays open.
- It runs straight through 4 am Pacific, when the show's own clock starts over.
- **If the other end hangs up, it stops and says so. It never dials again by itself.** On pump.fun every new start is a notification on every follower's phone. On December 27, 2026 a check that thought it saw a stall started the show seven times in two hours.

Before it's started again, somebody looks. One start a day, at the shift change, is plenty.
