/* two lines on a school sign. what you type stays in this browser */
{
const $=i=>document.getElementById(i),el=(t,s='')=>{const e=document.createElement(t);e.textContent=s;return e},A=$('a'),B=$('b'),KEY='noun-school-bio';
const EG=[['I fix bikes for people who ride to work.','Repair log, 40 bikes so far: example.com/bikes'],
['Passionate problem solver and lifelong learner.','I teach 7th grade math and make the worksheets.','Free fractions pack, no login: example.com/fractions'],
['Aspiring designer. Coffee lover. Dreamer.','I design menus for small restaurants.','My first one is on the wall at a taco shop: example.com/menu'],
['Results-driven recent grad seeking opportunities.','CS student who builds small tools for clubs.','Sign-up sheet our chess club uses weekly: example.com/chess']];
const SA=['I make ___ for ___.','I help ___ do ___.','Student of ___ who builds ___.','Was a ___. Now I ___.'],
SB=['I made ___: link','___ people use my ___: link','Latest: ___, finished in ___: link'];
const FILL=/\b(passionate|aspiring|motivated|hard[- ]?working|guru|ninja|rockstar|visionary|dreamer|enthusiast|results[- ]driven|detail[- ]oriented|lifelong learner|self[- ]starter|team player|thought leader|problem solver|innovative|dynamic|seeking opportunities)\b/gi;
const LINK=/(https?:\/\/|www\.)\S+|\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|org|net|xyz|io|dev|me|co|app|ai|art|edu|page|site|gg|tv|design|studio|blog|info|us|uk|ca)\b(\/\S*)?/i;
const LIM=[['Instagram',150],['X',160],['LinkedIn',220]];
let past=[];
const one=t=>t.replace(/\s+/g,' ').trim(),len=s=>[...s].length;
const both=j=>[one(A.value),one(B.value)].filter(Boolean).join(j);
function store(){try{localStorage.setItem(KEY,JSON.stringify([A.value,B.value]))}catch(e){}}
function sign(p,t,eg){p.textContent=t||eg;p.classList.toggle('eg',!t);p.classList.toggle('long',len(t||eg)>70)}
function draw(){
  const a=one(A.value),b=one(B.value),any=a||b,n=[];
  sign($('s1'),a,any?'':EG[0][0]);sign($('s2'),b,any?'':EG[0][1]);
  if(!any)n.push(['The sign is showing an example. Start typing and it’s yours.',1]);
  else{
    const all=a+' '+b,f=[...new Set((all.match(FILL)||[]).map(w=>w.toLowerCase()))];
    if(/_{2,}/.test(all)||/:\s*link$/i.test(b))n.push(['There are still blanks to fill in.']);
    if(f.length)n.push([`Anybody can say “${f.join('”, “')}”. Say what you did instead.`]);
    if(/\S+@\S+\.\S+/.test(all))n.push(['That looks like an email address. A bio is public, so only leave it if you mean to.']);
    if(/(?:\+?\d[\s().-]*){10,}/.test(all.replace(new RegExp(LINK.source,'gi'),'')))n.push(['That looks like a phone number. Take it out, a bio is public.']);
    if(a&&!b)n.push(['Now the proof. What’s one thing you finished?']);
    if(!a)n.push(['Line one is empty. What do you do, and who for?']);
    if(b&&!LINK.test(b)&&!/:\s*link$/i.test(b))n.push(['Line two has no link. Add the one thing a stranger can open.']);
    if(a&&len(a)>90)n.push(['Line one is long. Try saying it in one breath.']);
    if(!n.length)n.push(['That’s a bio. Read it out loud once, then put it up.',1]);
  }
  $('notes').replaceChildren(...n.map(([t,ok])=>{const l=document.createElement('li');l.textContent=t;if(ok)l.className='ok';return l}));
  const c=len(both('\n'));
  $('fit').replaceChildren(...LIM.map(([w,m])=>{const r=el('div'),bar=el('span'),i=el('i');if(c>m)r.className='over';i.style.width=Math.min(100,c/m*100)+'%';bar.append(i);r.append(el('span',w),bar,el('b',c>m?c-m+' too many':m-c+' left'));return r}));
  $('copy').disabled=$('one').disabled=$('clear').disabled=!any;$('undo').disabled=!past.length;
}
function put(a,b){past.push([A.value,B.value]);A.value=a;B.value=b;store();draw()}
function chips(box,list,f){for(const t of list){const k=document.createElement('button');k.textContent=t.replace(/___/g,'…').replace(/…\.$/,'…');
  k.onclick=()=>{f===A?put(t,B.value):put(A.value,t);f.focus();const i=t.indexOf('___');f.setSelectionRange(i,i+3)};box.append(k)}}
chips($('ca'),SA,A);chips($('cb'),SB,B);
for(const f of [A,B]){f.addEventListener('input',()=>{$('said').textContent='';store();draw()});
  f.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();f===A?B.focus():B.blur()}})}
async function copy(t){
  try{await navigator.clipboard.writeText(t);$('said').textContent='Copied. Paste it into your profile.'}
  catch(e){const x=document.createElement('textarea');x.value=t;document.body.append(x);x.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}x.remove();
    $('said').textContent=ok?'Copied. Paste it into your profile.':'This browser blocked copying. Press and hold on your lines to copy them.'}}
$('copy').onclick=()=>copy(both('\n'));$('one').onclick=()=>copy(both(' '));
$('clear').onclick=()=>{put('','');$('said').textContent='Cleared. Undo brings it back.'};
$('undo').onclick=()=>{const p=past.pop();if(p){[A.value,B.value]=p;$('said').textContent='';store();draw()}};
$('eg').append(...EG.slice(1).map(([w,x,y])=>{const r=el('div'),o=el('p',w),q=el('p',x);o.className='was';q.className='now';q.append(el('br'),y);r.append(o,q);return r}));
try{const v=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(v)){A.value=v[0]||'';B.value=v[1]||''}}catch(e){}
draw();
}
