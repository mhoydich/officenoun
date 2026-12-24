"""the official line, word for word, under a poster for the european union (regulation 2023/1114, article 7).   python3 strip.py de fr it es pl"""
import os, sys
os.environ['SHOTDIR'] = '/tmp/wk/streets/strip'; os.makedirs('/tmp/wk/streets/strip', exist_ok=True); sys.path[:0] = ['/tmp/live/renderer/train']
import cv2, numpy as np
from art import Shot
L = dict(
 de=('#e9e9e4', '#1c1c1c', ['Diese Kryptowert-Marketingmitteilung wurde von keiner zuständigen Behörde eines Mitgliedstaats der Europäischen Union', 'geprüft oder genehmigt. Der Anbieter des Kryptowerts trägt die alleinige Verantwortung für den Inhalt dieser Kryptowert-Marketingmitteilung.']),
 fr=('#2a1a24', '#f3e6c4', ['La présente communication commerciale n’a été ni examinée ni approuvée par une autorité compétente d’un État membre', 'de l’Union européenne. L’offreur du crypto-actif est seul responsable du contenu de la présente communication commerciale.']),
 it=('#ff8a1f', '#160b02', ['La presente comunicazione di marketing relativa a cripto-attività non è stata esaminata o approvata da alcuna autorità competente in alcuno', 'Stato membro dell’Unione europea. L’offerente della cripto-attività è l’unico responsabile del contenuto della presente comunicazione di marketing relativa a cripto-attività.']),
 es=('#1f3f97', '#fff6dc', ['Esta comunicación publicitaria de criptoactivos no ha sido revisada ni aprobada por ninguna autoridad competente de ningún Estado miembro', 'de la Unión Europea. El oferente del criptoactivo es el único responsable del contenido de esta comunicación publicitaria de criptoactivos.']),
 pl=('#f6eedb', '#241a2e', ['Niniejszy materiał marketingowy dotyczący kryptoaktywa nie został poddany przeglądowi ani nie został zatwierdzony przez żaden właściwy organ', 'w żadnym państwie członkowskim Unii Europejskiej. Wyłączną odpowiedzialność za treść niniejszego materiału marketingowego', 'dotyczącego kryptoaktywa ponosi oferujący kryptoaktywo.']))
FONT = {'thn': 'Kanit', 'inn': "'Baloo 2', Mukta, Jost"}
L['thn'] = ('#ffd400', '#16101c', ['คริปโทเคอร์เรนซีมีความเสี่ยงสูง ท่านอาจสูญเสียเงินลงทุนได้ทั้งจำนวน'])
L['inn'] = ('#100d12', '#ffe9b0', ['Crypto products and NFTs are unregulated and can be highly risky. There may be no regulatory recourse for any loss from such transactions.', 'क्रिप्टो उत्पाद और एनएफटी अनियमित हैं और अत्यधिक जोखिम भरे हो सकते हैं। ऐसे लेनदेन से होने वाले किसी भी नुकसान के लिए कोई नियामक सहारा नहीं हो सकता है।'])
with Shot() as s:
    for k in sys.argv[1:]:
        bg, ink, t = L[k]; big = k == 'thn'; h = 62 if big else 26 + 27 * len(t); size = 36 if big else 23.5
        body = f'<rect width="1200" height="{h}" fill="{bg}"/>' + ''.join(f'<text x="600" y="{(43 if big else 33) + i * 27}" font-size="{size}" font-weight="500" fill="{ink}" text-anchor="middle" style="font-family:{FONT.get(k, chr(74))}" {"textLength=" + chr(34) + "1168" + chr(34) + " lengthAdjust=" + chr(34) + "spacingAndGlyphs" + chr(34) if len(x) > 100 and not big else ""}>{x}</text>' for i, x in enumerate(t))
        im = cv2.imread(f'/tmp/wk/streets/{k}.png')[:1500]; st = s.svg(1200, h, body, 'st' + k, False)[..., :3]; out = np.vstack([im, st]); cv2.imwrite(f'/tmp/wk/streets/{k}2.png', out); print(k, out.shape, os.path.getsize(f'/tmp/wk/streets/{k}2.png'))
