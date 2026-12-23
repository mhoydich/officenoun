"""the first pet on the wall gets a poster.   python3 firsthire.py badge.json out.png "line 1" "line 2" """
import sys, json, base64
from playwright.sync_api import sync_playwright
from PIL import Image
b = lambda n: base64.b64encode(open('/tmp/fauc/public/lights/' + n, 'rb').read()).decode()
css = ''.join(f"@font-face{{font-family:Jost;font-weight:{w};src:url(data:font/woff2;base64,{b(f'jost-latin-{w}-normal.woff2')})}}" for w in (700, 500)); S = json.load(open(sys.argv[1]))[0]
h = f"<style>{css}body{{margin:0;width:1600px;height:2000px;background:#5ed06a;position:relative;overflow:hidden;font-family:Jost;color:#13204d}}h1{{margin:0;position:absolute;left:50px;top:6px;font:700 250px/1 Jost;letter-spacing:-12px;white-space:nowrap}}.s{{position:absolute;left:280px;top:356px;width:1072px;height:1340px;background:#0b1533;opacity:.25;transform:rotate(-2.4deg)}}.b{{position:absolute;left:262px;top:330px;width:1072px;transform:rotate(-2.4deg)}}.b svg{{width:100%;height:auto;display:block}}.f{{position:absolute;left:0;right:0;bottom:0;height:208px;background:#13204d;color:#ffb81f;font:700 84px/208px Jost;letter-spacing:-3.2px;padding-left:52px}}.f i{{font-style:normal;position:absolute;right:52px;color:#ffeecb}}</style><h1>{sys.argv[3]}</h1><div class='s'></div><div class='b'>{S}</div><div class='f'>{sys.argv[4]}<i>@officenoun</i></div>"
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = br.new_page(viewport={'width': 1600, 'height': 2000}); pg.set_content(h); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/fh.png'); br.close()
Image.open('/tmp/fh.png').convert('RGB').quantize(200, dither=0).save(sys.argv[2])
