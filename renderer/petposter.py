import json,base64
from playwright.sync_api import sync_playwright
from PIL import Image
b=lambda n: base64.b64encode(open('/tmp/fauc/public/lights/'+n,'rb').read()).decode()
css=''.join(f"@font-face{{font-family:Jost;font-weight:{w};src:url(data:font/woff2;base64,{b(f'jost-latin-{w}-normal.woff2')})}}" for w in (700,500))
S=json.load(open('/tmp/petsix2.json')); R=(-3,2,-2,3,-2,2)
h=f"<style>{css}body{{margin:0;width:1600px;height:2000px;background:#5ed06a;position:relative;overflow:hidden;font-family:Jost;color:#13204d}}h1{{margin:0;position:absolute;left:44px;font:700 214px/1 Jost;letter-spacing:-10.2px;white-space:nowrap}}.b{{position:absolute;width:496px}}.b svg{{width:100%;height:auto;display:block}}.f{{position:absolute;left:0;right:0;bottom:0;height:176px;background:#13204d;color:#ffb81f;font:700 84px/176px Jost;letter-spacing:-3.2px;padding-left:52px}}.f i{{font-style:normal;position:absolute;right:52px;color:#ffeecb}}</style><h1 style='top:4px'>bring your pet</h1><h1 style='top:220px'>to work.</h1>"+''.join(f'<div class="b" style="left:{24+(i%3)*528}px;top:{492+(i//3)*662}px;transform:rotate({R[i]}deg)">{s}</div>' for i,s in enumerate(S))+"<div class='f'>a badge and a job.<i>officenoun.xyz/pets</i></div>"
with sync_playwright() as p:
    br=p.chromium.launch(); pg=br.new_page(viewport={'width':1600,'height':2000}); pg.set_content(h); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/petposter.png'); br.close()
Image.open('/tmp/petposter.png').convert('RGB').quantize(240,dither=0).save('/tmp/live/public/live/cards/petposter.png')
