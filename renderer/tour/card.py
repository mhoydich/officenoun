"""the picture that comes up when somebody posts officenoun.xyz/tour"""
import sys, os; sys.argv = ['x', 'check']; sys.path[:0] = ['/tmp/live/renderer/tour']; os.chdir('/tmp/live/renderer')
import film as F, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
b = F.B.copy()
for l in ('4', '5', '6', '7', '8'):
    for a, x, g in F.FOLK[l]: F.on(b, a, 350 + x, F.Y[l] + g - a.shape[0])
y = F.Y['6']; v = b; v0, v1 = y + 150, y + 530; cv2.line(v, (175, 0), (175, v0), F.bgr('#aeb2c4'), 7); cv2.rectangle(v, (24, v0), (326, v1), F.INK, -1); cv2.rectangle(v, (36, v0 + 78), (314, v1 - 12), F.SUN, -1); cv2.rectangle(v, (36, v1 - 34), (314, v1 - 12), F.bgr('#96471f'), -1); n = F.label('6', 54, '#ffb81f'); F.on(v, n, 175 - n.shape[1] // 2, v0 + 6); F.on(v, F.cast('mug', 'grayscale-7', 'black', 8), 47, v1 - 290)
s = 2; Hs = 630 * s; q = .545 * s; top = int(y + 250 - 630 / .545 / 2); cut = b[top:top + int(630 / .545), :]; cut = cv2.resize(cut, (int(1080 * q), Hs), interpolation=cv2.INTER_AREA); im = np.full((Hs, 1200 * s, 3), F.bgr('#0b1533'), np.uint8); im[:, 1200 * s - cut.shape[1]:] = cut
p = Image.fromarray(im[:, :, ::-1]); d = ImageDraw.Draw(p); f = lambda z, k=F.J7: ImageFont.truetype(k, z * s)
for i, t in enumerate(('the', 'office', 'tour.')): d.text((48 * s, (150 + i * 142) * s), t, font=f(172), fill='#ffeecb', anchor='ls')
d.text((54 * s, 506 * s), 'fourteen rooms, one roof', font=f(40, F.J5), fill='#ffb81f', anchor='ls'); d.text((54 * s, 552 * s), 'and one elevator. it talks.', font=f(40, F.J5), fill='#ffb81f', anchor='ls'); d.text((54 * s, 604 * s), '@officenoun', font=f(28), fill='#8fb4ff', anchor='ls')
p.resize((1200, 630), Image.LANCZOS).save('/tmp/fauc/public/tour/card.jpg', quality=88); print(os.path.getsize('/tmp/fauc/public/tour/card.jpg'))
