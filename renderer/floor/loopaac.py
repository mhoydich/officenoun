import sys,subprocess,numpy as np,soundfile as sf
D='/tmp/wk/all'; SR,T=48000,360
y,sr=sf.read(sys.argv[1],dtype='float32'); assert sr==SR and len(y)==T*SR
sf.write(D+'/3.wav',np.concatenate([y,y,y]),SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',D+'/3.wav','-c:a','aac','-profile:a','aac_low','-b:a','128k','-f','adts',D+'/3.aac'],check=True)
d=open(D+'/3.aac','rb').read(); fr=[]; i=0
while i<len(d): k=((d[i+3]&3)<<11)|(d[i+4]<<3)|(d[i+5]>>5); fr.append(d[i:i+k]); i+=k
K=T*SR//1024; open(D+'/loop.aac','wb').write(b''.join(fr[K+1:2*K+1]))

