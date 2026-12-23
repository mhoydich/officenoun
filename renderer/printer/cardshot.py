import json,subprocess,sys,base64
from playwright.sync_api import sync_playwright
def b(p): return base64.b64encode(open(p,'rb').read()).decode()
T='/tmp/fauc/public/printer/type/'
FF=''.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-style:{s};src:url(data:font/woff2;base64,{b(p)})}}" for n,w,s,p in [('Jost',700,'normal','/tmp/fauc/public/lights/jost-latin-700-normal.woff2'),('Jost',500,'normal','/tmp/fauc/public/lights/jost-latin-500-normal.woff2'),('IBM Plex Mono',600,'normal','/tmp/fauc/public/certificates/plex-mono.woff2'),('Limelight',400,'normal',T+'limelight.woff2'),('Yellowtail',400,'normal',T+'yellowtail.woff2'),('Abril Fatface',400,'normal',T+'abril-fatface.woff2'),('Monoton',400,'normal',T+'monoton.woff2'),('Bodoni Moda',700,'normal',T+'bodoni-moda-700.woff2'),('Bodoni Moda',500,'italic',T+'bodoni-moda-500-italic.woff2'),('Poiret One',400,'normal',T+'poiret-one.woff2')])
def sheet(cards,out,cols=3,w=660,scale=1):
    subprocess.run(['node','/tmp/cardsheet.mjs',json.dumps(cards),'/tmp/cards.json'],check=True); S=json.load(open('/tmp/cards.json')); h=round(w*600/1050); rows=-(-len(S)//cols)
    with sync_playwright() as p:
        br=p.chromium.launch(); pg=br.new_page(viewport={'width':cols*(w+20)+20,'height':rows*(h+20)+20},device_scale_factor=scale)
        pg.set_content(f"<style>{FF}body{{margin:0;padding:20px 0 0 20px;background:#9aa3bd;display:flex;flex-wrap:wrap;gap:20px;align-content:flex-start}}svg{{width:{w}px;height:{h}px}}</style>"+''.join(S)); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(500); pg.screenshot(path=out); br.close()
if __name__=='__main__':
    ST=['monday','lobby','memo','motel','bank','jet','headline','night shift','plain']; N=sys.argv[2:] or ['Ana','Christina S.','ffmec','Michael Hoydich','paraxenod','skllzrmy','Kenzo','FAFOlab','Office Noun']
    sheet([dict(name=N[i%len(N)],stock=s) for i,s in enumerate(ST)],sys.argv[1])
