"""two cents, 197 times. fees read off the chain for the 52 sends that did it: 0.00205045 sol, 12.2 cents at $59.40. by card: 197 x 30 cents, stripe's published fixed fee, before the 2.9%.   -> /tmp/hi/twocents.png"""
import sys, os
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer')
from calls import *
W, H = 1600, 2000; SKY = '#8fb4ff'; G = 1700; top = 560; h = G - top; thin = h * .122 / 59.10; print('the thin one is', round(thin, 2), 'pixels')
s = [R(0, 0, W, H, SKY), T(52, 216, '197 people.', 226, 700, INK, sp=-10.4), T(52, 424, 'two cents each.', 206, 700, CREAM, sp=-9.5)]
s += [R(0, G, W, H - G, '#33488f'), R(92, top + 22, 640, h - 22, '#8f1c0a'), R(70, top, 640, h, RED)] + [R(110, top + 330 + i * 150, 560, 6, '#d8452c') for i in range(4)]
s += [T(390, top + 120, 'sending it by card', 62, 700, '#ffb9a8', 'middle', sp=-1.8), T(390, top + 290, '$59.10', 190, 700, CREAM, 'middle', sp=-9)]
s += [T(390, G - 260, 'in fees,', 84, 700, CREAM, 'middle', sp=-3), T(390, G - 170, 'to give away', 84, 700, CREAM, 'middle', sp=-3), T(390, G - 80, '$3.94', 84, 700, SUN, 'middle', sp=-3)]
s += [R(860, G - thin, 640, thin, CREAM), T(1180, 760, 'sending it', 62, 700, INK, 'middle', sp=-1.8), T(1180, 832, 'on solana', 62, 700, INK, 'middle', sp=-1.8), T(1180, 1010, '12¢', 200, 700, CREAM, 'middle', sp=-9)]
s += ['<path d="M1010 1060Q960 1330 906 1650" fill="none" stroke="#13204d" stroke-width="13" stroke-linecap="round"/><path d="M880 1580L902 1662L966 1604" fill="none" stroke="#13204d" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>', T(1052, 1150, 'that line on the floor', 58, 700, INK, sp=-1.8)]
z = 14.5; s += [im('mouse', 'gold', 'black', 1240 - 16 * z, G - 32 * z, z)]
s += [T(60, G + 74, "the two coins are extra: about 9 cents a person, once,", 50, 500, CREAM, sp=-1.3), T(60, G + 134, 'to open the little accounts they live in.', 50, 500, CREAM, sp=-1.3)]
s += [R(0, H - 118, W, 118, SUN), T(56, H - 40, "it's to scale.", 62, 700, INK, sp=-2), sig(W - 56, H - 42, INK, 42)]
shoot([(svg(''.join(s), W, H), W, H, '/tmp/hi/twocents.png')])
from PIL import Image
a = Image.open('/tmp/hi/twocents.png').convert('RGB'); a.resize((1200, 1500), Image.LANCZOS).save('/tmp/live/public/live/cards/twocents.png'); a.resize((640, 800)).save('/tmp/hi/tc.jpg', quality=88)
