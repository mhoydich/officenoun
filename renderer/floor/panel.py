# the two panels the server writes on, with everything that never changes already on them
import re,base64,subprocess
src=open('/tmp/wk/all/page.py').read(); ns={}
W='/tmp/wk/all/'; b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
FX='\n'.join(re.sub(r'url\((/lights/[^)]+)\)',lambda m:'url(data:font/woff2;base64,'+b64('/tmp/fauc/public'+m.group(1))+')',x) for x in re.findall(r'@font-face\{[^}]*\}',open('/tmp/fauc/public/languages/home.css').read()))
ic='data:image/jpeg;base64,'+b64(W+'icons/s/OFFICENOUN.jpg')
css=FX+'''*{box-sizing:border-box;margin:0}body{background:#000;font:500 22px/1.25 Jost;color:#ffeecb;-webkit-font-smoothing:antialiased}.p{width:640px;height:336px;background:#13204d;position:relative;margin-bottom:20px}.p *{position:absolute;white-space:nowrap}
i{left:24px;top:14px;width:70px;height:70px;background:center/cover;border:3px solid #ffeecb}h1{left:110px;top:12px;font-size:42px;line-height:46px;font-weight:700}h1+span{left:110px;top:56px;font-size:21px;color:#c9d4f3}label{font-size:19px;color:#c9d4f3}hr{left:24px;right:24px;border:0;height:2px;background:#33488f}
.on{right:24px;top:18px;background:#c92c12;color:#ffeecb;font-weight:700;font-size:19px;line-height:26px;padding:0 11px 2px}'''
html=f'''<!doctype html><meta charset=utf-8><style>{css}</style>
<div class=p id=a><i style="background-image:url({ic})"></i><h1>OFFICENOUN</h1><span>another day at the office.</span><b class=on>live</b><label style="left:24px;top:184px">market cap</label><label style="left:184px;top:184px">money in the pool</label><label style="left:372px;top:184px">traded in a day</label><label style="left:520px;top:184px">in a day</label><hr style="top:253px"></div>
<div class=p id=b><i style="background-image:url({ic})"></i><h1>If you sold it now</h1><span>what you’d really get, in dollars.</span><b class=on>live</b><hr style="top:104px"><hr style="top:164px"><hr style="top:224px"><div style="left:24px;top:116px;font-size:30px">$100 of it</div><div style="left:24px;top:176px;font-size:30px">$1,000 of it</div><div style="left:24px;top:236px;font-size:30px">$5,000 of it</div><label style="left:24px;top:297px;color:#8fb4ff">any coin on solana: officenoun.xyz/market/floor</label></div>
<div id=foot style="width:1280px;height:32px;background:#0b1533;color:#c9d4f3;font-size:19px;line-height:31px;padding:0 20px;display:flex;justify-content:space-between"><span>we made every coin here, we hold some, and some of the trades are ours. they promise nothing. you could lose everything you put in.</span><span>@officenoun</span></div>'''
open(W+'panel.html','w').write(html)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':1280,'height':900}); g.goto('file://'+W+'panel.html'); g.wait_for_timeout(500)
    for k in 'ab': g.locator('#'+k).screenshot(path=W+f'live/{k}.png')
    g.locator('#foot').screenshot(path=W+'live/foot.png'); b.close()
for k in 'ab': subprocess.run(['ffmpeg','-y','-loglevel','error','-i',W+f'live/{k}.png','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-f','rawvideo',W+f'live/{k}.yuv'],check=True)
import os; print([os.path.getsize(W+f'live/{k}.yuv') for k in 'ab'])
import numpy as np; d=np.fromfile(W+'live/a.yuv',np.uint8); print('smallest byte',d.min(),'ground',d[640*300+300],d[640*336+320*150+150],d[640*336+320*168+320*150+150])
