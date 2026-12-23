"""everybody's fifteen seconds, at the same time. stage two: start on one person, and back away until it's all of them."""
import cv2, numpy as np, subprocess, sys, math
W,H,FPS,N=1280,720,30,450; G=14; hc,hr=6.5,6.5                 # the middle of the first person's cell
full=cv2.VideoCapture('/tmp/live/public/live/fame/58.mp4'); caps={k:cv2.VideoCapture(f'/tmp/wall/{k}.mkv') for k in 'BCD'}
SPEC={'B':(5,5,3,640,360),'C':(3,3,7,320,180),'D':(0,0,14,160,90)}
def view(t):
    a,b=2.7,12.1; k=min(1,max(0,(t-a)/(b-a))); k=k*k*k*(k*(k*6-15)+10); v=math.exp(math.log(14)*k); u=(v-1)/13        # tiles across; how far the middle has slid
    return v, hc+(7-hc)*u, hr+(7-hr)*u
def shot(im,r0,c0,tw,th,v,cx,cy):
    s=W/v/tw; M=np.float32([[s,0,W/2-(cx-c0)*tw*s],[0,s,H/2-(cy-r0)*th*s]]); return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_AREA if s<.75 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def frames(only=None):
    for i in range(N):
        ok,f=full.read(); g={k:c.read()[1] for k,c in caps.items()}
        if only is not None and i not in only: continue
        t=i/FPS; v,cx,cy=view(t)
        if v<=1.0001: yield i,f; continue
        if v<2.0: big=cv2.resize(g['B'],None,fx=2,fy=2,interpolation=cv2.INTER_LINEAR); big[720:1440,1280:2560]=f; im=shot(big,5,5,1280,720,v,cx,cy)
        elif v<2.9: im=shot(g['B'],5,5,640,360,v,cx,cy)
        elif v<6.6: im=shot(g['C'],3,3,320,180,v,cx,cy)
        else: im=shot(g['D'],0,0,160,90,v,cx,cy)
        yield i,im
if __name__=='__main__':
    if sys.argv[1]=='check':
        o=[cv2.resize(x,(512,288),interpolation=cv2.INTER_AREA) for _,x in frames({30,95,130,165,190,215,240,270,300,340,400,446})]; cv2.imwrite('/tmp/wall/chk.jpg',np.vstack([np.hstack(o[i:i+4]) for i in range(0,12,4)]))
    else:
        p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','/tmp/wall/v.mp4'],stdin=subprocess.PIPE)
        for _,x in frames(): p.stdin.write(x.tobytes())
        p.stdin.close(); print(p.wait())
