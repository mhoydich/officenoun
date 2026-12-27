# the letters the server draws the live numbers with. one file: a small index, then every letter as plain alpha
import json,struct
from fontTools.ttLib import TTFont
from PIL import Image,ImageDraw,ImageFont
for w in(500,700):
    t=TTFont(f'/tmp/fauc/public/lights/jost-latin-{w}-normal.woff2'); t.flavor=None; t.save(f'/tmp/wk/all/jost{w}.ttf')
D='0123456789'; A='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'+D+"$.,:%+-/'’()? "
SETS={'price':(700,82,D+'$.'),'mid':(700,44,D+'$.,'),'stat':(700,32,D+'$.,KMB%+-'),'bold':(700,25,A),'text':(500,22,A)}
idx={}; blob=bytearray()
for name,(w,size,chars) in SETS.items():
    f=ImageFont.truetype(f'/tmp/wk/all/jost{w}.ttf',size); wide=max(f.getlength(c) for c in D); g={}
    for c in dict.fromkeys(chars):
        adv=f.getlength(c); im=Image.new('L',(size*2,size*2),0); ox=size//2; ImageDraw.Draw(im).text((ox,int(size*1.3)),c,font=f,fill=255,anchor='ls'); b=im.getbbox()
        if not b: g[c]=[round(adv,2),0,0,0,0,0]; continue
        m=im.crop(b); g[c]=[round(adv,2),b[0]-size//2,b[1]-int(size*1.3),m.width,m.height,len(blob)]; blob+=m.tobytes()
    idx[name]=g
j=json.dumps(idx,separators=(',',':'),ensure_ascii=False).encode(); open('/tmp/wk/all/live/glyphs.bin','wb').write(struct.pack('<I',len(j))+j+bytes(blob)); print(len(j),len(blob))
