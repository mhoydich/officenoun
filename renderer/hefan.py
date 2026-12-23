"""the holiday special, in chinese: a christmas boxed lunch, which is what the tray always was.   python3 hefan.py out.png"""
import sys
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
import special
from special import *
def zh(x, y, s, z, w, c, a='start', sp=0): return f'<text x="{x}" y="{y}" font-family="Jost, Noto Sans CJK SC" font-weight="{w}" font-size="{z}" letter-spacing="{sp}" fill="{c}" text-anchor="{a}">{s}</text>'
def scene_zh():
    s = [R(0, 0, W, H, RED), zh(56, 288, '圣诞盒饭。', 288, 900, CREAM, sp=-8)]
    x, y, w, h = 60, 410, 1480, 1010; d = y - 556
    s += [rr(x + 18, y + 26, w, h, 96, '#8a1c0a'), rr(x, y, w, h, 96, FOIL), rr(x + 16, y + 16, w - 32, h - 32, 82, RIM), rr(x + 26, y + 26, w - 52, h - 52, 74, FOIL)]
    s += [''.join(f'<path d="M{x+150+i*42} {y+7}v9M{x+150+i*42} {y+h-16}v9" stroke="{DEEP}" stroke-width="4"/>' for i in range(29))]
    s += [well(124, 622 + d, 790, 878, '#79d3bd'), well(976, 622 + d, 500, 410, '#0b1533'), well(976, 1090 + d, 500, 410, '#ffeecb')]
    z = 22; s += [im('fax-machine', 'computerblue', 'red', 519 - 16 * z, 1494 + d - 32 * z, z)]
    s += [O(1040 + (i * 173) % 390, 680 + d + (i * 97) % 220, 4 if i % 3 else 6, '#ffeecb') for i in range(13)]
    z = 11.2; s += [im('moon', 'gold', 'black', 1226 - 16 * z, 1026 + d - 32 * z, z)]
    s += [penny(1106, 1303 + d, 112, 'brain', 'ONE CENT', 'OFFICE NOUN', '2026', -10, shadow=False), penny(1346, 1303 + d, 112, 'queencrown', 'ONE CENT', 'NOUNS MONEY', '2026', 9, shadow=False)]
    s += [zh(60, 1556, '一个 Office Noun，一个 Team Moon，两美分。', 71, 700, CREAM, sp=-1.2), zh(60, 1664, '留个 Solana 地址，大约五分钟送到。', 71, 700, CREAM, sp=-.4)]
    s += [zh(60, 1782, '不用点赞，不用关注，不用连钱包。', 62, 500, CREAM, sp=0), zh(60, 1928, '免费，每人一份。', 84, 900, SUN, sp=0), sig(1540, 1922, CREAM, 46)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene_zh(), W, H, '/tmp/hf.png')]); Image.open('/tmp/hf.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
