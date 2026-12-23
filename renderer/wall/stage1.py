"""everybody's fifteen seconds, at the same time. stage one: the walls, at three sizes."""
import os, subprocess, json
F='/tmp/live/public/live/fame/{}.mp4'; N=14; HERO=58; HC=(6,6); os.chdir('/tmp/wall'); os.makedirs('staff',exist_ok=True)
staff={'h1':47,'h2':71,'h3':84,'h7':95,'h5':135}
for k,s in staff.items():
    if not os.path.exists(f'staff/{k}.mp4'): subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(s%24*15),'-i',f'/tmp/fifteen/reel{s//24}/v.mp4','-t','15','-an','-c:v','libx264','-preset','ultrafast','-crf','12',f'staff/{k}.mp4'],check=True)
cells=[F.format(i) for i in range(1,192)]; 
for k,at in zip(staff,(17,52,113,148,187)): cells.insert(at,f'staff/{k}.mp4')
h=cells.index(F.format(HERO)); c=HC[0]*N+HC[1]; cells[h],cells[c]=cells[c],cells[h]; assert len(cells)==196; json.dump(cells,open('cells.json','w'))
def wall(name,r0,c0,n,w,hh):
    rows=[]
    for r in range(r0,r0+n):
        out=f'{name}_{r}.mkv'; rows.append(out)
        if os.path.exists(out): continue
        a=[]; f=''
        for j,cc in enumerate(range(c0,c0+n)): a+=['-i',cells[r*N+cc]]; f+=f'[{j}:v]scale={w}:{hh}:flags=area[v{j}];'
        subprocess.run(['nice','ffmpeg','-y','-loglevel','error',*a,'-filter_complex',f+''.join(f'[v{j}]' for j in range(n))+f'hstack=inputs={n}[o]','-map','[o]','-an','-c:v','libx264','-qp','0','-preset','ultrafast','tmp_'+out],check=True); os.rename('tmp_'+out,out); print(out,flush=True)
    a=[]; [a.extend(['-i',q]) for q in rows]
    subprocess.run(['nice','ffmpeg','-y','-loglevel','error',*a,'-filter_complex',''.join(f'[{j}:v]' for j in range(n))+f'vstack=inputs={n}[o]','-map','[o]','-c:v','libx264','-qp','0','-preset','ultrafast',f'{name}.mkv'],check=True); print(name,'done',flush=True)
wall('B',5,5,3,640,360); wall('C',3,3,7,320,180); wall('D',0,0,14,160,90)
