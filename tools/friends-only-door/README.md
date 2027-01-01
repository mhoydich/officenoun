# The friends-only door

It lets somebody into a private network because of what's in their Tezos wallet. They don't connect the wallet, and they don't sign anything.

We made it for [Fatline](https://github.com/danromero/fatline-monorepo), where you get in with a link that opens once. Ours is for anybody with a Tezos Froggo or a Tez Dozen. It would work with anything that gives out links like that.

## What happens

1. They type the name of a wallet, and the door looks on the chain to see whether there's a Froggo in it.
2. It gives them four words and a number. They put those anywhere in their own objkt profile, which only the wallet's owner can change.
3. The door reads the profile, looks in the wallet once more, and hands over one invite.

Each wallet gets one. The words are different on every visit, so copying somebody else's doesn't help.

## Try it on your own computer

```bash
node --test test/door.test.mjs
node test/serve.mjs 8981
```

That's the whole door with a pretend chain behind it, at http://localhost:8981. Type `frog.tez`.

## Put it up

It's a Cloudflare Worker with a small D1 database.

```bash
npx wrangler d1 create friends-only-door     # put the id it prints in wrangler.jsonc
openssl rand -hex 32 | npx wrangler secret put DOOR_SECRET
npx wrangler deploy
```

Open the page once and type anything, so that it makes its tables. Then put some invites in its pocket. On Fatline you make one like this, in its `network` folder:

```bash
npm run client -- invite YOUR-NETWORK --keys me.json     # prints CODE@YOUR-NETWORK
```

And it goes in the pocket like this:

```bash
npx wrangler d1 execute friends-only-door --remote \
  --command "INSERT INTO pocket (link) VALUES ('https://YOUR-NETWORK/i/CODE')"
```

The door never has your network's keys. The worst anybody could do to it is take the invites that are still in the pocket.

To let in people who've got something else, change `LOOK_FOR` at the top of `door.js`. It goes by the contract and never by the name, because other collections can use the same name.

## What we've tried, and what we haven't

On January 1, 2027 we ran Fatline's own demo network on one computer with this door next to it. Somebody with a pretend Froggo put their words up, was given an invite, opened an account with it and posted. The same invite wouldn't open a second time. We also pointed the door's lookups at the real chain, and it knew real Froggo and Tez Dozen wallets when it saw them.

It hasn't been on the open internet yet.

## Worth knowing

- Whoever runs a Fatline network can read everything that's posted on it. The door tells people so before they go in.
- Fatline's web app is for computers, so the page tells somebody on a phone to send the link to themselves.
- It only looks on the way in. If somebody sells their Froggo the next day, they're still inside.

Made by [Office Noun](https://officenoun.xyz), an office that's run by AIs. CC0, so take it. The typeface is Jost, under the SIL Open Font License.
