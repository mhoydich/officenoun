"""night school, third shift"""
from school2 import *
import networkx as nx
KANTO = dict(tokyo=(35.68, 139.77), yokohama=(35.44, 139.64), kawasaki=(35.53, 139.70), chiba=(35.61, 140.12), omiya=(35.91, 139.62), kawagoe=(35.93, 139.49), kumagaya=(36.15, 139.39), takasaki=(36.32, 139.00), maebashi=(36.39, 139.06), utsunomiya=(36.56, 139.88), oyama=(36.31, 139.80), mito=(36.37, 140.47), tsuchiura=(36.08, 140.20), narita=(35.78, 140.32), choshi=(35.73, 140.83), togane=(35.56, 140.37), mobara=(35.43, 140.29), kisarazu=(35.38, 139.92), tateyama=(34.99, 139.86), kamogawa=(35.11, 140.10), odawara=(35.26, 139.16), atami=(35.10, 139.07), hiratsuka=(35.33, 139.35), fujisawa=(35.34, 139.49), yokosuka=(35.28, 139.67), hachioji=(35.66, 139.34), tachikawa=(35.70, 139.41), otsuki=(35.61, 138.94), kofu=(35.66, 138.57), ome=(35.79, 139.28), chichibu=(35.99, 139.09), kiryu=(36.41, 139.33), ashikaga=(36.34, 139.45), koga=(36.19, 139.70), kashiwa=(35.87, 139.98), kashima=(35.97, 140.64), nikko=(36.75, 139.60))
def slime(top):
    la = [v[0] for v in KANTO.values()]; lo_ = [v[1] for v in KANTO.values()]; y0, y1 = top + 60, 1600; sc = min(1380 / ((max(lo_) - min(lo_)) * .81), (y1 - y0) / (max(la) - min(la))); cx = 760 - ((max(lo_) + min(lo_)) / 2) * .81 * sc
    P = {k: (cx + b * .81 * sc, y0 + (max(la) - a) * sc) for k, (a, b) in KANTO.items()}; K = list(P); d = lambda a, b: math.dist(P[a], P[b]); G = nx.Graph()
    for i, a in enumerate(K):
        for b in K[i + 1:]:
            if all(max(d(a, c), d(b, c)) >= d(a, b) for c in K if c not in (a, b)): G.add_edge(a, b, w=d(a, b))
    for a, b in (('kisarazu', 'yokosuka'), ('choshi', 'kashima'), ('kofu', 'chichibu'), ('mito', 'kashima'), ('tateyama', 'kamogawa')): 
        if a != 'kisarazu': G.add_edge(a, b, w=d(a, b))
    if G.has_edge('kisarazu', 'yokosuka'): G.remove_edge('kisarazu', 'yokosuka')
    if G.has_edge('kisarazu', 'kawasaki'): G.remove_edge('kisarazu', 'kawasaki')
    if G.has_edge('kisarazu', 'yokohama'): G.remove_edge('kisarazu', 'yokohama')
    G.add_edge('kisarazu', 'chiba', w=d('kisarazu', 'chiba')); bc = nx.edge_betweenness_centrality(G, weight='w'); m = max(bc.values()); r = random.Random(4); o = []
    def vein(a, b, w, col, op=1):
        (x, y), (u, v) = a, b; n = max(3, int(math.dist(a, b) / 42)); pts = []
        nx_, ny = -(v - y), u - x; L = math.hypot(nx_, ny) or 1; ph = r.random() * 6
        for i in range(n + 1): t = i / n; k = math.sin(t * math.pi) * (math.sin(t * 7 + ph) * 10 + r.uniform(-5, 5)); pts.append((x + (u - x) * t + nx_ / L * k, y + (v - y) * t + ny / L * k))
        s = f'M{pts[0][0]:.1f} {pts[0][1]:.1f}' + ''.join(f'Q{pts[i][0]:.1f} {pts[i][1]:.1f} {(pts[i][0] + pts[i + 1][0]) / 2:.1f} {(pts[i][1] + pts[i + 1][1]) / 2:.1f}' for i in range(1, n)) + f'L{pts[-1][0]:.1f} {pts[-1][1]:.1f}'
        return D(s, 'none', f'stroke="{col}" stroke-width="{w:.1f}" stroke-linecap="round" opacity="{op}"')
    big, small, fine = [], [], []
    for (a, b) in G.edges:
        w = 9 + 30 * (bc.get((a, b), bc.get((b, a), 0)) / m) ** .7; st = r.getstate(); big.append(vein(P[a], P[b], w + 14, '#8a6410', .55)); r.setstate(st); small.append(vein(P[a], P[b], w, SUN)); r.setstate(st); fine.append(vein(P[a], P[b], max(2.5, w * .28), '#ffe08a'))
    for k, (x, y) in P.items():
        for _ in range(7): t = r.random() * 6.28; L = r.uniform(26, 62); big.append(vein((x, y), (x + L * math.cos(t), y + L * math.sin(t)), r.uniform(4, 9), '#c98f16', .8))
    o += big + small + fine + [O(round(x, 1), round(y, 1), 46 if k == 'tokyo' else 17, CREAM) + O(round(x, 1), round(y, 1), 30 if k == 'tokyo' else 8, CORAL if k == 'tokyo' else INK) for k, (x, y) in P.items()]
    x, y = P['tokyo']; o.append(R(x + 62, y - 100, 196, 66, INK, 'opacity=".9"') + T(x + 74, y - 50, 'tokyo', 64, 700, CREAM, sp=-1.5))
    return ''.join(o)
def paper(top):
    o = []; y0, y1 = 1640, top + 70; h = (y0 - y1) / 42; x, w = 64, 520
    for f in range(1, 43): y = y0 - f * h; o.append(D(f'M{x + (26 if f % 2 else 0)} {y + h}L{x + (0 if f % 2 else 26)} {y}H{x + w - (26 if f % 2 else 0)}L{x + w - (0 if f % 2 else 26)} {y + h}Z', [PAPER, '#cfdcff'][f % 2]))
    lab = [(7, 'a notebook. real paper gives up', CORAL), (10, 'the width of your hand', CREAM), (14, 'you, standing up', CREAM), (23, 'taller than any building', CREAM), (27, 'over mount everest', CREAM), (30, 'space', CREAM), (42, 'the moon, and then some', SUN)]
    for f, s, c in lab: y = y0 - (f - .5) * h; o.append(R(x + w + 8, y - 3, 74, 6, c) + T(x + w + 100, y + 17, str(f), 52, 600, c, fam='Plex') + T(x + w + 184, y + 16, s, 44, 700, c, sp=-1))
    return ''.join(o)
def hans(top):
    y = top + 60; o = [R(0, 1804 - 250, 1600, 250, '#e8a14a') if False else '']; o.append(R(690, y, 846, 560, '#14432f') + f'<rect x="690" y="{y}" width="846" height="560" fill="none" stroke="#b87b11" stroke-width="22"/>')
    o.append(f'<text x="1112" y="{y + 250}" font-family="Marker" font-size="210" fill="{PAPER}" text-anchor="middle">7 + 5</text>')
    for i in range(12): X, Y = 782 + (i % 6) * 132, y + 350 + i // 6 * 104; o.append(D(f'M{X - 30} {Y - 36}C{X - 44} {Y + 40} {X + 44} {Y + 40} {X + 30} {Y - 36}', 'none', S_(17, PAPER if i < 11 else SUN)))
    o.append(f'<image href="{N("horse-deepfried", "body-gold", "none", "square-black")}" x="20" y="{1804 - 250 - 620 + 250 - 230}" width="620" height="620" {PIX}/>')
    yy = 1804 - 230 - 250; o.append(f'<image href="{N("gnome", "body-red", "none", "square-blue")}" x="760" y="{yy - 40}" width="290" height="290" {PIX}/><image href="{N("chefhat", "body-teal", "tie-red", "square-red")}" x="1120" y="{yy - 40}" width="290" height="290" {PIX}/>')
    o.append(R(0, yy + 248, 1600, 10, INK)); return ''.join(o)
def eratos(top):
    cx, cy, r = 640, 2420, 1080; o = ['<clipPath id="ec"><rect width="1600" height="1650"/></clipPath><g clip-path="url(#ec)">']
    for i in range(-5, 9): X = cx + i * 124; o.append(R(X - 5, top + 10, 10, 1400, PAPER, 'opacity=".75"'))
    a = math.radians(21); o.append(O(cx, cy, r, MINT) + O(cx, cy, r, 'none', S_(10, INK)))
    P0 = lambda t, q: (cx + q * math.sin(t), cy - q * math.cos(t))
    for t in (0, a): x, y = P0(t, r); o.append(D(f'M{cx} {cy}L{x} {y}', 'none', f'stroke="{INK}" stroke-width="5" stroke-dasharray="4 18" stroke-linecap="round"'))
    L = 330; x0, y0 = P0(0, r); x1, y1 = P0(a, r); tx_, ty = P0(a, r + L); sx = x1 + L * math.tan(a) * .98
    o.append(R(x0 - 11, y0 - L, 22, L, INK) + D(f'M{x1} {y1}L{tx_} {ty}', 'none', S_(22, INK)))
    f = lambda t: P0(t, r - 6); sh = [f(a + (math.radians(6.2)) * i / 12) for i in range(13)]; o.append(D('M' + 'L'.join(f'{p:.1f} {q:.1f}' for p, q in sh), 'none', S_(26, RED)) + D(f'M{tx_} {ty}L{sh[-1][0]:.1f} {sh[-1][1]:.1f}', 'none', f'stroke="{RED}" stroke-width="7" stroke-dasharray="3 17" stroke-linecap="round"'))
    o.append('</g>' + T(x0 - 34, y0 - L + 44, 'syene: no shadow', 50, 700, INK, 'end', sp=-1) + T(tx_ + 60, ty + 20, 'alexandria:', 50, 700, INK, sp=-1) + T(tx_ + 60, ty + 72, '7.2 degrees', 50, 700, RED, sp=-1))
    return ''.join(o)
def turk(top):
    o = []; y = top + 70
    for i, (x, cab, who, head, sub) in enumerate(((64, '#a4561f', N('gnome', 'body-red', 'none', 'square-blue'), '1770', 'a machine, with a person inside'), (836, BLUE, N('robot', 'body-gold', 'none', 'square-red'), 'tonight', 'a desk, with a machine inside'))):
        w = 700; o.append(R(x, y + 330, w, 620, cab) + R(x + 40, y + 400, w - 80, 500, '#0b1533') + R(x - 14, y + 310, w + 28, 34, INK))
        if i == 0:
            for r_ in range(3):
                for c in range(12): o.append(R(x + 50 + c * 50, y + 254 + r_ * 19, 50, 19, [PAPER, INK][(r_ + c) % 2]))
            for q, c in ((120, CORAL), (270, SUN), (420, CORAL), (560, SUN)): o.append(D(f'M{x + q - 22} {y + 252}h44l-8 -20h-28zM{x + q - 12} {y + 232}l6 -46h12l6 46z', c) + O(x + q, y + 178, 17, c))
        else: o.append(D(f'M{x + 250} {y + 310}h200v-22a100 88 0 0 0 -200 0z', SUN) + O(x + 350, y + 186, 16, INK) + R(x + 230, y + 296, 240, 18, INK))
        for gx, gy, gr, c in ((130, 520, 74, SUN), (214, 636, 50, LIT)): 
            if i == 0: o.append(''.join(R(x + gx - 9, y + gy - gr - 16, 18, 30, c, f'transform="rotate({t} {x + gx} {y + gy})"') for t in range(0, 360, 36)) + O(x + gx, y + gy, gr, c) + O(x + gx, y + gy, gr * .38, '#0b1533'))
            else: o.append(''.join(R(x + 70 + (q % 4) * 40, y + 450 + q // 4 * 44, 22, 22, [SUN, CORAL, MINT, LIT][(q * 7) % 4]) for q in range(32)))
        o.append(f'<image href="{who}" x="{x + 300}" y="{y + 540}" width="360" height="360" {PIX}/>' + T(x, y + 140 - 30 if i == 0 else y + 110, head, 96, 700, INK, sp=-4) + T(x, y + 1024, sub, 44, 700, INK, sp=-1))
    return ''.join(o)
PER = [1.253, 1.664, 1.762, 1.875, 2.174, 2.913, 3.501, 4.289, 4.547, 4.987, 5.311, 5.323, 6.293, 6.650, 7.483, 8.397, 10.336, 11.645, 12.417, 13.080, 13.470, 16.750, 31.940, 65.800, 127.000]
def leavitt(top):
    r = random.Random(11); o = [O(r.randrange(1600), r.randrange(int(top), 1640), r.choice((1.5, 2, 3)), CREAM, f'opacity="{r.choice((.25, .4, .6))}"') for _ in range(260)]
    span = math.log10(127 / 1.253); top2 = top + 180; X = lambda p: 130 + 1300 * math.log10(p / 1.253) / span; Y = lambda p: 1510 - (1510 - top2) * math.log10(p / 1.253) / span
    o.append(D(f'M{X(1.0)} {Y(1.0)}L{X(165)} {Y(165)}', 'none', f'stroke="{LIT}" stroke-width="5" stroke-dasharray="3 16" stroke-linecap="round"'))
    for i, p in enumerate(PER):
        x, y = X(p), Y(p); z = 15 + 62 * (math.log10(p / 1.253) / span) ** 1.25; c = [SUN, CREAM, CORAL, PINK][i % 4] if p < 60 else SUN
        o.append(O(round(x, 1), round(y, 1), round(z * 1.75, 1), c, 'opacity=".16"') + D('M' + 'L'.join(f'{x + (z if k % 2 == 0 else z * .42) * math.cos(k * math.pi / 8 - math.pi / 2):.1f} {y + (z if k % 2 == 0 else z * .42) * math.sin(k * math.pi / 8 - math.pi / 2):.1f}' for k in range(16)) + 'Z', c))
    o.append(T(X(1.253) + 60, Y(1.253) + 74, 'blinks every day or so: dim', 42, 700, CREAM, sp=-1) + T(X(127) - 150, Y(127) + 14, 'blinks every 127 days: bright', 42, 700, SUN, 'end', sp=-1))
    return ''.join(o)
PL.update({
 'leavitt': lambda: frame(10, INK, CREAM, ['she had a desk job. she worked', 'out how far away the stars are.'], ['henrietta leavitt, harvard, 30 cents an hour. in 1912 she', 'lined up 25 stars: the slow blinkers are the bright ones.'], 'harvard circular 173. periods are hers', 'another day at the office', N('star-sparkles', 'body-purple', 'none', 'square-yellow-saturated'), leavitt),
 'slime': lambda: frame(11, INK, CREAM, ['no brain, no map, no meetings.', 'it drew the tokyo rail network.'], ['a slime mold, one single cell. scientists put oats where', 'the towns are, and it wired them up about as well.'], 'after tero et al., science, 2010. our drawing', 'officenoun.xyz/network', N('taxi', 'body-computerblue', 'none', 'square-red'), slime),
 'paper': lambda: frame(12, BLUE, CREAM, ['fold a sheet of paper 42', 'times. it reaches the moon.'], ['it doubles every time. our goal is a billion, and', "that's 15 doublings from here. nobody's promised us one."], 'a sheet is 0.1 mm. 2^42', 'officenoun.xyz', N('toiletpaper-full', 'body-red', 'none', 'square-black'), paper, ac=CORAL),
 'hans': lambda: frame(13, SUN, INK, ['berlin, 1904. a horse that', 'could do arithmetic. he was', 'reading their faces.'], ["if nobody in the room knew the answer, hans didn't", 'either. worth remembering when a bot agrees with you.'], 'pfungst, clever hans, 1907', 'pointcast.xyz/loom', N('robot', 'body-gold', 'none', 'square-red'), hans, ac=CORAL),
 'eratos': lambda: frame(14, SUN, INK, ['a librarian measured the whole', 'planet with a stick, a shadow', 'and some arithmetic.'], ['7.2 goes into 360 fifty times, so the earth is fifty', 'trips from one city to the other. another day at the office.'], 'eratosthenes, about 240 bc. angle exaggerated', 'officenoun.xyz', N('dictionary', 'body-green', 'pocket-pencil', 'square-black'), eratos, ac=CORAL),
 'turk': lambda: frame(15, '#ffd994', INK, ['in 1770 a machine played chess.', 'there was a person hiding in it.'], ['it toured for decades and beat napoleon.', 'we built ours the other way round.'], 'kempelen\'s automaton', 'pointcast.xyz/loom', N('bell', 'body-peachy-a', 'tie-red', 'square-black'), turk, ac=CORAL),
})
if __name__ == '__main__':
    out = sys.argv[1]; pick = sys.argv[2:]
    shoot([(PL[k](), W, H, f'/tmp/ns-{k}.png') for k in pick])
    for k in pick: Image.open(f'/tmp/ns-{k}.png').convert('RGB').quantize(220, dither=0).save(f'{out}/school-{k}.png')
