"""What the wall needs to know to show its pictures in different ways: who made each one, what color it mostly is, how big the real one is,
whether it moves, and where it was put up. It also makes a small copy of each, and a small moving copy of the ones that move.
It reads public/wall/pieces.json and what we already keep about each piece, asks objkt how big the real ones are, and writes public/wall/ways.json and public/wall/small/.
    python3 -I scripts/wall-ways.py          only does the ones it hasn't done
    python3 -I scripts/wall-ways.py all      does every one again
A picture that isn't in ways.json yet still hangs on the wall. It just isn't in the other ways of looking until this has been run."""
import json,os,sys,subprocess,urllib.request,tempfile
import numpy as np
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; SMALL=ROOT+'public/wall/small/'; OUT=ROOT+'public/wall/ways.json'; SIDE=160; MOVE=132
rd=lambda f: json.load(open(ROOT+f)); os.makedirs(SMALL,exist_ok=True)
PLACE={'solana':'solana','KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton':'hen','KT1XaCf6gkjFnKg3QmPfn6gep53moMvjkj1E':'open','KT1AFq5XorPduoYyWxs5gEyrFK6fVjJVbtCj':'aka','KT1MxDwChiDwd6WBVs24g1NjERUoK622ZEFp':'8bidou','KT1VikAWA8wQHLZgHoAGL7Z9kCjgbCEnvWA3':'8bidou','KT1LjmAdYQCLBjwv4S2oFkEzyHVkomAf5MrW':'versum'}
# objkt hasn't measured these, so somebody looked at the file. the first four are kept on the chain itself
KNOWN={'KT1MxDwChiDwd6WBVs24g1NjERUoK622ZEFp/14184':8,'KT1MxDwChiDwd6WBVs24g1NjERUoK622ZEFp/16871':8,'KT1MxDwChiDwd6WBVs24g1NjERUoK622ZEFp/20017':8,'KT1VikAWA8wQHLZgHoAGL7Z9kCjgbCEnvWA3/886':24,'KT1XaCf6gkjFnKg3QmPfn6gep53moMvjkj1E/43157':13889,'KT1MAnYncnjZ4R98G7JD9tLuMFDqF1edNPXm/22':1600,'KT1DkiD1UyMXLgGX7WrU8SuezvU7hrhZs2YX/4':2600,'KT1XaCf6gkjFnKg3QmPfn6gep53moMvjkj1E/51084':1024,
 'KT1XaCf6gkjFnKg3QmPfn6gep53moMvjkj1E/43169':13889}
wall=rd('public/wall/pieces.json')['pieces']; piece={(p['c'],p['t']):p for p in rd('data/pieces.json')['pieces']}; who={s:p for p in rd('data/by.json')['people'] for s in p['pieces']}; live={(p['c'],p['t']):p for p in rd('public/live/walls/art.json')['pieces']}
old=json.load(open(OUT))['pieces'] if os.path.exists(OUT) and 'all' not in sys.argv else {}
def sizes(keys):
    """how big the artist's own file is, in dots. a drawing made of lines, or a page, hasn't got a size"""
    out={}
    for i in range(0,len(keys),40):
        q=dict(query='query($o:[token_bool_exp!]!){token(where:{_or:$o},limit:200){fa_contract token_id mime dimensions}}',variables=dict(o=[dict(fa_contract=dict(_eq=c),token_id=dict(_eq=t)) for c,t in keys[i:i+40]]))
        d=json.load(urllib.request.urlopen(urllib.request.Request('https://data.objkt.com/v3/graphql',data=json.dumps(q).encode(),headers={'content-type':'application/json','user-agent':'curl/8'}),timeout=60))
        for x in d['data']['token']: out[x['fa_contract'],x['token_id']]=(x['mime'] or '',x['dimensions'])
    return out
def lab(a):
    """OKLab, where the same step looks like the same step"""
    a=a.astype(np.float64)/255; a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); r,g,b=a[...,0],a[...,1],a[...,2]
    l=np.cbrt(.4122214708*r+.5363325363*g+.0514459929*b); m=np.cbrt(.2119034982*r+.6806995451*g+.1073969566*b); s=np.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
    return .2104542553*l+.7936177850*m-.0040720468*s,1.9779984951*l-2.4285922050*m+.4505937099*s,.0259040371*l+.7827717662*m-.8086757660*s
def color(im):
    """the color there's most of: which way round the wheel it is (0 to 359, or none if it's really a gray), and how light"""
    im=im.convert('RGB'); im.thumbnail((96,96),Image.BOX); L,A,B=lab(np.asarray(im)); C=np.hypot(A,B); H=np.degrees(np.arctan2(B,A))%360; W=np.clip((C-.035)/.09,0,1); light=round(float(L.mean())*100)
    vivid=round(float(W.mean())*100)
    if vivid<10: return None,light,vivid
    h=np.bincount((H.ravel()/5).astype(int)%72,weights=(W*C**.5).ravel(),minlength=72); ring=np.concatenate([h[-3:],h,h[:3]]); smooth=np.convolve(ring,[.25,.6,1,1.2,1,.6,.25],'valid'); top=int(smooth.argmax())*5+2.5
    near=np.abs((H-top+180)%360-180)<22; w=(W*C)*near; off=((H-top+180)%360-180); return int(round(top+float((off*w).sum()/w.sum())))%360,light,vivid
def film(p):
    """a small moving copy, up to four and a half seconds, for a picture that moves"""
    g=live.get((p['c'],p['t']),{}); f=ROOT+'public/live/walls/'+g['src'] if g.get('src','').endswith('.mp4') else None; alt=os.environ.get('MOVING','')+'/'+(p['c'][3:11]+'-'+p['t'][:12]).lower()+'.a'
    f=f if f and os.path.exists(f) else alt if os.path.exists(alt) else None
    if not f: return None
    d=tempfile.mkdtemp(); subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-t','4.5','-vf',f'fps=8,scale={MOVE}:{MOVE}:force_original_aspect_ratio=decrease:flags=area',d+'/%03d.png'],check=True)
    fr=[Image.open(d+'/'+x).convert('RGB') for x in sorted(os.listdir(d))]; name=p['pic'].rsplit('.',1)[0]+'.m.webp'
    if len(fr)<2: return None
    for q in (55,42,30,20):
        fr[0].save(SMALL+name,save_all=True,append_images=fr[1:],duration=125,loop=0,quality=q,method=5,minimize_size=True)
        if os.path.getsize(SMALL+name)<42_000: break
    return name
todo=[p for p in wall if p['c']+'/'+p['t'] not in old and p.get('pic')]; real=sizes([(p['c'],p['t']) for p in todo if p['c']!='solana']) if todo else {}; out={}
for p in wall:
    k=p['c']+'/'+p['t']; n=(p['c'],p['t']); q=piece.get(n); o=who.get(q['slug']) if q else None; mine=dict(**(dict(slug=q['slug'],line=q['line']) if q else {}),who=o['name'] if o else p['by'],**(dict(page=o['slug']) if o else {}),at=PLACE.get(p['c'],'own'),**(dict(play=1) if q and q.get('play') else {}))
    if k in old: out[k]={**{x:y for x,y in old[k].items() if x not in('slug','line','who','page','at','play')},**mine}; continue
    if not p.get('pic'): continue
    im=Image.open(ROOT+'public/wall/art/'+p['pic']); im.seek(0); im=im.convert('RGBA'); b=Image.new('RGBA',im.size,(255,255,255,255)); b.alpha_composite(im); im=b.convert('RGB'); hue,light,vivid=color(im); s=im.copy(); s.thumbnail((SIDE,SIDE),Image.LANCZOS); s.save(SMALL+p['pic'],quality=72,method=6)
    mime,dim=real.get(n,('',None)); px=None
    if not any(x in mime for x in('svg','directory','html','gltf','pdf')):
        a=((dim or {}).get('artifact') or {}).get('dimensions') or {}; px=max(a.get('width') or 0,a.get('height') or 0) or KNOWN.get(k)
    row=dict(hue=hue,light=light,vivid=vivid,px=px); m=film(p) if (live.get(n,{}).get('kind') in('gif','video') or mime in('image/gif',) or mime.startswith('video/')) else None
    if m: row['moves']=m
    out[k]={**row,**mine}; print(p['name'][:40].encode('ascii','replace').decode(),'|',row)
json.dump(dict(about='made by scripts/wall-ways.py, so change that and not this',pieces=out),open(OUT,'w'),ensure_ascii=False,indent=0,separators=(',',':')); open(OUT,'a').write('\n')
keep={p['pic'] for p in wall if p.get('pic')}|{v['moves'] for v in out.values() if v.get('moves')}; [os.remove(SMALL+f) for f in os.listdir(SMALL) if f not in keep]
print(len(out),'of',len(wall),'|',sum(1 for v in out.values() if v.get('moves')),'move |',round(sum(os.path.getsize(SMALL+f) for f in os.listdir(SMALL) if not f.endswith('.m.webp'))/1e6,2),'MB still,',round(sum(os.path.getsize(SMALL+f) for f in os.listdir(SMALL) if f.endswith('.m.webp'))/1e6,2),'MB moving')
