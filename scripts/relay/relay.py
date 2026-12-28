#!/usr/bin/env python3
"""Carries the office's show to a live stream address, on one line that stays open.

    OUT='rtmps://…/the-key' python3 relay.py              it stops if the other end hangs up
    OUT='rtmps://…/the-key' REDIAL=6 python3 relay.py     it dials again, at most six times an hour

Every six-second piece of the show has a number that comes from the clock, so this asks for them one
by one instead of following the playlist. It keeps about a minute in hand. If it ever runs out, the
line doesn't go quiet: the last minute goes round again, with its times moved on, until there's
something new. If stalls, redials, or a slow line ever leave it more than three minutes behind the
clock, it skips ahead to the live edge instead of walking into the server's 20-minute window cutoff.
If the other end hangs up, or stops listening, it says so and stops, unless REDIAL says
how many times an hour it may dial again. Then it dials the same number straight away, the way any
streaming program does, and gives up after three minutes of nobody answering.
"""
import collections, os, queue, re, signal, subprocess, sys, threading, time, urllib.request

START, SEG, IN_HAND = 1797940800, 6, 11
URL = os.environ.get("SHOW", "https://live.officenoun.pages.dev/live/floor/%d.ts")
DEAF = 30  # a piece takes six seconds to hand over. if it takes this long, nobody's taking it
BEHIND = 30  # pieces (three minutes) behind the clock: skip ahead instead of walking into the server's 20-minute 404 wall
REDIAL = int(os.environ.get("REDIAL") or 0)  # times an hour. nought is never
WAITS, ANSWERED = [1, 2, 4, 8, 15, 30, 30, 30, 30, 30], 20  # seconds between tries, and how long a line has to last to count as answered
pieces, stop = queue.Queue(maxsize=IN_HAND - 1), threading.Event()


def say(*a):
    try:
        print(time.strftime("%H:%M:%S"), *a, flush=True)
    except OSError:  # nobody's reading the log any more. the show goes on
        pass


def hush(line, out):
    """what ffmpeg said, without the address. it reads the whole thing out when it can't get through, and the key's at the end of it"""
    key = out.rstrip("/").rsplit("/", 1)[-1]
    line = line.replace(out, "(the address)")
    line = line.replace(key, "(the key)") if len(key) > 5 else line
    return re.sub(r"rtmps?://[^\s'\"]+", "(the address)", line).strip()[:200]


def mutter(pipe, out):
    for n, line in enumerate(pipe):
        if n < 20:
            say("ffmpeg:", hush(line.decode("utf-8", "replace"), out))


slowest = [0.0]


def playable(b):
    """Reject damaged Floor pieces before they enter the queue or the replay buffer."""
    if not b or len(b) % 188:
        return False
    picture = sound = False
    for o in range(0, len(b), 188):
        kind = b[o + 3] >> 4 & 3
        if b[o] != 0x47 or b[o + 1] & 0x80 or not kind:
            return False
        p = o + 4
        if kind & 2:
            p += 1 + b[p]
            if p > o + 188 or (kind & 1 and p == o + 188):
                return False
        if not (kind & 1 and b[o + 1] & 0x40):
            continue
        # The clock below needs the complete PES timestamps in this packet.
        if p + 4 > o + 188:
            return False
        if b[p:p + 3] != b"\0\0\1" or not 0xC0 <= b[p + 3] <= 0xEF:
            continue
        if p + 9 > o + 188:
            return False
        flags = b[p + 7] >> 6
        size = 10 if flags == 3 else 5
        if not flags & 2 or b[p + 8] < size or p + 9 + size > o + 188:
            return False
        if b[p + 3] >= 0xE0:
            picture = True
        else:
            sound = True
    return picture and sound


def fetch(n, until):
    """one piece, asked for once a second until it's too late to be any use"""
    began = time.time()
    while not stop.is_set():
        try:
            with urllib.request.urlopen(urllib.request.Request(URL % n, headers={"User-Agent": "office-relay/2"}), timeout=8) as r:
                b = r.read()
            if playable(b):
                slowest[0] = max(slowest[0], time.time() - began)
                return b
            why = "not a whole piece"
        except Exception as e:
            why = str(e)[:80]
        if time.time() > until:
            say("piece", n, "never came:", why)
            return None
        time.sleep(1)


def ahead(n, now, held=0):
    """if the relay has fallen too far behind the clock, the newer piece to skip to (or n if it's still close enough)"""
    live = int((now - START) // SEG)
    if live - n <= BEHIND:
        return n
    return live - max(1, IN_HAND - max(0, min(held, IN_HAND - 1)))


def fill():
    n = int((time.time() - START) // SEG) - IN_HAND
    while not stop.is_set():
        now = time.time()
        jumped = ahead(n, now, pieces.qsize())
        if jumped > n:
            say("fell", int((now - START) // SEG - n) * SEG, "seconds behind - jumping from piece", n, "to", jumped)
            n = jumped
        air = START + (n + 1) * SEG  # when it can be asked for
        time.sleep(max(0, air + 0.5 - time.time()))
        b = fetch(n, air + SEG * (IN_HAND - 1))
        dropped = False
        while b and not stop.is_set():
            if ahead(n, time.time(), pieces.qsize()) > n:
                dropped = True
                break
            try:
                pieces.put((n, b), timeout=1)
                break
            except queue.Full:
                pass
        if not dropped:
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
        if first is None:
            return b""  # no picture in it, so there's nowhere to put it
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


def dial(out):
    line = subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostats", "-re", "-f", "mpegts", "-i", "pipe:0", "-map", "0:v:0", "-map", "0:a:0", "-c", "copy", "-flvflags", "no_duration_filesize", "-f", "flv", out], stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    threading.Thread(target=mutter, args=(line.stderr, out), daemon=True).start()
    return line


class Call:
    """One line to the other end, from the moment it's dialed until somebody lets go of it."""

    def __init__(self, out):
        self.line, self.clock, self.began, self.since, self.deaf = dial(out), Clock(), time.time(), 0.0, False
        threading.Thread(target=self.listen, daemon=True).start()

    def listen(self):  # if one piece takes half a minute to hand over, the other end has stopped listening
        while self.line.poll() is None:
            since = self.since
            if since and time.time() - since > DEAF:
                self.deaf = True
                self.line.kill()
                return
            time.sleep(1)

    def hand(self, b):
        """true if they took it"""
        b = self.clock.set(b)
        if not b:
            return True
        self.since = time.time()
        try:
            self.line.stdin.write(b)
            self.line.stdin.flush()
        except OSError:
            return False
        self.since = 0.0
        return self.line.poll() is None

    def lasted(self):
        return time.time() - self.began

    def end(self):
        self.line.kill()  # first, or closing the pipe waits for it to finish what it's got
        try:
            self.line.stdin.close()
        except OSError:
            pass
        self.line.wait()
        return "the other end stopped listening" if self.deaf else "the other end hung up"


def quits(*_):
    raise KeyboardInterrupt


def main():
    out = os.environ["OUT"]
    for s in (signal.SIGINT, signal.SIGTERM):  # started in the background, it wouldn't hear the first one otherwise
        signal.signal(s, quits)
    threading.Thread(target=fill, daemon=True).start()
    ready = time.time() + SEG * IN_HAND
    while pieces.qsize() < IN_HAND - 2 and (time.time() < ready or pieces.empty()):
        time.sleep(0.2)
    call, told, minute, again, round_again = Call(out), 0, collections.deque(maxlen=10), 0, 0
    calls, tries, gone, n = collections.deque(), 0, 0.0, 0  # dial times, tries since the last good line, when that line went
    say("on air")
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
            taken = call.hand(b)
            if taken and tries and call.lasted() > ANSWERED:
                say("they picked up again. quiet for", int(call.began - gone), "seconds, dialed", tries, "times. that's", len(calls), "this hour")
                tries, told = 0, 0  # report a fresh heartbeat as soon as the line is back
            if taken:
                if time.time() - told > 600:
                    lag = max(0, int(time.time() - (START + n * SEG))) if n else 0
                    say("up", int(call.lasted() // 60), "minutes, piece", n, "(%d s behind)" % lag, "and", pieces.qsize(), "in hand. slowest piece %.1f s." % slowest[0], round_again, "went round again")
                    told, slowest[0] = time.time(), 0.0
                continue
            why, lasted = call.end(), call.lasted()
            while calls and time.monotonic() - calls[0] >= 3600:
                calls.popleft()
            if not REDIAL or len(calls) >= REDIAL or tries >= len(WAITS):
                say(why, "after", int(lasted // 60), "minutes.", "not dialing again." if not REDIAL else "that's enough for one hour. stopping." if len(calls) >= REDIAL else "nobody's answering. stopping.")
                break
            if not tries:
                gone = time.time()
                say(why, "after", int(lasted // 60), "minutes. dialing again.")
            time.sleep(WAITS[tries])
            tries += 1
            # A short or refused call still used a dial. Never issue extra
            # starts just because the receiver didn't stay for 20 seconds.
            calls.append(time.monotonic())
            say("reconnect attempt", tries)
            call = Call(out)
    except KeyboardInterrupt:
        call.end()
        say("stopped after", int(call.lasted() // 60), "minutes.")
    stop.set()
    sys.exit(1)


if __name__ == "__main__":
    main()
