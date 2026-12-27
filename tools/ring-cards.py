"""a picture of the ring with somebody's threads lit, for posting. cards.py <outdir> [slug ...]"""
import sys,json,os,html
from playwright.sync_api import sync_playwright as P
out=sys.argv[1]; os.makedirs(out,exist_ok=True); W=json.load(open('/tmp/oo2/public/by/ring.json')); ppl=W['people']; by=[p['slug'] for p in ppl]
def say(a): return a[0] if len(a)==1 else ', '.join(a[:-1])+' and '+a[-1]
NUM='no one two three four five six seven eight nine ten'.split()
def num(n): return NUM[n] if n<=10 else str(n)
def lines(i):
    to=[ppl[b if a==i else a]['name'] for a,b,w in W['links'] if (a==i and w&2) or (b==i and w&1)]; fr=[ppl[b if a==i else a]['name'] for a,b,w in W['links'] if (a==i and w&1) or (b==i and w&2)]; me=ppl[i]['name']; dot='' if me.endswith('.') else '.'
    L=[]
    if to: L.append(('to',f"{say(to)} own{'s' if len(to)==1 else ''} something by {me}{dot}" if len(to)<=3 else f"{num(len(to))} people on our walls own something by {me}{dot}"))
    if fr: L.append(('from',f"{me} owns something by {say(fr)}"+('' if fr[-1].endswith('.') else '.') if len(fr)<=3 else f"{me} owns something by {num(len(fr))} of them."))
    return [(c,t[0].upper()+t[1:] if c=='to' and t.split()[0] in NUM else t) for c,t in L]
CSS="""*{box-sizing:border-box}body{margin:0;width:1600px;height:900px;background:radial-gradient(1200px 900px at 1130px 450px,#20244a,#14162b 70%);color:#fff0d6;font:500 44px/1.24 Jost;overflow:hidden}
.t{position:absolute;left:64px;top:0;bottom:0;width:600px;display:flex;flex-direction:column;justify-content:center;gap:26px}h1{margin:0;font-size:var(--s);line-height:1.02;font-weight:700;overflow-wrap:anywhere}p{margin:0}.to{color:#ffcf6b}.from{color:#ff9db0}.u{color:#b3adcf;font-size:34px;margin-top:6px}
.ring{position:absolute!important;right:22px;top:10px;width:880px!important;max-width:none!important;margin:0!important}.hub img{max-width:300px!important;max-height:250px!important}.hub b{display:none!important}"""
def page(i,title=None,sub=None):
    t=title or ppl[i]['name']; n=len(t); m=max(map(len,t.split())); s=min(128 if n<=8 else 104 if n<=11 else 84, int(1020/m))
    body=f"<h1 style='--s:{s}px'>{html.escape(t)}</h1>"+(f"<p>{html.escape(sub)}</p>" if sub else ''.join(f"<p class={c}>{html.escape(x)}</p>" for c,x in lines(i)))+f"<p class=u>officenoun.xyz/by{'' if title else '/'+ppl[i]['slug']}</p>"
    return f"<!doctype html><meta charset=utf-8><link rel=stylesheet href=/piece/piece.css><style>{CSS}</style><div class=t>{body}</div><div><div class=ring data-who={ppl[i]['slug']}><canvas></canvas><div class=rim></div><div class=hub><a><img alt=''><b></b></a></div></div></div><script type=module src=/by/ring.js></script>"
if __name__=='__main__':
    with P() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':1600,'height':900}); cur={}
        g.route('**/card',lambda r:r.fulfill(status=200,content_type='text/html',body=cur['h']))
        for s in (sys.argv[2:] or by):
            cur['h']=page(by.index('paraxenod'),"They own each other's work",f"{len(ppl)} artists on our walls, joined up by who owns whose.") if s=='ring' else page(by.index(s)); g.goto('http://127.0.0.1:8821/card'); g.wait_for_selector('.ring[data-ready]'); g.wait_for_function("document.querySelector('.hub img').complete&&document.querySelector('.hub img').naturalWidth>0"); g.evaluate('document.fonts.ready'); g.wait_for_timeout(2100)
            g.screenshot(path=f'{out}/{s}.jpg',type='jpeg',quality=88)
        b.close()
    print(len(os.listdir(out)),sum(os.path.getsize(out+'/'+f) for f in os.listdir(out))//1000,'kB')
