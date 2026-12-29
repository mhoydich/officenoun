(() => {
'use strict';
const $ = id => document.getElementById(id);
const {items, shelves, sets, rates, date} = JSON.parse($('stock').content.textContent);
const stock = new Map(items.map(i => [i.code, i]));
const compact = matchMedia('(max-width: 900px)');
const key = 'office-buys/02/2026-12-28/picks';
const deskNames = {tezos:'Tezos desk',multi:'multichain desk',owner:'owner review'};
const drawer = $('panel'), detail = $('details'), zoom = $('zoom');
const icon = name => '<svg class="i" aria-hidden="true"><use href="#'+name+'"/></svg>';
const text = value => String(value).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
const link = (url,label) => '<a target="_blank" href="'+text(url)+'" rel="noopener noreferrer external">'+text(label)+'</a>';
const closeBtn = '<button class="iconbtn" data-act="close" aria-label="Close">'+icon('cross')+'</button>';
const cost = a => a.reduce((s,i) => s+i.micros,0);
const fmt = n => new Intl.NumberFormat('en-US',{minimumFractionDigits:0,maximumFractionDigits:9}).format(n);
function dollars(m) {
  const amount=m/1000000;
  if (m>0 && m<10000) return '$'+fmt(amount);
  return '$'+(Math.floor((m+5000)/10000)/100).toLocaleString('en-US',{maximumFractionDigits:2,minimumFractionDigits:m%1000000===0?0:2});
}
function native(i) {
  const suffix=i.cadence?' / '+i.cadence:'';
  return (i.coin==='USD'?'$'+i.amount:i.amount+' '+i.coin)+suffix;
}
const isPast = i => i.expires && Date.now() >= Date.parse(i.expires);
const expiryText = i => new Date(i.expires).toLocaleString('en-US',{timeZone:'America/Los_Angeles',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
function picture(i,describe=false,motion=false) {
  const colors={E1:'#9ab6fb',E2:'#ffb81f',E3:'#ff9fb0',F1:'#79d3bd',F2:'#ff9fb0',F3:'#a9c6ff',F4:'#ffe2a4',G1:'#ffb81f',G2:'#79d3bd'};
  return '<span class="art'+(i.noun?' noun':'')+(i.hardware?' gear':'')+'"'+(colors[i.code]?' style="--tile:'+colors[i.code]+'"':'')+'><img loading="lazy" decoding="async" '+(i.px?'class="px" ':'')+'src="'+text(motion && i.motion?i.motion:i.pic)+'" alt="'+(describe?text(i.alt):'')+'" draggable="false"></span>';
}
let visible=items, tab='all', active='A1', picked=[], currentPanel='', origin='', currentZoom=null, playing=false, storageOK=true;
let saved=null;
const funding=new Map();
function valid(a){return Array.isArray(a)?[...new Set(a.filter(c=>stock.has(c)&&!stock.get(c).collected))]:[]}
try { picked=valid(JSON.parse(localStorage.getItem(key))) } catch { storageOK=false }
const inTray=code=>picked.includes(code);
const selected=()=>picked.map(k=>stock.get(k));
function announce(s){$('notice').textContent=s}
function persist(){
  try {
    if(picked.length) localStorage.setItem(key,JSON.stringify(picked));
    else localStorage.removeItem(key);
    storageOK=true;
  } catch { storageOK=false }
}
function label(i,on){return (on?'Remove ':'Add ')+i.code+' '+i.short+(on?' from tray':' to tray')+', '+dollars(i.micros)+(i.cadence?' per '+(i.cadence==='yr'?'year':'month'):'') }
function tile(i) {
  const n=i.code;
  return '<li class="product" data-item="'+n+'"><button class="photo" data-view="'+n+'" aria-label="Inspect '+n+', '+text(i.name)+', '+text(i.chain)+', '+dollars(i.micros)+'">'+picture(i)+'<span class="name">'+text(i.short)+'</span></button>'+
    '<button class="price" data-pick="'+n+'" aria-label="'+text(label(i,false))+'"><b>'+n+'</b><span class="money">'+dollars(i.micros)+(i.cadence?'/'+i.cadence:'')+'</span><span class="round">'+icon('plus')+'</span></button></li>';
}
function showShelves(speak=false){
  const max=Number($('max').value);
  visible=items.filter(i=>(tab==='all'||i.art===(tab==='art')) && (!max||i.micros<=max*1000000));
  if(!visible.some(i=>i.code===active))active=visible[0]?.code||'';
  document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===tab));
  $('shelves').innerHTML=shelves.map(([code,title,sub])=>{
    const row=visible.filter(i=>i.code[0]===code);
    if(!row.length)return '';
    return '<section class="rack" aria-labelledby="shelf-'+code+'"><h2 id="shelf-'+code+'"><b>'+code+'</b>'+text(title)+'<small>'+text(sub)+'</small></h2><ul class="products">'+row.map(tile).join('')+'</ul></section>';
  }).join('')||'<div class="noitems">Nothing at that price.<button class="key" data-act="reset">show all</button></div>';
  updateTicket(); updateTray();
  if(speak)announce(visible.length+' options shown.');
}
function ticket(i){
  const c=i.code;
  const extra=i.candidate?'Example price tier. Choose a name and verify availability, premiums and renewals with the registrar.':'';
  const notes=[i.collected?'The Office collected one at the price shown. The listing details below are historical.':'',i.evidence,extra,i.expires?(isPast(i)?'This ask ended ':'Ask scheduled to end ')+expiryText(i)+'.':'',i.exact&&i.exact!==i.name?'Listed as “'+i.exact+'”.':''].filter(Boolean);
  const links=[i.source?link(i.source,i.sourceLabel):'',i.rightsUrl?link(i.rightsUrl,i.rights):'',i.extraUrl?link(i.extraUrl,i.extraLabel):''].join('');
  const tag=i.collected?'collected · price paid':i.candidate?'confirm availability':isPast(i)?'ask ended · recheck':i.stock||i.kind;
  const price=i.coin==='USD'?i.kind:native(i);
  const venue=(i.art?'view on ':i.hardware?'view at ':'open ')+i.venue;
  return '<article class="ticket">'+
    '<div class="metahead"><span class="index">'+c+'</span><span class="label">'+text(i.chain)+' · '+text(i.kind)+'</span>'+
    '<button class="iconbtn" data-step="-1" aria-label="Previous item">'+icon('prev')+'</button><button class="iconbtn" data-step="1" aria-label="Next item">'+icon('next')+'</button>'+(compact.matches?closeBtn:'')+'</div>'+
    '<div class="showcase"><button class="zoomtarget" data-zoom="'+c+'" aria-label="Enlarge '+text(i.name)+'">'+picture(i,true)+'<span class="expand">'+icon('expand')+'</span></button></div>'+
    '<div class="wording"><h2 id="item-title">'+text(i.name)+'</h2><p class="attribution">'+text(i.by)+(tag!==i.kind?' · <span class="'+(i.candidate||isPast(i)?'warning':'')+'">'+text(tag)+'</span>':'')+'</p></div>'+
    '<div class="buyline"><div class="cost"><strong>'+dollars(i.micros)+(i.cadence?'/'+i.cadence:'')+'</strong><small>'+text(price)+'</small></div>'+
    '<button class="gold detailpick" data-pick="'+c+'"></button></div>'+
    '<p class="why">'+text(i.why)+'</p><p class="catch"><b>worth knowing.</b> '+text(i.catch)+'</p>'+
    '<div class="proofrow">'+link(i.url,venue)+'<button id="proofbutton" aria-expanded="false" aria-controls="proof" data-act="proof">'+icon('info')+'price check</button></div>'+
    '<div id="proof" class="proof" hidden><p><b>Dec 28, 2026 · '+text(native(i))+'</b></p>'+notes.map(n=>'<p>'+text(n)+'</p>').join('')+
    (i.ident?'<p class="id">'+text(i.ident)+'</p>':'')+(i.listing?'<p class="id">Order '+text(i.listing)+'</p>':'')+
    '<div>'+links+'</div></div></article>';
}
function drawPicks(scope=document) {
  scope.querySelectorAll('[data-pick]').forEach(b=>{
    const c=b.dataset.pick,on=inTray(c);
    if(stock.get(c).collected){
      b.disabled=true;
      b.setAttribute('aria-label',c+' '+stock.get(c).short+' · collected');
      if(b.classList.contains('price')){
        b.innerHTML='<b>'+c+'</b><span class="status">collected</span>'+icon('tick');
      }else b.textContent='Collected';
      return;
    }
    b.setAttribute('aria-pressed',String(on));
    if(b.classList.contains('price')){
      b.closest('li').classList.toggle('picked',on);
      b.setAttribute('aria-label',label(stock.get(c),on));
      b.querySelector('.round').innerHTML=icon(on?'tick':'plus');
    }else{
      b.innerHTML=icon(on?'cross':'plus')+(on?'remove':'add to tray');
      b.setAttribute('aria-label',label(stock.get(c),on));
      b.title=on?'Remove from tray':'Add to tray';
    }
  });
}
function updateTicket(step){
  const desktop=$('inspector');
  const panel=compact.matches?detail:desktop;
  if(compact.matches)desktop.replaceChildren();
  else if(!detail.open)detail.replaceChildren();
  document.querySelectorAll('[data-item]').forEach(el=>el.setAttribute('aria-current',String(el.dataset.item===active)));
  if(!active){panel.replaceChildren();return}
  if(compact.matches&&!detail.open&&!step)return;
  panel.innerHTML=ticket(stock.get(active));
  drawPicks(panel);
  if(!compact.matches)panel.querySelector('article').scrollTop=0;
  else panel.scrollTop=0;
  if(step==='open'&&!detail.open&&compact.matches){detail.showModal();detail.querySelector('[data-act=close]').focus({preventScroll:true})}
  if(step===1||step===-1)panel.querySelector('[data-step="'+step+'"]').focus({preventScroll:true});
}
function view(c,modal=true){
  if(!stock.has(c))return;
  active=c;updateTicket(modal?'open':undefined);
  if(!compact.matches) {
    const y=$('inspector').getBoundingClientRect().top;
    if(y<0)window.scrollBy(0,y-16);
  }
  announce(c+' '+stock.get(c).name+', '+dollars(stock.get(c).micros));
}
function step(n){
  if(!visible.length)return;
  const j=visible.findIndex(i=>i.code===active);
  active=visible[(j+n+visible.length)%visible.length].code;
  updateTicket(n);announce(active+' '+stock.get(active).name);
}
function showBig(i,play=false){
  currentZoom=i;playing=!!(play&&i.motion);
  zoom.innerHTML='<div class="zoombar"><p>'+text(i.name)+' · '+text(i.by)+'</p>'+closeBtn+'</div>'+
    picture(i,true,playing)+'<div class="links">'+(i.motion?'<button data-act="motion">'+icon('film')+(playing?'show still':'play preview')+'</button>':'')+link(i.url,'open '+i.venue)+'</div>';
  if(!zoom.open)zoom.showModal();
}
function updateTray(){
  const all=selected();
  $('count').textContent=all.length;
  $('tally').innerHTML='<strong>'+dollars(cost(all))+'</strong><small>'+(all.length?'before fees':'tray is empty')+'</small>';
  const shown=innerWidth<=900?3:innerWidth<=1060?5:7;
  $('mini').innerHTML=all.slice(-shown).map(i=>'<div class="mini-in">'+picture(i)+'</div>').join('')+(all.length>shown?'<span class="more">+'+(all.length-shown)+'</span>':'');
  drawPicks();
}
function toggle(c){
  if(!stock.has(c)||stock.get(c).collected)return;
  const on=inTray(c);
  picked=on?picked.filter(x=>x!==c):[...picked,c];
  saved=null;persist();updateTray();
  announce(c+' '+stock.get(c).short+(on?' removed.':' added.')+' '+dollars(cost(selected()))+' before fees.');
}
function shell(title,content){
  $('paper').innerHTML='<div class="heading"><div class="headerline"><h2 id="panel-title">'+title+'</h2>'+closeBtn+'</div></div><div class="sheet">'+content+'</div>';
  if(!drawer.open)drawer.showModal();
  drawer.scrollTop=0;
  drawer.querySelector('[data-act=close]').focus({preventScroll:true});
}
function openSets(focusSet=-1){
  currentPanel='sets';
  shell('starter sets.', '<p class="lede">Pick a budget to see what fits. A set adds only the missing items and keeps anything you’ve already chosen. Prices exclude fees.</p>'+
    sets.map((s,n)=>{
      const a=s.codes.map(c=>stock.get(c)),add=a.filter(i=>!inTray(i.code));
      return '<article class="set"'+(n===focusSet?' data-current="true"':'')+'><div class="settop"><h3>'+text(s.name)+'</h3><strong>'+dollars(cost(a))+'</strong></div><p>'+text(s.line)+'</p>'+
        '<div class="setfoot"><div class="minirow">'+a.map(i=>'<button data-inspect="'+i.code+'" aria-label="Inspect '+text(i.name)+'">'+picture(i)+i.code+'</button>').join('')+'</div>'+
        (add.length?'<button class="gold" data-set="'+n+'">'+icon('plus')+(add.length===a.length?'add set':'add '+add.length+' more')+'</button>':'<button class="inkbtn" data-act="tray">'+icon('tick')+'in tray</button>')+'</div></article>';
    }).join('')+'<div class="dialogfoot"><button class="inkbtn" data-act="tray">view tray · '+dollars(cost(selected()))+'</button><button class="link" data-act="close">keep browsing</button></div>');
  const target=drawer.querySelector('[data-current]');
  if(target)target.scrollIntoView({block:'start'});
}
function addSet(n){
  saved=picked.slice();picked=valid(picked.concat(sets[n].codes));persist();updateTray();openTray('Set added.');
}

// Keep chain-specific subtotals in integer units. USD display rounds only after summing.
const toUnits=s=>{
  const [whole,f='']=String(s).split('.');
  return BigInt(whole+'')*1000000000n+BigInt((f+'000000000').slice(0,9));
};
function exact(n){
  const f=(n%1000000000n).toString().padStart(9,'0').replace(/0+$/,'');
  return (n/1000000000n).toString()+(f?'.'+f:'');
}
function legs(a){
  const map=new Map();
  for(const i of a){
    const k=i.coin+' · '+i.chain;
    map.set(k,(map.get(k)||0n)+toUnits(i.amount));
  }
  return [...map.entries()];
}
function brief(desk,a){
  const s=[
    'Office Buys 02 / '+deskNames[desk]+' / QUOTE ONLY',
    'Please check the current price and availability of the exact items below. Return a quote for review and stop. This is not spending authorization.',
    'Do not sign, connect a wallet, initiate a swap, transfer, place an order, send mail, upload files, or start a subscription.',
    '', 'Reference prices from '+date+'. Rough subtotal '+dollars(cost(a))+' before fees.'
  ];
  for(const i of a){
    s.push('', i.code+' · '+(i.exact||i.name)+' — '+i.by, '  '+native(i)+' · '+i.chain+' · '+(i.unit||i.kind));
    if(i.ident)s.push('  '+i.ident);
    if(i.askKey)s.push('  Tezos ask '+i.askKey+' · '+i.source);
    if(i.listing)s.push('  Order '+i.listing);
    if(i.expires)s.push('  Original ask '+(isPast(i)?'ended ':'scheduled to end ')+expiryText(i)+'.');
    if(i.candidate)s.push('  Example pricing tier only. Ask for the desired name before checking availability, premiums or renewals.');
    s.push('  '+i.url);
  }
  s.push('','Estimated by network', ...legs(a).map(([k,v])=>'  '+k+'  '+exact(v)), '');
  if(a.some(i=>i.art))s.push('Match creator, asset identifier, market, currency and available quantity. Flag items already collected, expired, sold or repriced. No substitutions. Collecting does not grant broadcast rights.');
  if(desk==='owner')s.push('Check billing terms, delivery, privacy and any required account. Flag recurring charges. Do not enter personal details or create an unpaid draft.');
  if(desk!=='owner')s.push('Price fees and any funding gap separately on each chain. Keep wallet details private.');
  s.push('Report the all-in total, timestamp and source for each item. Wait for separate approval.');
  return s.join('\n');
}
function breakdown(a){
  return '<div class="costs">'+legs(a).map(([k,v])=>'<div><span>'+text(k)+'</span><b>'+exact(v)+'</b></div>').join('')+'</div>';
}
function deskCard(d,a){
  const desc={tezos:'Recheck the artist’s ask and any Tezos storage or network charges.',multi:'Check each chain separately. ETH on Ethereum cannot cover Base gas directly.',owner:'Check the account, renewal terms or delivery details yourself.'};
  const lines=a.map(i=>'<li class="line"><button class="lineimg" data-inspect="'+i.code+'" aria-label="Inspect '+text(i.name)+'">'+picture(i)+'</button>'+
    '<button data-inspect="'+i.code+'"><b>'+i.code+' · '+text(i.short)+'</b><small>'+text(i.chain)+(i.candidate?' · check name':'')+(isPast(i)?' · ASK ENDED':'')+'</small></button>'+
    '<div class="linecost"><b>'+dollars(i.micros)+'</b><small>'+text(i.coin==='USD'?i.kind:native(i))+'</small></div>'+
    '<button class="iconbtn" data-drop="'+i.code+'" aria-label="Remove '+text(i.short)+'">'+icon('cross')+'</button></li>').join('');
  return '<section class="desk"><div class="titleline"><h3>'+deskNames[d]+'</h3><b>'+dollars(cost(a))+'</b></div><ul>'+lines+'</ul>'+breakdown(a)+
    '<p class="aside">'+text(desc[d])+'</p><div class="trayout"><button class="inkbtn" data-copy="'+d+'">'+icon('copy')+'copy quote request</button></div>'+
    '<details class="quote"><summary>read the request</summary><pre tabindex="0" id="quote-'+d+'">'+text(brief(d,a))+'</pre></details></section>';
}
function coverage(a){
  const coins=legs(a).filter(([k])=>!k.startsWith('USD ·'));
  if(!coins.length)return '';
  return '<details class="funds"><summary>check a budget by chain</summary><p class="fundmsg">Enter a spending limit in each coin, after setting aside fees. These optional numbers stay in this tab and disappear on reload. Dollar-only items are outside this check.</p>'+
    coins.map(([k,v],j)=>'<div class="bal"><label for="limit-'+j+'"><b>'+text(k)+'</b><span>'+exact(v)+' needed before fees</span></label><input type="text" inputmode="decimal" autocomplete="off" maxlength="26" placeholder="limit" name="limit-'+j+'" id="limit-'+j+'" data-limit="'+text(k)+'" data-need="'+v+'" value="'+text(funding.get(k)||'')+'"><output for="limit-'+j+'" aria-live="polite"></output></div>').join('')+'</details>';
}
function budget(el){
  const q=el.value.trim().replace(',','.'), out=el.nextElementSibling;
  funding.set(el.dataset.limit,el.value);
  if(!q){out.textContent='';return}
  if(!/^(?:\d{1,14}(?:\.\d{0,9})?|\.\d{1,9})$/.test(q)){
    out.textContent='Enter zero or a positive number with up to 9 decimals.';out.className='warning';return;
  }
  const diff=toUnits(q)-BigInt(el.dataset.need),unit=el.dataset.limit.split(' · ')[0];
  out.className=diff<0n?'warning':'';
  out.textContent=diff<0n?'Short by '+exact(-diff)+' '+unit:diff===0n?'Exactly covered before fees.':exact(diff)+' '+unit+' left before fees.';
}
function openTray(feedback=''){
  currentPanel='tray';
  const a=selected(),count=a.length;
  const undo=saved!==null?'<p class="summary" role="status">'+text(feedback)+' <button class="link" data-act="undo">undo</button></p>':'';
  if(!count){
    shell('your tray.',undo+'<div class="empty"><img class="px" width="116" height="116" alt="" src="./media/box.png"><h3>nothing in here yet.</h3><p>Use the plus below a picture or start with a set. Nothing you pick here spends money.</p><div class="dialogfoot"><button class="gold" data-act="sets">starter sets</button><button class="ghost" data-act="close">browse</button></div></div>');
    return;
  }
  const recurring=['mo','yr'].flatMap((c,j)=>{
    const part=a.filter(i=>i.cadence===c);
    return part.length?[dollars(cost(part))+(j?' in annual names':' in monthly plans')]:[];
  });
  const msg=recurring.length?'<span>Includes '+recurring.join(' and ')+'. Future renewals are extra.</span>':'';
  const heads=Object.keys(deskNames).map(k=>{const part=a.filter(i=>i.desk===k);return part.length?deskCard(k,part):''}).join('');
  shell('your tray.',undo+'<div class="totals"><div class="totalrow"><b>'+count+' '+(count===1?'pick':'picks')+'</b><strong>'+dollars(cost(a))+'</strong></div><p class="summary">Estimated subtotal before fees, taxes and delivery. '+msg+'</p></div>'+
    '<p>Copy a request to get a fresh quote from each desk. Nothing is sent or purchased here.</p>'+
    '<div class="actions"><button class="ghost" data-act="save">'+icon('save')+'save list</button><button class="link" data-act="sets">add a set</button><button class="link" data-act="clear">empty tray</button></div>'+
    (a.some(isPast)?'<p class="catch">An original ask has ended. Treat it as a reference price only.</p>':'')+
    heads+coverage(a)+
    '<p class="aside">'+(storageOK?'This selection is saved in this browser.':'Storage is off. Save your list before closing this tab.')+' Dollar totals use unrounded estimates. USDC amounts are estimated at $1 each.</p>'+
    '<div class="dialogfoot"><button class="gold" data-act="close">keep browsing</button><button class="link" data-act="notes">price notes</button></div>');
  drawer.querySelectorAll('[data-limit]').forEach(budget);
}
function notes(){
  currentPanel='notes';
  const buyRate=link('https://api.coingecko.com/api/v3/simple/price?ids=ethereum,solana,tezos&vs_currencies=usd&include_last_updated_at=true','CoinGecko');
  shell('price notes.', '<div class="notes"><p class="lede">Office Noun research, checked December 28, 2026, Pacific time. Recheck every ask and service quote before paying.</p>'+
    '<section class="group"><h3>one evening’s prices</h3><p>'+buyRate+' at 8:21–8:22 pm PT, cross-checked with Coinbase spot.</p><ul><li>1 tez = $'+rates.tez+'</li><li>1 SOL = $'+rates.SOL+'</li><li>1 ETH = $'+rates.ETH+'</li></ul>'+
    '<p>Dollar estimates use $1 per USDC or USDC.e. Subtotals use six decimal places before display rounding. Gas, premium names, storage rent, taxes, delivery and any checkout adjustments are extra. Monthly plans and annual names count once in the tray.</p></section>'+
    '<section class="group"><h3>how to check a pick</h3><p>Tap an image, then open <b>price check</b> for the seller, identifying details and source. The NFT photos are previews. Check the original for motion, sound and interaction.</p><ul>'+
    '<li>Each Tezos ask matched the listing on objkt and its record on TzKT. If objkt asks for a browser check, the contract, token number and on-chain ask are under <b>price check</b>.</li>'+
    '<li>OpenSea prices refer to a specific token and order. A listing can sell or be cancelled before its scheduled end.</li>'+
    '<li>Solana prices came from Mallow fixed-price listings. '+link('https://docs.mallow.art/fees','Mallow fees')+' depend on the type of work.</li>'+
    '<li>Name prices are estimates for a standard registration. The examples show length tiers. No name has been reserved. The registrar must still confirm the price and availability.</li>'+
    '<li>Service prices come from the provider’s menu or an unpaid quote. A successful quote does not establish delivery.</li></ul></section>'+
    '<section class="group"><h3>what stays here</h3><p>The page has no wallet connection or checkout. It stores only the codes in your tray on this browser. Clear the tray to remove them. The optional budgets stay in tab memory. Seller links open external sites.</p>'+
    '<p>Quote requests contain the item details and links, never a wallet address or budget. Read the text before sharing it. Nobody gets a message from this page.</p></section>'+
    '<section class="group"><h3>artist credits</h3><p>Each item credits its maker. Collecting a token does not automatically grant publication or broadcast rights. Spile’s vending machine is '+link('https://creativecommons.org/licenses/by-nc/4.0/','CC BY-NC 4.0')+'. BasePaint canvases and Nouns are CC0. The Divoom product image is from the manufacturer.</p>'+
    '<p>Set in Jost by the Jost Project Authors. '+link('https://openfontlicense.org/','SIL Open Font License')+'.</p></section></div>'+
    '<div class="dialogfoot"><button class="gold" data-act="close">back to the machine</button><button class="link" data-act="tray">view tray</button></div>');
}
function save(){
  const a=selected();
  if(!a.length)return;
  const sections=Object.keys(deskNames).flatMap(d=>{
    const part=a.filter(i=>i.desk===d);
    return part.length?[brief(d,part)]:[];
  });
  const plain='Office Buys · No. 02\nPrivate shortlist · '+date+'\n'+dollars(cost(a))+' before fees, taxes, delivery and future renewals. Quote only.\n\n'+sections.join('\n\n____________________________\n\n');
  const url=URL.createObjectURL(new Blob([plain],{type:'text/plain;charset=utf-8'}));
  const anchor=document.createElement('a');anchor.href=url;anchor.download='office-buys-02-shortlist.txt';document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
async function copy(b) {
  const pre=$('quote-'+b.dataset.copy);
  try{
    await navigator.clipboard.writeText(pre.textContent);
    b.innerHTML=icon('tick')+'copied quote request';announce('Quote request copied.');
  }catch{
    pre.parentElement.open=true;
    const range=document.createRange();range.selectNodeContents(pre);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
    pre.focus();b.textContent='select and copy below';announce('Clipboard unavailable. Copy the selected request below.');
  }
  setTimeout(()=>{if(b.isConnected)b.innerHTML=icon('copy')+'copy quote request'},3000);
}
function inspectFromList(c,fromLink=false){
  origin=fromLink?'':currentPanel;
  if(drawer.open)drawer.close();
  if(!visible.some(i=>i.code===c)){tab='all';$('max').value=0;showShelves()}
  if(!compact.matches||fromLink){
    const b=document.querySelector('[data-view="'+c+'"]');
    b.scrollIntoView({block:'center'});b.focus({preventScroll:true});
    origin='';
  }
  view(c);
}
document.addEventListener('click',event=>{
  if(event.target instanceof HTMLDialogElement){
    const q=event.target.getBoundingClientRect();
    if(event.clientX<q.left||event.clientX>q.right||event.clientY<q.top||event.clientY>q.bottom)event.target.close();
    return;
  }
  const b=event.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.view){view(d.view);return}
  if(d.pick){toggle(d.pick);return}
  if(d.step){step(Number(d.step));return}
  if(d.zoom){showBig(stock.get(d.zoom));return}
  if(d.filter){tab=d.filter;showShelves(true);return}
  if(d.inspect){inspectFromList(d.inspect);return}
  if(d.copy){copy(b);return}
  if(d.set!==undefined){addSet(Number(d.set));return}
  if(d.drop){
    const old=[...drawer.querySelectorAll('[data-drop]')].indexOf(b),p=drawer.scrollTop;
    toggle(d.drop);openTray();
    const next=drawer.querySelectorAll('[data-drop]');
    if(next.length){next[Math.min(old,next.length-1)].focus({preventScroll:true});drawer.scrollTop=p}
    return;
  }
  switch(d.act){
    case 'close': b.closest('dialog').close();break;
    case 'notes': notes();break;
    case 'tray': openTray();break;
    case 'sets': openSets();break;
    case 'top': window.scrollTo(0,0);document.querySelector('[data-filter=all]').focus({preventScroll:true});break;
    case 'proof': {
      const proof=$('proof');proof.hidden=!proof.hidden;
      b.setAttribute('aria-expanded',String(!proof.hidden));
      if(!proof.hidden)proof.scrollIntoView({block:'nearest'});
      break;
    }
    case 'motion': showBig(currentZoom,!playing);zoom.querySelector('[data-act=motion]').focus();break;
    case 'clear': saved=picked.slice();picked=[];persist();updateTray();openTray('Tray cleared.');break;
    case 'undo': if(saved!==null){picked=saved;saved=null;persist();updateTray();openTray()}break;
    case 'save': save();break;
    case 'reset': tab='all';$('max').value=0;showShelves(true);break;
  }
});
$('max').addEventListener('change',()=>showShelves(true));
drawer.addEventListener('input',e=>{if(e.target.matches('[data-limit]'))budget(e.target)});
detail.addEventListener('close',()=>{
  if(detail.open)return;
  detail.replaceChildren();
  if(origin&&compact.matches&&!drawer.open){const back=origin;origin='';if(back==='tray')openTray();else openSets()}
});
zoom.addEventListener('close',()=>{if(zoom.open)return;zoom.replaceChildren();playing=false;currentZoom=null});
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||zoom.open||drawer.open||!visible.length)return;
  if(!detail.open&&!e.target.closest('.product,.ticket'))return;
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();step(e.key==='ArrowRight'?1:-1);
  }
});
compact.addEventListener('change',()=>{
  if(zoom.open)zoom.close();
  if(detail.open)detail.close();
  origin='';updateTicket();updateTray();
});
window.addEventListener('storage',e=>{
  if(e.key!==key&&e.key!==null)return;
  try{picked=valid(JSON.parse(e.newValue));saved=null;updateTray();if(drawer.open){if(currentPanel==='tray')openTray();if(currentPanel==='sets')openSets()}}catch{}
});
// Bookmarks can open a picture or a set. They never modify the tray.
function followBookmark(){
  const raw=location.hash.slice(1),code=raw.toUpperCase();
  const bundle=sets.findIndex(s=>s.name.replaceAll(' ','-')===raw);
  if(!stock.has(code)&&bundle===-1&&raw!=='sets')return;
  origin='';
  if(zoom.open)zoom.close();
  if(detail.open)detail.close();
  if(stock.has(code))inspectFromList(code,true);
  else openSets(bundle);
}
showShelves();
window.addEventListener('hashchange',followBookmark);
if(location.hash)document.fonts.ready.then(()=>requestAnimationFrame(followBookmark));
})();
