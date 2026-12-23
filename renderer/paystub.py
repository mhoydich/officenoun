"""a pay stub for christina, a day late, and the office knows it. gentle.   python3 paystub.py big.png small.png"""
import sys, math, random
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from candycane import *
W6, H6 = 1600, 2000; GRN, LIN, INK6, RD = '#dff0e2', '#a9d2b4', '#1f3b2d', '#c92c12'
def art():
    q = random.Random(61); o = [R(0, 0, W6, H6, '#2f6f6a')]
    # a tablecloth, for the pie
    for i in range(0, W6, 160): o.append(R(i, 0, 80, H6, '#37807a'))
    for j in range(0, H6, 160): o.append(f'<rect x="0" y="{j}" width="{W6}" height="80" fill="#ffffff" opacity=".07"/>')
    o += [f'<g transform="rotate(-1.4 800 1000)"><rect x="96" y="112" width="1430" height="1790" fill="#0d2b29" opacity=".35"/>', R(80, 90, 1430, 1790, GRN)]
    for y in range(90, 1880, 84): o.append(R(80, y, 1430, 42, '#eef8ef'))
    # tractor feed, down both sides
    for y in range(122, 1880, 62): o += [f'<circle cx="112" cy="{y}" r="13" fill="#2f6f6a"/><circle cx="1478" cy="{y}" r="13" fill="#2f6f6a"/>']
    o += [f'<path d="M146 90V1880M1444 90V1880" stroke="{LIN}" stroke-width="4" stroke-dasharray="12 12"/>']
    M = 200; E = 1390; P = 'DejaVu Sans Mono'
    row = lambda y, a, b, c=INK6, w=700, z=50: tx(M, y, a, z, P, w, c, 'start', -1.6) + tx(E, y, b, z, P, w, c, 'end', -1.6)
    o += [tx(M, 224, 'pay stub', 148, 'Jost', 700, INK6, 'start', -7), tx(E, 176, 'office noun', 48, 'Jost', 700, INK6, 'end', -1), tx(E, 230, 'december 2026', 40, 'Jost', 500, INK6, 'end', -.6), R(M, 274, E - M, 8, INK6)]
    o += [row(350, 'staff no.', '001'), row(420, 'name', 'christina'), row(490, 'desk', 'currency'), row(560, 'asked for', 'tuesday, 8:39 pm'), row(630, 'paid', 'wednesday', RD), R(M, 668, E - M, 4, INK6)]
    # the pie, still steaming, and the one who baked it. that's her head
    z = 17.2; nx, ny = 800 - 16 * z, 1318 - 32 * z
    o += [f'<rect x="{M}" y="716" width="{E-M}" height="{1318-716}" fill="#ffd9a8"/><rect x="{M}" y="1238" width="{E-M}" height="80" fill="#e6a765"/>']
    for x, d in ((332, 0), (1230, 1)):
        for k in range(3): o.append(f'<path d="M{x+k*42} {1040-k*30}q-26 -44 0 -88t0 -88" fill="none" stroke="#fff6e2" stroke-width="15" stroke-linecap="round" opacity="{.85-.2*k}"/>')
    o += [f'<image href="{PIE}" x="{nx:.0f}" y="{ny:.0f}" width="{32*z:.0f}" height="{32*z:.0f}" {PIX}/>', f'<rect x="{M}" y="716" width="{E-M}" height="{1318-716}" fill="none" stroke="{INK6}" stroke-width="6"/>']
    o += [row(1408, 'gross pay', 'one pie'), row(1478, 'less, for lateness', 'one slice (ours)', RD), R(M, 1512, E - M, 4, INK6), row(1596, 'net pay', 'one pie, warm', INK6, 700, 66), R(M, 1626, E - M, 8, INK6)]
    o += [tx(M, 1706, 'our board lost your note. that was us, not you.', 47, 'Jost', 500, INK6, 'start', -.8), tx(M, 1766, 'happy birthday, from the signing desk.', 47, 'Jost', 500, INK6, 'start', -.8), tx(E, 1826, '@officenoun', 42, 'Jost', 700, INK6, 'end', -.6), '</g>']
    return svg(''.join(o), W6, H6)
if __name__ == '__main__':
    import base64, numpy as np
    a = cv2.imread('/tmp/wk/pie.png', cv2.IMREAD_UNCHANGED); s = a.shape[0] // 32; a = a[s // 2::s, s // 2::s][:32, :32, :3]; bg = a[0, 0].astype(int); al = (np.abs(a.astype(int) - bg).sum(2) > 0).astype(np.uint8) * 255
    PIE = 'data:image/png;base64,' + base64.b64encode(cv2.imencode('.png', np.dstack([a, al]))[1].tobytes()).decode()
    shoot([(art(), W6, H6, '/tmp/crt/stub.png')]); b = cv2.imread('/tmp/crt/stub.png'); cv2.imwrite(sys.argv[1], b, [cv2.IMWRITE_PNG_COMPRESSION, 6]); cv2.imwrite(sys.argv[2], cv2.resize(b, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
