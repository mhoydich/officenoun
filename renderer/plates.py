from base import *
from playwright.sync_api import sync_playwright
F='../public/lights/jost-latin-%d-normal.woff2';b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
CSS=''.join(f'@font-face{{font-family:Jost;font-weight:{q};src:url(data:font/woff2;base64,{b64(F%q)})}}' for q in(500,700))+f'@font-face{{font-family:Plex;font-weight:600;src:url(data:font/woff2;base64,{b64("../public/certificates/plex-mono.woff2")})}}*{{margin:0}}html,body{{background:transparent}}svg{{display:block}}'
roof=json.load(open('data/sprites.json'))['OFFICENOUN'][0]
def tx(x,y,s,z,w=700,f=INK,a='start',sp=0,fam='Jost'): return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{w}" font-size="{z}" fill="{f}" text-anchor="{a}" letter-spacing="{sp}">{s}</text>'
def svg(b,w=W,h=H): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{b}</svg>'
def rays(cx,cy,c,n=13): return ''.join(f'<path fill="{c}" d="M{cx} {cy}L{cx+2400*math.cos(t):.0f} {cy+2400*math.sin(t):.0f}L{cx+2400*math.cos(t+math.pi/(2*n)):.0f} {cy+2400*math.sin(t+math.pi/(2*n)):.0f}Z"/>' for t in [math.pi+i*math.pi/n for i in range(n)])
def tower(col): return f'<g transform="translate({OX} {OY}) scale({S})"><image href="{roof}" x="550" y="0" width="200" height="200" style="image-rendering:pixelated"/>'+''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h+2}" fill="{col}"/>' for x,y,w,h in TIER)+'</g>'
MINTA='8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu'
band=lambda:f'<rect y="660" width="{W}" height="60" fill="{INK}"/>'+tx(40,700,'$OFFICENOUN',26,700,SUN)+tx(256,699,MINTA,20,600,CREAM,fam='Plex')+tx(1240,699,'a memecoin. it entitles you to nothing.',23,500,CREAM,'end')
P={}
P['sunset']=(svg(f'<rect width="{W}" height="{H}" fill="{CORAL}"/>'+rays(834,660,'#ff7a4d')+tower(INK)+band()),W,H)
P['napsky']=(svg(f'<rect width="{W}" height="{H}" fill="#101a3d"/>'+tower('#0a1129')+band()),W,H)
r=random.Random(5);st=''.join(f'<circle cx="{r.randrange(W)}" cy="{r.randrange(560)}" r="{r.choice((1.2,1.6,2.2))}" fill="{CREAM}" opacity="{r.choice((.35,.55,.8))}"/>' for _ in range(120))
P['nightsky']=(svg(f'<rect width="{W}" height="{H}" fill="{NIGHT}"/>'+st),W,H)
P['nightfg']=(svg(tower('#0d1738')+band()),W,H)
P['t_lights']=(svg(tx(40,300,str(N),230,700,INK,sp=-12)+tx(46,366,'lights are on.',62,700,INK,sp=-1.5)+tx(48,430,'one window for every holder.',30,500,INK)+tx(48,470,'every lit one is a note.',30,500,INK)),W,H)
P['t_late']=(svg(tx(40,522,'after hours',70,700,CREAM,sp=-2)+tx(44,570,f'{N} lights still on.',32,500,CREAM)+tx(44,610,'working late, or forgot.',32,500,CREAM)),W,H)
P['t_bye']=(svg(tx(40,522,'good night',70,700,CREAM,sp=-2)+tx(44,570,'it starts again in a second.',32,500,CREAM)+tx(44,610,'officenoun.xyz/live',32,700,SUN)),W,H)
d0=datetime.date(2026,11,12)
for i in range(39):
    d=d0+datetime.timedelta(i);s=d.strftime('%b ').lower()+str(d.day);last=i==38
    sub=['the office made a coin.','then it was quiet.'] if i<3 else ['quiet.','day '+str(i)+' of 38.'] if not last else ['1:18 am.','somebody found the switch.']
    P[f'd{i}']=(svg(tx(40,300,s,118,700,CREAM if not last else SUN,sp=-4)+tx(46,366,sub[0],38,700,CREAM)+tx(46,412,sub[1],31,500,CREAM)),W,H)
P['zzz']=(svg(tx(4,40,'z',44,700,CREAM),44,52),44,52)
door=lambda x,k:f'<g transform="translate({x} 0)"><rect width="641" height="720" fill="{SUN}"/><rect x="{60 if k else 40}" y="50" width="540" height="620" fill="none" stroke="{INK}" stroke-width="6"/><rect x="{100 if k else 80}" y="90" width="460" height="540" fill="none" stroke="{INK}" stroke-width="3"/>'+''.join(f'<rect x="{(150 if k else 130)+q*62}" y="140" width="28" height="440" fill="{CORAL if q%2 else INK}"/>' for q in range(6))+'</g>'
P['doors']=(svg(door(0,0)+door(640,1)+f'<rect x="637" width="6" height="720" fill="{INK}"/>'),W,H)
for k,(no,a,arrow) in {0:('street','office noun. a six minute show, all day.',0),96:('4','the hallway',1),144:('13','there was no button for this yesterday.',1),228:('lobby','the people who follow the office',-1),288:('up','the rest of the building',1),324:('street','after hours',-1)}.items():
    tri={1:'M0 34L22 0L44 34Z',-1:'M0 0L22 34L44 0Z',0:'M5 17a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z'}[arrow];c=CORAL if no=='13' else SUN
    P[f's{k}']=(svg(f'<rect x="250" y="210" width="780" height="300" fill="{INK}"/><rect x="266" y="226" width="748" height="268" fill="none" stroke="{CREAM}" stroke-width="3"/><path transform="translate(306 266)" fill="{c}" d="{tri}"/>'+tx(640,390,no,150 if len(no)<3 else 118,700,c,'middle',sp=-4)+tx(640,458,a,34,500,CREAM,'middle')),W,H)
wall=f'<rect width="{W}" height="{H}" fill="{MINT}"/><rect y="0" width="{W}" height="26" fill="{INK}"/>'
for x in(70,330,850,1110): wall+=f'<rect x="{x}" y="196" width="150" height="364" fill="{INK}"/><rect x="{x+12}" y="208" width="126" height="352" fill="{"#ffb81f" if x in(70,1110) else "#33488f"}"/><circle cx="{x+75}" cy="290" r="34" fill="{CREAM}"/><circle cx="{x+118}" cy="400" r="7" fill="{INK}"/>'
for x in(270,640,1010): wall+=f'<rect x="{x-2}" y="26" width="4" height="64" fill="{INK}"/><path d="M{x-46} 118A46 34 0 0 1 {x+46} 118Z" fill="{CORAL}"/><circle cx="{x}" cy="120" r="11" fill="{CREAM}"/>'
wall+=f'<circle cx="640" cy="406" r="186" fill="{CREAM}"/><rect y="560" width="{W}" height="160" fill="{INK}"/><rect y="560" width="{W}" height="8" fill="{CORAL}"/>'
P['wall']=(svg(wall),W,H)
for j,e in enumerate(STAFF): P[f'n{j}']=(svg(tx(60,92,'no. '+e['no'],72,700,SUN,sp=-2)+tx(330,58,'known for',26,500,'#b9c3e6')+tx(330,98,e['known'],42,700,CREAM)+tx(1220,58,'one of a billion. officenoun.xyz/billion',24,500,'#b9c3e6','end'),W,130),W,130)
P['led']=(svg(tx(110,200,'13',150,700,CORAL,'middle',sp=-6)+tx(110,246,'the 13th floor',26,500,'#8c93ab','middle')+tx(110,280,'officenoun.xyz/13',22,500,'#5e657d','middle'),220,300),220,300)
rows=-(-len(FOLK)//4);SH=rows*84+20
P['names']=(svg(''.join(tx(40+(i%4)*304+82,(i//4)*84+50,'@'+h,24 if len(h)<12 else 21 if len(h)<14 else 19,500,CREAM) for i,h in enumerate(FOLK)),W,SH),W,SH)
P['you']=(svg(tx(640,70,'and you, if you follow.',64,700,SUN,'middle',sp=-1.5)+tx(640,118,'the list is redrawn, so there is always room.',32,500,CREAM,'middle'),W,140),W,140)
import floors as B
for i,f in enumerate(B.FLOORS):
    lob=f['n']=='L';bg='#0c1638' if lob else f['bg'];fg=f['fg']
    foot=(tx(60,650,'$OFFICENOUN',34,700,SUN)+tx(332,648,MINTA,25,600,CREAM,fam='Plex')+tx(60,696,'no airdrop, no claim page. if a post offers one, it isn\'t us.',31,500,CREAM)) if lob else tx(60,682,f['url'],62,700,SUN,sp=-1.5)
    P[f'u{i}']=(svg(f'<rect width="{W}" height="{H}" fill="{bg}"/>'+(f'<path d="M900 600V250H1220V600" fill="none"/>' if lob else '')+tx(1232,590,f['n'],470,700,fg,'end',sp=-16).replace('<text ','<text opacity=".16" ')+f'<rect y="600" width="{W}" height="120" fill="{INK}"/><rect y="600" width="{W}" height="7" fill="{SUN if lob else CREAM}"/>'+f'<g transform="translate(500 270) scale(1.65)">{B.prop(f["prop"])}</g>'+tx(56,140,f['name'],122,700,fg,sp=-4)+tx(62,200,f['line'],46,500,fg,sp=-.5)+foot),W,H)
    P[f'un{i}']=(svg(f'<image href="{B.uri(B.sprite(f))}" x="96" y="248" width="352" height="352" style="image-rendering:pixelated"/>'),W,H)
os.makedirs('pl',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':W,'height':H});first=True
    for k,(s,w,h) in P.items():
        g.set_viewport_size({'width':w,'height':h});g.set_content(f'<style>{CSS}</style>{s}')
        g.evaluate("Promise.all([document.fonts.load('700 40px Jost'),document.fonts.load('500 40px Jost'),document.fonts.load('600 20px Plex')])")
        if first:g.wait_for_timeout(300);first=False
        g.screenshot(path=f'pl/{k}.png',omit_background=True)
    b.close()
print(len(P),'plates',len(FOLK),'names',rows,'rows',SH)
