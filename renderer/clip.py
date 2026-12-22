from scenes import *
from playwright.sync_api import sync_playwright
F='../public/lights/jost-latin-%d-normal.woff2';b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
CSS=''.join(f'@font-face{{font-family:Jost;font-weight:{q};src:url(data:font/woff2;base64,{b64(F%q)})}}' for q in(500,700))+'*{margin:0}html,body{background:transparent}svg{display:block}'
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':W,'height':H});g.set_content(f'<style>{CSS}</style><svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><g font-family="Jost" fill="{INK}"><text x="46" y="560" font-size="30" font-weight="500">the whole show, all day:</text><text x="46" y="602" font-size="38" font-weight="700" letter-spacing="-.5">officenoun.xyz/live</text></g></svg>');g.evaluate("Promise.all([document.fonts.load('700 40px Jost'),document.fonts.load('500 40px Jost')])");g.wait_for_timeout(300);g.screenshot(path='pl/show.png',omit_background=True);b.close()
A=69;N1=720-A;N2=int(24*FPS);nf,_=nap();lf,_=lights();show=Over('show')
def f(i):
    if i<N1:return nf(A+i)
    im=lf(i-N1);show.on(im,int(256*max(0,min(1,(i-N1-FPS*1.2)/12))));return im
if len(sys.argv)>1:cv2.imwrite('chk2.jpg',np.hstack([cv2.resize(f(i),(640,360)) for i in(0,N1-60,N1+400)]));sys.exit()
n=N1+N2;s0=A/FPS
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','loop.wav','-af',f'atrim=start={s0+0}:duration={n/FPS},asetpts=PTS-STARTPTS,afade=t=in:d=0.3,afade=t=out:st={n/FPS-1.6}:d=1.6,loudnorm=I=-15:TP=-1.5:LRA=11','-ar','48000','clip.wav'],check=True)
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i','clip.wav','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-crf','19','-preset','veryfast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart','clip.mp4'],stdin=subprocess.PIPE)
for i in range(n):p.stdin.write(f(i).tobytes())
p.stdin.close();assert p.wait()==0;print(n/FPS,'s',os.path.getsize('clip.mp4'))
