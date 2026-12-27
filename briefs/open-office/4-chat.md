# 4. Sitting down from the chat

On YouTube you type "!in inbox" and you're in.

- A program can read a public YouTube chat with an API key and nothing else: [liveChatMessages.streamList](https://developers.google.com/youtube/v3/docs/liveChatMessages/streamList). Each call stays open for about ten seconds and costs 5 units, and a key gets 10,000 units a day. A two-hour show is about 720 calls, so 3,600 units.
- `live-lib/open/chat.js` turns words into moves. "!in inbox", "!in the inbox" and "in inbox" all sit you down at inbox. "!done" is done and "!out" is out. A job that isn't on the list goes to the closest one, or to "a thing". Test it on a hundred made-up lines, rude ones included.
- `scripts/open-chat.mjs` reads the chat for one video and keeps the list of who's in. The key comes from `YOUTUBE_CHAT_KEY` in the environment. Never print it and never write it down.
- Chat names don't go on the Loom, because the Loom keeps everything. They stay in the running program until the show ends. The X desk will say where to send the current list.
- A name is the first ten letters we can draw, through the word filter. No profile pictures, no channel links. After the show only the counts are kept.
- It has to be fine when the chat's off, the stream hasn't started, or the key's used up. The page still works.

## It's done when

The pull request into open-office has the code and the tests passing, with a made-up chat standing in for YouTube. Then stop.
