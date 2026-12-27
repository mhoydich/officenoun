import numpy as np,struct,os,sys
N=os.environ.get('REEL','124'); FROM=int(os.environ.get('FROM','0')); OUT=f'/tmp/live/public/live/r{N}/'; os.makedirs(OUT,exist_ok=True); tot=0; SZ=640*336*3//2
for i in range(60):
    a=np.fromfile(f'/tmp/wk/all/sega/{i:03d}.ts',np.uint8); b=np.fromfile(f'/tmp/wk/all/segb/{i:03d}.ts',np.uint8); assert len(a)==len(b)
    if i<FROM: assert (a==b).all(); open(OUT+f'{i:03d}.bin','wb').write(struct.pack('<I',0)); continue
    d=(a!=b); assert (a[d]==0x55).all() and (b[d]==0xaa).all(),i
    e=np.flatnonzero(np.diff(np.concatenate([[0],d.view(np.int8),[0]]))); st,en=e[::2],e[1::2]; n=int((en-st).sum()); assert n==2*SZ,(i,n,2*SZ); assert (en-st).max()<65536
    with open(OUT+f'{i:03d}.bin','wb') as f: f.write(struct.pack('<I',len(st))); f.write(b''.join(struct.pack('<IH',int(s),int(t-s)) for s,t in zip(st,en)))
    tot+=len(st)
print('runs a piece',tot/60,'bytes',os.path.getsize(OUT+'000.bin'))
