"""the same building, as a mountain, in japanese.   python3 rooms_ja.py -> /tmp/climb/{building.png,rooms.json}"""
import sys, json
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/tour']
import calls
T0 = calls.T; F = 'Noto Sans CJK JP'; NUM = '一 二 三 四 五 六 七 八 九 十 十一 十二 十三'.split()
JA = {'the garage': '登山口', 'the lobby': 'ロビー', 'the print room': '印刷室', 'the break room': '休憩室', 'the short meeting': '短い会議', 'the other meeting': '長い会議', 'the fishbowl': '金魚鉢', 'the pets department': 'ペット課', 'the greenhouse': '温室', 'grievances': '苦情係', 'the tv studio': 'テレビ室', 'the vault': '金庫', 'the moon desk': 'お月見係', 'not a floor': '地図にない階',
      'reserved': '歓迎', 'WHO': 'TOMOYA様', 'JOB': '登る係', 'minute': '開始から', 'security': '警備', 'sales': '営業', 'nights': '夜勤', 'be brief.': '手短に。'}
def T(x, y, s, z, w, c, anchor='start', **k):
    if s == '1' and z == 66: s, z, k = '1分', 58, {}
    elif z > 100 and s in [str(i) for i in range(1, 14)]: return f'<g transform="rotate({(-1.6, 1.4)[int(s) % 2]} 165 {y-68})"><rect x="50" y="{y-112}" width="236" height="88" rx="8" fill="#5a3218"/><rect x="44" y="{y-118}" width="236" height="88" rx="8" fill="#b9743a"/>' + T0(162, y - 54, NUM[int(s) - 1] + '合目', 60 if int(s) < 11 else 50, 900, '#fff3d6', 'middle', fam=F) + '</g>'
    elif z > 100 and s == 'g': return ''
    elif s in JA: s = JA[s]; z = z * (.9 if z < 60 else .92); k = {}; y -= 2
    elif not any(ord(ch) > 0x2e80 for ch in s): return T0(x, y, s, z, w, c, anchor, **k)
    return T0(x, y, s, round(z), 900, c, anchor, fam=F)
calls.T = T; sys.argv = ['rooms.py', '/tmp/live/renderer/tour/tomoya.json']; json.dump({'name': 'TOMOYA', 'short': 'WHO', 'job': 'JOB'}, open(sys.argv[1], 'w'))
src = open('/tmp/live/renderer/tour/rooms.py').read().replace('/tmp/tour/', '/tmp/climb/')
rail = "''.join(f'<rect x=\"92\" y=\"{y+q*70+22}\" width=\"146\" height=\"13\" rx=\"5\" fill=\"#6e4a2a\"/>' for q in range(8)) + ''.join(f'<rect x=\"{q}\" y=\"{y}\" width=\"16\" height=\"{FH}\" fill=\"#8a5d34\"/>' for q in (84, 230))"
a = "R(40, y, 10, FH, '#1d2a55'), R(SX - 70, y, 10, FH, '#1d2a55')"; assert src.count(a) == 1; src = src.replace(a, a + ', ' + rail)
for u, w in (("y0-138}V{y0}", "y0-290}V{y0}"), ("T(712, y0 - 150, 'office noun'", "T(712, y0 - 302, 'office noun'")): assert src.count(u) == 1, u; src = src.replace(u, w)
exec(compile(src, 'rooms.py', 'exec'), {'__name__': '__main__', '__file__': 'rooms.py'})
