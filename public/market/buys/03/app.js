(() => {
'use strict';
const {SNAPSHOT,CATALOG}=JSON.parse(document.getElementById('stock').content.textContent);
const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[v]);
const icon=n=>'<svg aria-hidden="true" class="ic"><use href="#i-'+n+'"/></svg>';
const {items:I,rates}=SNAPSHOT;
const groups=CATALOG, entries=Object.values(I), byId={}, pos={};
groups.forEach((g,n)=>g.ids.forEach(id=>{byId[id]=g;pos[id]=n}));
const rate={ETH:+rates.ETH,WETH:+rates.ETH,tez:+rates.tez,USD:1,USDC:1,SOL:+rates.SOL,sats:+rates.BTC/1e8};
const unit=10n**9n;
function units(n){const [a,b='']=String(n).split('.');return BigInt(a)*unit+BigInt(b.padEnd(9,'0'))}
const raw=n=>Number(n)/1e9;
function decimal(n){const s=(n%unit).toString().padStart(9,'0').replace(/0+$/,'');return String(n/unit)+(s?'.'+s:'')}
const usd=(x,d=2)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:d,minimumFractionDigits:d}).format(x);
function money(n,coin){if(coin==='USD')return usd(raw(n));return (coin==='sats'?raw(n).toLocaleString('en-US'):decimal(n))+' '+coin}
const pad=n=>String(n).padStart(2,'0');
const date=s=>new Date(s).toISOString().slice(0,16).replace('T',' ')+' UTC';
const friendly=x=>x.net==='Retail'?'US retail':x.net;
const kind=x=>x.kind||'Listing';
const ended=x=>Boolean(x.expires && Number.isFinite(Date.parse(x.expires)) && +new Date()>=Date.parse(x.expires));
const shortname=x=>x.name.replace(/^Open All Night: /,'').replace(/^Me-o\w+ of work: /,'');
const reading=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const labels={Mascots:'Mascots',Art:'Art',Services:'Services',Objects:'Objects'};
const key='office-buys/03/2026-12-28/picks';
const valid=id=>typeof id==="string"&&Object.prototype.hasOwnProperty.call(I,id);
let selected=new Set(),stored=true;
try{const saved=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(saved))selected=new Set(saved.filter(valid))}catch(e){stored=false}
const selectedIds=()=>Array.from(selected);
const grouped=ids=>{const m=new Map();for(const id of ids){const a=I[id],k=friendly(a)+' · '+a.coin;if(!m.has(k))m.set(k,[]);m.get(k).push(id)}return m};
function linePrices(ids){
 let frogs=0;
 return ids.map(id=>{
  const item=I[id],a=units(item.price);
  let amount=a,step=0;
  if(byId[id].curve){
   step=frogs++;
   const b=10n**BigInt(step);
   amount=(a*11n**BigInt(step)+b/2n)/b;
  }
  const fee=units(item.coinFee||'0'),extra=item.extra||[0,0];
  return {id,item,amount,fee,extra,step,dollars:raw(amount)*rate[item.coin]};
 })
}
function sum(ids){
 const lines=linePrices(ids),coin=lines[0]?.item.coin;
 const total=lines.reduce((a,v)=>a+v.amount,0n);
 const fee=lines.reduce((a,v)=>a+v.fee,0n);
 const base=lines.reduce((a,v)=>a+v.dollars,0);
 const spotted=lines.reduce((a,v)=>a+raw(v.fee)*rate[v.item.coin],0);
 const plus=lines.reduce((a,v)=>[a[0]+v.extra[0],a[1]+v.extra[1]],[0,0]);
 return {lines,coin,total,fee,base,spotted,plus};
}
const lowhigh=([a,b])=>Math.abs(a-b)<0.00001?usd(a):usd(a)+'–'+usd(b);
const selectionText=ids=>Array.from(grouped(ids).values(),part=>{const t=sum(part);return money(t.total,t.coin)+' · '+friendly(I[part[0]])}).join(' + ');
const hasAll=ids=>ids.every(id=>selected.has(id));
const picked=ids=>ids.filter(id=>selected.has(id)).length;
const singles=ids=>ids.map(id=>I[id]);
const endWarning=ids=>ids.some(id=>ended(I[id]));
const cardPrice=groups.map(g=>sum(g.ids));
const textIndex=groups.map(g=>reading([g.title,g.hint,g.tag,g.by,g.notes,g.label,...g.ids.flatMap(id=>{let a=I[id];return [a.name,a.venue,a.net,a.coin,a.token,a.contract,a.listing,a.variant,a.trait,a.kind]})].filter(Boolean).join(' ')));
const link=(url,txt)=>'<a class="link" rel="noopener noreferrer" referrerpolicy="no-referrer" href="'+esc(url)+'" target="_blank">'+esc(txt)+' '+icon('out')+'</a>';
const pic=(id,desc='',play=false)=>{
 const item=I[id], resource=play&&item.motion?item.motion:item.art;
 return '<img data-art="'+id+'" loading="lazy" decoding="async" src="'+esc(resource)+'" alt="'+esc(desc)+'">';
};
function oneImage(g,id,detail=false,play=false){
 return '<div class="image '+esc(g.style)+(detail?' focus-art':'')+'" style="--tint:'+g.color+'">'+pic(id,detail?(I[id].illustrated?'Office Noun illustration for ':'')+I[id].name+' · '+g.by:'',play)+'</div>';
}
function artPanel(g){
 const pack=g.ids.length>1;
 const body=pack?'<div class="multi">'+g.ids.slice(0,4).map(id=>'<span>'+pic(id)+'</span>').join('')+'</div>':pic(g.ids[0]);
 const lbl=endWarning(g.ids)?'Recheck expiry':g.label;
 return '<span class="image '+g.style+'" style="--tint:'+g.color+'">'+body+(lbl?'<span class="badge '+(g.ids.includes('p630699')?'pick':'')+'">'+esc(lbl)+'</span>':'')+(pack?'<span class="num">'+g.ids.length+' pieces</span>':'')+'</span>';
}
function tagAction(d,txt,cls='inline'){return '<button class="'+cls+'" data-action="'+d+'">'+txt+'</button>'}
let toastTimer;
function toast(t){
 const n=$('#notice');n.hidden=false;n.textContent=t;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>{n.hidden=true},2800);
}
function updateList(note='',refresh=true){
 if(note){try{if(selected.size)localStorage.setItem(key,JSON.stringify(selectedIds()));else localStorage.removeItem(key);stored=true}catch(e){stored=false}}
 $('#count').textContent=selected.size;
 const cost=usd(sum(selectedIds()).base);
 $('#navsum').hidden=!selected.size;$('#navsum').textContent='≈ '+cost;$('#navsum').title='Base amounts before fees and delivery';
 $('.list-button').setAttribute('aria-label','Open shortlist, '+selected.size+' selections, approximately '+cost+' before fees');
 all('article[data-card]').forEach(e=>{
  const g=groups[e.dataset.card],cnt=picked(g.ids);
  e.classList.toggle('chosen',cnt>0);
  const b=e.querySelector('button.round');buttonState(b,g.ids,g.title);
 });
 heroAdd();
 if(note){
  $('#announce').textContent=note+'. '+selected.size+' selected, '+cost+' before fees.';
  if(!modal.open)toast(note+' · '+selected.size+' shortlisted');
 }
 if(refresh&&modal.open)paintDialog(true);
}
function buttonState(b,ids,title){
 const n=picked(ids),full=n===ids.length;
 b.className='round'+(full?' on':n?' some':'');
 b.setAttribute('aria-pressed',full?'true':n?'mixed':'false');
 b.title=(full?'Remove ':n?'Add remaining pieces in ':'Shortlist ')+title+(ids.length>1?' ('+ids.length+' pieces)':'');
 b.setAttribute('aria-label',b.title);
 b.innerHTML=full?icon('done'):n?n+'/'+ids.length:icon('add');
}
function change(ids){
 const remove=hasAll(ids);
 for(const k of ids){if(remove)selected.delete(k);else selected.add(k)}
 state.confirmClear=false;
 updateList(remove?'Removed from shortlist':'Added to shortlist');
}
const stable=[
 ['p630699','Inbox','After 159 races, this taupe stallion deserves a desk job. We have an opening in the mailroom.','#bdddF7','#ffeb89'],
 ['p153887','Bad Idea','A colt for the proposals everyone vetoes on Monday and asks about again on Friday.','#f9cfc1','#ffeb8c'],
 ['p96694','The Big Break','Only four races on his record. The blue colt is still waiting for someone to give him the job.','#f7dc95','#fff5cc'],
 ['p187920','Atomic Tanger','The smallest horse ask in this issue comes in the brightest coat. His new assignment is traffic control.','#cddfc0','#fff3bc']
];
let horse=0;
function heroAdd(){
 const id=stable[horse][0],on=selected.has(id),el=$('#topAdd');
 el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on));
 el.innerHTML=icon(on?'done':'add')+(on?'Shortlisted':'Add to shortlist');
}
function renderHorse(){
 const [id,name,copy,sky,sun]=stable[horse],x=I[id],total=sum([id]);
 $('#cover').src=x.art;$('#cover').alt=name+', '+x.trait;
 $('#horseName').textContent=name;$('#leadNo').textContent=pad(horse+1);
 $('#caption').textContent='ZED RUN #'+x.token;$('#index').textContent=pad(horse+1)+' / 04';
 $('#scene').style.setProperty('--sky',sky);$('#scene').style.setProperty('--sun',sun);
 $('#headline').classList.toggle('long',name.length>7);
 $('#headline').innerHTML='A horse <br>named <em>'+esc(name)+'.</em>';
 $('#story').textContent=copy;$('#scene').setAttribute('aria-label','Inspect '+name);
 $('#topPrice').innerHTML='<span>'+money(total.total,x.coin)+'</span><span class="approx">≈ '+usd(total.base)+'</span>'+(ended(x)?'<small>Expired</small>':'');
 heroAdd();
}
$('#next').onclick=()=>switchHorse(1);$('#prev').onclick=()=>switchHorse(-1);
function switchHorse(step){horse=(horse+step+stable.length)%stable.length;renderHorse();$('#announce').textContent=$('#headline').textContent+' '+$('#topPrice').textContent}
$('#topAdd').onclick=()=>change([stable[horse][0]]);
$('#inspect').onclick=$('#scene').onclick=()=>show('detail',stable[horse][0]);

let tab='All';
function activeGroups(){
 const query=reading($('#search').value.trim()).split(/\s+/),budget=+$('#budget').value,net=$('#network').value,type=$('#type').value;
 const results=groups.map((g,i)=>i).filter(i=>{
  const g=groups[i],x=I[g.ids[0]];
  return (tab==='All'||tab===g.tag)&&(!net||x.net===net)&&(!type||kind(x)===type)&&(!budget||cardPrice[i].base<budget)&&query.every(q=>textIndex[i].includes(q))
 });
 switch($('#sort').value){
  case 'az':results.sort((a,b)=>groups[a].title.localeCompare(groups[b].title));break;
  case 'low':results.sort((a,b)=>cardPrice[a].base-cardPrice[b].base);break;
  case 'high':results.sort((a,b)=>cardPrice[b].base-cardPrice[a].base);
 }
 return results
}
function renderCatalog(){
 const found=activeGroups(),qty=found.reduce((n,i)=>n+groups[i].ids.length,0);
 $('#meta').textContent=found.length+' '+(found.length===1?'find':'finds')+' · '+qty+' '+(qty===1?'choice':'choices');
 $('#announce').textContent=$('#meta').textContent;
 const n=['#network','#budget','#type'].filter(s=>$(s).value).length;
 $('#nfilter').textContent=n||'';
 all('.tab').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.tab===tab)));
 const flags=['#network','#budget','#type'].filter(s=>$(s).value).map(s=>$(s).selectedOptions[0].text);
 $('#active').hidden=n===0&&$('#search').value.trim()==='';
 $('#active').innerHTML=esc(flags.join(' · '))+tagAction('reset','Clear search & filters');
 $('#cards').innerHTML=found.map(i=>{
  const g=groups[i],id=g.ids[0],x=I[id],price=cardPrice[i],multi=g.ids.length>1;
  const land=price.plus[1]>0?' + delivery':'';
  const status=multi?'Set · ':x.kind==='Opening bid'?'Min. ':x.kind==='Budget'?'Budget · ':'';
  const note=x.coin==='USD'?(price.plus[1]?'Before delivery':'Plus shipping & tax'):'≈ '+usd(price.base)+land;
  return '<article class="card" data-card="'+i+'"><button class="cardmain" data-open="'+id+'" aria-label="Details for '+esc(g.title)+'">'+artPanel(g)+'<span class="info"><span class="section-tag">'+esc(friendly(x))+' / '+g.tag+'</span><span class="item-title">'+esc(g.title)+'</span><span class="by">'+esc(g.by)+'</span><span class="pitch">'+esc(g.hint)+'</span></span></button><div class="pick-foot"><button class="price-check" data-open="'+id+'"><strong>'+money(price.total,price.coin)+'</strong><small>'+status+note+'</small></button><button class="round" data-toggle="'+i+'"></button></div></article>';
 }).join('');
 $('#empty').hidden=found.length!==0;
 updateList('',false);
}
for(const net of [...new Set(entries.map(v=>v.net))].sort())$('#network').add(new Option(net==='Retail'?'US retail':net,net));
$('#tabs').innerHTML=['All',...Object.keys(labels)].map(name=>'<button class="tab" data-tab="'+name+'">'+name+'<span>'+groups.filter(g=>name==='All'||g.tag===name).length+'</span></button>').join('');
$('#search').oninput=renderCatalog;
for(const s of ['#network','#budget','#sort','#type'])$(s).onchange=renderCatalog;
$('#toggleFilters').onclick=()=>{
 const box=$('#filters');box.hidden=!box.hidden;$('#toggleFilters').setAttribute('aria-expanded',String(!box.hidden));
};
function reset(){tab='All';for(const s of ['#search','#network','#type','#budget'])$(s).value='';$('#sort').value='edit';renderCatalog()}


const modal=$('#modal'),inside=$('#inside');
let state={},focusReturn=null;
const kits=[
 {title:'The mailroom',ids:['p630699','post','taps'],why:'Hire Inbox, print one postcard and test ten tap-to-open links. Three different payment routes. Allow shipping and tax on the discs.'},
 {title:'The rest of the night shift',ids:['t8721760','t8721763','t8721798','t8721995','t8721494','t8721706','t8721372'],why:'Four street scenes and three timekeeping towers by Spile. Vending Machine is excluded from the total.'},
 {title:'The stable',ids:stable.map(h=>h[0]),why:'Inbox, Bad Idea, The Big Break and Atomic Tanger. Four separate listings payable in Polygon WETH. Check gas and funding first.'},
 {title:'A desk for a new hire',ids:['t6722319','t6722327','t6722357','t6722329'],why:'A chair, table, cup and laptop from The Waiting Room. Try the CC0 3D models for free before collecting.'},
 {title:'The benefits department',ids:['frog575','frog326','frog716','frog793'],why:'All four support frogs. The stepped pool estimate includes the increase after each pick. Budget about 0.097 SOL after expected charges.'},
 {title:'One human, one machine',ids:['human','eth-5'],why:'A closed question for a person and one tiny exchange on Ethereum. Any replacement prompt is a separate decision.'}
];
const dataLine=(label,value,code=false)=>value?'<dt>'+esc(label)+'</dt><dd'+(code?' class="id"':'')+'>'+esc(value)+'</dd>':'';
const labelAction=(ids,addLabel,deleteLabel)=>'<button class="primary'+(hasAll(ids)?' on':'')+'" data-ids="'+ids.join(',')+'" aria-pressed="'+hasAll(ids)+'">'+icon(hasAll(ids)?'done':'add')+(hasAll(ids)?deleteLabel:addLabel)+'</button>';
function describe(x){
 const meta=[
  [x.variant?'Specification':'',x.variant],['Traits',x.trait],
  ['Market',x.venue+' · '+friendly(x)],['Minted supply',x.supply?String(x.supply):''],
  ['Available',x.stock?(ended(x)?'Recorded ask has expired':x.kind==='Opening bid'?'1 at auction':x.stock+' at this ask'):''],
  [x.net==='Tezos'?'FA2 contract':'Contract',x.contract,true],['Collection',x.collection,true],
  [x.net==='Solana'?'Mint':x.net==='Bitcoin'?'Inscription':'Token',x.token,true],
  ['Pool',x.pool,true],['Market contract',x.market,true],
  [x.net==='Tezos'?'Ask key':'Listing ID',x.listing,true],['objkt listing',x.index,true],
  ['Snapshot',date(x.checked)],['Holder checked',x.sellerAt?date(x.sellerAt):''],[x.token?'Listing rechecked':'Page rechecked',date(x.rechecked)],
  ['Expiry',x.expires?date(x.expires):x.net==='Tezos'?'None stated':'']
 ];
 return '<div class="data"><dl>'+meta.map(a=>dataLine(...a)).join('')+'</dl><p class="fine">'+esc(x.proof)+'</p></div>';
}
function itemRow(id,amount,active=false,place='detail'){
 const x=I[id],g=byId[id],on=selected.has(id),related=place==='detail';
 const count=x.stock?' · '+x.stock+(x.kind==='Opening bid'?' at auction':' available'):'';
 const description=related?(x.net==='Solana'?'First ask'+count:'Token #'+x.token+count):friendly(x)+' · '+(x.kind||x.venue);
 return '<div class="entry" style="--tint:'+g.color+'"><button class="option" '+(active?'aria-current="true" ':'')+(related?'data-pick':'data-open')+'="'+id+'">'+pic(id)+'<span><strong>'+esc(related?shortname(x):g.ids.length===1?g.title:shortname(x))+'</strong><small>'+esc(description)+'</small></span></button><span>'+money(amount,x.coin)+'</span><button aria-pressed="'+on+'" aria-label="'+(on?'Remove ':'Add ')+esc(shortname(x))+'" data-ids="'+id+'" class="round '+(on&&related?'on':'')+'">'+icon(on?(related?'done':'cross'):'add')+'</button></div>';
}
function detail(id){
 const x=I[id],g=byId[id],many=g.ids.length>1,full=sum(g.ids),solo=sum([id]),marked=picked(g.ids),active=selected.has(id),set=g.ids.filter(k=>selected.has(k));
 const fromList=state.from==='list';
 const groupInfo=many?'<div class="tabletop"><h3>Choose individual works</h3><button class="outline" data-ids="'+g.ids.join(',')+'">'+(marked===g.ids.length?'Remove set':marked?'Add remaining':'Add set')+'</button></div>'+
 '<p class="fine" style="margin-bottom:12px">Full set · '+money(full.total,x.coin)+' (≈ '+usd(full.base)+') before fees.'+(g.curve?' Rows show the individual first ask. Each additional frog costs about 10% more.':'')+'</p>'+
 g.ids.map(k=>itemRow(k,units(I[k].price),k===id)).join('')+
 '<div class="tabletop"><b>'+marked+' of '+g.ids.length+' selected'+(marked?' · '+money(sum(set).total,x.coin):'')+'</b>'+tagAction('list','See shortlist '+icon('next'))+'</div>':'';
 const status=ended(x)?'<p class="callout">The recorded ask expired. Find a new price before considering this item.</p>':'';
 const preview=oneImage(g,id,true,state.play);
 const legacy=x.coin==='WETH'&&x.net==='Polygon';
 const notes=[g.fee,g.terms];const nTitle=many?x.name:g.ids.length===1&&x.token&&x.name!==g.title?x.name:'';
 const more=(x.animated?'<button class="inline" data-action="play">'+(state.play?'Pause preview':'Play loop')+'</button>':'')+(x.illustrated?'<span class="fine">Office Noun illustration</span>':'');
 const head=g.ids.length>1||x.animated||x.illustrated?'<div class="rail">'+(many?g.ids.map(k=>'<button class="thumb" data-pick="'+k+'" aria-pressed="'+(k===id)+'" aria-label="See '+esc(I[k].name)+'">'+pic(k)+'</button>').join(''):'')+more+'</div>':'';
 const button='<button class="primary'+(active?' on':'')+'" data-ids="'+id+'" aria-pressed="'+active+'">'+icon(active?'done':'add')+(active?'Remove from list':many?'Add this piece':'Add to shortlist')+'</button>';
 return (fromList?tagAction('list',icon('prev')+' Back to shortlist'):'')+'<div class="details"><div>'+preview+head+'</div><div>'+
 '<span class="eyebrow">'+esc(friendly(x))+' / '+esc(x.venue)+' · '+esc(kind(x))+'</span>'+
 '<h2 id="dialogTitle">'+esc(g.title)+'</h2><p class="sub">'+esc(g.by)+'</p><p>'+esc(g.notes)+'</p>'+
 (nTitle?'<h3 class="detail-title">'+esc(nTitle)+'</h3>':'')+status+
 '<div class="detail-price"><div class="p-price">'+money(solo.total,x.coin)+(x.coin!=='USD'?'<span>≈ '+usd(solo.base)+'</span>':'')+'</div><p class="fine">'+(g.curve?'First purchase from this pool':x.kind==='Opening bid'?'Opening bid · zero bids at check':x.kind==='Budget'?'Proposed minimum budget':x.coinFee?'Before buyer and network fees':many?'One copy · before fees':x.extra?'Before shipping and any tax':'Price at check · before any additional costs')+'</p></div>'+
 '<div class="detail-actions">'+button+tagAction('list','Shortlist ('+selected.size+') '+icon('next'))+'</div>'+
 '<div class="row">'+link(x.url,x.venue+(x.kind==='Product'?' product':x.kind==='Service'||x.kind==='Budget'?' info':' listing'))+(x.also?link(x.also,x.alsoLabel):'')+(legacy?link('https://help.zedchampions.com/articles/296019-faq','Legacy rules'):'')+'</div></div></div>'+
 '<div class="terms">'+notes.map((n,i)=>'<div><span class="eyebrow">'+(i?'Rights & use':'What to budget')+'</span><p>'+esc(n)+'</p></div>').join('')+'</div>'+
 groupInfo+'<h3 class="detail-title">Source record</h3><p class="fine">'+esc(x.name)+'</p>'+describe(x)+
 '<div class="dialog-actions">'+tagAction(fromList?'list':'close',icon('prev')+(fromList?' Back to shortlist':' Back to catalog'))+tagAction('about','How prices work '+icon('info'))+'</div>';
}
function sets(){
 return '<h2 id="dialogTitle">Ready-made sets</h2><p class="sub">Add a set for a price check. Shared items count once. Removing a set removes each of its items.</p>'+kits.map((s,i)=>{
  const a=sum(s.ids);
  return '<div class="kit"><div class="swatch">'+s.ids.slice(0,3).map(id=>pic(id).replace('<img ','<img style="--tint:'+byId[id].color+'" ')).join('')+'</div><div><h3>'+esc(s.title)+'</h3><p>'+esc(s.why)+'</p><span class="fine">'+selectionText(s.ids)+' · ≈ '+usd(a.base)+' before fees</span></div>'+labelAction(s.ids,'Add set','Remove')+'</div>';
 }).join('')+'<div class="dialog-actions">'+tagAction('list','Review shortlist ('+selected.size+') '+icon('next'),'primary')+tagAction('close','Back to catalog')+'</div>';
}
function quoteText(){
 const ids=selectedIds(),out=['Office Buys 03 / REQUEST A FRESH QUOTE ONLY','Research snapshot · December 28, 2026 Pacific time','', 'Check one of each exact selection below. Match the creator or vendor, token, listing, quantity, network and currency. Flag already collected items, expired or repriced asks and any mismatch. No substitutions.','Return a quote for review, then stop. Do not sign, connect a wallet, place a bid or order, pay, register, contact anyone or send files. No spending or posting is authorized.',''];
 for(const [name,part] of grouped(ids)){
  const a=sum(part);out.push(name+' / '+money(a.total,a.coin)+' before fees');
  for(const l of a.lines){
   const x=l.item,g=byId[x.id],alias=g.title===x.name||g.ids.length>1?'':' ('+g.title+')';
   out.push('• '+x.name+alias+' — '+g.by,'  '+money(l.amount,x.coin)+' · '+(g.curve?'pool estimate, position '+(l.step+1)+' at 10% steps':kind(x))+' · '+x.venue+' · checked '+date(x.checked),'  '+(x.token?'Listing':'Public page')+' rechecked '+date(x.rechecked));
   if(x.variant)out.push('  '+x.variant);
   if(x.contract)out.push('  '+(x.net==='Tezos'?'FA2 ':'Contract ')+x.contract);
   if(x.collection)out.push('  Collection '+x.collection);
   if(x.token)out.push('  '+(x.net==='Bitcoin'?'Inscription ':x.net==='Solana'?'Mint ':'Token ')+x.token);
   if(x.market)out.push('  Market '+x.market);
   if(x.listing)out.push('  '+(x.net==='Tezos'?'Ask ':'Listing ')+x.listing);
   if(x.pool)out.push('  Pool '+x.pool);
   if(x.coin==='WETH'&&x.net==='Polygon')out.push('  Legacy ZED RUN collectible only. No ZED Champions use.');
   if(x.expires)out.push('  Expiry '+date(x.expires)+(ended(x)?' · EXPIRED':''));
   if(x.stock)out.push('  Snapshot availability '+x.stock);
   out.push('  '+x.url);
   if(x.also)out.push('  '+x.alsoLabel+' · '+x.also);
  }
  out.push('  Budget notes');
  for(const f of new Set(part.map(id=>byId[id].fee)))out.push('  – '+f);
  out.push('');
 }
 const s=sum(ids);
 out.push('Approximate base amount '+usd(s.base)+' at the research rates. Network totals are separate.');
 if(s.spotted)out.push('Listed Bitcoin buyer fee '+usd(s.spotted)+' (5,925 sats).');
 if(s.plus[1])out.push('Indicated US delivery and duty '+lowhigh(s.plus)+'. Other shipping and tax may apply.');
 if(ids.some(id=>I[id].kind==='Opening bid'))out.push('Includes an auction minimum. A bid is not a fixed-price purchase.');
 if(ids.some(id=>I[id].kind==='Budget'))out.push('Includes a proposed bounty. Do not create or fund it.');
 out.push('','Report current prices, time and sources, network and platform fees, taxes, delivery and any funding needs separately. Keep account details private. Collecting does not grant broadcast rights. Wait for separate approval.');
 return out.join('\n');
}
function shortlist(){
 const ids=selectedIds(),s=sum(ids),num=ids.length;
 if(!num)return '<div class="empty-list"><img alt="" src="./media/noun-mailbox.png"><h2 id="dialogTitle">Your shortlist is empty.</h2><p>Use the + on a find to add it here. Open a group to pick just one piece, or start with a set.</p><div class="row">'+tagAction('close','Browse catalog','primary')+tagAction('sets','Browse sets','outline')+'</div></div>';
 const notes=[],extra=s.plus,totals=extra.map(v=>v+s.spotted+s.base),totalExtra=extra[1]||s.spotted;
 if(endWarning(ids))notes.push('At least one ask has expired. Treat all amounts as historical.');
 if(ids.some(id=>I[id].kind==='Opening bid'))notes.push('Includes an opening bid. The auction can close higher.');
 if(ids.includes('bounty'))notes.push('Includes a proposed prize budget.');
 if(ids.some(id=>byId[id].curve))notes.push('Frogs use a shared pool. Each following price is 10% higher, rounded to the nearest lamport. Royalties and account charges are separate.');
 if(ids.includes('taps'))notes.push('Choose only the $6 sample. The $495 box opens by default.');
 let html='<h2 id="dialogTitle">Your shortlist</h2><p class="sub">'+num+' '+(num===1?'selection':'selections')+' · '+(stored?'Saved in this browser':'In this tab only')+' · Research only</p>';
 if(notes.length)html+='<p class="callout">'+notes.join(' ')+'</p>';
 for(const [label,part] of grouped(ids)){
  const t=sum(part);
  html+='<div class="group-head"><span class="mono">'+label+'</span><b>'+money(t.total,t.coin)+'</b></div>';
  html+=t.lines.map(line=>itemRow(line.id,line.amount,false,'list')).join('');
  html+='<p class="mini-note">'+esc([...new Set(part.map(id=>byId[id].fee))].join(' '))+'</p>';
 }
 html+='<div class="sums"><div><span>Base amounts</span><b>≈ '+usd(s.base)+'</b></div>';
 if(s.spotted)html+='<div><span>Bitcoin buyer fee</span><b>5,925 sats · ≈ '+usd(s.spotted)+'</b></div>';
 if(extra[1])html+='<div><span>Quoted US shipping & duty</span><b>≈ '+lowhigh(extra)+'</b></div>';
 html+='<div class="grand"><span>'+(totalExtra?'Subtotal with known extras':'Subtotal before fees')+'</span><b>≈ '+lowhigh(totals)+'</b></div><p class="fine">Excludes unpriced shipping, gas, storage, funding, tax, royalties and other unconfirmed charges. Each currency stays on its stated network.</p></div>';
 html+='<div class="dialog-actions">'+tagAction('quote','Prepare quote request '+icon('next'),'primary')+tagAction('close','Keep browsing','outline')+tagAction('clear',state.confirmClear?'Confirm clear':'Clear list')+'</div>';
 html+='<p class="mini-note">Preparing a request creates text here. Nothing is sent.</p>';return html;
}
function quote(){
 return '<h2 id="dialogTitle">Quote request</h2><p class="sub">Review a copyable brief with exact IDs, sources and separate totals. Nothing has been sent.</p><textarea id="quote" spellcheck="false" readonly aria-label="Quote-only request">'+esc(quoteText())+'</textarea><div class="dialog-actions">'+tagAction('copy',icon('copy')+' Copy text','primary')+tagAction('download',icon('save')+' Save .txt','outline')+tagAction('list',icon('prev')+' Edit list')+'</div><p id="copyHint" class="mini-note" role="status"></p>';
}
function about(){
 return '<h2 id="dialogTitle">Research notes</h2><p class="sub">Office Buys 03 · December 28, 2026, Pacific time</p>'+
 '<section class="notes"><h3>Reading this issue</h3><p>31 finds contain 54 individual choices. Some are sets. Card prices cover every piece pictured or listed in the set. Open one to select individual pieces and see the original price, maker, source and time in UTC. Price filters also use the full set.</p><p>Shortlisting only saves item codes in this browser when local storage is available. Nothing connects to a wallet. This site hosts the previews, type and price snapshot. External links open only when you choose them.</p></section>'+
 '<section class="notes"><h3>What was verified</h3><p>We compared objkt’s listing data to the Tezos contracts at block 16,447,475. We matched public owner or balance records with the OpenSea listings on Polygon, Base and Ethereum. For the frogs, we checked the Magic Eden mints, benefits and shared pool price. Mallow, Ord.net and vendor pages supply the remaining terms. Public pages and listings were checked again at 06:24–06:25 UTC. PostalForm’s $2 rate comes from an earlier sample validation. No checkout or settlement is guaranteed.</p><p>These are time-stamped offers. Listings can disappear before expiry. Check them again and ask for a current fee estimate before making a decision. Service and hardware prices assume US use where applicable.</p></section>'+
 '<section class="notes"><h3>Dollar estimates</h3><p>Kraken spot prices checked '+date(SNAPSHOT.fxDate)+'. One ETH ≈ '+usd(rate.ETH)+', one tez ≈ '+usd(rate.tez,5)+', one SOL ≈ '+usd(rate.SOL)+', one BTC ≈ '+usd(+rates.BTC)+'. One BTC is 100 million sats. We value WETH at ETH parity and USDC at $1. All dollar figures are rounded after addition.</p><p>WETH on Polygon is separate from ETH on Base or Ethereum. Polygon also uses POL for gas. The shortlist never uses a wallet balance or assumes a bridge is available.</p>'+
 '<div class="row">'+link(SNAPSHOT.fx,'Kraken spot feed')+link(SNAPSHOT.cross,'Coinbase ETH cross-check')+'</div></section>'+
 '<section class="notes"><h3>Artwork & rights</h3><p>The named artists, projects and manufacturers retain rights to their work. Previews are reduced in size. Visit the linked source for the original. The small Office Noun figures are illustrations using Nouns artwork. The landscape is original to this page. Jost is included under the SIL Open Font License.</p><p>Collecting an NFT does not grant broadcast rights. Verify any separate licence, even when the project marks work CC0.</p></section>'+
 '<div class="dialog-actions">'+tagAction(state.from==='detail'?'backDetail':'close',icon('prev')+' Back','outline')+'</div>';
}
function paintDialog(keep=false){
 const scroll=modal.scrollTop;
 const active=document.activeElement;
 const attr=['data-ids','data-pick','data-action','data-open'].find(k=>active?.hasAttribute(k));
 const marker=attr?[attr,active.getAttribute(attr),active.className]:null;
 modal.dataset.page=state.page;
 $('#mode').textContent='Office Buys 03 / '+({detail:'Listing notes',sets:'Sets',list:'Shortlist',quote:'Quote only',about:'Method'})[state.page];
 inside.innerHTML=({detail:()=>detail(state.id),list:shortlist,sets,quote,about})[state.page]();

 if(modal.open){
  const restore=keep&&marker&&[...inside.querySelectorAll('button')].find(v=>v.getAttribute(marker[0])===marker[1]&&String(v.className).split(' ')[0]===String(marker[2]).split(' ')[0]);
  (restore||$('.dismiss')).focus({preventScroll:true});
  modal.scrollTop=keep?scroll:0;
 }
}
function show(page,id,from){
 if(!modal.open){focusReturn=document.activeElement;$('#notice').hidden=true}
 const prev=modal.open?state.page:null;
 state={page,id:id||state.id,from:from||prev,play:false,confirmClear:false};
 paintDialog(false);
 if(!modal.open){modal.showModal();modal.scrollTop=0;$('.dismiss').focus({preventScroll:true})}
}
modal.addEventListener('close',()=>{if(modal.open)return;if(focusReturn?.isConnected)focusReturn.focus({preventScroll:true});inside.innerHTML='';state={}});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
async function copy(){
 const box=$('#quote'),out=$('#copyHint');
 try{await navigator.clipboard.writeText(box.value);out.textContent='Copied. No message was sent.'}
 catch(e){box.focus();box.select();out.textContent='Text selected. Use your device’s Copy command.'}
}
function download(){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([quoteText()],{type:'text/plain;charset=utf-8'}));
 a.href=u;a.download='office-buys-03-quote-only.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);
 $('#copyHint').textContent='Text file prepared locally. No message was sent.';
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.tab){tab=d.tab;renderCatalog();return}
 if(d.toggle!==undefined){
  const g=groups[+d.toggle];
  change(g.ids);
  return;
 }
 if(d.open){show('detail',d.open);return}
 if(d.ids){change(d.ids.split(',').filter(valid));return}
 if(d.pick){state.id=d.pick;state.play=false;paintDialog();inside.querySelector('.thumb[aria-pressed=true]')?.focus({preventScroll:true});return}
 switch(d.action){
 case 'play':state.play=!state.play;paintDialog(true);break;
 case 'sets':case 'quote':case 'about':case 'list':show(d.action);break;
 case 'backDetail':show('detail',state.id,'catalog');break;
 case 'close':modal.close();break;
 case 'reset':reset();break;
 case 'copy':copy();break;
 case 'download':download();break;
 case 'clear':
  if(state.confirmClear){selected.clear();state.confirmClear=false;updateList('Shortlist cleared')}
  else{state.confirmClear=true;paintDialog(true)}
  break;
 }
});
renderHorse();renderCatalog();


})();
