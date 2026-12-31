# copies the site's word filter here, and everything it needs. python3 copysite.py PATH/TO/main/public
import re,os,sys
S=sys.argv[1]+'/'; D=os.path.dirname(os.path.abspath(__file__))+'/../../live-lib/open/site/'; seen=set(); todo=['just-now/rules.js']
import shutil; shutil.rmtree(D,ignore_errors=True)
while todo:
    f=os.path.normpath(todo.pop()); 
    if f in seen: continue
    seen.add(f); s=open(S+f,encoding='utf8').read(); os.makedirs(os.path.dirname(D+f),exist_ok=True); open(D+f,'w',encoding='utf8').write(s)
    todo+= [os.path.join(os.path.dirname(f),m) for m in re.findall(r'(?:from|import)\s*["\'](\.[^"\']+)["\']',s)]
print(sorted(seen), sum(os.path.getsize(D+f) for f in seen))
