// CC0. Exact zero-order-hold integration of dT/dt=(u(t−delay)−T)/tau.
// Solve the periodic boundary analytically, rather than resetting a simulation.
import {wrap,bump} from '../17/studio.js';
export const seconds=18,dt=1/60,delay=2.5,tau=.85;
export function hands(t){t=wrap(t,seconds);return [bump(t,.5,2,3,5)*1.1-bump(t,8,9.5,10,12)*.4,-bump(t,3,4.5,6,8)*1.3+bump(t,9.5,11,11.5,13)*.8];}
export function command(t){return hands(t).reduce((a,b)=>a+b,0);}
const n=seconds/dt,a=Math.exp(-dt/tau);
export const targets=Object.freeze(Array.from({length:n},(_,i)=>command(i*dt-delay)));
let end=0;for(const target of targets)end=a*end+(1-a)*target;
const initial=end/(1-a**n),values=[initial];
for(const target of targets)values.push(a*values.at(-1)+(1-a)*target);
export const temperatures=Object.freeze(values);
export function temperature(t){const phase=wrap(t,seconds)/dt,i=Math.floor(phase),fraction=phase-i;return targets[i]+(values[i]-targets[i])*Math.exp(-fraction*dt/tau);}
export function state(t){t=wrap(t,seconds);return {t,hands:hands(t),command:command(t),room:temperature(t),echo:command(t-delay)};}
