import subprocess,glob,os,shutil,sys,json
def aac(k):
    if not os.path.exists(f'a_{k}.aac') or os.path.getmtime(f'a_{k}.aac')<os.path.getmtime(f'snd{k[1:]}.wav'):
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'snd{k[1:]}.wav','-c:a','aac','-profile:a','aac_low','-b:a','96k','-f','adts',f'a_{k}.aac'],check=True)
def pack(name,out='out'):
    aac(name); t=f'p_{name}'; shutil.rmtree(t,ignore_errors=True); os.makedirs(t)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'v_{name}.mp4','-i',f'a_{name}.aac','-map','0:v','-map','1:a','-c','copy','-t','360','-f','hls','-hls_time','30','-hls_list_size','0','-hls_segment_type','mpegts','-hls_segment_filename',f'{t}/%03d.ts',f'{t}/x.m3u8'],check=True)
    fs=sorted(glob.glob(f'{t}/*.ts')); assert len(fs)==12,(name,len(fs)); cc,last,bad={},{},0
    for f in fs:
        d=open(f,'rb').read(); assert len(d)%188==0 and len(d)<25_000_000; tables=0
        for o in range(0,len(d),188):
            pid=((d[o+1]&31)<<8)|d[o+2]; c=d[o+3]&15; tables+=pid==0
            if (d[o+3]>>4)&1: bad+=pid in last and c!=(last[pid]+1)%16; last[pid]=c; cc[pid]=cc.get(pid,0)+1
        assert tables==15,(f,tables)
    secs=[float(x[8:-1]) for x in open(f'{t}/x.m3u8').read().split('\n') if x.startswith('#EXTINF')]; assert all(abs(s-30)<.05 for s in secs) and not bad,(name,secs,bad)
    o=f'{out}/{name}'; shutil.rmtree(o,ignore_errors=True); os.makedirs(o); [shutil.copy(f,o) for f in fs]; shutil.rmtree(t); return dict(v=name,T=360,seg=30,n=12,cc={str(k):v for k,v in cc.items()})
if __name__=='__main__':
    names=sys.argv[1:] or [f'w{k}' for k in range(1,9)]; m={n:pack(n) for n in names}; json.dump(m,open('walls.json','w')); print(json.dumps(m)[:300]); print(sum(os.path.getsize(p) for p in glob.glob('out/*/*.ts'))/1e6,'MB')
