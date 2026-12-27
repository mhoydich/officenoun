#!/usr/bin/env python3
"""python3 redial.py · somebody at the other end who keeps hanging up. two and a half minutes, on this machine only.

they hang up after forty seconds and take three seconds to come back. then they stop listening, without hanging up.
what to look for: two lines that say they picked up again, and a good picture on each of the three calls."""
import os, signal, subprocess, sys, tempfile, threading, time

HERE, T0, D = os.path.dirname(os.path.abspath(__file__)), time.time(), tempfile.mkdtemp()
say = lambda *a: print("%6.1f" % (time.time() - T0), *a, flush=True)
AT = "rtmp://127.0.0.1:19351/live/k"


def pick_up(i):
    say("the other end picks up, call", i)
    return subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-listen", "1", "-i", AT, "-c", "copy", "-f", "flv", os.path.join(D, "%d.flv" % i)], stdin=subprocess.DEVNULL)


one = pick_up(1)
time.sleep(1)
relay = subprocess.Popen([sys.executable, "-u", os.path.join(HERE, "relay.py")], env={**os.environ, "OUT": AT, "REDIAL": "6"}, stdout=subprocess.PIPE, text=True)
lines = []
threading.Thread(target=lambda: [(lines.append(l), say("relay:", l.strip())) for l in relay.stdout], daemon=True).start()
while not any("on air" in l for l in lines):
    time.sleep(0.2)
time.sleep(40)
say("the other end hangs up")
one.kill()
time.sleep(3)
two = pick_up(2)
time.sleep(45)
say("the other end stops listening, and somebody else picks up when it's dialed again")
os.kill(two.pid, signal.SIGSTOP)
while sum("dialing again" in l for l in lines) < 2 and relay.poll() is None:
    time.sleep(0.2)
os.kill(two.pid, signal.SIGKILL)
three = pick_up(3)
time.sleep(34)
relay.send_signal(signal.SIGINT)
relay.wait(15)
time.sleep(2)
three.kill()
for i in (1, 2, 3):
    p = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "packet=codec_type,dts_time", "-of", "csv=p=0", os.path.join(D, "%d.flv" % i)], capture_output=True, text=True)
    v = [float(l.split(",")[1]) for l in p.stdout.splitlines() if l.startswith("video")]
    print("call", i, len(v), "frames,", round(v[-1] - v[0], 1) if v else 0, "seconds, longest step %.3f s" % max([b - a for a, b in zip(v, v[1:])] or [0]))
