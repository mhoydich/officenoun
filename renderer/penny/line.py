"""the page, with one line lit up.   python3 line.py out.png LINE [first pencil line] [@names in pencil...]   (names are in page1.json)"""
import sys, json
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from serious import *
NAMES = json.load(open('/tmp/live/renderer/penny/page1.json')); hi = int(sys.argv[2]); at = int(sys.argv[3]) if len(sys.argv) > 3 else 0
free = [i for i in range(at, 51) if str(i) not in NAMES]; save(page([NAMES.get(str(i + 1)) for i in range(50)], hi, pencil=dict(zip(free, sys.argv[4:]))), sys.argv[1])
