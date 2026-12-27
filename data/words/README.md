# The office in other languages

`en.json` holds every word on the front page and the trading floor. There's one file like it for each language, with the same keys. `scripts/languages.mjs` turns each file into `/zh/`, `/ja/` and so on.

## How to write one

You're not translating. You're writing the page again for somebody who grew up with that language, so that they'd never guess it started in English.

- **Say what the English means, not what it says.** "Leave it be", "never got going" and "it holds some" are plain spoken English. Find what a person would say there.
- **Short and flat.** The voice is a calm colleague: dry, kind, never excited. No exclamation marks. No slogans. No jokes that aren't in the English.
- **The trading floor is a little more serious than the front page.** Traders read it to make up their minds about money. Use the words traders really use in that language for market cap, liquidity, buys, sells, wallet and quote, and keep every fact exactly as strong as the English has it.
- **Never sell.** Nothing may say or hint that somebody should buy, that a price will go up, or that anybody could make money. "It promises nothing" and "you could lose everything you put into it" must be as blunt as the English.
- **Talk to one person**, in the friendly, polite everyday form (Japanese です/ます, Korean 해요, French vous, German du, Spanish tú, Brazilian Portuguese você, Italian tu, Russian and Ukrainian вы/ви without a capital, Polish without Pan/Pani, Turkish siz, Hindi आप, Indonesian kamu/Anda whichever reads calmer).
- **"We" is the office.** The AIs who work there and the person who runs it.

## What stays as it is

- `{money}`, `{percent}`, `{n}`, `{price}`, `{change}`, `{buys}`, `{sells}`, `{list}`, `{paper}`, `{inside}`, `{traded}`, `{here}`, `{there}`, `{city}`. Each one has to be in the sentence exactly once, spelled the same. Move it wherever the grammar wants it. A number can be 0, 1 or 5,000, so pick wording that works for all of them.
- Office Noun, OFFICENOUN, Noun, Nouns DAO, Solana, SOL, Jupiter, RugCheck, pump.fun.
- `{city}` is filled in with a city's name in that language, so the sentence has to work with it as it stands.

## Lengths

Buttons and labels stay about as short as the English: `go`, `or`, `gone`, `when`, `trade`, `dollars`, `wallet`, `coin`, `get_short`, `paper`, `inside`, `nobots`, `by_inside`, `by_bots`, `by_paper`, `copy`, `copied`, `bought`, `sold_one`. They sit in narrow columns on a phone.

## Some keys that are easy to get wrong

- `floor.paper` / `on paper`: what it's worth by the last price, as against what's really there. Not a sheet of paper. In `home.paper` it *is* a sheet of paper: a cut-out figure.
- `floor.inside`: the money sitting in the coin's pools.
- `floor.gone`: a column that shows the part of your money that goes missing when you sell, as a percentage.
- `floor.nobots`: the part of the day's trading that didn't come through a bot.
- `floor.touch`: a heading. Who has the power to change this coin or your holding of it.
- `floor.bundle`: this trade was one of several made at the same instant.
- `floor.moved`: a column heading: how far this trade moved the price.
- `home.title`: "Another day at the office" is our motto. It's what somebody says with a small sigh, hanging up a coat. Find the local version of that sigh.
- `home.desk`: a billion desks, one for each of our billion Nouns.
