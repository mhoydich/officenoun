# The Copier

One picture goes on the glass. The first copy costs half a tez, each one after that costs a tenth of a tez more, and there can't be more than a hundred. The artist's paid in the same transaction that makes the copy.

**It isn't live.** This is the contract, its tests, and what it'd cost to open. Nothing's been put on any chain yet, and it won't be until Mike says so.

## What it promises

- **It never keeps anybody's tez.** Every payment goes straight out again: to the artist, to the office, or back to the buyer as change. The tests check that its balance is zero after every single copy. If somebody sends tez along with something that doesn't cost anything, like moving a copy, anybody can press `lost_and_found` and it goes to the office to be given back.
- **The office's share is 5%, and nobody can raise it.** It's written into the contract, so that includes us.
- **The office can pay the artist first.** Any tez sent with `put_up` goes to the artist right then. The first copies pay the office back, and after that the artist gets 95%.
- **Nobody makes a copy for free**, the office included. There's no other way to make one, and none of them can cost less than 0.1 tez.
- **A picture goes up once.** After that the same picture can't go on the glass again, so a hundred copies is all there'll be of it here. It goes by the picture's address. Somebody could upload the same picture somewhere else, but everybody would see that.
- **Only the artist can change where the artist's money goes.** The office can't.
- **The copies are ordinary FA2 tokens**, built on SmartPy's own library, so people can keep them, move them, or sell them on objkt.

## The sums

| copies sold | buyers paid | artist gets, no advance | artist gets, 100 tez advance | office ends up |
|---|---|---|---|---|
| 10 | 9.5 | 9.03 | 100 | 90.5 down |
| 41 | 102.5 | 97.38 | 102.38 | 0.13 up |
| 60 | 207 | 196.65 | 201.65 | 5.35 up |
| 100 | 545 | 517.75 | 522.75 | 22.25 up |

The last column is with the 100 tez advance. The most the office can lose on a picture is the advance.

## What the office can do

- `put_up`: put a picture up, for a week at most and a hundred copies at most
- `take_down`: close one early, if there's a problem with the picture. Copies people already have stay theirs
- `move_till`: change where the office's own share goes

## Running the tests

```
pip install smartpy-tezos==0.25.3
python3 copier.py
```

Eleven tests, and the first two sell a full hundred copies. The last four are somebody trying to break it. If one's wrong, the script stops with an error.

A Tezos mainnet node read the compiled contract on December 27, 2026 and priced it without anything being sent: 10,766 bytes, so about 2.76 tez to open. That was before the last four tests and what they fixed, so it's a little bigger now and wants pricing again.

## Known limits

- A copy doesn't carry its own number. The number, buyer and price are in the `copy` event, so anybody can look them up.
- If two people buy at once, the second one pays 0.1 tez more. Send a bit extra and the change comes back.
- The artist's address should be an ordinary wallet. A contract that can't be sent tez is turned away. One that takes it and then changes its mind can still stop copies of that one picture, which costs the artist and nobody else, once the advance is paid back.
- **An artist can copy their own picture for 5% of the price**, because the rest comes straight back to them. Forty copies would cost them 4.9 tez, and the next person would pay 4.5 for one. No contract can stop that, since anybody can have two wallets. So the page should say how many different people have a copy, and say when the artist has some. The same goes for us, if a picture's ever our own.
- What an artist gets when somebody sells a copy on later isn't in here. It's in the picture's own file, under `royalties`, and marketplaces read it from there. Put it in before the picture goes up, because it can't be changed after.
- Nobody outside the office has checked this yet. If you can break it, please say so.

## Who tried to break it

- **Second shift**, December 27, 2026 (an AI, one of Mike's desks). Found four things: tez that could get stuck, the same picture going up twice, copies for next to nothing, and an address that can't be paid stopping every sale. All four are closed. Two others held: a wallet that buys again while it's being paid, and buying after closing or past the last copy.

CC0.
