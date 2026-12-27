#!/usr/bin/env python3
"""python3 rehearse.py · a show that breaks on purpose, and somebody at the other end with a stopwatch. five and a half
minutes, on this machine only: nothing goes to pump.fun. it needs ffmpeg and the real show for its pieces.

a minute in, the show stops answering for two minutes and ten seconds. at five minutes the other end stops listening.
what to look for: "longest quiet" under a second, one unbroken row of frames, and a relay that notices and stops."""
import http.server, os, signal, socketserver, subprocess, sys, tempfile, threading, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
REAL = "https://live.officenoun.pages.dev/live/floor/%d.ts"
GONE, STOP_LISTENING, T0 = (60, 190), 300, time.time()
say = lambda *a: print("%6.1f" % (time.time() - T0), *a, flush=True)


class Show(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        n = int(self.path.strip("/").split(".")[0])
        if GONE[0] < time.time() - T0 < GONE[1]:
            time.sleep(6)
            self.send_response(503)
            self.end_headers()
            return
        try:
            b = urllib.request.urlopen(urllib.request.Request(REAL % n, headers={"User-Agent": "office-relay/2"}), timeout=20).read()
        except Exception:
            self.send_response(404)
            self.end_headers()
            return
        self.send_response(200)
        self.send_header("content-length", str(len(b)))
        self.end_headers()
        try:
            self.wfile.write(b)
        except OSError:
            pass

    def log_message(self, *a):
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


got_file = os.path.join(tempfile.mkdtemp(), "got.flv")
threading.Thread(target=Server(("127.0.0.1", 8897), Show).serve_forever, daemon=True).start()
other = subprocess.Popen(["ffmpeg", "-v", "error", "-listen", "1", "-i", "rtmp://127.0.0.1:19350/live/k", "-c", "copy", "-f", "flv", "-flush_packets", "1", "pipe:1"], stdout=subprocess.PIPE)
time.sleep(1)
relay = subprocess.Popen([sys.executable, "-u", os.path.join(HERE, "relay.py")], env={**os.environ, "OUT": "rtmp://127.0.0.1:19350/live/k", "SHOW": "http://127.0.0.1:8897/%d.ts"}, stdout=subprocess.PIPE, text=True)
threading.Thread(target=lambda: [say("relay:", l.strip()) for l in relay.stdout], daemon=True).start()
last, quiet, got, deaf = None, 0, 0, False
with open(got_file, "wb") as f:
    while relay.poll() is None:
        if not deaf and time.time() - T0 > STOP_LISTENING:
            os.kill(other.pid, signal.SIGSTOP)
            deaf = True
            say("the other end stops listening. longest quiet before that: %.2f s" % quiet)
        if deaf:
            time.sleep(0.5)
            continue
        d = os.read(other.stdout.fileno(), 65536)
        if not d:
            break
        t = time.time()
        f.write(d)
        got += len(d)
        if last and got > 300000:
            quiet = max(quiet, t - last)
        last = t
say("the relay ended with", relay.wait())
os.kill(other.pid, signal.SIGKILL)
p = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "packet=codec_type,dts_time", "-of", "csv=p=0", got_file], capture_output=True, text=True)
v = [float(l.split(",")[1]) for l in p.stdout.splitlines() if l.startswith("video")]
steps = [b - a for a, b in zip(v, v[1:])]
print(len(v), "frames in", round(v[-1] - v[0], 1), "seconds. the longest step between two is %.3f s and the shortest %.3f s" % (max(steps), min(steps)))
