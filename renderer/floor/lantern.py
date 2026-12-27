# the second film: the other desk's street of five doors, then four minutes of the list
import subprocess,numpy as np,soundfile as sf
D='/tmp/wk/all/'; X='cabac=0:slice-max-mbs=40:bframes=0:ref=1:weightp=0:keyint=90:min-keyint=90:scenecut=0:aud=1:repeat-headers=1:no-deblock=1'
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',D+'lantern/film.mp4','-frames:v','3600','-an','-vf','scale=1280:720:flags=lanczos:out_color_matrix=bt709:out_range=tv,fps=30,format=yuv420p','-c:v','libx264','-profile:v','high','-level','4.0','-preset','faster','-crf','21','-maxrate','4M','-bufsize','8M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-x264-params',X,'-f','h264',D+'lan.264'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',D+'lantern/film.mp4','-vn','-ar','48000','-ac','2',D+'lan.wav'],check=True)
a,_=sf.read(D+'lan.wav',dtype='float32'); b,_=sf.read(D+'sound.wav',dtype='float32'); SR=48000; a=a[:120*SR]; a=np.pad(a,((0,120*SR-len(a)),(0,0)))
ra,rb=np.sqrt((a**2).mean()),np.sqrt((b**2).mean()); a=a*min(rb/ra*1.05,.92/np.abs(a).max()); print('levels',ra,rb,np.abs(a).max())
f=int(.8*SR); out=b.copy(); g=np.linspace(0,1,f)[:,None]; out[:120*SR]=a; out[:f]*=g; out[120*SR-f:120*SR]*=g[::-1]; out[120*SR:120*SR+f]*=g; out[-f:]*=g[::-1]; sf.write(D+'sound2.wav',out,SR,subtype='PCM_16')
