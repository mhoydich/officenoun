#!/usr/bin/env python3
"""Carries the office's show to a live stream address, on one line that stays open.

    OUT='rtmps://…/the-key' python3 relay.py

Every six-second piece of the show has a number that comes from the clock, so this asks for them one
by one instead of following the playlist. It keeps about a minute in hand. If it ever runs out, the
line doesn't go quiet: the last minute goes round again, with its times moved on, until there's
something new. If the other end hangs up, or stops listening, it says so and stops. It never dials
again by itself: on pump.fun every new start is a notification on every follower's phone.
"""
import collections, os, queue, subprocess, sys, threading, time, urllib.request

START, SEG, IN_HAND = 1797940800, 6, 11
URL = os.environ.get("SHOW", "https://live.officenoun.pages.dev/live/floor/%d.ts")
DEAF = 30  # a piece takes six seconds to hand over. if it takes this long, nobody's taking it
pieces, stop = queue.Queue(maxsize=IN_HAND - 1), threading.Event()
say = lambda *a: print(time.strftime("%H:%M:%S"), *a, flush=True)
slowest = [0.0]


def fetch(n, until):
    """one piece, asked for once a second until it's too late to be any use"""
    began = time.time()
    while not stop.is_set():
        try:
            with urllib.request.urlopen(urllib.request.Request(URL % n, headers={"User-Agent": "office-relay/2"}), timeout=8) as r:
                b = r.read()
            if len(b) > 188 and len(b) % 188 == 0 and b[0] == 0x47:
                slowest[0] = max(slowest[0], time.time() - began)
                return b
            why = "not a whole piece"
        except Exception as e:
            why = str(e)[:80]
        if time.time() > until:
            say("piece", n, "never came:", why)
            return None
        time.sleep(1)


def fill():
    n = int((time.time() - START) // SEG) - IN_HAND
    while not stop.is_set():
        air = START + (n + 1) * SEG  # when it can be asked for
        time.sleep(max(0, air + 0.5 - time.time()))
        b = fetch(n, air + SEG * (IN_HAND - 1))
        while b and not stop.is_set():
            try:
                pieces.put((n, b), timeout=1)
                break
            except queue.Full:
                pass
        n += 1


class Clock:
    """Puts each piece where the last one ended: its times, and the counters on its packets.
    So any piece can follow any other, and whoever's receiving sees one unbroken show."""

    def __init__(self):
        self.end, self.count = 10 * 90000, {}

    def set(self, piece):
        b, marks, first, count = bytearray(piece), [], None, self.count
        for o in range(0, len(b), 188):
            pid, kind, p = (b[o + 1] & 0x1F) << 8 | b[o + 2], b[o + 3] >> 4 & 3, o + 4
            if kind & 1:
                count[pid] = (count.get(pid, 15) + 1) & 15
            b[o + 3] = b[o + 3] & 0xF0 | count.get(pid, 0)
            if kind & 2:
                if b[p] >= 7 and b[p + 1] & 0x10:
                    marks.append((p + 2, 1))
                p += 1 + b[p]
            if kind & 1 and b[o + 1] & 0x40 and b[p : p + 3] == b"\0\0\1" and 0xC0 <= b[p + 3] <= 0xEF:
                has = b[p + 7] >> 6
                if has & 2:
                    marks.append((p + 9, 0))
                if has == 3:
                    marks.append((p + 14, 0))
                if first is None and b[p + 3] >= 0xE0:
                    first = self.read(b, p + (14 if has == 3 else 9))
        move = self.end - first
        for p, pcr in marks:
            if pcr:
                v = (int.from_bytes(b[p : p + 4], "big") << 1 | b[p + 4] >> 7) + move & 0x1FFFFFFFF
                b[p : p + 4], b[p + 4] = (v >> 1).to_bytes(4, "big"), b[p + 4] & 0x7F | (v & 1) << 7
            else:
                v = self.read(b, p) + move & 0x1FFFFFFFF
                b[p : p + 5] = bytes((b[p] & 0xF0 | v >> 29 & 14 | 1, v >> 22 & 255, v >> 14 & 254 | 1, v >> 7 & 255, v << 1 & 254 | 1))
        self.end += SEG * 90000
        return bytes(b)

    @staticmethod
    def read(b, p):
        return (b[p] >> 1 & 7) << 30 | (b[p + 1] << 7 | b[p + 2] >> 1) << 15 | b[p + 3] << 7 | b[p + 4] >> 1


def main():
    out = os.environ["OUT"]
    threading.Thread(target=fill, daemon=True).start()
    ready = time.time() + SEG * IN_HAND
    while pieces.qsize() < IN_HAND - 2 and (time.time() < ready or pieces.empty()):
        time.sleep(0.2)
    line = subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostats", "-re", "-f", "mpegts", "-i", "pipe:0", "-map", "0:v:0", "-map", "0:a:0", "-c", "copy", "-flvflags", "no_duration_filesize", "-f", "flv", out], stdin=subprocess.PIPE)
    began, told, clock, handing, deaf = time.time(), 0, Clock(), [0.0], [False]
    minute, again, round_again = collections.deque(maxlen=10), 0, 0

    def listen():  # if one piece takes half a minute to hand over, the other end has stopped listening
        while not stop.wait(1):
            if handing[0] and time.time() - handing[0] > DEAF:
                deaf[0] = True
                line.kill()
                return

    threading.Thread(target=listen, daemon=True).start()
    say("on air")
    n = 0
    try:
        while True:
            try:
                n, b = pieces.get_nowait()
                if again:
                    say("back to the show at piece", n, "after", again * SEG, "seconds of the last minute")
                minute.append(b)
                again = 0
            except queue.Empty:
                if not again:
                    say("nothing in hand after piece", n, "- the last minute goes round again")
                b = minute[again % len(minute)]
                again += 1
                round_again += 1
            handing[0] = time.time()
            line.stdin.write(clock.set(b))
            line.stdin.flush()
            handing[0] = 0.0
            if line.poll() is not None:
                raise BrokenPipeError
            if time.time() - told > 600:
                say("up", int((time.time() - began) // 60), "minutes, piece", n, "and", pieces.qsize(), "in hand. slowest piece %.1f s." % slowest[0], round_again, "went round again")
                told, slowest[0] = time.time(), 0.0
    except (BrokenPipeError, KeyboardInterrupt) as e:
        stop.set()
        try:
            line.stdin.close()
        except OSError:
            pass
        why = "stopped" if isinstance(e, KeyboardInterrupt) else "the other end stopped listening" if deaf[0] else "the other end hung up"
        say(why, "after", int((time.time() - began) // 60), "minutes. not dialing again.")
        sys.exit(1)


if __name__ == "__main__":
    main()
