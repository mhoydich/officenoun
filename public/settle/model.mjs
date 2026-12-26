export function middle(a, b) {
  if (![a,b].every(x=>Number.isInteger(x)&&x>=60&&x<=80)) throw new RangeError('choose whole degrees from 60 to 80');
  return { value:(a+b)/2, sum:`(${a} + ${b}) ÷ 2 = ${(a+b)/2}°f. one equal say each.` };
}
export function clean(text, limit=240) {
  if(typeof text!=='string')throw new TypeError('text required');
  return text.trim().slice(0,limit);
}
export function divide(a,b,choice) {
  a=clean(a);b=clean(b);
  if(!a||!b||a===b||![0,1].includes(choice))throw new RangeError('two different bundles and a choice required');
  return {first:choice===0?b:a,second:choice===0?a:b,sum:'2 bundles − 1 chosen = 1 left. person one splits; person two chooses.'};
}
