"""the rooms from the office tour, with nobody's name on the parking space -> rooms.json"""
import sys, json; sys.argv = ['x', '/tmp/live/renderer/tour/anybody.json']; sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/tour']
from rooms import *
out = []
for l, f in zip(LABEL, ROOMS): body, title, tc, who = f(); out.append(dict(l=l, title=title, tc=tc, who=who, body=''.join(body)))
json.dump(out, open('/tmp/wk/news/rooms.json', 'w')); print(len(out), sum(len(r['body']) for r in out))
