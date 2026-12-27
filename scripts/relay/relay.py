#!/usr/bin/env python3
"""Carries the office's show to a live stream address, on one line that stays open.

    OUT='rtmps://…/the-key' python3 relay.py

Every six-second piece of the show has a number that comes from the clock, so this asks for them one
by one instead of following the playlist. It keeps about half a minute in hand. If a piece is late or
missing it asks again, and if it never comes it goes on to the next one, and the line to the other end
is never let go of. If the other end hangs up, it says so and stops. It never dials again by itself:
on pump.fun every new start is a notification on every follower's phone.
"""
import os, queue, subprocess, sys, threading, time, urllib.request

START, SEG, IN_HAND = 1797940800, 6, 5
URL = os.environ.get("SHOW", "https://live.officenoun.pages.dev/live/floor/%d.ts")
OUT = os.environ["OUT"]
pieces, stop = queue.Queue(maxsize=IN_HAND - 1), threading.Event()
say = lambda *a: print(time.strftime("%H:%M:%S"), *a, flush=True)


def fetch(n, until):
    """one piece, asked for once a second until it's too late to be any use"""
    while not stop.is_set():
        try:
            with urllib.request.urlopen(urllib.request.Request(URL % n, headers={"User-Agent": "office-relay/1"}), timeout=8) as r:
                b = r.read()
            if len(b) > 188 and len(b) % 188 == 0 and b[0] == 0x47:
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


def main():
    threading.Thread(target=fill, daemon=True).start()
    first = pieces.get()
    while pieces.qsize() < IN_HAND - 2:
        time.sleep(0.2)
    line = subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostats", "-re", "-f", "mpegts", "-i", "pipe:0", "-map", "0:v:0", "-map", "0:a:0", "-c", "copy", "-flvflags", "no_duration_filesize", "-f", "flv", OUT], stdin=subprocess.PIPE)
    began, told = time.time(), 0
    say("on air")
    try:
        n, b = first
        while True:
            line.stdin.write(b)
            if time.time() - told > 600:
                say("up", int((time.time() - began) // 60), "minutes, piece", n, "and", pieces.qsize(), "in hand")
                told = time.time()
            while True:
                try:
                    n, b = pieces.get(timeout=5)
                    break
                except queue.Empty:
                    if line.poll() is not None:
                        raise BrokenPipeError
    except (BrokenPipeError, KeyboardInterrupt) as e:
        stop.set()
        try:
            line.stdin.close()
        except OSError:
            pass
        say("the other end hung up" if isinstance(e, BrokenPipeError) else "stopped", "after", int((time.time() - began) // 60), "minutes. not dialing again.")
        sys.exit(1)


if __name__ == "__main__":
    main()
