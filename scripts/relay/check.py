#!/usr/bin/env python3
"""python3 check.py · does the relay's clock put any piece after any other without a break? no network, no ffmpeg."""
import io, os, sys
from unittest.mock import patch

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import relay

read, SEG = relay.Clock.read, relay.SEG * 90000


def when(v, tag):
    v %= 1 << 33
    return bytes((tag << 4 | v >> 29 & 14 | 1, v >> 22 & 255, v >> 14 & 254 | 1, v >> 7 & 255, v << 1 & 254 | 1))


def packet(pid, count, body, pcr=None):
    """one packet, padded the way real ones are"""
    head = b"" if pcr is None else bytes((0x10,)) + (pcr >> 1 & 0xFFFFFFFF).to_bytes(4, "big") + bytes(((pcr & 1) << 7 | 0x7E, 0))
    room = 184 - len(body)
    field = bytes((room - 1,)) + (head or b"\0") + b"\xff" * (room - 1 - (len(head) or 1))
    return bytes((0x47, 0x40 | pid >> 8, pid & 255, 0x30 | count & 15)) + field + body


def piece(start):
    """six seconds with a picture every second and a sound just after each"""
    out = b""
    for i in range(6):
        t = start + i * 90000
        out += packet(256, i, b"\0\0\1\xe0\0\0\x80\xc0\x0a" + when(t + 6000, 3) + when(t, 1) + b"picture", (t - 900) % (1 << 33))
        out += packet(257, i + 3, b"\0\0\1\xc0\0\0\x80\x80\x05" + when(t + 1440, 2) + b"sound")
    return out


def look(b):
    pictures, sounds, clocks, counts = [], [], [], {}
    for o in range(0, len(b), 188):
        assert b[o] == 0x47
        pid, p = (b[o + 1] & 31) << 8 | b[o + 2], o + 5 + b[o + 4]
        counts.setdefault(pid, []).append(b[o + 3] & 15)
        if b[o + 5] & 0x10:
            clocks.append(int.from_bytes(b[o + 6 : o + 10], "big") << 1 | b[o + 10] >> 7)
        if pid == 256:
            pictures.append(read(b, p + 14))
            assert read(b, p + 9) - pictures[-1] == 6000, "the two times on a picture stay the same distance apart"
        else:
            sounds.append(read(b, p + 9))
    return pictures, sounds, clocks, counts


clock = relay.Clock()
# the show, the same piece again, one from yesterday, and one that starts a second before the counter runs out and starts again at nought
order = [piece(22495 * 90000), piece(22501 * 90000), piece(22495 * 90000), piece(12), piece((1 << 33) - 90000)]
out = b"".join(clock.set(p) for p in order)
pictures, sounds, clocks, counts = look(out)
steps = lambda x: {b - a for a, b in zip(x, x[1:])}
assert steps(pictures) == {90000}, steps(pictures)
assert steps(sounds) == {90000} and sounds[0] - pictures[0] == 1440
assert steps(clocks) == {90000} and pictures[0] - clocks[0] == 900
assert all((b - a) % 16 == 1 for c in counts.values() for a, b in zip(c, c[1:])), "no packet looks lost"
assert len(out) == sum(map(len, order)) and clock.end == 10 * 90000 + len(order) * SEG
print("any piece can follow any other")

good = piece(0)
assert relay.playable(good)
for broken in (b"", good[:-1], good[:188], good[188:376], good[:188] + b"!" + good[189:],
               good[:4] + b"\xff" + good[5:], packet(256, 1, b"\0\0\1\xe0\0\0\x80\xc0\x0a") + good):
    assert not relay.playable(broken), "never put a bad piece in the minute we keep"
with patch.object(relay.urllib.request, "urlopen", side_effect=[io.BytesIO(good[:188]), io.BytesIO(good)]) as get, \
        patch.object(relay.time, "sleep"):
    assert relay.fetch(1, relay.time.time() + 60) == good and get.call_count == 2
print("a damaged piece is retried before it can enter the buffer")

there = "rtmps://example.invalid:443/live/made-up-key-123"
for said in (f"Error opening output file {there}.", "[rtmp] no answer about made-up-key-123", f"[out#0/flv] Error opening output '{there}': refused", "rtmps://somewhere.else/live/another-one"):
    assert "made-up" not in relay.hush(said, there) and "another-one" not in relay.hush(said, there), "the key stays out of the log"
print("the key stays out of the log")

# bounded-lag catch-up: never drifts into the server's 20-minute (200-piece) 404 cliff
assert 0 < relay.BEHIND < 200
live_seq = 10000
at_live = relay.START + live_seq * relay.SEG + 1.0
# within threshold (steady state, startup, exact boundary, backwards clock): stay put
assert relay.ahead(live_seq - 1, at_live, relay.IN_HAND - 1) == live_seq - 1
assert relay.ahead(live_seq - relay.IN_HAND, at_live, 0) == live_seq - relay.IN_HAND
assert relay.ahead(live_seq - relay.BEHIND, at_live, relay.IN_HAND - 1) == live_seq - relay.BEHIND
assert relay.ahead(live_seq + 5, at_live, 0) == live_seq + 5
# past threshold: jump cleanly to live - (IN_HAND - held), always in [live - IN_HAND, live - 1]
for held, expected in ((0, live_seq - relay.IN_HAND), (4, live_seq - (relay.IN_HAND - 4)), (relay.IN_HAND - 1, live_seq - 1), (-5, live_seq - relay.IN_HAND), (999, live_seq - 1)):
    jumped = relay.ahead(live_seq - relay.BEHIND - 1, at_live, held)
    assert jumped == expected and live_seq - relay.IN_HAND <= jumped <= live_seq - 1, (held, jumped, expected)
    assert relay.ahead(jumped, at_live, held) == jumped, "catch-up must be idempotent"
# past the server's 200-piece 404 wall: jumps straight back to the live edge
assert relay.ahead(live_seq - 250, at_live, relay.IN_HAND - 1) == live_seq - 1

# simulate fill() blocked on a full queue during a 5-minute stall, then unblocking
import queue as _q, threading as _t

orig_time, orig_sleep, orig_fetch, orig_pieces, orig_stop, orig_say = relay.time.time, relay.time.sleep, relay.fetch, relay.pieces, relay.stop, relay.say
try:
    now_box = [relay.START + 20000 * relay.SEG + 1.0]
    fetched, logs = [], []
    test_q = _q.Queue(maxsize=relay.IN_HAND - 1)
    for i in range(relay.IN_HAND - 1):
        test_q.put((19989 + i, piece(i * 6 * 90000)))  # full queue at startup
    test_stop = _t.Event()

    def fake_fetch(n, until):
        fetched.append(n)
        if len(fetched) == 1:
            # after fetching the first piece, simulate a 5-minute consumer pause (50 pieces)
            now_box[0] += 50 * relay.SEG
        elif len(fetched) == 2:
            # drain one slot so the jumped piece can enter the queue, then stop
            test_q.get_nowait()
        return piece((n % 60) * 6 * 90000)

    def fake_sleep(s):
        pass

    relay.time.time = lambda: now_box[0]
    relay.time.sleep = fake_sleep
    relay.fetch = fake_fetch
    relay.pieces = test_q
    relay.stop = test_stop
    relay.say = lambda *a: logs.append(" ".join(map(str, a)))

    def run_fill():
        # start from piece 19998 (right behind the full queue) by advancing once and waiting for 2 fetches
        orig_put = test_q.put
        def guarded_put(item, timeout=1):
            orig_put(item, timeout=0)
            if item[0] >= 20040:
                test_stop.set()
        test_q.put = guarded_put
        relay.fill()

    th = _t.Thread(target=run_fill, daemon=True)
    th.start()
    th.join(timeout=3)
    assert not th.is_alive(), "fill() did not stop"
    # first fetch was stale before the 5m stall; second fetch jumped to live - 1 (20049)
    assert fetched[0] == 20000 - relay.IN_HAND, fetched
    assert fetched[1] == 20050 - 1, fetched
    queued = []
    while not test_q.empty():
        queued.append(test_q.get_nowait())
    assert queued[-1][0] == 20049, [x[0] for x in queued]
    assert any("jumping from piece" in m for m in logs), logs
    # verify Clock stitches the pre-jump piece directly into the jumped piece cleanly
    jump_clock = relay.Clock()
    stitched = jump_clock.set(queued[-2][1]) + jump_clock.set(queued[-1][1])
    p_pts, s_pts, c_pcr, c_cnt = look(stitched)
    assert steps(p_pts) == {90000} and steps(s_pts) == {90000} and steps(c_pcr) == {90000}
    assert all((b - a) % 16 == 1 for c in c_cnt.values() for a, b in zip(c, c[1:]))
finally:
    relay.time.time, relay.time.sleep, relay.fetch, relay.pieces, relay.stop, relay.say = orig_time, orig_sleep, orig_fetch, orig_pieces, orig_stop, orig_say
print("it catches up when it falls behind")


def redials(limit, durations):
    """Use a local fake receiver and clock. A zero means an immediate refusal."""
    queue, calls, now = _q.Queue(), [], [0]
    for i in range(40):
        queue.put((i, good))

    class Receiver:
        def __init__(self, out):
            self.began = now[0]
            self.duration = durations[len(calls)] if len(calls) < len(durations) else 0
            calls.append(self.began)

        def hand(self, b):
            if self.duration:
                now[0] += self.duration
                self.duration = 0
                return True
            return False

        def lasted(self):
            return now[0] - self.began

        def end(self):
            return "the other end hung up"

    def wait(seconds):
        now[0] += seconds

    with patch.dict(os.environ, {"OUT": "local test"}), patch.object(relay, "REDIAL", limit), \
            patch.object(relay, "pieces", queue), patch.object(relay, "stop", _t.Event()), \
            patch.object(relay, "Call", Receiver), patch.object(relay, "say") as log, \
            patch.object(relay.threading, "Thread"), patch.object(relay.signal, "signal"), \
            patch.object(relay.time, "monotonic", lambda: now[0]), patch.object(relay.time, "sleep", wait):
        try:
            relay.main()
        except SystemExit as e:
            assert e.code == 1
    events = [entry.args[0] for entry in log.call_args_list]
    assert events.count("reconnect attempt") == len(calls) - 1
    for i, event in enumerate(events):
        if event == "they picked up again. quiet for":
            assert events[i + 1] == "up"
    return calls[1:]  # the initial start has its own approval


assert redials(0, []) == []
assert redials(1, []) == [1]
assert redials(6, []) == [1, 3, 7, 15, 30, 60]
assert redials(3, [0, 2, 25, 25]) == [1, 5, 31]  # short, recovered, recovered
assert redials(1, [0, 3599]) == [1]
assert redials(1, [0, 3600]) == [1, 3602]
assert len(redials(20, [])) == len(relay.WAITS)
print("every dial counts against the hourly limit, even a refusal")
