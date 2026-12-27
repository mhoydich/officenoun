#!/usr/bin/env python3
"""python3 check.py · does the relay's clock put any piece after any other without a break? no network, no ffmpeg."""
import os, sys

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

there = "rtmps://example.invalid:443/live/made-up-key-123"
for said in (f"Error opening output file {there}.", "[rtmp] no answer about made-up-key-123", f"[out#0/flv] Error opening output '{there}': refused", "rtmps://somewhere.else/live/another-one"):
    assert "made-up" not in relay.hush(said, there) and "another-one" not in relay.hush(said, there), "the key stays out of the log"
print("the key stays out of the log")
