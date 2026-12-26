// Metres. Six works per room; append-only input leaves existing hangings in place.
export function fit(w, h, limit = 2.5) {
  if (!(w > 0 && h > 0 && Number.isFinite(w) && Number.isFinite(h))) w = h = 1;
  const scale = limit / Math.max(w, h);
  return { width: w * scale, height: h * scale };
}
export function layout(pieces) {
  const rooms = Array.from({length: Math.max(1, Math.ceil(pieces.length / 6))}, (_, i) => ({i, x:0, z:-i*18, width:12, depth:14}));
  const corridors = rooms.slice(1).map(r => ({x:0,z:r.z+9,width:4,depth:4}));
  const works = pieces.map((piece, i) => {
    const room = Math.floor(i/6), side = i%6 < 3 ? -1 : 1;
    return {piece, i, room, x:side*5.8, z:-room*18+4-(i%3)*4, side, ...fit(piece.w,piece.h)};
  });
  const obstacles = rooms.map(r=>({x:3,z:r.z,width:2.2,depth:1.1}));
  obstacles.push({x:-3,z:2,width:1,depth:1});
  return {rooms,corridors,works,obstacles};
}
export function walkable(plan, x, z) {
  // Corridor openings overlap room bounds; a body has a .3m wall clearance.
  return !plan.obstacles.some(r=>Math.abs(x-r.x)<r.width/2+.3 && Math.abs(z-r.z)<r.depth/2+.3) && [...plan.rooms, ...plan.corridors.map(c=>({...c,depth:c.depth+1.4}))].some(r => Math.abs(x-r.x)<=r.width/2-.3 && Math.abs(z-r.z)<=r.depth/2-.3);
}
export function move(plan, from, to) {
  const distance = Math.hypot(to.x-from.x,to.z-from.z), steps = Math.max(1,Math.ceil(distance/.15));
  let {x,z}=from;
  for(let i=0;i<steps;i++) {
    const dx=(to.x-from.x)/steps,dz=(to.z-from.z)/steps;
    if(walkable(plan,x+dx,z)) x+=dx;
    if(walkable(plan,x,z+dz)) z+=dz;
  }
  return {x,z};
}
export function tourAt(plan, seconds) {
  if(!plan.works.length) return {x:0,z:5,yaw:0};
  // Stop at each work, then travel down the central, unobstructed aisle.
  const count=plan.works.length, phase=Math.max(0,seconds)/9;
  const index=Math.min(count-1,Math.floor(phase)), a=plan.works[index];
  const b=plan.works[Math.min(count-1,index+1)];
  const mix=Math.min(1,Math.max(0,(phase-index-.55)/.45));
  const yawA=-a.side*Math.PI/2, yawB=-b.side*Math.PI/2;
  return {x:0,z:a.z+(b.z-a.z)*mix,yaw:yawA+(yawB-yawA)*mix};
}
