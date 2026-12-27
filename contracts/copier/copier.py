"""The Copier. One picture goes on the glass, each copy costs a bit more than the last, and the artist is paid in the same transaction.

What it promises:
- it never keeps anybody's tez. every payment goes straight out again, to the artist, the office, or back to the buyer as change.
- the office's share is 5% of what's left after its advance is paid back. it's written in here and nobody can raise it.
- nobody can make a copy without paying for it, the office included, and no copy costs less than 0.1 tez.
- a picture goes up once. a hundred copies is all there'll ever be of it here.
- only the artist can change where the artist's money goes.
- tez sent along with something that doesn't need it can't get stuck. lost_and_found sends it to the office, which gives it back.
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
            self.data.been_up = sp.cast(sp.big_map(), sp.big_map[sp.bytes, sp.nat])

        @sp.private(with_storage="read-only")
        def can_be_paid(self, address):
            """Some contracts can't be sent tez. One of those in the wrong place and nobody could make a copy."""
            return sp.contract(sp.unit, address).is_some()

        @sp.entrypoint
        def put_up(self, artist, start, step, cap, opens, closes, info):
            """The office puts a picture on the glass. Any tez sent with this is the artist's advance, and it goes to them now."""
            assert self.is_administrator_(), "ONLY_THE_OFFICE"
            assert cap > 0 and cap <= 100, "ONE_TO_A_HUNDRED"
            assert start >= sp.mutez(100000), "NOT_FREE"
            assert self.can_be_paid(artist), "CANT_BE_PAID"
            picture = info.get("", error="NO_PICTURE")
            assert not (picture in self.data.been_up), "ALREADY_BEEN_UP"
            assert opens < closes and closes > sp.now, "CHECK_THE_CLOCK"
            assert closes - opens <= 7 * 86400, "A_WEEK_AT_MOST"
            token_id = self.data.next_token_id
            self.data.next_token_id += 1
            self.data.been_up[picture] = token_id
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
            assert sp.amount == sp.mutez(0), "NO_TEZ_HERE"
            assert self.is_administrator_(), "ONLY_THE_OFFICE"
            assert token_id in self.data.runs, "NOTHING_ON_THE_GLASS"
            assert sp.now < self.data.runs[token_id].closes, "WE_ARE_CLOSED"
            self.data.runs[token_id].closes = sp.now

        @sp.entrypoint
        def pay_me_here(self, token_id, address):
            """Only the artist can change where the artist's money goes."""
            assert sp.amount == sp.mutez(0), "NO_TEZ_HERE"
            assert token_id in self.data.runs, "NOTHING_ON_THE_GLASS"
            assert sp.sender == self.data.runs[token_id].artist, "ONLY_THE_ARTIST"
            assert self.can_be_paid(address), "CANT_BE_PAID"
            self.data.runs[token_id].artist = address

        @sp.entrypoint
        def move_till(self, address):
            assert sp.amount == sp.mutez(0), "NO_TEZ_HERE"
            assert self.is_administrator_(), "ONLY_THE_OFFICE"
            assert self.can_be_paid(address), "CANT_BE_PAID"
            self.data.till = address

        @sp.entrypoint
        def lost_and_found(self):
            """Moving a copy or naming an operator doesn't cost anything, but somebody might send tez along by mistake.
            Anybody can press this, and whatever's here goes to the office to be given back."""
            assert sp.balance > sp.mutez(0), "NOTHING_LOST"
            sp.send(self.data.till, sp.balance)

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

    class Shut(sp.Contract):
        """A contract that can't be sent tez. It has two doors, and neither's called default."""
        @sp.entrypoint
        def one(self):
            pass
        @sp.entrypoint
        def two(self):
            pass

    class Again(sp.Contract):
        """An artist's wallet that sends 0.8 tez for another copy, every time it's paid."""
        def __init__(self, copier, left):
            self.data.copier = sp.cast(copier, sp.address)
            self.data.left = sp.cast(left, sp.int)
        @sp.entrypoint
        def default(self):
            if self.data.left > 0:
                self.data.left -= 1
                sp.transfer(sp.nat(0), sp.mutez(800000), sp.contract(sp.nat, self.data.copier, "copy").unwrap_some())
        @sp.entrypoint
        def fund(self):
            pass


NINE, FIVE = 1798477200, 1798506000  # Monday December 28, 2026, 9 and 5 in Los Angeles
T = lambda s: sp.timestamp(s)
INFO = sp.map({"": sp.scenario_utils.bytes_of_string("ipfs://picture")})
OTHER = sp.map({"": sp.scenario_utils.bytes_of_string("ipfs://another-picture")})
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
    c.put_up(artist=a.address, start=sp.mutez(500000), step=sp.mutez(100000), cap=cap, opens=T(NINE), closes=T(FIVE), info=k.pop("info", INFO), _sender=k.pop("who", office), _amount=sp.mutez(adv), _now=T(NINE - 3600), **k)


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
    up(c, b, info=OTHER)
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


# From here down, somebody was trying to break it. Second shift, December 27, 2026.

@sp.add_test()
def nothing_gets_stuck():
    s, c, a, t = fresh("8 tez sent along with the wrong thing")
    up(c, a)
    buy(c, 1)
    paid = sp.mutez(25000)
    c.lost_and_found(_sender=crook, _valid=False, _exception="NOTHING_LOST")
    c.update_operators([], _sender=visitor, _amount=sp.tez(3))
    c.transfer([sp.record(from_=visitor.address, txs=[sp.record(to_=friend.address, token_id=0, amount=1)])], _sender=visitor, _amount=sp.tez(2))
    s.verify(c.balance == sp.tez(5))                    # the token library takes it, so this is where it'd be stuck
    buy(c, 2)
    s.verify(c.balance == sp.tez(5))                    # a copy doesn't touch it
    c.lost_and_found(_sender=crook)                     # anybody can press it, and it only goes one place
    s.verify(c.balance == sp.mutez(0))
    s.verify(t.balance == sp.tez(5) + paid + sp.mutez(30000))
    c.take_down(0, _sender=office, _now=T(NINE + 90), _amount=sp.tez(1), _valid=False, _exception="NO_TEZ_HERE")
    c.move_till(t.address, _sender=office, _amount=sp.tez(1), _valid=False, _exception="NO_TEZ_HERE")
    c.pay_me_here(token_id=0, address=a.address, _sender=crook, _amount=sp.tez(1), _valid=False, _exception="NO_TEZ_HERE")


@sp.add_test()
def a_picture_goes_up_once():
    s, c, a, t = fresh("9 the same picture again, and copies for next to nothing")
    up(c, a)
    up(c, a, _valid=False, _exception="ALREADY_BEEN_UP")
    c.take_down(0, _sender=office, _now=T(NINE + 60))
    up(c, a, _valid=False, _exception="ALREADY_BEEN_UP")          # not even after it's come down
    up(c, a, info=OTHER)
    put = dict(artist=a.address, step=sp.mutez(0), cap=100, opens=T(NINE), closes=T(FIVE), _sender=office, _now=T(NINE - 3600), _valid=False)
    third = sp.map({"": sp.scenario_utils.bytes_of_string("ipfs://third")})
    c.put_up(start=sp.mutez(1), info=third, _exception="NOT_FREE", **put)
    c.put_up(start=sp.mutez(99999), info=third, _exception="NOT_FREE", **put)
    c.put_up(start=sp.mutez(100000), info=sp.map({"name": sp.bytes("0x00")}), _exception="NO_PICTURE", **put)


@sp.add_test()
def somebody_who_cant_be_paid():
    s, c, a, t = fresh("10 an address that can't be sent tez")
    x = pockets.Shut()
    s += x
    up(c, x, _valid=False, _exception="CANT_BE_PAID")
    up(c, a)
    c.move_till(x.address, _sender=office, _valid=False, _exception="CANT_BE_PAID")
    a.move_pay(copier=c.address, token_id=0, address=x.address, _valid=False)
    buy(c, 1)
    s.verify(c.balance == sp.mutez(0))


@sp.add_test()
def paid_and_buying_again():
    s, c, a, t = fresh("11 an artist's wallet that buys again while it's being paid")
    z = pockets.Again(c.address, 2)
    s += z
    up(c, z)
    buy(c, 1, _valid=False)                                         # it's paid 0.475 and tries to send 0.8, so it all comes undone
    s.verify(c.data.supply[0] == 0)
    z.fund(_sender=visitor, _amount=sp.tez(5))
    buy(c, 1)
    s.verify(c.data.supply[0] == 3)
    s.verify(c.data.ledger[(z.address, 0)] == 2)
    s.verify(c.balance == sp.mutez(0))
    s.verify(t.balance == sp.mutez(25000 + 30000 + 35000))          # 5% of all three, so it didn't get one free

