// CC0. A single closed corridor: seven courier circuits, one snail circuit.
export const seconds=18;
export const wrap=t=>((t%seconds)+seconds)%seconds;
export function state(t){
  const phase=wrap(t)/seconds;
  // Zero velocity at the joint makes arrival a shared, gentle pause.
  const progress=phase-Math.sin(phase*2*Math.PI)/(2*Math.PI);
  return {phase,progress,courier:7*progress,snail:progress,fold:Math.sin(Math.PI*phase)**4};
}
export function route(laps, offset=0){
  const a=2*Math.PI*(laps-Math.floor(laps)) + Math.PI;
  return {x:540+(360+offset)*Math.cos(a),y:550+(230+offset)*Math.sin(a),angle:a};
}
