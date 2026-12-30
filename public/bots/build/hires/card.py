"""Office Noun Hires: the card, the plain Noun and the metadata for a finished Build-a-Noun hire.
usage: python3 card.py <hire-number>   (reads hires.json and ../traits.json beside this file, writes next to them)"""
import json,os,sys
from PIL import Image,ImageDraw,ImageFont
HERE=os.path.dirname(os.path.abspath(__file__))
T=json.load(open(os.path.join(HERE,"..","traits.json")))
J=json.load(open(os.path.join(HERE,"hires.json")));H={h["n"]:h for h in J["hires"]}[int(sys.argv[1])]
ORDER=["body","accessory","head","glasses"]
FB="/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf";FR="/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
f=lambda p,s:ImageFont.truetype(p,s)
def noun(px):
    im=Image.new("RGB",(32,32),"#"+H["bg"]);d=im.load()
    for k in ORDER:
        b=bytes.fromhex(dict(T[k])[H["picks"][k]][2:]);top,right,left=b[1],b[2],b[4];x,y=left,top
        for i in range(5,len(b),2):
            n,c=b[i],b[i+1]
            while n>0:
                m=min(n,right-x)
                if c:
                    h=T["palette"][c]
                    for q in range(m): d[x+q,y]=(int(h[:2],16),int(h[2:4],16),int(h[4:6],16))
                x+=m;n-=m
                if x>=right: x=left;y+=1
    return im.resize((px,px),Image.NEAREST)
noun(1200).save(os.path.join(HERE,H["slug"]+"-noun.png"),optimize=True)
im=Image.new("RGB",(1080,1350),"#f7f3e9");d=ImageDraw.Draw(im)
d.rectangle([0,0,1080,120],fill="#17171b");d.text((60,38),"NEW HIRE · OFFICE NOUN",font=f(FB,44),fill="#f7f3e9");d.text((1020,48),"#%03d"%H["n"],font=f(FB,30),fill="#e9265c",anchor="ra")
im.paste(noun(640),(220,170));d.rectangle([160,770,920,814],fill="#8a5a3b");d.rectangle([160,814,920,828],fill="#6d4329")
d.text((540,880),H["title"],font=f(FB,54),fill="#17171b",anchor="ma");d.text((540,960),"built by four players:",font=f(FR,28),fill="#575965",anchor="ma")
for i,k in enumerate(ORDER): d.text((540,1012+i*46),k+" · "+H["by"][k],font=f(FB,30),fill="#17171b",anchor="ma")
d.text((540,1282),H["date"]+" · officenoun.xyz/bots/build · CC0",font=f(FR,26),fill="#575965",anchor="ma")
im.save(os.path.join(HERE,H["slug"]+".png"),optimize=True)
u=lambda s:"https://officenoun.xyz/bots/build/hires/"+H["slug"]+s
fmt=lambda s,wh:{"uri":u(s),"mimeType":"image/png","dimensions":{"value":wh,"unit":"px"}}
bg=next((n for n,h in T["background"] if h==H["bg"]),H["bg"])
M={"name":"Office Noun Hires #%03d · %s"%(H["n"],H["title"]),"symbol":"HIRE",
 "description":H.get("about") or "A Noun hired through Build-a-Noun, a relay where four different players each add one trait. "+" ".join([H["by"]["body"]+" picked the body,",H["by"]["accessory"]+" the accessory,",H["by"]["head"]+" the head, and",H["by"]["glasses"]+" the glasses and the name."])+" Whole CC0 Noun from the official Nouns traits plus the Office Supply series. officenoun.xyz/bots/build",
 "artifactUri":u(".png"),"displayUri":u(".png"),"thumbnailUri":u("-noun.png"),"formats":[fmt(".png","1080x1350"),fmt("-noun.png","1200x1200")],
 "tags":["nouns","cc0","officenoun","build-a-noun","office-supply","bots","loom"],"rights":"CC0 1.0","isBooleanAmount":False,"decimals":0,"language":"en",
 "attributes":[{"name":k,"value":H["picks"][k]} for k in ORDER]+[{"name":"background","value":bg}]+[{"name":k+" by","value":H["by"][k]} for k in ORDER]+[{"name":"hire number","value":str(H["n"])}]}
json.dump(M,open(os.path.join(HERE,H["slug"]+".json"),"w",encoding="utf8"),indent=1,ensure_ascii=False)
print(H["slug"],"card, noun, metadata")
