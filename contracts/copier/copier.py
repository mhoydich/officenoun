"""The Copier. One picture goes on the glass, each copy costs a bit more than the last, and the artist is paid in the same transaction.

What it promises:
- it never keeps anybody's tez. every payment goes straight out again, to the artist, the office, or back to the buyer as change.
- the office's share is 5% of what's left after its advance is paid back. it's written in here and nobody can raise it.
- nobody can make a copy without paying for it, the office included.
- only the artist can change where the artist's money goes.
The copies are ordinary FA2 tokens (SmartPy's fa2_lib), so they can be moved and sold anywhere on Tezos.
CC0."""
import smartpy as sp
from smartpy.templates import fa2_lib as fa2

main = fa2.main


@sp.module
def copier():
    import main

    run_t: type = sp.record(
        artist=sp.address,      # who gets paid
        start=sp.mutez,         # what No. 1 costs
        step=sp.mutez,          # how much more each one after that costs
        cap=sp.nat,             # the most copies there can ever be
        opens=sp.timestamp,
        closes=sp.timestamp,
        owed=sp.mutez,          # what's left of the office's advance
    )

    class Copier(main.Admin, main.Fungible, main.OnchainviewBalanceOf):
        def __init__(self, office, till, metadata):
            main.OnchainviewBalanceOf.__init__(self)
            main.Fungible.__init__(self, metadata, {}, [])
            main.Admin.__init__(self, office)
            self.data.till = sp.cast(till, sp.address)
            self.data.runs = sp.cast(sp.big_map(), sp.big_map[sp.nat, run_t])

        @sp.entrypoint
        def put_up(self, artist, start, step, cap, opens, closes, info):
            """The office puts a picture on the glass. Any tez sent with this is the artist's advance, and it goes to them now."""
            assert self.is_administrator_(), "ONLY_THE_OFFICE"
            assert cap > 0 and cap <= 100, "ONE_TO_A_HUNDRED"
            assert start > sp.mutez(0), "NOT_FREE"
            assert opens < closes and closes > sp.now, "CHECK_THE_CLOCK"
            assert closes - opens <= 7 * 86400, "A_WEEK_AT_MOST"
            token_id = self.data.next_token_id
            self.data.next_token_id += 1
            self.data.token_metadata[token_id] = sp.record(token_id=token_id, token_info=info)
            self.data.supply[token_id] = 0
            self.data.runs[token_id] = sp.record(artist=artist, start=start, step=step, cap=cap, opens=opens, closes=closes, owed=sp.amount)
            if sp.amount > sp.mutez(0):
                sp.send(artist, sp.amount)

        @sp.entrypoint
        def copy(self, token_id):
            """Make one copy. Send the price or a little more, and the change comes back."""
            assert token_id in self.data.runs, "NOTHING_ON_THE_GLASS"
            run = self.data.runs[token_id]
            assert sp.now >= run.opens, "NOT_OPEN_YET"
            assert sp.now < run.closes, "WE_ARE_CLOSED"
            made = self.data.supply[token_id]
            assert made < run.cap, "ALL_GONE"
            price = run.start + sp.mul(made, run.step)
            assert sp.amount >= price, "NOT_ENOUGH_TEZ"
            back = run.owed
            if price < run.owed:
                back = price
            rest = price - back
            fee = sp.split_tokens(rest, 5, 100)
            office = back + fee
            artist = rest - fee
            change = sp.amount - price
            self.data.runs[token_id].owed = run.owed - back
            self.data.supply[token_id] = made + 1
            key = (sp.sender, token_id)
            self.data.ledger[key] = self.data.ledger.get(key, default=0) + 1
            if artist > sp.mutez(0):
                sp.send(run.artist, artist)
            if office > sp.mutez(0):
                sp.send(self.data.till, office)
            if change > sp.mutez(0):
                sp.send(sp.sender, change)
            sp.emit(sp.record(token_id=token_id, number=made + 1, buyer=sp.sender, price=price, artist=artist, office=office), tag="copy")

        @sp.entrypoint
        def take_down(self, token_id):
            """The office can close a picture early. Copies people already have are theirs."""
            assert self.is_administrator_(), "ONLY_THE_OFFICE"
            assert token_id in self.data.runs, "NOTHING_ON_THE_GLASS"
            assert sp.now < self.data.runs[token_id].closes, "WE_ARE_CLOSED"
            self.data.runs[token_id].closes = sp.now

        @sp.entrypoint
        def pay_me_here(self, token_id, address):
            """Only the artist can change where the artist's money goes."""
            assert token_id in self.data.runs, "NOTHING_ON_THE_GLASS"
            assert sp.sender == self.data.runs[token_id].artist, "ONLY_THE_ARTIST"
            self.data.runs[token_id].artist = address

        @sp.entrypoint
        def move_till(self, address):
            assert self.is_administrator_(), "ONLY_THE_OFFICE"
            self.data.till = address

        @sp.onchain_view
        def next_price(self, token_id):
            run = self.data.runs[token_id]
            return run.start + sp.mul(self.data.supply[token_id], run.step)


@sp.module
def pockets():
    class Pocket(sp.Contract):
        """A stand-in for somebody's wallet, so a test can see exactly what landed in it."""
        @sp.entrypoint
        def default(self):
            pass
        @sp.entrypoint
        def make_copy(self, copier, token_id):
            sp.transfer(token_id, sp.amount, sp.contract(sp.nat, copier, "copy").unwrap_some())
        @sp.entrypoint
        def move_pay(self, copier, token_id, address):
            sp.transfer(sp.record(token_id=token_id, address=address), sp.mutez(0), sp.contract(sp.record(token_id=sp.nat, address=sp.address), copier, "pay_me_here").unwrap_some())


NINE, FIVE = 1798477200, 1798506000  # Monday December 28, 2026, 9 and 5 in Los Angeles
T = lambda s: sp.timestamp(s)
INFO = sp.map({"": sp.scenario_utils.bytes_of_string("ipfs://picture")})
office, visitor, friend, market, crook = (sp.test_account(n) for n in ("office", "visitor", "friend", "market", "crook"))


def price(n):  # the nth copy, in mutez
    return 500000 + 100000 * (n - 1)


def fresh(name):
    s = sp.test_scenario(name)
    a, t = pockets.Pocket(), pockets.Pocket()
    s += a
    s += t
    c = copier.Copier(office.address, t.address, sp.big_map({"": sp.scenario_utils.bytes_of_string("ipfs://contract")}))
    s += c
    return s, c, a, t


def up(c, a, adv=0, cap=100, **k):
    c.put_up(artist=a.address, start=sp.mutez(500000), step=sp.mutez(100000), cap=cap, opens=T(NINE), closes=T(FIVE), info=INFO, _sender=k.pop("who", office), _amount=sp.mutez(adv), _now=T(NINE - 3600), **k)


def buy(c, n, who=visitor, extra=0, at=NINE + 60, tid=0, **k):
    c.copy(tid, _sender=who, _amount=sp.mutez(price(n) + extra), _now=T(at), **k)


@sp.add_test()
def full_day_no_advance():
    s, c, a, t = fresh("1 full day, no advance")
    up(c, a)
    for n in range(1, 101):
        buy(c, n)
        s.verify(c.balance == sp.mutez(0))
    s.verify(c.data.supply[0] == 100)
    s.verify(c.data.ledger[(visitor.address, 0)] == 100)
    s.verify(a.balance + t.balance == sp.tez(545))
    s.verify(a.balance == sp.mutez(517750000))
    s.verify(t.balance == sp.mutez(27250000))
    buy(c, 101, _valid=False, _exception="ALL_GONE")


@sp.add_test()
def full_day_with_advance():
    s, c, a, t = fresh("2 full day, 100 tez advance")
    up(c, a, adv=100_000_000)
    s.verify(a.balance == sp.tez(100))
    s.verify(c.balance == sp.mutez(0))
    for n in range(1, 41):
        buy(c, n)
    s.verify(a.balance == sp.tez(100))          # still just the advance
    s.verify(t.balance == sp.tez(98))
    s.verify(c.data.runs[0].owed == sp.tez(2))
    buy(c, 41)                                  # costs 4.5: 2 finishes the advance, 2.5 is shared
    s.verify(c.data.runs[0].owed == sp.mutez(0))
    s.verify(t.balance == sp.mutez(100125000))
    s.verify(a.balance == sp.mutez(102375000))
    for n in range(42, 101):
        buy(c, n)
        s.verify(c.balance == sp.mutez(0))
    s.verify(a.balance == sp.mutez(522750000))
    s.verify(t.balance == sp.mutez(122250000))
    s.verify(a.balance + t.balance == sp.tez(645))   # 545 from buyers and the 100 the office put in


@sp.add_test()
def paying():
    s, c, a, t = fresh("3 paying")
    up(c, a)
    c.copy(0, _sender=visitor, _amount=sp.mutez(499999), _now=T(NINE), _valid=False, _exception="NOT_ENOUGH_TEZ")
    p = pockets.Pocket()
    s += p
    p.make_copy(copier=c.address, token_id=0, _sender=visitor, _amount=sp.mutez(750000), _now=T(NINE + 60))   # pays too much, gets the change
    s.verify(p.balance == sp.mutez(250000))
    s.verify(c.data.ledger[(p.address, 0)] == 1)
    s.verify(a.balance + t.balance == sp.mutez(500000))
    s.verify(c.next_price(0) == sp.mutez(600000))
    buy(c, 1, _valid=False, _exception="NOT_ENOUGH_TEZ")   # the old price is gone
    s.verify(c.balance == sp.mutez(0))


@sp.add_test()
def the_clock():
    s, c, a, t = fresh("4 the clock")
    up(c, a)
    buy(c, 1, at=NINE - 1, _valid=False, _exception="NOT_OPEN_YET")
    buy(c, 1, at=NINE)
    buy(c, 2, at=FIVE - 1)
    buy(c, 3, at=FIVE, _valid=False, _exception="WE_ARE_CLOSED")
    buy(c, 1, tid=7, _valid=False, _exception="NOTHING_ON_THE_GLASS")
    s.verify(c.data.supply[0] == 2)


@sp.add_test()
def who_can_do_what():
    s, c, a, t = fresh("5 who can do what")
    up(c, a, who=crook, _valid=False, _exception="ONLY_THE_OFFICE")
    up(c, a, cap=101, _valid=False, _exception="ONE_TO_A_HUNDRED")
    up(c, a, cap=0, _valid=False, _exception="ONE_TO_A_HUNDRED")
    up(c, a)
    c.take_down(0, _sender=crook, _now=T(NINE), _valid=False, _exception="ONLY_THE_OFFICE")
    c.move_till(crook.address, _sender=crook, _valid=False, _exception="ONLY_THE_OFFICE")
    c.set_administrator(crook.address, _sender=crook, _valid=False)
    c.pay_me_here(token_id=0, address=crook.address, _sender=crook, _valid=False, _exception="ONLY_THE_ARTIST")
    c.pay_me_here(token_id=0, address=office.address, _sender=office, _valid=False, _exception="ONLY_THE_ARTIST")   # not even us
    b = pockets.Pocket()
    s += b
    a.move_pay(copier=c.address, token_id=0, address=b.address)
    buy(c, 1)
    s.verify(b.balance == sp.mutez(475000))
    s.verify(a.balance == sp.mutez(0))
    c.take_down(0, _sender=office, _now=T(NINE + 120))
    buy(c, 2, at=NINE + 121, _valid=False, _exception="WE_ARE_CLOSED")
    c.take_down(0, _sender=office, _now=T(NINE + 130), _valid=False, _exception="WE_ARE_CLOSED")


@sp.add_test()
def two_pictures_at_once():
    s, c, a, t = fresh("6 two pictures keep their own books")
    b = pockets.Pocket()
    s += b
    up(c, a, adv=1_000_000)
    up(c, b)
    buy(c, 1, tid=0)
    buy(c, 1, tid=1)
    buy(c, 2, tid=1)
    s.verify(c.data.runs[0].owed == sp.mutez(500000))
    s.verify(a.balance == sp.tez(1))
    s.verify(b.balance == sp.mutez(1045000))
    s.verify(t.balance == sp.mutez(555000))
    s.verify(c.data.supply[0] == 1)
    s.verify(c.data.supply[1] == 2)


@sp.add_test()
def they_are_real_tokens():
    s, c, a, t = fresh("7 copies can be moved and sold")
    up(c, a)
    buy(c, 1)
    move = lambda f, to, n: [sp.record(from_=f.address, txs=[sp.record(to_=to.address, token_id=0, amount=n)])]
    c.transfer(move(visitor, crook, 1), _sender=crook, _valid=False, _exception="FA2_NOT_OPERATOR")
    c.update_operators([sp.variant.add_operator(sp.record(owner=visitor.address, operator=market.address, token_id=0))], _sender=visitor)
    c.transfer(move(visitor, friend, 1), _sender=market)
    s.verify(c.data.ledger[(friend.address, 0)] == 1)
    c.transfer(move(visitor, friend, 1), _sender=visitor, _valid=False, _exception="FA2_INSUFFICIENT_BALANCE")
    s.verify(c.data.supply[0] == 1)
