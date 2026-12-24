"""counts what the annual report says, and writes data.json. nothing in it is typed by hand but the list of things that went wrong.
   python3 measure.py        (needs /tmp/fauc for the site's history and /tmp/live for the channel's)"""
import json, os, re, subprocess as sp, datetime as dt, urllib.request as u
HERE = os.path.dirname(os.path.abspath(__file__)); D = json.load(open(HERE + '/data.json')); PT = dt.timezone(dt.timedelta(hours=-8)); now = dt.datetime.now(PT)
sh = lambda c, d: sp.run(c, shell=True, cwd=d, capture_output=True, text=True).stdout
def get(p): return u.urlopen(u.Request(p, headers={'user-agent': 'officenoun.xyz annual report'}), timeout=60).read().decode()
sh('git fetch -q origin main:refs/remotes/origin/main', '/tmp/fauc')
log = lambda ref, d: [l.split('|', 1) for l in sh(f'TZ=America/Los_Angeles git log {ref} --since=2026-11-11T00:00:00-08:00 --format="%ad|%s" --date=format-local:"%m-%d"', d).splitlines() if '|' in l and not l.split('|', 1)[1].startswith('Merge branch')]
done = {re.sub(r' \(#\d+\)$', '', s): d for d, s in reversed(log('origin/main', '/tmp/fauc') + log('HEAD', '/tmp/live'))}      # one thing, however many times it was written down
RIGHT = re.compile(r"tidier|\bfix|correct|gets? its own|goes back|nobody gets|no more dotted|fits what|fits its words|label fit|room for the|room in the|inside its bubble|, smaller|, lighter|a lighter file|straighter|the right |without the coin|head back|raise the string|not on\b|a place that answers|not the people|not named as|so say so|says what .* is\b|what's really|counts from the books|can say it's paused|comes from the sign|timer|we never message|wait until|every accent|say what happened|how long it takes|holds more people|because it says|used to|stopped, fresh", re.I)
fixes = sorted(s for s in done if RIGHT.search(s) and not re.search("would you fix|really behind", s)); made = {}
C = ['KT1QUWUbYFM7f47ZyUtXjxJVUv7GmeboUA6p', 'KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5', 'KT1Ukzf4NfxjotdzXBRUvC3qtC2jgT4H5cie']; rows = [r for c in C for r in json.loads(get(f'https://api.tzkt.io/v1/tokens?contract={c}&limit=1000&select=totalSupply,firstTime'))]; tok = [int(r['totalSupply']) for r in rows]
day = lambda z: dt.datetime.fromisoformat(z.replace('Z', '+00:00')).astimezone(PT).strftime('%m-%d')
for d in list(done.values()) + [day(r['firstTime']) for r in rows]: made[d] = made.get(d, 0) + 1      # things finished that day: changes to the place, and drawings minted
site = lambda p: json.loads(sh(f'git show origin/main:{p}', '/tmp/fauc')); sp_n = len(site('data/receipts.json'))
D.update(days=51, pages=get('https://officenoun.xyz/sitemap.xml').count('<loc>'), drawings=len(tok), copies=sum(tok), specials=sp_n, presents=sp_n, coins=len(site('public/market/coins.json')['coins']),
         films=len([f for f in os.listdir('/tmp/live/public/live/clips') if f.endswith('.mp4')]), air_hours=int((min(now, dt.datetime(2027, 1, 1, tzinfo=PT)) - dt.datetime(2026, 12, 22, 20, 28, tzinfo=PT)).total_seconds() // 3600),
         fixes=round(len(fixes) / len(done), 3), made=dict(sorted(made.items())), measured=now.strftime('%Y-%m-%d %H:%M PT'))
json.dump(D, open(HERE + '/data.json', 'w'), indent=1, ensure_ascii=False)
print({k: v for k, v in D.items() if k not in ('wrong', 'made')}); print(len(done), 'things;', len(fixes), 'of them putting something right:'); print(' | '.join(f[:60] for f in fixes))
