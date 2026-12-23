"""one person's card on a plain desk.   python3 onecard.py out.png '{"name":..,"title":..,"line":..,"stock":..}' [desk color]"""
import sys; sys.path.insert(0,'/tmp')
from cardshot import *
from PIL import Image
def one(c,out,desk='#79d3bd'):
    subprocess.run(['node','/tmp/cardsheet.mjs',json.dumps([c]),'/tmp/c1.json'],check=True); s=json.load(open('/tmp/c1.json'))[0]
    with sync_playwright() as p:
        br=p.chromium.launch(); pg=br.new_page(viewport={'width':1200,'height':750},device_scale_factor=1.5); pg.set_content(f"<style>{FF}body{{margin:0;background:{desk};display:grid;place-items:center;height:750px}}svg{{display:block;box-shadow:12px 13px 0 rgba(19,32,77,.26)}}</style>"+s); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400); pg.screenshot(path=out); br.close()
    Image.open(out).convert('RGB').quantize(200,dither=0).save(out)
if __name__=='__main__': one(json.loads(sys.argv[2]),sys.argv[1],*(sys.argv[3:4]))
