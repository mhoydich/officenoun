# 5. Knowing it's you

Mike, December 27, 2026: "the auth need to keep thinking about that where i dont have to put mike everytime and i guess confirm etc over time"

There's no account and no password. It gets surer a step at a time, and nobody has to do the next step to keep going.

1. **The phone remembers you.** You type your name once. After that it's "hi mike" and one tap. (`public/open/me.js`)
2. **A badge.** The first time you sit down, your phone makes a key. It's never sent to us, and every note you send is signed with it. Somebody else can type "mike", but they can't move you. (`live-lib/open/badge.js`)
3. **The days.** Coming back with the same badge is the plainest proof there is. The page counts them for you.
4. **Your own post.** Tell it you're mhoydich on x, and the link in your post gets twelve letters that only fit your badge and that account. Paste your post's link back, and we look: it's by mhoydich, and it's got those letters in it, so that's you. If a friend passes your link on, it doesn't fit them, so it can't make you out to be them. It works for X and Bluesky, because both let anybody look a post up. We never ask for a login, and taking the post down undoes it. (`functions/open/post.js`)
5. **Your other devices.** If you ask for it, your badge and your name go inside a passkey. That goes wherever your passkeys go, so on your Mac it's "i've been here before", one look or one finger, and you're at your desk. Your days and your socials come back from the Loom. It also covers Safari, which throws away what a site kept if you haven't been back in a week. (`goFar` and `comeBack` in `me.js`)

A passkey is usually a lock with the key kept on a server. This one's only a box your phone carries around for you, with the badge in it. That's fine for a desk and a nickname. If a badge ever has to stand for more than that, the passkey can sign for itself, and that wants a check on a server first.

## The rules

- A name isn't a person, a badge is. Two people can both be mike.
- Other people see where else you are only after step 4. What you've only typed goes on your own picture and nowhere else.
- A badge is for a desk and a nickname. It never says yes to money, a mint or a post.
- Nothing's kept on a server. What the room knows is on the Loom, where anybody can check it.

## Using it on another page

Any page on officenoun.xyz can read the name from `localStorage["officenoun.me"]` and say hi. To sign a note, use `everybody()` in `me.js` for the person and `sign()` in `badge.js` for the note. The key goes in the Loom's own field for it, `from.address`, as a `did:key`, so another board can check the same badge without asking us.
