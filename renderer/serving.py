"""the back of the box: serving instructions, in ten languages.   python3 serving.py out.png"""
import sys, math
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from badge import *
W, H = 1600, 2000
RED = '#c92c12'
im = lambda h, b, g, x, y, z, a='none': f'<image href="{N(h, "body-" + b, "accessory-" + a if a != "none" else "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
rr = lambda x, y, w, h, r, c, e='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {e}/>'
tx = lambda x, y, s, z, w=500, c=INK, a='start', sp=0: f'<text x="{x}" y="{y}" font-family="Jost, Noto Sans CJK SC, Noto Sans CJK JP, Noto Sans CJK KR, Noto Sans" font-weight="{w}" font-size="{z}" letter-spacing="{sp}" fill="{c}" text-anchor="{a}">{s}</text>'
def lang(code, s): return s
LINES = [('english', 'reply with a solana address.', 'wait about five minutes.', 'free, one each.'), ('中文', '回复一个 Solana 地址。', '等大约五分钟。', '免费，每人一份。'), ('한국어', '솔라나 주소를 답글로 남기세요.', '5분쯤 기다리세요.', '무료, 한 사람에 하나.'), ('日本語', 'Solanaのアドレスを返信する。', '5分ほど待つ。', '無料、おひとり様ひとつ。'), ('indonesia', 'balas dengan alamat solana.', 'tunggu sekitar lima menit.', 'gratis, satu orang satu.'), ('tiếng việt', 'trả lời bằng địa chỉ solana.', 'chờ khoảng năm phút.', 'miễn phí, mỗi người một phần.'), ('español', 'deja una dirección solana.', 'espera unos cinco minutos.', 'gratis, uno por persona.'), ('português', 'deixe um endereço solana.', 'espere uns cinco minutos.', 'grátis, um por pessoa.'), ('türkçe', 'solana adresinle yanıtla.', 'beş dakika kadar bekle.', 'ücretsiz, kişi başı bir tane.'), ('naija', 'drop your solana address.', 'wait small, like five minutes.', 'na free, one person one.')]
def scene():
    s = [R(0, 0, W, H, '#ffeecb'), R(0, 0, W, 300, RED), T(56, 206, 'serving instructions.', 174, 700, CREAM, sp=-8.2)]
    for i, (h, b, g, bg, cap) in enumerate((('mailbox', 'red', 'black', '#8fb4ff', 'address'), ('microwave', 'gold', 'red', '#ffb81f', 'five minutes'), ('fax-machine', 'computerblue', 'red', '#79d3bd', 'dinner'))):
        x = 60 + i * 506; z = 11.4; s += [R(x, 350, 468, 430, bg), im(h, b, g, x + 234 - 16 * z, 780 - 32 * z, z), O(x + 58, 408, 42, INK), T(x + 58, 430, str(i + 1), 60, 700, CREAM, 'middle'), T(x + 234, 836, cap, 50, 700, INK, 'middle', sp=-1.8)]
    for i, (c, a, b, d) in enumerate(LINES):
        col, r = i % 2, i // 2; x = 60 + col * 760; y = 926 + r * 192; font = {'中文': 'Noto Sans CJK SC', '한국어': 'Noto Sans CJK KR', '日本語': 'Noto Sans CJK JP'}.get(c); f = lambda q: q.replace('Noto Sans CJK SC, Noto Sans CJK JP, Noto Sans CJK KR', font) if font else q
        s += [R(x, y - 38, 720, 4, INK), f(tx(x, y + 14, c, 34, 700, RED, sp=-.3)), f(tx(x + 176, y + 14, a, 37, 700, INK, sp=-.8)), f(tx(x + 176, y + 62, b, 37, 500, INK, sp=-.8)), f(tx(x + 176, y + 110, d, 37, 500, INK, sp=-.8))]
    s += [R(0, 1866, W, 134, INK), T(56, 1930, 'contains one office noun, one team moon, two cents.', 47, 700, CREAM, sp=-1.4), T(56, 1978, 'both are memecoins we made. they promise nothing.', 38, 500, CREAM, sp=-.9), sig(1544, 1978, SUN, 44)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/sv.png')]); Image.open('/tmp/sv.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
