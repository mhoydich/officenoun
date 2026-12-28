import {random} from '../records.js';

// The shore scrolls at three different depths. Only the sky, sea glints and birds change
// every frame. The clouds, palms and lighthouse are painted once at display resolution.
export const height = 500;
const sea = 418;
const tau = Math.PI * 2;

export function gradient(g, top, bottom, colors) {
  const color = g.createLinearGradient(0, top, 0, bottom);
  colors.forEach((value, index) => color.addColorStop(index / (colors.length - 1), value));
  return color;
}
export function circle(g, x, y, r, color) {
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fillStyle = color;
  g.fill();
}
export function poly(g, color, ...points) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.closePath();
  g.fill();
}
function box(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function layer(w, h, dpr, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * dpr);
  canvas.height = Math.ceil(h * dpr);
  const g = canvas.getContext('2d');
  g.scale(dpr,dpr);
  paint(g);
  return (g, x, y, scale = 1) => g.drawImage(canvas,x,y,w * scale,h * scale);
}
const blend = (a, b, t) => {
  const channel = shift => Math.round(((a >> shift) & 255) * (1-t) + ((b >> shift) & 255) * t);
  return 'rgb(' + channel(16) + ',' + channel(8) + ',' + channel(0) + ')';
};
const cycle = (n, size) => (n % size + size) % size;

function cloud(g, rng) {
  const lobes = [[50,146,25],[89,140,35],[118,114,47],[174,98,68],[232,126,45],
    [265,148,28],[303,148,22],[326,160,13],[343,163,8]];
  const shading = gradient(g,32,172,['#fffce6','#fff8df','#ffebc2','#f6c297']);
  for (const [x,y,r] of lobes) {
    for (let j=0;j<32;j++) {
      const a = Math.PI + j / 32 * Math.PI;
      const rad = r * (.06 + rng() * .12);
      circle(g,x+Math.cos(a)*r,y+Math.sin(a)*r,rad,'#fff9df');
    }
    circle(g,x,y,r+1,shading);
  }
  const lower = gradient(g,85,179,['#fff3d6','#ffdfb2','#f4b192']);
  for (const [x,y,r] of [[53,165,20],[121,154,37],[158,138,52],[198,154,40],[264,170,31],[305,170,22]]) circle(g,x,y,r,lower);
  for (let i=0; i<360; i++) {
    const x=180 + (rng()-.5)*268;
    const y=73+Math.abs(173-x)*.56+rng()*48;
    circle(g,x,y,.15+rng()*1.5,'#fffce34a');
  }
  g.globalCompositeOperation = 'destination-in';
  box(g,0,0,385,187,gradient(g,158,183,['#fff','#ffffffb0','#ffffff00']));
}

function palm(g, x, y, h, curl) {
  g.save();
  g.translate(x,y);
  g.scale(h/80,h/80);
  g.fillStyle = '#294142';
  g.beginPath();
  g.moveTo(-2.5,0);
  g.quadraticCurveTo(1,-50,curl,-80);
  g.quadraticCurveTo(curl+4,-54,2.5,0);
  g.fill();
  g.translate(curl,-78);
  for (let i = 0; i < 9; i++) {
    const angle = (i/9) * tau + .18;
    const dx = 28*Math.cos(angle), dy = 18*Math.sin(angle) + 6;
    g.beginPath();
    g.moveTo(0,0);
    g.quadraticCurveTo(dx*.54, dy*.43-17, dx, dy);
    g.quadraticCurveTo(dx*.56, dy*.37-5, 0, 0);
    g.fillStyle = ['#225249','#305a3e','#143e40'][i%3];
    g.fill();
  }
  g.restore();
}

function cliff(g) {
  g.translate(175,0);
  // Both coasts taper to the water, including while the island enters from the right.
  poly(g,'#9a6546',-171,232,-131,217,-99,182,-74,175,-52,132,-30,127,1,92,2,234);
  poly(g,'#efb66f',-100,193,-59,177,-34,131,-6,111,2,107,2,163,-73,216);
  poly(g,'#654f3e',-139,221,-81,185,-56,154,-68,188,-92,207,-106,230);
  poly(g,'#355648',-127,206,-90,168,-72,160,-54,122,-30,117,-12,95,1,91,2,136,-23,139,-50,156,-62,183);
  poly(g,'#78904d',-72,160,-48,125,-19,118,-7,104,1,104,1,126,-50,138);
  poly(g,'#fff4d6',-175,232,2,229,6,234,-79,233,-117,236,-168,235);
  poly(g,'#cc8956',0,92,71,126,118,143,144,180,197,198,212,220,257,234,0,234);
  poly(g,'#edb571',0,105,88,137,96,169,134,187,108,188,168,227,21,224);
  poly(g,'#ffe0a0',105,148,136,174,158,214,198,231,122,194,135,194);
  poly(g,'#8a543d',0,142,47,163,87,214,130,231,0,231);
  poly(g,'#355648',0,94,54,107,95,134,130,150,144,179,181,190,190,201,156,196,120,169,62,160,51,131,0,136);
  poly(g,'#919040',0,105,58,121,114,144,117,150,46,128,21,138,0,125);
  palm(g,62,128,85,9);
  palm(g,102,151,66,-4);
  palm(g,126,161,38,3);
  poly(g,'#fff4d6',0,229,258,232,287,235,203,235,217,238,121,234,53,238);
}

function lighthouse(g) {
  poly(g,'#1d5360',7,148,51,129,83,120,146,125,189,139,220,149);
  poly(g,'#70844e',33,139,83,117,147,124,179,137,110,131);
  poly(g,'#eba665',48,146,67,138,84,136,109,141,155,143,176,138,195,147);
  poly(g,'#fcf0c9',85,121,90,52,108,52,115,123);
  poly(g,'#c1a486',103,52,108,52,115,123,102,122);
  poly(g,'#df4430',88,76,109,76,111,86,88,86);
  box(g,84,50,29,5,'#274051');
  box(g,89,33,20,17,'#ad412d');
  box(g,92,35,14,12,'#fff19d');
  box(g,98,32,1,19,'#364b5a');
  poly(g,'#eb4630',84,33,99,20,114,33);
  box(g,98,16,2,8,'#403e47');
  box(g,94,102,7,19,'#284758');
  box(g,94,61,5,8,'#323e49');
  box(g,117,106,38,20,'#ffeabf');
  poly(g,'#de4b2b',111,107,124,95,149,95,161,107);
  for (let i=0; i<3; i++) box(g,122+i*11,111,5,8,'#274a56');
  poly(g,'#fff6cf',0,149,203,147,239,151,184,151,194,154,87,152,18,155);
}

function town(g, rng) {
  for (let i=0; i<3; i++) {
    const color = ['#80a4ad','#488798','#326e82'][i];
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0,110);
    for (let x=0; x<=960; x+=5) {
      const wave = Math.sin(x*Math.PI/240+i*2.31)*17+Math.cos(x*Math.PI/80+i)*6;
      g.lineTo(x,40+i*24+wave*(1-i*.23)+rng()*3);
    }
    g.lineTo(960,110);
    g.fill();
  }
  for (let j=0; j<170; j++) {
    const x=rng()*960, h=4+rng()*12;
    box(g,x,110-h,3+rng()*7,h,rng()<.4?'#a4bdb7':'#b2c2b4');
    box(g,x+1,112-h,1.5,1.5,'#ffdf92');
  }
}

function gull(g, x, y, size, phase) {
  g.save();
  g.translate(x,y);
  g.scale(size,size);
  g.fillStyle='#fff8dd';
  const rise = Math.sin(phase)*6;
  g.beginPath();
  g.moveTo(-16,rise-6);
  g.quadraticCurveTo(-6,-7,0,0);
  g.quadraticCurveTo(6,-6,16,rise-5);
  g.quadraticCurveTo(6,-3,0,4);
  g.quadraticCurveTo(-5,-2,-16,rise-6);
  g.fill();
  g.restore();
}

export function coast(w, dpr) {
  const rng = random(8422);
  const cloudbank = layer(385,187,dpr,g=>cloud(g,rng));
  const ridge = layer(960,110,dpr,g=>town(g,rng));
  const palms = layer(465,240,dpr,cliff);
  const light = layer(241,160,dpr,lighthouse);
  const ripples = Array.from({length:150},()=>[rng(),rng(),rng()]);
  const grain = layer(w,height,1,g=>{
    for (let i=0; i<w*height*.17; i++) {
      box(g,rng()*w,rng()*height,.5+rng(),.5+rng(),rng()<.55?'#fffae51f':'#25244910');
    }
  });
  return (g, progress, calm) => {
    const t = calm ? 0 : progress;
    const sun = .73*w - w*.16*t;
    const y = 95+t*294;
    const dusk = Math.max(0,Math.min(1,(progress-.36)*1.68));
    box(g,0,0,w,sea+1,gradient(g,0,sea,[
      blend(0x117ac0,0x433974,dusk),blend(0x62b8df,0xd86b79,dusk),
      blend(0xffe3ae,0xffb050,dusk)]));
    const halo = g.createRadialGradient(sun,y,29,sun,y,157);
    halo.addColorStop(0,'#ffeebe9d');halo.addColorStop(1,'#ffe28d00');
    circle(g,sun,y,157,halo);
    circle(g,sun,y,55,gradient(g,y-55,y+55,['#fff9ba','#ffd353']));
    g.globalAlpha = .83 - dusk * .36;
    for (let i=0;i<6;i++) {
      const spacing = Math.max(w*.56,(w+400)/6);
      const x = cycle(w*1.12+110+i*spacing-t*780,6*spacing)-400;
      cloudbank(g,x,32+((i*131)%206),.5+i%3*.26);
    }
    g.globalAlpha = 1;
    for (let i=0;i<4;i++) {
      const x = cycle(w*.96+92*i-t*(w*2+150),w+300)-80;
      gull(g,x,57+i*12+Math.sin(i+t*27)*10,.45+i%2*.19,i+t*120);
    }
    const offset = -t*520;
    g.globalAlpha = .72;
    for (let x=offset; x<w; x+=960) ridge(g,x,sea-110);
    g.globalAlpha = 1;
    box(g,0,sea,w,height-sea,gradient(g,sea,height,[blend(0x31859a,0x855373,dusk),blend(0x065280,0x362f61,dusk)]));
    box(g,0,sea,w,1.7,'#ffe2a6');
    for (const [a,b,c] of ripples) {
      const x = cycle(a*w-t*(280+b*770),w+24)-20, yy = sea+2+b*b*80;
      const lit = Math.abs(x-sun)<45+b*34;
      box(g,x,yy,3+c*16,.5+b*.9,lit?'#ffdc91a6':'#ccf9ff55');
    }
    const dx = cycle(250-t*2550,w+680)-465;
    if (dx < w) palms(g,dx,sea-194,.975);
    const sx = cycle(w*.8+90-t*1750,w+320)-180;
    light(g,sx,sea-95,.72);
    const bx = cycle(t*1250+w*.42,w+110)-39;
    poly(g,'#fff4d5',bx,sea+34,bx+13,sea+7,bx+13,sea+34);
    poly(g,'#fde6a2',bx+16,sea+34,bx+16,sea+13,bx+27,sea+34);
    poly(g,'#113850',bx-4,sea+36,bx+32,sea+36,bx+27,sea+41,bx+2,sea+41);
    if (dusk > 0) box(g,0,sea-126,w,209,gradient(g,sea-126,height,['#6a275400','rgba(87,30,65,' + dusk*.32 + ')']));
    grain(g,0,0);
  };
}
