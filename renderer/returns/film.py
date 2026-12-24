"""the returns desk, in fourteen seconds. six things nobody wants, and the pointing goes round.
   python3 film.py still 6.5 out.png     one moment
   python3 film.py out.mp4               the film, without its sound (sound.py)"""
import sys, os, base64, subprocess, json, math
ARGS = sys.argv[1:]; sys.argv = ['x']; sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2
from show import PART, folk
from playwright.sync_api import sync_playwright
FPS, DUR = 30, 14.0
def noun(b, a, h, g):
    gr = folk.grid([PART['bodies']['body-' + b]] + ([PART['accessories']['accessory-' + a]] if a else []) + [PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    return base64.b64encode(cv2.imencode('.png', cv2.resize(im, (160, 160), interpolation=cv2.INTER_NEAREST))[1]).decode()
WHO = [('peachy-B', None, 'bonsai', 'red'), ('grayscale-8', None, 'fax-machine', 'black'), ('redpinkish', None, 'owl', 'black'), ('gunk', None, 'calculator', 'green-blue-multi'), ('blue-sky', None, 'mug', 'magenta'), ('foggrey', None, 'saguaro', 'pink-purple-multi')]
for b, a, h, g in WHO: assert 'head-' + h in PART['heads'] and 'body-' + b in PART['bodies'] and 'glasses-square-' + g in PART['glasses'], (b, h, g)
THINGS = [['a candle'], ['a scarf.', "it's paper."], ['an alarm', 'clock'], ['a jigsaw,', '999 pieces'], ['a second', 'mug'], ['bath salts']]
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'
HTML = '''<!doctype html><meta charset=utf-8><style>@font-face{font-family:J;src:url(file://%s);font-weight:700}@font-face{font-family:J;src:url(file://%s);font-weight:500}
body{margin:0;background:#b9d8c6}svg{display:block;font-family:J}text{font-weight:700}</style><svg id=s width=1080 height=1350 viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg"></svg><script>
const N=%s,T=%s,INK='#1c2744',CREAM='#fbf3df',RED='#c4301c',BRASS='#e0a83a',K1='#d7ae74',K2='#c4965a',K3='#a97c45',s=document.getElementById('s');
const P=[[540,190],[856,355],[856,685],[540,850],[224,685],[224,355]];
const A=['M650 118C745 74 850 96 856 178','M968 372C1052 430 1052 610 968 668','M856 850C850 940 762 984 656 952','M424 952C318 984 230 940 224 850','M112 668C28 610 28 430 112 372','M224 178C230 96 335 74 430 118'];
const cl=(x)=>Math.max(0,Math.min(1,x)),io=(x)=>{x=cl(x);return x*x*(3-2*x)},out=(x)=>1-Math.pow(1-cl(x),3),back=(x)=>{x=cl(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
/* a parcel with its label, its middle at 0,0. four shapes */
const box=(x,y,w,h,k,d)=>`<path d="M${x} ${y}h${w}v${h}h${-w}z" fill="${k}"/><path d="M${x+w-16} ${y}h16v${h}h-16z" fill="${d}"/>`;
function parcel(i,red){const tw=red?RED:'#6b4a24',st=`fill="none" stroke="${tw}" stroke-width="${red?6:4}" stroke-linecap="round"`,k=i%%2?K2:K1,d=i%%2?K3:K2;let a;
 if(i%%3===0)a=box(-78,-30,156,72,k,d)+`<path d="M-78 6h156M0 -30v72M0 -30c-24 -20 -30 4 0 0c24 -20 30 4 0 0" ${st}/>`;
 else if(i%%3===1)a=box(-92,-14,184,56,k,d)+`<path d="M-92 14h184M-36 -14v56M36 -14v56" ${st}/><path d="M52 -8h20v20h-20z" fill="${RED}"/>`;
 else a=`<path d="M-66 42C-78 6 -58 -18 -18 -24L-28 -48C-10 -40 10 -40 28 -48L18 -24C58 -18 78 6 66 42Z" fill="${k}"/><path d="M36 -18C62 -4 70 20 66 42L42 42C50 22 48 -2 36 -18Z" fill="${d}"/><path d="M-20 -24C-6 -16 6 -16 20 -24M-2 -18C-14 8 -14 26 -8 42M2 -18C20 4 22 24 18 42" ${st}/>`;
 const t=T[i],h=t.length>1?72:44;
 return a+`<path d="M-102 44h204v${h}h-204z" fill="${CREAM}"/><path d="M-102 44h8v${h}h-8z" fill="${K2}"/>`+t.map((x,j)=>`<text x="4" y="${74+j*29}" font-size="29" fill="${INK}" text-anchor="middle">${x}</text>`).join('');}
const CAP=[[0,2.0,'you got something',"you don't want."],[2.0,3.35,'so did','everybody.'],[3.35,6.25,'everybody points at','something better.'],[6.25,7.45,'and when it','goes round,'],[7.45,10.2,'everybody','swaps.'],[10.2,99,'the returns desk.',"it's open."]];
const START=[3.45,3.95,4.45,4.95,5.45,6.25],LONG=[.36,.36,.36,.36,.36,.62],SHUT=6.87,GO=7.5,THERE=8.9;
document.body.insertAdjacentHTML('beforeend','<svg id=m width=0 height=0>'+A.map((d)=>`<path d="${d}"/>`).join('')+'</svg>');const M=[...document.querySelectorAll('#m path')],LEN=M.map((p)=>p.getTotalLength());
window.draw=(t)=>{const zk=io((t-1.55)/1.05),Z=2.4+(1-2.4)*zk,FX=540,FY=42+463/Z;let o=`<g transform="translate(540 505) scale(${Z}) translate(${-FX} ${-FY})">`+'<rect x="-1000" y="-1000" width="3080" height="3350" fill="#b9d8c6"/>';for(let x=0;x<1080;x+=216)o+=`<rect x="${x}" y="-300" width="6" height="1400" fill="#aed0bd"/>`;for(let y=-202;y<=1010;y+=202)o+=`<rect x="0" y="${y}" width="1080" height="6" fill="#aed0bd"/>`;
 const shut=t>SHUT,pulse=shut?1+.9*Math.exp(-(t-SHUT)*5)*Math.cos((t-SHUT)*18):1;
 A.forEach((d,i)=>{const u=out((t-START[i])/LONG[i]);if(u<=0)return;const L=LEN[i]*u,e=M[i].getPointAtLength(L),b=M[i].getPointAtLength(Math.max(0,L-14)),g=Math.atan2(e.y-b.y,e.x-b.x),w=(shut?11:8)*pulse,hd=26+w,q=M[i].getPointAtLength(Math.max(0,L-hd*.7));
  const hx=e.x+Math.cos(g)*6,hy=e.y+Math.sin(g)*6,ln=Math.max(0,L-hd*.62);
  o+=`<path d="${d}" fill="none" stroke="${CREAM}" stroke-width="${w+9}" stroke-linecap="round" stroke-dasharray="${ln} 9999"/><path d="${d}" fill="none" stroke="${RED}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${ln} 9999"/>`;
  o+=`<path d="M${hx} ${hy}L${hx-Math.cos(g-.52)*hd} ${hy-Math.sin(g-.52)*hd}L${hx-Math.cos(g+.52)*hd} ${hy-Math.sin(g+.52)*hd}Z" fill="${RED}" stroke="${CREAM}" stroke-width="4" paint-order="stroke" stroke-linejoin="round"/>`;});
 const at=(i)=>i?1.98+i*.13:-1;
 /* the people, then the parcels in front of them */
 P.forEach(([x,y],i)=>{const u=back((t-at(i))/.42);if(t<at(i))return;const hop=t>THERE?Math.abs(Math.sin((t-THERE-i*.05)*6.4))*30*Math.exp(-Math.max(0,t-THERE)*1.15):0,look=i&&t>START[i]&&t<START[i]+.3?-6*Math.sin((t-START[i])/.3*Math.PI):0;
  o+=`<image href="data:image/png;base64,${N[i]}" x="${x-80}" y="${Math.round(y-148+(1-u)*60-(t<THERE+.0?0:hop)+look)}" width="160" height="160" style="image-rendering:pixelated" opacity="${cl((t-at(i))/.12)}"/>`;});
 P.forEach(([x,y],i)=>{if(t<at(i))return;const u=back((t-at(i)-.08)/.42),j=(i+5)%%6,k=io((t-GO-i*.03)/(THERE-GO-.18));let X=x,Y=y+36+(1-u)*70,r=0;
  if(k>0){/* back along the string to whoever was pointing at it, swinging in and out of the two parcels' places */const e=M[j],z=LEN[j]*(1-k),q=e.getPointAtLength(z),p={x:540+(q.x-540)*.86,y:520+(q.y-520)*.84},to=P[j],a0=io(k*4),a1=io((k-.75)*4);X=(x*(1-a0)+p.x*a0)*(1-a1)+to[0]*a1;Y=((y+36)*(1-a0)+p.y*a0)*(1-a1)+(to[1]+36)*a1;r=Math.sin(k*Math.PI*2)*9;}
  o+=`<g transform="translate(${X.toFixed(1)} ${Y.toFixed(1)}) rotate(${r.toFixed(2)})" opacity="${cl((t-at(i)-.08)/.1)}">${parcel(i,shut)}</g>`;});
 o+=`</g><rect y="1010" width="1080" height="340" fill="${INK}"/>`;const c=CAP.find((c)=>t>=c[0]&&t<c[1]),v=c[0]?out((t-c[0])/.25):1;
 o+=`<g opacity="${v}" transform="translate(0 ${(1-v)*16})"><text x="54" y="1126" font-size="98" letter-spacing="-3" fill="${CREAM}">${c[2]}</text><text x="54" y="1226" font-size="98" letter-spacing="-3" fill="${BRASS}">${c[3]}</text></g>`;
 o+=`<text x="54" y="1312" font-size="32" fill="${CREAM}">@officenoun</text><text x="1026" y="1312" font-size="32" fill="${CREAM}" text-anchor="end" style="font-weight:500">officenoun.xyz/returns</text>`;s.innerHTML=o;};
</script>''' % (F % 700, F % 500, json.dumps([noun(*w) for w in WHO]), json.dumps(THINGS))
open('/tmp/wk/rfilm/p.html', 'w').write(HTML)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': 1080, 'height': 1350}); errs = []; g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto('file:///tmp/wk/rfilm/p.html'); g.evaluate('draw(1)'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(300)
    if ARGS[0] == 'still':
        for t, o in zip(ARGS[1::2], ARGS[2::2]): g.evaluate(f'draw({t})'); g.screenshot(path=o)
    else:
        out = ARGS[0]; tmp = out[:-4] + '.part.mp4'; f = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
        for n in range(int(DUR * FPS)): g.evaluate(f'draw({n / FPS})'); f.stdin.write(g.screenshot(type='jpeg', quality=95))
        f.stdin.close(); assert f.wait() == 0; os.rename(tmp, out)
    print('errors', errs); b.close()
