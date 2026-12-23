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
ch=[(0, 'the late, late news', 'things kept happening'), (48, 'the courthouse', 'juror no. 12 objects'), (87, 'the band', 'trash can, stapler, clip, mugs'), (109, 'the coin', 'up, then a bit down, and nothing to claim'), (142, 'the library', '24,738 art projects, put back'), (168, 'the waiting room', '850 froggos, holding 1,650 seats'), (193, 'the weather', 'the hat came back'), (217, 'el porto', 'in the dark, mostly listening'), (240, 'the moon', 'full tomorrow at 5:28'), (253, 'viewer mail', 'you wrote in'), (295, 'tomorrow', 'four things, with times'), (312, 'good night', 'got news? reply on x')]
open('../live-lib/reel.js','w').write('/* written by the renderer. T seconds long, n segments, cc = packets per stream in one trip round the reel. */\nexport default '+json.dumps(dict(v=v,T=360,seg=6,n=60,cc={str(k):x for k,x in cc.items()},holders=int(open('count.txt').read()),chapters=[dict(at=a,name=n,line=l) for a,n,l in ch]))+';\n')
print('packets',cc,'breaks inside the reel',bad)
