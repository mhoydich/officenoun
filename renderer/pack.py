import json,glob,sys,re
# python3 pack.py <version> [title] [lang]
v=int(sys.argv[1]);title=sys.argv[2] if len(sys.argv)>2 else 'the office channel';lang=sys.argv[3] if len(sys.argv)>3 else 'en';cc={};bad=0;last={}
fs=sorted(glob.glob('seg/*.ts'));assert len(fs)==60,len(fs)
for f in fs:
    d=open(f,'rb').read();assert len(d)%188==0
    for o in range(0,len(d),188):
        assert d[o]==0x47;pid=((d[o+1]&31)<<8)|d[o+2];k=(d[o+3]>>4)&3;c=d[o+3]&15
        if k&1:
            if pid in last and c!=(last[pid]+1)%16:bad+=1
            last[pid]=c;cc[pid]=cc.get(pid,0)+1
ch=[(0, 'the holiday special', 'a television show, and a small dinner'), (87, 'the label', 'not a significant source of income'), (107, 'the moon', "what's team moon?"), (133, 'the phone book', 'the first five have had theirs'), (158, 'the back room', 'about the legs'), (171, 'the pets', 'everybody has a job now'), (188, 'the outside department', 'what to do if you find a whale'), (224, 'viewer mail', 'totally confused, and a lot of fun'), (249, 'el porto', 'in the dark, mostly listening'), (271, 'the coin', 'up, then a bit down, and nothing to claim'), (300, 'tomorrow', 'four things, with times'), (317, 'good night', 'about 440 left')]
open('../live-lib/reels/r%d.js'%v,'w').write('/* written by the renderer. T seconds long, n segments, cc = packets per stream in one trip round the reel. */\nexport default '+json.dumps(dict(v=v,title=title,lang=lang,T=360,seg=6,n=60,cc={str(k):x for k,x in cc.items()},holders=int(open('count.txt').read()),chapters=[dict(at=a,name=n,line=l) for a,n,l in ch]))+';\n')
# the list of reels, and reel.js = the newest
vs=sorted(int(re.search(r'r(\d+)\.js$',f).group(1)) for f in glob.glob('../live-lib/reels/r*.js'))
open('../live-lib/reels/index.js','w').write('/* written by renderer/pack.py: every reel there is, by number. */\n'+''.join('import r%d from "./r%d.js";\n'%(i,i) for i in vs)+'export default { '+', '.join('%d: r%d'%(i,i) for i in vs)+' };\n')
open('../live-lib/reel.js','w').write('/* written by renderer/pack.py: the newest reel. What is on air is decided by schedule.js. */\nexport { default } from "./reels/r%d.js";\n'%vs[-1])
print('packets',cc,'breaks inside the reel',bad)
