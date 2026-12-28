import {height, circle, gradient, poly, coast} from './coast.js';
import {duration, LOOK_AHEAD, HZ} from './model.js';

const tau = 2 * Math.PI;
const size = 12;

function trail(g, x, state, last, speed) {
  const n = last.length;
  if (n < 2) return;
  g.save();
  g.lineCap = 'round';
  g.setLineDash([8,9]);
  g.lineDashOffset = state.frame / HZ * 40;
  const wash = g.createLinearGradient(0,0,x,0);
  wash.addColorStop(0,'#fffde540');
  wash.addColorStop(1,'#fffde5');
  g.lineWidth = 3.4;
  g.strokeStyle = wash;
  g.beginPath();
  for (let i=0;i<n;i++) g.lineTo(x-(n-1-i)*speed/HZ, last[i]*height);
  g.stroke();
  g.restore();
}

function plane(g, x, y, pitch, width, ghost = false) {
  g.save();
  g.translate(x,y);
  g.rotate(pitch);
  g.scale(width / 68, width / 68);
  if (ghost) {
    g.globalAlpha = .58;
    poly(g,'#082f5b',-29,-15,39,0,-25,21,-19,8,-25,13,-20,0);
    poly(g,'#fff',-27,-13,35,0,-23,18,-17,5,-23,10,-18,0);
    poly(g,'#75ddea',-18,0,35,0,-13,4,-23,10);
  } else {
    poly(g,'#69152f99',-24,-10,37,2,-18,20,-16,10,-22,13,-18,2);
    poly(g,gradient(g,-15,1,['#ff7840','#f13a19','#cf2414']),-31,-16,39,0,-18,1);
    poly(g,'#8e1e13',-18,1,39,0,-12,5,-23,14);
    poly(g,'#af2415',-23,14,-12,5,39,0);
    poly(g,gradient(g,1,19,['#fd3b17','#e9250d','#af2019']),-12,4,39,0,-18,19);
    poly(g,'#ffa745',-31,-16,39,0,-30,-14);
    poly(g,'#ff7741',-12,4,39,0,-12,5);
  }
  g.restore();
}

function letter(g, x, y, scale) {
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  g.lineJoin='round';
  g.fillStyle='#fff9d7';
  g.strokeStyle='#723a21';
  g.lineWidth=1.8;
  g.beginPath();
  g.roundRect(-13,-9,26,18,3);
  g.fill();g.stroke();
  poly(g,'#f1ca89',-12,8,0,-1,12,8);
  poly(g,'#fef8dd',-11,-8,0,2,11,-8);
  g.beginPath();g.moveTo(-12,-7);g.lineTo(0,2);g.lineTo(12,-7);
  g.strokeStyle='#bd471e';g.stroke();
  circle(g,0,2,2.5,'#da3115');
  g.restore();
}

function rim(g,x,y,r,front) {
  const rx = r * .37;
  const start = front ? Math.PI * .5 : -Math.PI * .5;
  const shine = gradient(g,y-r,y+r,['#fff8b3','#ffc12e','#f78a18','#ffe975','#ff9f10']);
  g.save();
  g.beginPath();
  g.ellipse(x,y,rx,r,0,start,start+Math.PI);
  g.strokeStyle = front?'#824515':'#a0632c';
  g.lineWidth = 10;
  g.stroke();
  g.lineWidth = 7.6;
  g.strokeStyle = shine;
  g.stroke();
  g.setLineDash([6,17]);
  g.lineWidth = 5;
  g.strokeStyle = '#fff6c2';
  g.stroke();
  g.restore();
}

function flash(g, event, state, x) {
  const p = (state.frame - event.frame) / 89;
  if (p >= 1) return;
  const y = event.y * height;
  g.save();
  g.globalAlpha = Math.min(1,2-2*p);
  if (event.hit) {
    for (let i = 0; i < size; i++) {
      const angle = i / size * tau;
      const radius = 10 + Math.sqrt(p) * (38 + i%3 * 9);
      const px = x+Math.cos(angle)*radius, py = y+Math.sin(angle)*radius;
      const arm = Math.max(.1,(1-p)*6);
      poly(g,i%2?'#fff9be':'#ffa900',px-arm,py,px-1,py-1,px,py-arm*1.3,px+1,py-1,
        px+arm,py,px+1,py+1,px,py+arm*1.3,px-1,py+1);
    }
  }
  const label = event.hit ? '+' + event.points : 'Miss';
  const cx = x+24, cy = y-35-p*27;
  g.fillStyle = event.letter ? '#8c3718' : '#113957';
  g.beginPath(); g.roundRect(cx-33,cy-14,66,28,14); g.fill();
  g.fillStyle='#fffbe0'; g.textAlign='center'; g.font='bold 17px Arial, sans-serif';
  g.fillText(label,cx,cy+6);
  g.restore();
}

export function painter(canvas) {
  const g = canvas.getContext('2d');
  const scale = canvas.height / height;
  const w = canvas.width / scale;
  const horizon = coast(w, Math.min(2,Math.max(1,scale)));
  const x = Math.max(58, w*.205);
  const speed = (w - x) / LOOK_AHEAD;
  const width = Math.min(73,Math.max(49,w*.143));
  return (state, course, last, event, ghost, calm) => {
    g.setTransform(scale,0,0,scale,0,0);
    horizon(g,state.frame / duration(course),calm);
    if (!calm) trail(g,x,state,last,speed);
    const visible = [];
    for (let i = state.passed; i < course.length; i++) {
      const gate = course[i];
      const gx = x + speed * (gate.at-state.frame) / HZ;
      if (gx > w + 45) break;
      const gy = gate.y * height, r = gate.radius * height;
      rim(g,gx,gy,r,false);
      letter(g,gx,gy,Math.min(1.13,r/56));
      visible.push([gx,gy,r]);
    }
    if (ghost && state.frame > 8) {
      const y = ghost[state.frame];
      if (Math.abs(y-state.y) > .038) plane(g,x-2,y*height,(y-ghost[state.frame-6])*17,width*.9,true);
    }
    plane(g,x,state.y*height,Math.atan(state.vy*1.4),width);
    for (const [gx,gy,r] of visible) rim(g,gx,gy,r,true);
    if (event && !calm) flash(g,event,state,x);
  };
}
