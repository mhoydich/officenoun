"""the card printer at work: eight cards, one machine.   python3 film.py stills|film"""
import sys, json, subprocess, os, re; sys.path.insert(0, '/tmp')
from cardshot import FF, sync_playwright
FPS, FEED, HOLD = 30, 28, 17   # frames
CARDS = [('Maria','monday'),('Josephine','lobby'),('Theo Park','memo'),('June & Walt','motel'),('Priya','bank'),('Bea','jet'),('Lou','night shift'),('Your Name','headline')]
X = {'Your Name': dict(title='whatever you like', line='officenoun.xyz/printer')}
N = len(CARDS); LEAD = 14; TAIL = 62; TOTAL = LEAD + N * (FEED + HOLD) + TAIL
subprocess.run(['node', '/tmp/cardsheet.mjs', json.dumps([dict(name=n, stock=s, **X.get(n, {})) for n, s in CARDS]), '/tmp/prfilm/cards.json'], check=True)
S = json.load(open('/tmp/prfilm/cards.json')); box = re.search(r'<svg viewBox="0 0 1000 372".*?</svg>', open('/tmp/fauc/public/printer/index.html').read(), re.S).group(0)
NOTE = {'monday':'monday. cream stock, one sun.','lobby':'lobby. for standing near an elevator.','memo':'memo. in triplicate, probably.','motel':'motel. color tv, free ice.','bank':'bank. good for one handshake.','jet':'jet. now boarding, all rows.','headline':'nine stocks. type your name.','night shift':'night shift. best after eleven.'}
ROT = [-1.6, 1.3, -.7, 1.9, -1.2, .8, -1.8, 0]
HTML = f"""<style>{FF}*{{box-sizing:border-box}}body{{margin:0;width:1080px;height:1350px;background:#79d3bd;color:#13204d;font:700 40px/1 Jost;position:relative;overflow:hidden}}
h1{{position:absolute;left:56px;top:46px;margin:0;font-size:150px;line-height:.86;letter-spacing:-.05em}}.box{{position:absolute;left:70px;top:350px;width:940px;height:350px;z-index:50}}
.chute{{position:absolute;left:161px;top:642px;width:758px;height:560px;overflow:hidden;z-index:60}}.chute i{{position:absolute;left:0;right:0;top:0;height:9px;background:#060c20;opacity:.55;z-index:99}}
.c{{position:absolute;left:14px;top:0;width:730px;height:417.1px;transform-origin:50% 50%}}.c:after{{content:"";position:absolute;left:9px;right:-9px;bottom:-10px;height:10px;background:rgba(19,32,77,.22)}}.c svg{{display:block;width:100%;height:100%}}
#n{{position:absolute;left:56px;right:56px;top:1236px;font-size:46px;letter-spacing:-.02em}}#n b{{font-size:66px;letter-spacing:-.04em}}</style>
<h1>everybody<br>gets a card.</h1>{box}<div class="chute"><i></i>{''.join(f'<div class="c" id="c{i}" style="z-index:{i+1};visibility:hidden">{s}</div>' for i, s in enumerate(S))}</div><p id="n" style="margin:0"></p>
<script>const NOTE={json.dumps([NOTE[s] for _, s in CARDS])},ROT={json.dumps(ROT)},F={FEED},P={FEED+HOLD},L={LEAD},N={N};
function at(f){{const k=Math.floor((f-L)/P),q=f-L-k*P,run=f>=L&&k<N&&q<F;for(let i=0;i<N;i++){{const e=document.getElementById('c'+i),g=f-L-i*P;if(g<0){{e.style.visibility='hidden';continue}}e.style.visibility='visible';const st=Math.min(12,Math.floor(g/F*12)+1),y=-104*(1-st/12);const later=f-L-(i+1)*P,r=later>=0?ROT[i]*Math.min(1,(later+1)/4):0,dy=later>=0?Math.min(1,(later+1)/4)*26:0;e.style.transform=`translateY(${{y}}%) translateY(${{dy}}px) rotate(${{r}}deg)`;}}
document.querySelector('.box').style.transform=run&&Math.floor(q/2)%2?'translateY(3px)':'';document.querySelector('.l').setAttribute('fill',run?'#ffe08a':'#7d2a18');const h=document.querySelector('.hand');h.setAttribute('transform',`rotate(${{run?q/F*360:0}} 640 162)`);
const n=document.getElementById('n');if(f<L)n.textContent='type your name, pick a stock.';else if(k>=N-1&&f-L-(N-1)*P>=F)n.innerHTML='<b>officenoun.xyz/printer</b>';else n.textContent=NOTE[Math.max(0,Math.min(N-1,k))];}}</script>"""
def main(kind):
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1080, 'height': 1350}); pg.set_content(HTML); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(700)
        if kind == 'stills':
            for i, f in enumerate((4, LEAD + 12, LEAD + 45 + 30, LEAD + 45 * 3 + 14, LEAD + 45 * 6 + 32, TOTAL - 1)): pg.evaluate(f'at({f})'); pg.screenshot(path=f'/tmp/prfilm/s{i}.png')
        else:
            ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', '/tmp/prfilm/snd.wav', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', '/tmp/prfilm/tmp.mp4'], stdin=subprocess.PIPE); last = None
            for f in range(TOTAL): pg.evaluate(f'at({f})'); ff.stdin.write(pg.screenshot(type='jpeg', quality=93))
            ff.stdin.close(); assert ff.wait() == 0; os.rename('/tmp/prfilm/tmp.mp4', '/tmp/prfilm/printer.mp4')
        b.close(); print(TOTAL, TOTAL / FPS)
if __name__ == '__main__': main(sys.argv[1])
