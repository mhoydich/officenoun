"""memo 004: your first tezos wallet. six pictures.   python3 wallet/cards.py [1 2 …]  -> /tmp/wal/N.png"""
import sys, os
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer')
from calls import *
from PIL import Image
W, H = 1600, 2000; foot = lambda bg, a, c=INK, s=INK: [R(0, H - 118, W, 118, bg), T(60, H - 40, a, 54, 700, c, sp=-1.7), sig(W - 56, H - 42, s, 42)]
def num(n, bg, c): return [R(0, 0, W, H, bg), T(38, 560, n, 720, 700, c, sp=-40)]
def one():
    z = 33; return [R(0, 0, W, H, SUN), T(44, 330, 'your first', 326, 700, INK, sp=-15), T(44, 632, 'wallet.', 326, 700, RED, sp=-15), im('wallet', 'red', 'black', W - 32 * z + 80, H - 118 - 32 * z + 2, z), T(60, 800, 'five steps.', 78, 700, INK, sp=-3), T(60, 890, 'about two', 78, 700, INK, sp=-3), T(60, 980, 'minutes.', 78, 700, INK, sp=-3), T(60, 1120, "there's a noun", 60, 500, INK, sp=-1.8), T(60, 1192, 'at the end of it.', 60, 500, INK, sp=-1.8)] + foot(INK, 'memo 004', CREAM, SUN)
def two():
    z = 19; x, y, w, h = 760, 560, 640, H - 118 - 560; return num('1', LB, '#7ba6f5') + [T(480, 236, 'open', 230, 700, INK, sp=-11), T(480, 446, 'kukai.app', 230, 700, INK, sp=-11), R(0, H - 178, W, 60, '#33488f'),
        R(x - 34, y - 34, w + 68, h + 34, INK), R(x, y, w, h, '#fff3c9'), f'<path d="M{x} {y}L{x+300} {y+96}V{H-118+40}L{x} {H-118}Z" fill="{RED}"/><path d="M{x+300} {y+96}V{H-78}" stroke="#7d1a0a" stroke-width="10"/><circle cx="{x+262}" cy="{y+690}" r="22" fill="{SUN}"/>', im('house', 'gold', 'black', x + 190, H - 118 - 32 * z + 2, z),
        T(60, 860, 'press', 88, 700, INK, sp=-3.6), T(60, 958, 'continue', 88, 700, INK, sp=-3.6), T(60, 1056, 'with google.', 88, 700, INK, sp=-3.6), T(60, 1220, 'email, x, reddit and', 56, 500, INK, sp=-1.6), T(60, 1288, 'facebook work too.', 56, 500, INK, sp=-1.6), T(60, 1400, 'nothing to download.', 56, 500, INK, sp=-1.6)] + foot(INK, 'step one', CREAM, SUN)
def three():
    z = 27; return num('2', PINK, '#f98ba0') + [T(480, 236, 'copy your', 230, 700, INK, sp=-11), T(480, 446, 'address.', 230, 700, INK, sp=-11), im('mailbox', 'computerblue', 'black', W - 32 * z + 60, H - 118 - 32 * z + 2, z),
        f'<g transform="rotate(-5 560 900)">{R(74, 742, 1010, 270, "#d9657c")}{R(58, 724, 1010, 270, "#fffdf6")}{T(108, 922, "tz1…", 236, 700, RED, sp=-8)}{T(640, 832, "this end up", 50, 700, INK, sp=-1.4)}{T(640, 898, "it always starts", 46, 500, INK, sp=-1.2)}{T(640, 952, "with tz", 46, 500, INK, sp=-1.2)}</g>', T(60, 1230, "it's a mailbox.", 88, 700, INK, sp=-3.6), T(60, 1350, 'anybody can put', 60, 500, INK, sp=-1.8), T(60, 1422, 'something in.', 60, 500, INK, sp=-1.8), T(60, 1520, 'only you can', 60, 500, INK, sp=-1.8), T(60, 1592, 'open it.', 60, 500, INK, sp=-1.8)] + foot(INK, 'step two', CREAM, SUN)
def four():
    L = (('stapler', 'red'), ('mug', 'grayscale-7'), ('crystalball', 'purple'), ('taxi', 'computerblue'), ('cassettetape', 'gold'), ('watch', 'teal'), ('piano', 'red'), ('laptop', 'green'), ('cordlessphone', 'computerblue')); BG = (LB, SUN, PINK, CREAM, VIOLET, CORAL, CREAM, SUN, PINK); s = num('3', MINT, '#5fbfa7') + [T(480, 236, 'pick up', 230, 700, INK, sp=-11), T(480, 446, 'your noun.', 230, 700, INK, sp=-11)]; z = 11.4; c = 380; g = 30; x0 = W - 3 * c - 2 * g - 56; y0 = 600
    for i, (h, b) in enumerate(L): x, y = x0 + (i % 3) * (c + g), y0 + (i // 3) * (c + g - 6); s += [R(x + 12, y + 12, c, c, '#2f8d77'), R(x, y, c, c, BG[i]), im(h, b, 'black', x + c / 2 - 16 * z, y + c - 32 * z, z)]
    return s + [T(60, 1000, 'leave', 70, 700, INK, sp=-2.6), T(60, 1078, 'your', 70, 700, INK, sp=-2.6), T(60, 1156, 'address.', 70, 700, INK, sp=-2.6), T(60, 1290, 'we send', 58, 500, INK, sp=-1.8), T(60, 1358, 'you one.', 58, 500, INK, sp=-1.8), T(60, 1492, 'it costs', 58, 500, INK, sp=-1.8), T(60, 1560, 'nothing.', 58, 500, INK, sp=-1.8)] + foot(INK, 'step three: officenoun.xyz/wallet', CREAM, SUN)
def five():
    z = 21; x, y, w, h = 470, 590, 1010, 760; return num('4', VIOLET, '#a184f0') + [T(480, 236, "it's", 230, 700, INK, sp=-11), T(480, 446, 'yours.', 230, 700, INK, sp=-11), R(x + 18, y + 22, w, h, '#7f61cf'), R(x, y, w, h, SUN), R(x + 34, y + 34, w - 68, h - 68, INK), R(x + 60, y + 60, w - 120, h - 120, CREAM), im('snowglobe', 'red', 'black', x + w / 2 - 16 * z, y + h - 60 - 32 * z + 8, z), R(x + w / 2 - 120, y + h + 34, 240, 62, SUN), T(x + w / 2, y + h + 78, 'mine', 48, 700, INK, 'middle', sp=-1.2),
        T(60, 1590, 'keep it, give it to somebody,', 74, 700, INK, sp=-2.8), T(60, 1684, 'or forget about it for a year.', 74, 700, INK, sp=-2.8), T(60, 1802, "it'll still be there.", 74, 500, INK, sp=-2.4)] + foot(INK, 'step four', CREAM, SUN)
def six():
    z = 25; return num('5', INK, '#1d2f63') + [T(480, 236, 'the only', 230, 700, CREAM, sp=-11), T(480, 446, 'rule.', 230, 700, SUN, sp=-11), im('lock', 'red', 'black', W - 32 * z + 70, H - 118 - 32 * z + 2, z), T(60, 780, 'nobody needs', 148, 700, CREAM, sp=-6.4), T(60, 940, 'your password.', 148, 700, CREAM, sp=-6.4), T(60, 1130, 'not us.', 80, 500, LB, sp=-2.8), T(60, 1234, 'not a nice stranger.', 80, 500, LB, sp=-2.8), T(60, 1338, 'not support.', 80, 500, LB, sp=-2.8), T(60, 1530, 'an address is all', 66, 700, SUN, sp=-2.2), T(60, 1610, 'anybody ever', 66, 700, SUN, sp=-2.2), T(60, 1690, 'needs.', 66, 700, SUN, sp=-2.2)] + foot(SUN, 'step five')
A = [one, two, three, four, five, six]
if __name__ == '__main__':
    q = [int(a) for a in sys.argv[1:]] or range(1, 7); shoot([(svg(''.join(A[i - 1]()), W, H), W, H, f'/tmp/wal/{i}.big.png') for i in q])
    for i in q: Image.open(f'/tmp/wal/{i}.big.png').convert('RGB').resize((1080, 1350), Image.LANCZOS).save(f'/tmp/wal/{i}.png')
    o = Image.new('RGB', (3 * 640 + 40, 2 * 800 + 20), '#888'); [o.paste(Image.open(f'/tmp/wal/{i}.png').resize((640, 800), Image.LANCZOS), (((i - 1) % 3) * 660, ((i - 1) // 3) * 820)) for i in range(1, 7) if os.path.exists(f'/tmp/wal/{i}.png')]; o.save('/tmp/wal/all.jpg', quality=86)
