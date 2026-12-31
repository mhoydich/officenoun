"""Office Noun Hires: 'first day' assembly video for a finished Build-a-Noun hire.
usage: python3 assembly.py <hire-number> <outdir>   (reads hires.json and ../traits.json beside this file)
makes <slug>-first-day.mp4 (1080x1350, 30fps, ~7s, H.264) and a smaller GIF."""
import json,os,sys,subprocess,math
from PIL import Image,ImageDraw,ImageFont
HERE=os.path.dirname(os.path.abspath(__file__))
T=json.load(open(os.path.join(HERE,"..","traits.json")))
H={h["n"]:h for h in json.load(open(os.path.join(HERE,"hires.json")))["hires"]}[int(sys.argv[1])]
OUT=sys.argv[2];os.makedirs(OUT,exist_ok=True)
ORDER=["body","accessory","head","glasses"];FPS=30;W,HH=1080,1350;S=20;OX,OY=220,170
FB="/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf";FR="/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
f=lambda p,s:ImageFont.truetype(p,s)
def layer(k,name):
    im=Image.new("RGBA",(32*S,32*S),(0,0,0,0));d=ImageDraw.Draw(im)
    b=bytes.fromhex(dict(T[k])[name][2:]);top,right,left=b[1],b[2],b[4];x,y=left,top
    for i in range(5,len(b),2):
        n,c=b[i],b[i+1]
        while n>0:
            m=min(n,right-x)
            if c: d.rectangle([x*S,y*S,(x+m)*S-1,y*S+S-1],fill="#"+T["palette"][c])
            x+=m;n-=m
            if x>=right: x=left;y+=1
    return im
L={k:layer(k,H["picks"][k]) for k in ORDER}
def base():
    im=Image.new("RGB",(W,HH),"#f7f3e9");d=ImageDraw.Draw(im)
    d.rectangle([0,0,W,120],fill="#17171b");d.text((60,38),"FIRST DAY · OFFICE NOUN",font=f(FB,44),fill="#f7f3e9")
    d.text((1020,48),"#%03d"%H["n"],font=f(FB,30),fill="#e9265c",anchor="ra")
    d.rectangle([OX,OY,OX+640,OY+640],fill="#"+H["bg"]);return im
def desk(d):d.rectangle([160,770,920,814],fill="#8a5a3b");d.rectangle([160,814,920,828],fill="#6d4329")
ease=lambda t:1-(1-t)**3
bounce=lambda t:(1-math.cos(t*math.pi*2.2)*math.exp(-5*t)) if t<1 else 1
BEAT=24  # frames per trait
frames=[]
total=14+BEAT*4+18+50
for fi in range(total):
    im=base();d=ImageDraw.Draw(im)
    lines=[]
    for i,k in enumerate(ORDER):
        t0=14+i*BEAT;t=(fi-t0)/16
        if t<0: continue
        dy=int((1-min(1,ease(max(0,t))))*-260) if t<1 else 0
        im.paste(L[k],(OX,OY+dy),L[k]);lines.append((k,H["by"][k],min(1,max(0,(fi-t0)/10))))
    desk(d)
    for i,(k,who,a) in enumerate(lines):
        col=tuple(int(c1+(c2-c1)*a) for c1,c2 in zip((247,243,233),(23,23,27)))
        d.text((540,1012+i*46),k+" · "+who,font=f(FB,30),fill=col,anchor="ma")
    d.text((540,960),"added by:",font=f(FR,28),fill="#575965",anchor="ma")
    tn=fi-(14+BEAT*4)
    if tn>=0:
        a=min(1,tn/10);col=tuple(int(c1+(c2-c1)*a) for c1,c2 in zip((247,243,233),(23,23,27)))
        d.text((540,880),H["title"],font=f(FB,54),fill=col,anchor="ma")
    ts=fi-(14+BEAT*4+18)
    if ts>=0:
        sc=max(1,2.2-ts/5)
        st=Image.new("RGBA",(420,150),(0,0,0,0));sd=ImageDraw.Draw(st)
        sd.rounded_rectangle([6,6,414,144],radius=14,outline=(233,38,92,235),width=10);sd.text((210,75),"HIRED",font=f(FB,88),fill=(233,38,92,235),anchor="mm")
        st=st.rotate(-12,expand=True,resample=Image.BICUBIC);st=st.resize((int(st.width/sc*1),int(st.height/sc*1)) if sc>1 else st.size)
        st=st.resize((int(st.width*sc),int(st.height*sc))) if sc>1 else st
        im.paste(st,(760-st.width//2,300-st.height//2),st)
    d.text((540,1282),H["date"]+" · "+H.get("line","built by four bots on the Loom")+" · officenoun.xyz/bots/build",font=f(FR,22),fill="#575965",anchor="ma")
    fp=os.path.join(OUT,"f%04d.jpg"%fi);im.save(fp,quality=92);frames.append(fp)
slug=H["slug"];mp4=os.path.join(OUT,slug+"-first-day.mp4");gif=os.path.join(OUT,slug+"-first-day.gif")
subprocess.run(["ffmpeg","-y","-loglevel","error","-framerate",str(FPS),"-i",os.path.join(OUT,"f%04d.jpg"),"-c:v","libx264","-preset","veryfast","-crf","20","-pix_fmt","yuv420p","-movflags","+faststart",mp4],check=True)
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",mp4,"-vf","fps=15,scale=540:-1:flags=neighbor,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none","-loop","0",gif],check=True)
for fp in frames: os.remove(fp)
print(mp4,gif)
