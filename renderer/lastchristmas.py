"""the last christmas card and poster, filmed off the real page with stand-in lights (same counts).   python3 lastchristmas.py card|poster out"""
import sys; sys.path.insert(0, '/tmp')
from lcshot import *
from PIL import Image
CARD = 'header,.bar,.key{display:none!important}main{max-width:none!important;padding:0 0 0 54px!important}.hero{height:630px;min-height:0!important;grid-template-columns:640px 1fr!important;gap:0!important;align-items:start!important}h1{font-size:154px!important;margin-top:44px!important}.lead{font-size:38px!important;line-height:1.2!important;margin-top:26px!important;max-width:14em!important}#tree{height:640px!important;min-height:0!important;margin-top:-10px}'
POST = 'header,.bar,.key{display:none!important}main{max-width:none!important;padding:0!important}.hero{display:block!important;min-height:0!important;height:1000px;position:relative}.say{position:absolute;left:0;right:0;top:30px;text-align:center}h1{font-size:131px!important;max-width:none!important;white-space:nowrap}.lead{position:absolute;top:858px;left:40px;right:40px;max-width:none!important;font-size:29px!important;line-height:1.3!important;margin:0!important;text-align:center}#tree{position:absolute;left:0;top:148px;width:800px!important;height:716px!important;min-height:0!important}'
if __name__ == '__main__':
    k, out = sys.argv[1:3]; w, h, css, lead = (1200, 630, CARD, 'every light on this tree is a piece of art you can have.') if k == 'card' else (800, 1000, POST, '1,240 lights. every one is a piece of art you can have.<br>officenoun.xyz/lastchristmas')
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2, reduced_motion='reduce'); setup(pg); pg.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=" + json.dumps(css) + ";document.head.append(s);document.getElementById('lead').innerHTML=" + json.dumps(lead) + "})")
        pg.goto('http://localhost:8790/lastchristmas/'); pg.wait_for_timeout(1500); pg.evaluate("dispatchEvent(new Event('resize'))"); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/lc.png'); b.close()
    im = Image.open('/tmp/lc.png').convert('RGB')
    im.resize((w, h), Image.LANCZOS).save(out, quality=90) if k == 'card' else im.quantize(200, dither=0).save(out)
