"""the fishbowl's pictures. needs the site at :8790.   python3 pics.py og out.jpg | poster out.png"""
import sys
from playwright.sync_api import sync_playwright
from PIL import Image
HTML='''<!doctype html><link rel=stylesheet href="/printer/printer.css"><style>body{margin:0;background:#8fb4ff;overflow:hidden}#a{position:absolute;left:0;top:0}</style><div id=a></div><script src="/billion/data.js"></script><script type=module>
import {make,nounFor} from "/printer/cards.js"; import {bowl,FISH,STAFF} from "/fishbowl/bowl.js";
const D=OfficeStaffData,K=[D.images.bodies,D.images.accessories,D.images.heads,D.images.glasses],S=["plain","motel","headline","jet","bank","lobby","monday","memo","night shift"];
const more="The stairs|The mailroom|The intercom|The water cooler|The umbrella|The clock|The doormat|The window|The big chair|The spare key|The break room|The vending machine|The lamp|The lost sock|Tuesday|The filing cabinet".split("|").map((n,i)=>make({name:n,line:"officenoun.xyz",stock:S[(i*4+1)%9]}));
const list=[...STAFF,...more],all=await Promise.all(list.map(async c=>({card:c,art:await nounFor(K,D.palette,c.name)})));
const T=(x,y,z,s,f,a="start",w=700,ls=-.045)=>`<text x="${x}" y="${y}" font-family="Jost" font-weight="${w}" font-size="${z}" fill="${f}" text-anchor="${a}" letter-spacing="${ls*z}">${s}</text>`;
const fish=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" shape-rendering="crispEdges">${FISH}</g>`,I="#13204d",C="#ffeecb",Y="#ffb81f";
const G=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})">${bowl(all)}</g>`;
window.og=()=>`<svg width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#8fb4ff"/>${T(52,152,132,"win a","#13204d")}${T(52,268,132,"drawing.","#13204d")}${T(58,330,37,"every day at noon","#13204d","start",500,-.015)}<rect x="0" y="592" width="1200" height="38" fill="${I}"/>${fish(320,592-32*7,7)}${G(536,592-772*.79,.79)}</svg>`;
window.poster=()=>`<svg width="1600" height="2000" viewBox="0 0 1600 2000"><rect width="1600" height="2000" fill="#8fb4ff"/>${T(56,222,246,"we're holding",I)}${T(56,446,246,"a drawing.",I)}${T(66,562,86,"the winner gets a drawing.",I,"start",500,-.02)}<rect x="0" y="1700" width="1600" height="300" fill="${I}"/>${fish(60,1700-32*13,13)}${G(440,1700-772*1.36,1.36)}${T(64,1824,92,"every day at noon.",C,"start",700,-.035)}${T(64,1932,92,"officenoun.xyz/fishbowl",Y,"start",700,-.035)}</svg>`;
await Promise.all([...document.fonts].map(f=>f.load())); window.ready=1;
</script>'''
kind,out=sys.argv[1:3]; W,H=(1200,630) if kind=='og' else (1600,2000)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':W,'height':H}); pg.on('pageerror',lambda e: print('PE',e)); pg.route('http://127.0.0.1:8790/fishbowl/pic.html',lambda r: r.fulfill(status=200,content_type='text/html',body=HTML)); pg.goto('http://127.0.0.1:8790/fishbowl/pic.html'); pg.wait_for_function('window.ready'); pg.evaluate(f"document.getElementById('a').innerHTML={kind}()"); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/pic.png'); b.close()
im=Image.open('/tmp/pic.png').convert('RGB'); im.save(out,quality=90,subsampling=0) if out.endswith('jpg') else im.quantize(220,dither=0).save(out); print(out,im.size)
