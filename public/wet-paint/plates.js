// Wet Paint: eight plates. Whole CC0 Nouns. Original scenes, drawn in code.
const W=1600,H=2000,LAY={};
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
async function loadNouns(){for(const k in NOUNS){LAY[k]=await Promise.all(NOUNS[k].map(async s=>{const i=new Image();i.src=s;await i.decode();const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,32,32).data,p=[];for(let y=0;y<32;y++)for(let x=0;x<32;x++){const o=(y*32+x)*4;if(d[o+3])p.push([x,y,d[o],d[o+1],d[o+2]]);}return p;}));}}
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
const poly=(g,p,c)=>{g.fillStyle=c;g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.fill();};

// ---- painted: the Noun as is, with a flat cast shadow
function noun(g,k,x,y,s,sh){const u=s/32;if(sh){g.fillStyle=sh.c;for(const L of LAY[k])for(const [a,b] of L){const Y=31-b;g.fillRect(x+a*u+Y*u*sh.k,y+s-Y*u*sh.f-u*sh.f,u+.6,u*sh.f+.6);}}
 for(const L of LAY[k])for(const [a,b,r,gg,bb] of L){g.fillStyle=`rgb(${r},${gg},${bb})`;g.fillRect(x+a*u,y+b*u,u+.6,u+.6);}}
// brush texture: long, faint strokes, so flat colour reads as acrylic
function brush(g,x,y,w,h,r,n,a){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.lineCap='round';for(let i=0;i<n;i++){const X=x+r()*w,Y=y+r()*h,l=60+r()*260;g.strokeStyle=r()<.5?`rgba(255,255,255,${a*r()})`:`rgba(20,30,80,${a*r()*.8})`;g.lineWidth=2+r()*7;g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+l/2,Y+(r()-.5)*14,X+l,Y+(r()-.5)*10);g.stroke();}g.restore();}
// painted water: a net of loose closed loops that shrink with distance
function water(g,x,y,w,h,r,o){R(g,x,y,w,h,o.base);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 const grd=g.createLinearGradient(0,y,0,y+h);grd.addColorStop(0,o.far);grd.addColorStop(1,o.near);g.fillStyle=grd;g.fillRect(x,y,w,h);
 for(const [col,wd,ox] of [[o.deep,1.5,16],[o.line,1,0]]){let Y=y-40;const q=rng(o.seed);while(Y<y+h+120){const t=Math.max(0,(Y-y)/h),sz=o.persp?55+150*t:150;let X=x-160+q()*90;while(X<x+w+100){const cw=sz*(1.05+q()*.9),ch=sz*(o.persp?.34+.28*t:.8)*(.75+q()*.5),n=7,pts=[];for(let i=0;i<n;i++){const an=i/n*6.283,rr=.36+q()*.2;pts.push([X+ox*(.4+t)+Math.cos(an)*cw*rr,Y+ox*(.4+t)*.7+Math.sin(an)*ch*rr]);}
  g.strokeStyle=col;g.lineWidth=(4+9*(o.persp?t:.7))*wd;g.lineJoin='round';g.beginPath();for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];i?g.quadraticCurveTo(a[0],a[1],m[0],m[1]):g.moveTo(m[0],m[1]);if(!i)pts.push(a);}g.quadraticCurveTo(pts[0][0],pts[0][1],(pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2);g.stroke();X+=cw*.86;}Y+=sz*(o.persp?.3+.26*t:.66);}}g.restore();}
function palm(g,x,y,h,r,c){g.lineCap='round';g.strokeStyle='#a5683f';const tx=x+h*.05*(r()*2-1);for(let i=0;i<22;i++){const t=i/22;g.lineWidth=h*.034*(1.15-t*.5);g.strokeStyle=i%2?'#b87a4c':'#8f5734';g.beginPath();g.moveTo(x+(tx-x)*t*t,y-h*t);g.lineTo(x+(tx-x)*((i+1)/22)**2,y-h*(i+1)/22);g.stroke();}
 for(let i=0;i<13;i++){const a=-Math.PI*1.12+i/12*Math.PI*1.24,l=h*(.25+r()*.08),ex=tx+Math.cos(a)*l,ey=y-h+Math.sin(a)*l*.55+l*.42,mx=tx+Math.cos(a)*l*.62,my=y-h+Math.sin(a)*l*.85-l*.1;for(let j=1;j<=13;j++){const t=j/13,X=(1-t)**2*tx+2*t*(1-t)*mx+t*t*ex,Y=(1-t)**2*(y-h)+2*t*(1-t)*my+t*t*ey;g.strokeStyle=c[(i+j)%c.length];g.lineWidth=h*.011;const L=h*.075*Math.sin(t*2.7+.3);g.beginPath();g.moveTo(X,Y);g.lineTo(X+Math.cos(a)*L*.7-3,Y+L);g.moveTo(X,Y);g.lineTo(X+Math.cos(a)*L*.9,Y-L*.35);g.stroke();}}}
function sig(g,n,t,ink,bg){if(bg)R(g,0,H-92,W,92,bg);g.fillStyle=ink;g.font='600 30px "Inter Tight",Arial,sans-serif';g.textBaseline='middle';g.fillText(t,50,H-45);g.textAlign='right';g.fillText('Wet Paint '+n+' of 8',W-50,H-45);g.textAlign='left';}

// ---- printed: colour blocks first, key ink second, never quite lined up
const lum=p=>(.3*p[2]+.59*p[3]+.11*p[4])/255;
function screen(g,k,x,y,s,ink,o,r){const u=s/32,[bo,ac,he,gl]=LAY[k],dx=o.dx*u,dy=o.dy*u;
 const block=(L,c,ex)=>{g.fillStyle=c;for(const [a,b] of L)g.fillRect(x+a*u+dx-ex,y+b*u+dy-ex,u+ex*2,u+ex*2);};
 if(ink.body){block(bo,ink.body,u*.16);block(ac,ink.acc||ink.head,0);block(he,ink.head,u*.16);block(gl,ink.gl,u*.1);
  g.fillStyle=ink.lens;for(const p of gl)if(lum(p)>.85)g.fillRect(x+p[0]*u+dx,y+p[1]*u+dy,u+.6,u+.6);}
 // key layer: composite, tone per pixel becomes ink density, colour changes become a line
 const m=new Map();for(const L of LAY[k])for(const p of L)m.set(p[1]*32+p[0],p);
 const c=mk(Math.ceil(s),Math.ceil(s)),q=c.getContext('2d');q.fillStyle=ink.key;
 for(const p of m.values()){const X=p[0]*u,Y=p[1]*u,t=1-lum(p);if(t>.72)q.fillRect(X-.3,Y-.3,u+.6,u+.6);else if(t>.3&&!o.line){const d=Math.max(5,u/3),nn=Math.round(u/d);for(let i=0;i<nn;i++)for(let j=0;j<nn;j++){q.beginPath();q.arc(X+(i+.5)*u/nn,Y+(j+.5)*u/nn,u/nn*(.1+.52*(t-.3)/.42),0,7);q.fill();}}
  const lw=Math.max(2,u*.13);for(const [ax,ay] of [[1,0],[0,1],[-1,0],[0,-1]]){const xx=p[0]+ax,yy=p[1]+ay,z=xx<0||xx>31?null:m.get(yy*32+xx);if(z&&Math.abs(z[2]-p[2])+Math.abs(z[3]-p[3])+Math.abs(z[4]-p[4])<70)continue;if(ax)q.fillRect(X+(ax>0?u-lw:0),Y,lw,u+.6);else q.fillRect(X,Y+(ay>0?u-lw:0),u+.6,lw);}}
 // squeegee: streaks, pinholes and a dry patch
 q.globalCompositeOperation='destination-out';const dry=o.dry||.1;for(let i=0;i<s*s/260*dry*8;i++){q.globalAlpha=.4+r()*.6;q.beginPath();q.arc(r()*s,r()*s,.6+r()*r()*3.4,0,7);q.fill();}
 for(let i=0;i<40*dry*3;i++){q.globalAlpha=r()*Math.min(1,dry*1.6);q.fillRect(r()*s,0,1+r()*s*.018,s);}
 if(dry>.3){q.globalAlpha=1;const gr=q.createLinearGradient(0,0,s*(r()-.5),s);gr.addColorStop(0,`rgba(0,0,0,${Math.max(0,dry-.45)})`);gr.addColorStop(1,`rgba(0,0,0,${Math.min(.93,dry)})`);q.fillStyle=gr;q.fillRect(0,0,s,s);}
 g.save();g.globalCompositeOperation='multiply';g.drawImage(c,x,y);g.restore();}
function paper(g,r,a){const d=g.getImageData(0,0,W,H),p=d.data;for(let i=0;i<p.length;i+=4){const n=(r()-.5)*a;p[i]+=n;p[i+1]+=n;p[i+2]+=n;}g.putImageData(d,0,0);}

// inks for the live press; each row: ground, body, head, glasses, lens, accessory
const INKS=[['#ff4fa3','#19b5b0','#ffd91a','#e8291c','#fff','#2437c9'],['#ffd91a','#2437c9','#ff7ab8','#0fa65a','#fff','#ff5a1f'],['#19b5b0','#ff5a1f','#fbe7c6','#d3177e','#fff36b','#ffd91a'],['#2437c9','#ffd91a','#ff5a1f','#19c2dd','#fff','#ff4fa3'],['#ff5a1f','#8a35c7','#a9e34b','#2437c9','#fff','#ffd91a'],['#a9e34b','#e8291c','#8a35c7','#ffd91a','#ffd6ec','#19b5b0'],['#f7a8cf','#0fa65a','#e8291c','#ffd91a','#fff','#2437c9'],['#14141c','#ff4fa3','#19c2dd','#ffd91a','#fff','#a9e34b'],['#fbe7c6','#e8291c','#2437c9','#ff7ab8','#ffd91a','#0fa65a']];
const toInk=a=>({body:a[1],head:a[2],gl:a[3],lens:a[4],acc:a[5],key:'#15111f'});

const PLATES=[
{id:'lunch-break',t:'Lunch break',n:'The pool is the lunch room. Nobody has found the deep end.',draw(g,r){
 water(g,0,0,W,H,r,{base:'#29a9cf',far:'#35b7d6',near:'#1d95c6',deep:'#1577ad',line:'#e9fbff',seed:41});
 R(g,0,0,W,190,'#f3a7b4');brush(g,0,0,W,150,r,90,.12);R(g,0,150,W,46,'#fbf0dc');for(let i=0;i<14;i++)R(g,i*122-40,150,4,46,'#d9bfa6');R(g,0,196,W,20,'#126a9c');
 // steps rail
 g.strokeStyle='#dfe9ee';g.lineWidth=20;g.lineCap='round';for(const X of[1240,1380]){g.beginPath();g.moveTo(X,120);g.quadraticCurveTo(X,20,X+4,250);g.lineTo(X+4,430);g.stroke();}
 g.save();g.translate(790,1130);g.rotate(-.16);
 g.fillStyle='rgba(12,70,130,.55)';g.beginPath();g.roundRect(-430,-560,1000,1290,120);g.fill();
 g.beginPath();g.roundRect(-500,-640,1000,1290,120);g.fillStyle='#ff6a2b';g.fill();g.save();g.clip();for(let i=0;i<6;i++)R(g,-500+i*170,-640,85,1290,'#ffd23f');brush(g,-500,-640,1000,1290,r,70,.14);R(g,-500,-640,1000,210,'#fff2d8');g.restore();
 noun(g,'float',-440,-560,880);R(g,-440,320,880,18,'rgba(120,40,0,.28)');
 // clipboard, because it is still a working lunch
 g.save();g.translate(150,420);g.rotate(.3);R(g,0,0,190,240,'#8f5734');R(g,14,26,162,200,'#fffaf0');R(g,60,-10,70,30,'#9fb3bd');for(let i=0;i<5;i++)R(g,30,62+i*30,[120,90,124,70,100][i],8,'#2437c9');g.restore();
 g.restore();sig(g,1,'Lunch break','#123f66','#fffaf0');}},
{id:'patio-desk',t:'Patio desk',n:'Open plan. Very open. The plan is a chair.',draw(g,r){
 R(g,0,0,W,980,'#3fb3ea');brush(g,0,0,W,980,r,130,.1);palm(g,250,1000,800,r,['#1f7a45','#2f9c4f','#14603a']);palm(g,1330,1000,900,r,['#1f7a45','#2f9c4f','#14603a']);palm(g,1120,1000,560,r,['#2f9c4f','#57b84c','#1f7a45']);
 // hedge
 for(let i=0;i<900;i++){g.fillStyle=['#1c6b3c','#2b8a45','#145231','#58ab4d'][i%4];g.beginPath();g.ellipse(r()*W,870+r()*150,16+r()*20,9+r()*10,r()*3,0,7);g.fill();}
 R(g,0,1010,W,H-1010,'#f29aa8');for(let i=0;i<=8;i++)poly(g,[[800+(i-4)*150-3,1010],[800+(i-4)*150+3,1010],[800+(i-4)*560+9,H],[800+(i-4)*560-9,H]],'#fbd3d0');for(const y of[1060,1150,1290,1500,1800])R(g,0,y,W,4+(y-1000)/90,'#fbd3d0');brush(g,0,1010,W,990,r,120,.1);
 // long afternoon shadow, one blue
 poly(g,[[330,1720],[1290,1720],[1600,1850],[1600,1960],[620,1960]],'#6f6fc4');
 noun(g,'desk',390,596,800);
 R(g,250,1330,1100,70,'#fff1cf');R(g,250,1400,1100,24,'#d9a85a');R(g,300,1424,56,400,'#ffd23f');R(g,1244,1424,56,400,'#ffd23f');R(g,356,1424,14,400,'#c98d1d');R(g,1300,1424,14,400,'#c98d1d');
 // on the desk: a phone, a stack, a glass with one flower
 R(g,300,1262,190,68,'#e8291c');R(g,286,1230,218,38,'#b81a12');for(let i=0;i<4;i++)R(g,1020+i%2*8,1306-i*24,180,22,['#fff','#ffd23f','#19b5b0','#fff'][i]);
 g.fillStyle='rgba(255,255,255,.65)';g.fillRect(1236,1210,66,120);R(g,1236,1262,66,68,'rgba(63,179,234,.75)');g.strokeStyle='#14603a';g.lineWidth=9;g.beginPath();g.moveTo(1268,1300);g.quadraticCurveTo(1262,1180,1282,1110);g.stroke();for(let i=0;i<6;i++){g.fillStyle='#ff4fa3';g.beginPath();g.ellipse(1282+Math.cos(i*1.047)*27,1100+Math.sin(i*1.047)*27,23,16,i*1.047,0,7);g.fill();}g.fillStyle='#ffd23f';g.beginPath();g.arc(1282,1100,14,0,7);g.fill();
 sig(g,2,'Patio desk','#6a1f3c','#fffaf0');}},
{id:'long-way-in',t:'The long way in',n:'Eleven miles of road for a two mile commute.',draw(g,r){
 R(g,0,0,W,H,'#ff9d3c');const C=['#e8443a','#ff7ab8','#ffc62e','#2b8a45','#8a35c7','#19a7b8','#f2683c','#a4cf3d','#3554d1','#ffb59e'];
 R(g,0,0,W,340,'#7fd0ef');brush(g,0,0,W,340,r,70,.14);g.fillStyle='#fff27a';g.beginPath();g.arc(1240,190,92,0,7);g.fill();
 const ridge=[];for(let b=0;b<9;b++){const y0=250+b*205,pts=[];for(let x=-20;x<=W+20;x+=20)pts.push([x,y0+Math.sin(x/(210+b*31)+b*1.9)*(52+b*7)+Math.sin(x/97+b)*16]);ridge.push(pts);poly(g,[...pts,[W+20,H],[-20,H]],C[b]);
  g.save();g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.lineTo(W,H);g.lineTo(0,H);g.clip();const m=C[(b*3+4)%10];for(let i=0;i<260;i++){const X=r()*W,Y=y0+r()*260;g.strokeStyle=i%3?m:'#fff3d0';g.globalAlpha=.75;g.lineWidth=5+b*.7;g.lineCap='round';g.beginPath();if(b%4==0){g.moveTo(X,Y);g.lineTo(X+7,Y-28-b*3);}else if(b%4==1){g.arc(X,Y,7+b,0,7);}else if(b%4==2){g.moveTo(X,Y);g.lineTo(X+46,Y-10);}else{g.moveTo(X-12,Y+12);g.lineTo(X,Y-12);g.lineTo(X+12,Y+12);}g.stroke();}g.restore();}
 // the road, one ribbon, wider as it comes home
 const P=t=>[800+Math.sin(t*15.2)*(150+470*t),330+t*1560+Math.cos(t*15.2)*26],wd=t=>12+t*t*205;for(const [k,c] of [[1.32,'#fff3d0'],[1,'#4b4a86']]){for(let i=0;i<900;i++){const t=i/900,[x,y]=P(t);g.fillStyle=c;g.beginPath();g.ellipse(x,y,wd(t)*k*.62,wd(t)*k*.42,0,0,7);g.fill();}}
 for(let i=0;i<70;i++){const t=.03+i/72*.97,a=P(t),b=P(t+.006);g.strokeStyle='#ffd23f';g.lineWidth=2+t*12;g.lineCap='butt';g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();}
 for(const [x,y,h] of[[180,980,250],[1430,860,220],[1290,1370,330],[110,1560,400]])palm(g,x,y,h,r,['#0f5b38','#1f7a45','#2f9c4f']);
 noun(g,'taxi',560,1230,640,{c:'rgba(40,25,95,.5)',k:.55,f:.28});sig(g,3,'The long way in','#2b2a63','#fffaf0');}},
{id:'forty-looks',t:'Forty looks at a bonsai',n:'One coffee break, forty photographs, no agreement.',draw(g,r){
 R(g,0,0,W,H,'#ece5d8');const s=mk(1500,1840),q=s.getContext('2d');
 R(q,0,0,1500,1150,'#f7d25c');R(q,0,0,1500,1150,'#f7d25c');R(q,120,120,420,620,'#fff');R(q,150,150,360,560,'#5cc0ea');palm(q,330,710,440,r,['#1f7a45','#2f9c4f']);R(q,322,150,16,560,'#fff');R(q,0,1150,1500,690,'#2c8f86');for(let i=0;i<12;i++)R(q,0,1170+i*58,1500,5,'#23756e');
 R(q,180,1260,1180,60,'#e8443a');R(q,230,1320,50,520,'#b52a24');R(q,1260,1320,50,520,'#b52a24');noun(q,'plant',330,290,970);R(q,1120,1140,130,120,'#fff');R(q,1250,1165,40,55,'#fff');R(q,1255,1178,22,28,'#f7d25c');
 const shots=[];for(let j=0;j<8;j++)for(let i=0;i<5;i++)shots.push([i,j]);shots.sort(()=>r()-.5);
 for(const [i,j] of shots){const w=330,h=248,cx=165+i*308+(r()-.5)*46,cy=170+j*222+(r()-.5)*40,z=.86+r()*.34,a=(r()-.5)*.13;g.save();g.translate(cx+20,cy+20);g.rotate(a);g.shadowColor='rgba(40,30,20,.35)';g.shadowBlur=14;g.shadowOffsetY=6;R(g,-w/2-10,-h/2-10,w+20,h+20,'#fffdf6');g.shadowColor='transparent';
  g.beginPath();g.rect(-w/2,-h/2,w,h);g.clip();const sw=w/z,sh=h/z,sx=Math.max(0,Math.min(1500-sw,i*293+165-sw/2+(r()-.5)*70)),sy=Math.max(0,Math.min(1840-sh,j*224+125-sh/2+(r()-.5)*54));g.drawImage(s,sx,sy,sw,sh,-w/2,-h/2,w,h);
  g.globalCompositeOperation='soft-light';R(g,-w/2,-h/2,w,h,['rgba(255,190,90,.55)','rgba(70,110,220,.5)','rgba(255,255,255,.45)','rgba(20,20,60,.35)','rgba(0,0,0,0)'][Math.floor(r()*5)]);g.restore();}
 sig(g,4,'Forty looks at a bonsai','#3a322a','#ece5d8');}},
{id:'nine-to-five',t:'Nine to five',n:'Same stapler, nine shifts. The ink is in charge.',press:1,draw(g,r,o={}){
 const k=o.noun||'stapler',set=[...INKS];if(o.shuffle)set.sort(()=>r()-.5);const c=W/3,h=(H-92)/3;for(let i=0;i<9;i++){const x=i%3*c,y=Math.floor(i/3)*h;R(g,x,y,c+1,h+1,set[i][0]);g.save();g.beginPath();g.rect(x,y,c,h);g.clip();const I=toInk(set[i]);if(set[i][0]=='#14141c')I.key='#2a0f3d';screen(g,k,x-26,y+h-c*1.09,c*1.1,I,{dx:(r()-.5)*1.7,dy:(r()-.5)*1.4,dry:.07+r()*.2},r);g.restore();}
 paper(g,r,16);sig(g,5,'Nine to five','#15111f','#fffaf0');}},
{id:'refill',t:'Refill',n:'Thirty cups on one load of ink. The last few are mostly hope.',draw(g,r){
 const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#c9ced6');gr.addColorStop(.45,'#eef0f3');gr.addColorStop(1,'#aab1bd');g.fillStyle=gr;g.fillRect(0,0,W,H);brush(g,0,0,W,H,r,260,.12);
 const c=W/5,h=(H-92)/6;for(let i=0;i<30;i++){const x=i%5*c,y=Math.floor(i/5)*h,hot=i===17;g.save();g.beginPath();g.rect(x,y,c,h);g.clip();if(hot)R(g,x,y,c,h,'#ff4fa3');const d=Math.min(.96,.04+i/30*.95+(r()-.5)*.1);screen(g,'mug',x-2+(r()-.5)*12,y+(r()-.5)*10+2,c,hot?{body:'#2437c9',head:'#ffd91a',gl:'#e8291c',lens:'#fff',acc:'#fff',key:'#15111f'}:{key:'#15111f'},{dx:.7,dy:-.4,dry:hot?.08:d},r);g.restore();}
 paper(g,r,20);sig(g,6,'Refill','#15111f','#dfe3e8');}},
{id:'petty-cash',t:'Petty cash',n:'It adds up to four. It has always added up to four.',draw(g,r){
 const S=[['#ffd91a','#e8291c','#19c2dd','#ff4fa3','#fff','#2437c9'],['#e8291c','#ffd91a','#f7a8cf','#2437c9','#fff','#19b5b0'],['#2437c9','#ff5a1f','#a9e34b','#ffd91a','#fff','#ff4fa3'],['#ff7ab8','#0fa65a','#ffd91a','#8a35c7','#fff','#e8291c']];
 const c=W/2,h=(H-92)/2;for(let i=0;i<4;i++){const x=i%2*c,y=Math.floor(i/2)*h;R(g,x,y,c+1,h+1,S[i][0]);g.save();g.beginPath();g.rect(x,y,c,h);g.clip();g.globalAlpha=.5;g.fillStyle=S[i][5];for(let a=0;a<30;a++)for(let b=0;b<34;b++){g.beginPath();g.arc(x+a*30+(b%2)*15,y+b*30,1+12*Math.max(0,(b-8)/34),0,7);g.fill();}g.globalAlpha=1;screen(g,'calc',x-50,y+h-890,900,toInk(S[i]),{dx:[-.9,1.1,.6,-1.2][i],dy:[.6,-.7,.9,-.4][i],dry:.1},r);g.restore();}
 paper(g,r,16);sig(g,7,'Petty cash','#15111f','#fffaf0');}},
{id:'on-hold',t:'On hold',n:'Your call is important. Your call is important. Your call is important.',draw(g,r){
 const gr=g.createLinearGradient(0,0,0,H-92);['#ff4fa3','#ff5a1f','#ffd91a','#5fce6b','#19b5d8','#5b46d6'].forEach((c,i)=>gr.addColorStop(i/5,c));g.fillStyle=gr;g.fillRect(0,0,W,H);
 // one figure printed again and again, sliding along as the line gets longer
 for(let row=0;row<3;row++){const n=[5,4,3][row],step=[226,212,190][row],s=[760,760,760][row],y=-104+row*628;for(let i=0;i<n;i++){const x=-60+i*step,last=i===n-1;if(last){g.save();g.globalAlpha=1;screen(g,'phone',x,y,s,{body:['#2437c9','#e8291c','#ffd91a'][row],head:'#fffaf0',gl:['#ffd91a','#ff4fa3','#ff5a1f'][row],lens:'#fff',acc:['#ff5a1f','#ffd91a','#ff4fa3'][row],key:'#15111f'},{dx:.6,dy:.5,dry:.07},r);g.restore();}else screen(g,'phone',x,y,s,{key:'#241a4d'},{dx:0,dy:0,line:1,dry:.72-.5*i/(n-1)},r);}}
 paper(g,r,16);sig(g,8,'On hold','#15111f','#fffaf0');}}];
function render(i,seed,o){const c=mk(W,H),g=c.getContext('2d',{willReadFrequently:true});PLATES[i].draw(g,rng(seed||1000+i*77),o);return c;}
