import numpy as np, soundfile as sf, subprocess, math
y,sr=sf.read('/tmp/wall/s.wav'); n=len(y); w=int(1.2*sr); e=np.sqrt(np.convolve((y**2).mean(1),np.ones(w)/w,'same')); t=np.arange(n)/sr
tar=10**(np.interp(t,(0,3,6,9,12,14.6,15.6,17,18.2),(-13,-15,-15,-15,-14,-13,-12,-17,-26))/20); g=np.clip(tar/(e+1e-6),.6,3.4); k=int(.8*sr); g=np.convolve(np.pad(g,k,'edge'),np.ones(k)/k,'same')[k:-k]; y=y*g[:,None]; y=np.tanh(y*1.2)/1.2; y*=.9/np.abs(y).max(); y[-int(.4*sr):]*=np.linspace(1,0,int(.4*sr))[:,None]; sf.write('/tmp/wall/s2.wav',y,sr,subtype='PCM_16')
print([round(20*math.log10(np.sqrt((y[i*sr:(i+1)*sr]**2).mean())+1e-9),1) for i in range(18)])
