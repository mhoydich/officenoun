import soundfile as sf,numpy as np
SR=48000; N=360*SR; tr=[]
for n in ('friday','vending','lift','photocopier','lights'):
    y,sr=sf.read(f'/tmp/wk/all/{n}.wav',dtype='float32'); assert sr==SR; y=y if y.ndim==2 else np.stack([y,y],1); r=np.sqrt((y**2).mean()); tr.append(y*(.075/r)); print(n,len(y)/SR,round(float(r),3))
tot=sum(map(len,tr)); x=(tot-N)//len(tr); assert x>200,x; out=np.zeros((N,2),np.float32); at=0
for y in tr:
    y=y.copy(); r=np.sin(np.linspace(0,np.pi/2,x))[:,None]; y[:x]*=r; y[-x:]*=r[::-1]; i=(at+np.arange(len(y)))%N; out[i]+=y; at+=len(y)-x
pk=np.abs(out).max(); out=np.tanh(out*(.8/pk))*.95; sf.write('/tmp/wk/all/sound.wav',out,SR,subtype='PCM_16'); print('fade',x/SR,'peak',pk)
