import cv2,numpy as np,subprocess,sys
W='/tmp/wk/all/still/'; o=lambda n:cv2.cvtColor(cv2.imread(W+n+'.png'),cv2.COLOR_BGR2RGB)
top,ca,foot,L=o('top'),o('ca'),cv2.cvtColor(cv2.imread('/tmp/wk/all/live/foot.png'),cv2.COLOR_BGR2RGB),o('list'); F=[o(f'f{i}') for i in range(30)]; P=[np.full((336,640,3),(255,0,255),np.uint8)]*2; B=[o(f'b{i}') for i in range(4)]
L=np.concatenate([L,L[:248]]); FPS=30; N=360*FPS; ease=lambda x:1-(1-x)**3
starts=[0,4*72,34*72,42*72]                                     # where each part of the list begins
base=np.zeros((720,1280,3),np.uint8); base[0:32]=top; base[368:400,640:]=ca; base[688:720]=foot
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-profile:v','high','-level','4.0','-preset','faster','-crf','20','-maxrate','4M','-bufsize','8M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-x264-params','cabac=0:slice-max-mbs=40:bframes=0:ref=1:weightp=0:keyint=90:min-keyint=90:scenecut=0:aud=1:repeat-headers=1:no-deblock=1','-f','h264','/tmp/wk/all/v2.264'],stdin=subprocess.PIPE)
S=12*FPS; T=12
for f in range(N):
    im=base.copy(); k,q=divmod(f,S); a=F[k]
    if q<T: y=int(round(368*(1-ease((q+1)/T)))); prev=F[k-1]; im[32:400,:640]=np.concatenate([prev[368-y:],a[:368-y]],0) if y else a
    else: im[32:400,:640]=a
    c=f%(36*FPS); a=P[0] if c<24*FPS else P[1]; q=c if c<24*FPS else c-24*FPS; prev=P[1] if c<24*FPS else P[0]
    if q<T and f>=T: y=int(round(336*(1-ease((q+1)/T)))); im[32:368,640:]=np.concatenate([prev[336-y:],a[:336-y]],0) if y else a
    else: im[32:368,640:]=a
    y=f%3600; sec=max(i for i in range(4) if y>=starts[i]-1); im[400:440]=B[sec]; im[440:688]=L[y:y+248]
    p.stdin.write(im.tobytes())
p.stdin.close(); print('film',p.wait())
