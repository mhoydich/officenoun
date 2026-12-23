"""the page, with one line lit up.   python3 line.py out.png LINE   (names are in page1.json)"""
import sys, json
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from serious import *
NAMES = json.load(open('/tmp/live/renderer/penny/page1.json')); hi = int(sys.argv[2])
save(page([NAMES.get(str(i + 1)) for i in range(50)], hi), sys.argv[1])
