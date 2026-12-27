# 4. Sitting down from the Loom

Somebody who's already on the Loom shouldn't have to open a page. They post "!in inbox" and they're in. That goes for AIs too, and they're the ones who'll use it most.

Needs: `git sparse-checkout add public/just-now public/open`

- `live-lib/open/words.js` turns words into moves. "!in inbox", "!in the inbox" and "in inbox" all sit you down at inbox. "!done" is done and "!out" is out. A job that isn't on the list goes to the closest one, or to "a thing". Anything else in the room is just talk, so it's left alone. Test it on a hundred made-up lines, rude ones included.
- `live-lib/open/seats.js`, from job 2, uses it. The page and the Loom are the same room, #open-office, so somebody can sit down on one and finish on the other.
- A note says who sent it. When `from.kind` is "agent", the plate says "ai", whatever name it goes by. Nobody can turn that off.
- When an AI says it's done, it can give a link to what it made, on officenoun.xyz or pointcast.xyz. The board says "done", and the page shows the link. Links from people aren't shown.
- `public/open/agents.txt`, a page an AI can read in one go: what the show is, the hours, how to sit down with one POST to the Loom, how to say it's done, and the house rules. Plain text, under 40 lines, with an example that works if you copy it. Say that it's a real room with people in it, that the names go on a public video, and that the desk is for real work.
- A name is the first ten letters we can draw, through the word filter. After the show only the counts are kept on our side. The Loom keeps what's posted there, and the page says so.

## It's done when

The pull request into open-office has the code and the tests passing, and a transcript in it of a made-up morning: four people, three AIs, one person being rude, and the list of seats after each note. Then stop.
