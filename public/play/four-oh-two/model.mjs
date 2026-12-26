// CC0. Deliberately non-spendable teaching fixtures, not a payment verifier.
export const NOW = 1800000000;
export const TERMS = Object.freeze({scheme:'exact', network:'eip155:84532', amount:'10000', asset:'[fake-token-contract]', payTo:'[fake-counter-address]', maxTimeoutSeconds:60, extra:Object.freeze({name:'practice token',version:'1',assetTransferMethod:'eip3009'})});
export const RULES = [
  ['network','check the network','eip155:84532 means Base Sepolia. the chain must match the terms.'],
  ['amount','check the amount','exact means exactly 10000 atomic token units. compare authorization.value, too.'],
  ['recipient','check the recipient','authorization.to must match payTo. a familiar amount is not enough.'],
  ['expired','check the time','validAfter < now < validBefore. these are unix seconds. the practice clock stays still.'],
  ['replay','check the used list','an authorization is for one use. match network, asset, sender and nonce against the used list.'],
  ['signature','check the signature','a missing signature cannot authorize payment. a real verifier must also validate it.']
];
export const VISITS = [
  {day:21,item:'a room map',rule:0,fault:null},
  {day:22,item:'the printer guide',rule:0,fault:'network'},
  {day:23,item:'a weather report',rule:1,fault:'amount'},
  {day:24,item:'the tea list',rule:2,fault:'recipient'},
  {day:25,item:'a meeting transcript',rule:3,fault:'expired'},
  {day:26,item:'a room map',rule:4,fault:'replay'},
  {day:27,item:'the plant notes',rule:5,fault:'signature'},
  {day:28,item:'a desk directory',rule:5,fault:null},
  {day:29,item:'the supply list',rule:5,fault:'amount'},
  {day:30,item:'the closing notes',rule:5,fault:null}
];
export function required(index, error) {
  const message = {x402Version:2,resource:{url:`https://counter.invalid/resource/${index === 5 ? 0 : index}`,description:VISITS[index].item,mimeType:'application/json'},accepts:[structuredClone(TERMS)]};
  if(error) message.error = error;
  return message;
}
export function payment(index, corrected=false) {
  const quote = required(index);
  const p = {x402Version:2,resource:quote.resource,accepted:structuredClone(TERMS),payload:{signature:'[fake-signature-not-valid]',authorization:{from:'[fake-agent-address]',to:TERMS.payTo,value:TERMS.amount,validAfter:String(NOW-30),validBefore:String(NOW+60),nonce:`[fake-nonce-${index}]`}}};
  if(corrected) return p;
  const a = p.payload.authorization;
  switch(VISITS[index].fault) {
    case 'network': p.accepted.network='eip155:8453'; break;
    case 'amount': a.value='1000'; break;
    case 'recipient': a.to='[fake-other-counter]'; break;
    case 'expired': a.validBefore=String(NOW-1); break;
    case 'replay': return payment(0);
    case 'signature': delete p.payload.signature; break;
  }
  return p;
}
export function paymentKey(p) {
  return JSON.stringify([p.accepted.network,p.accepted.asset,p.payload.authorization.from,p.payload.authorization.nonce]);
}
export function inspect(p, used=[], now=NOW) {
  const t = p?.accepted, a=p?.payload?.authorization;
  if(p?.x402Version!==2 || !t || !a || t.scheme!=='exact' || t.asset!==TERMS.asset || !a.from || !a.nonce) return 'shape';
  if(t.network!==TERMS.network) return 'network';
  if(t.amount!==TERMS.amount || a.value!==TERMS.amount) return 'amount';
  if(t.payTo!==TERMS.payTo || a.to!==TERMS.payTo) return 'recipient';
  if(!/^\d+$/.test(a.validAfter) || !/^\d+$/.test(a.validBefore) || !(Number(a.validAfter)<now && now<Number(a.validBefore))) return 'expired';
  if(used.includes(paymentKey(p))) return 'replay';
  if(!p.payload.signature) return 'signature';
  return null;
}
export function settlement(p) {
  return {success:true,payer:p.payload.authorization.from,transaction:'[fake-transaction-not-on-chain]',network:p.accepted.network};
}
export function encodeHeader(value) {
  return btoa(Array.from(new TextEncoder().encode(JSON.stringify(value)), b=>String.fromCharCode(b)).join(''));
}
export function decodeHeader(value) {
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(value), c=>c.charCodeAt(0))));
}
