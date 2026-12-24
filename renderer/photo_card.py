import asyncio, json, base64
from playwright.async_api import async_playwright
import sys
root=(sys.argv[1] if len(sys.argv)>1 else "/tmp/wk/teamphoto")+"/public/"
D=json.load(open(root+"photo/photo.json")); n=len(D["people"]); P=[p for p in D["people"] if not p.get("big")]; ys=sorted({p["y"] for p in P}); row=[p for p in P if p["y"]==ys[4]]; xs=sorted(p["x"] for p in row); pitch=(xs[-1]-xs[0])/(len(xs)-1); k=int(1200//pitch); m=(len(xs)-k)//2
CROP=dict(x0=round(xs[m]-pitch/2),y0=ys[4]-160,w=round(pitch*k)); print(n,"people",k,"across",CROP)
b64=lambda p: base64.b64encode(open(root+p,"rb").read()).decode()
html=f"""<style>@font-face{{font-family:J;font-weight:700;src:url(data:font/woff2;base64,{b64('lights/jost-latin-700-normal.woff2')})}}</style><canvas id=c width=1200 height=630></canvas>"""
js="""async([src,n])=>{await document.fonts.load('700 100px J');const i=new Image();i.src=src;await i.decode();
const g=c.getContext('2d');const sky=g.createLinearGradient(0,0,0,222);sky.addColorStop(0,'#0b1236');sky.addColorStop(1,'#29336f');g.fillStyle=sky;g.fillRect(0,0,1200,630);
const disc=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
for(let k=1;k<46;k++)disc((k*397)%1200,(k*89)%210,k%5?1.6:3,'rgba(255,238,203,.55)');
disc(962,116,98,'rgba(255,238,203,.12)');disc(962,116,78,'#ffeecb');disc(932,96,17,'#ecdcaa');disc(987,140,22,'#ecdcaa');disc(988,82,9,'#ecdcaa');
g.fillStyle='#ffeecb';g.font='700 112px J';g.fillText('the team photo.',42,122);
g.fillStyle='#ffb81f';g.font='700 46px J';g.fillText('everybody so far. are you in it?',46,188);
g.font='700 24px J';g.textAlign='right';g.fillStyle='#ffeecb';g.fillText('@officenoun',1176,38);
/* whole columns only, two rows from the middle, pixel for pixel; the shelves carry on to the edges */
g.imageSmoothingEnabled=false;const {x0,y0,w}=__CROP__;const mx=Math.floor((1200-w)/2);
g.fillStyle='#ffb81f';g.fillRect(0,218,1200,4);
g.drawImage(i,x0,y0,1,408,0,222,mx,408);g.drawImage(i,x0+w-1,y0,1,408,mx+w,222,1200-mx-w,408);
g.drawImage(i,x0,y0,w,408,mx,222,w,408);
return c.toDataURL('image/jpeg',.9)}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(); await pg.set_content(html)
        d=await pg.evaluate(js.replace("__CROP__",json.dumps(CROP)),["data:image/png;base64,"+b64("photo/photo.png"),n])
        open(root+"photo/card.jpg","wb").write(base64.b64decode(d.split(",")[1])); await b.close()
asyncio.run(main())
