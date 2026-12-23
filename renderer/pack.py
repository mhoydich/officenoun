import json,glob,sys,re
v=int(sys.argv[1]);cc={};bad=0;last={}
fs=sorted(glob.glob('seg/*.ts'));assert len(fs)==60,len(fs)
for f in fs:
    d=open(f,'rb').read();assert len(d)%188==0
    for o in range(0,len(d),188):
        assert d[o]==0x47;pid=((d[o+1]&31)<<8)|d[o+2];k=(d[o+3]>>4)&3;c=d[o+3]&15
        if k&1:
            if pid in last and c!=(last[pid]+1)%16:bad+=1
            last[pid]=c;cc[pid]=cc.get(pid,0)+1
ch=[(0,'the late news','most of it happened today'),(36,'the courthouse','the pineapple, not guilty'),(57,'el porto','the surf, by a wave'),(89,'the sky','the weather, then the moon'),(122,'the lobby','a horse, and a hat'),(136,'the coin','down 41%, and drawn to scale'),(158,'the back room','a robot, running late'),(180,'the tree','1,020 lights, then a violet one'),(228,'the pond','850 frogs, waiting'),(242,'viewer mail','you wrote in'),(307,'tomorrow','four things, with times'),(324,'good night','got news? reply on x')]
open('../live-lib/reel.js','w').write('/* written by the renderer. T seconds long, n segments, cc = packets per stream in one trip round the reel. */\nexport default '+json.dumps(dict(v=v,T=360,seg=6,n=60,cc={str(k):x for k,x in cc.items()},holders=int(open('count.txt').read()),chapters=[dict(at=a,name=n,line=l) for a,n,l in ch]))+';\n')
print('packets',cc,'breaks inside the reel',bad)
