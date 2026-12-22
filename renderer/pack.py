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
ch=[(0,'the long nap','38 quiet days, then somebody found the switch'),(24,'the lights','every lit window is a note'),(96,'the hallway','the staff walk by'),(144,'the 13th floor','there was no button for this yesterday'),(228,'the credits','the people who follow the office'),(288,'upstairs','everything else in the building'),(324,'after hours','the moon comes up')]
open('../live-lib/reel.js','w').write('/* written by the renderer. T seconds long, n segments, cc = packets per stream in one trip round the reel. */\nexport default '+json.dumps(dict(v=v,T=360,seg=6,n=60,cc={str(k):x for k,x in cc.items()},holders=int(open('count.txt').read()),chapters=[dict(at=a,name=n,line=l) for a,n,l in ch]))+';\n')
print('packets',cc,'breaks inside the reel',bad)
