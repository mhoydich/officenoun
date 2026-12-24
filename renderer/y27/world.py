"""the page's own copy of the map: squares by midnight, who's in each one, and a spot on the map for every time zone name a browser might give"""
import json, re, sys, zoneinfo
from datetime import datetime, timezone
sys.path[:0] = ['/tmp/live/renderer/y27']
from places import midnights, offset
G = json.load(open('grid-1.5.json')); P = {float(k): v for k, v in json.load(open('people.json')).items()}
m = midnights(); order = list(m); total = sum(P.values()); run = 0; ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
extra = sorted({z for r in G['lines'] for z in r if z is not None} - set(order), reverse=True); print('squares with no midnight of ours', extra)
zones = []
for o in order:
    run += P.get(o, 0); at = datetime.fromtimestamp(datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp() - o * 3600, timezone.utc)
    zones.append({'offset': o, 'at': at.strftime('%Y-%m-%dT%H:%MZ'), 'places': [p for p in m[o] if p not in ('havana', 'casablanca')], 'share': round(100 * P.get(o, 0) / total, 4), 'sofar': round(100 * run / total, 4)})
key = {o: ABC[i] for i, o in enumerate(order)}
rows = [''.join('.' if z is None else key[z] for z in r) for r in G['lines']]
def deg(v, d): return (-1 if v[0] == '-' else 1) * (int(v[1:1 + d]) + int(v[1 + d:3 + d]) / 60)
spots = {}
for l in open('/usr/share/zoneinfo/zone.tab'):
    if l.startswith('#'): continue
    _, c, z = l.rstrip('\n').split('\t')[:3]; a = re.match(r'([+-]\d+)([+-]\d+)$', c); lat, lon = deg(a[1], 2), deg(a[2], 3)
    spots[z] = [min(239, max(0, int((lon + 180) / 1.5))), min(88, max(0, int((78 - lat) / 1.5))), offset(z), z.split('/')[-1].replace('_', ' ').lower().replace('st johns', "st. john's").replace('sao paulo', 'são paulo').replace('ho chi minh', 'ho chi minh city').replace('kolkata', 'india')]
links = {}
for l in open('/usr/share/zoneinfo/tzdata.zi'):
    if l.startswith('L '): _, a, b = l.split(); links[b] = a
def real(z):
    n = 0
    while z in links and z not in spots and n < 5: z = links[z]; n += 1
    return z
old = {b: real(b) for b in links if b not in spots and real(b) in spots}
gone = [z for z in zoneinfo.available_timezones() if '/' in z and z not in spots and z not in old and not z.startswith(('Etc', 'posix', 'right', 'SystemV'))]; print('no spot for', gone[:20])
W = {'made': 'tz database ' + open('/usr/share/zoneinfo/tzdata.zi').readline().split()[-1], 'cols': 240, 'step': 1.5, 'top': 78, 'rows': rows, 'zones': zones, 'spots': spots, 'old': old}
json.dump(W, open('/tmp/wk/y27/world.json', 'w'), ensure_ascii=False, separators=(',', ':'))
import os, gzip; print(os.path.getsize('/tmp/wk/y27/world.json'), len(gzip.compress(open('/tmp/wk/y27/world.json', 'rb').read())), len(spots), len(old), zones[10], zones[32]); print(rows[30])
