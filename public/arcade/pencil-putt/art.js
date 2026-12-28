import {W, H, R, guide} from './model.js';
import {random} from '../records.js';

function fill(g, color) { g.fillStyle = color; g.fill(); }
function rect(g, x, y, width, height, r, color) {
  g.beginPath(); g.roundRect(x, y, width, height, r); fill(g, color);
}
function dot(g, x, y, radius, color) {
  g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); fill(g, color);
}
function poly(g, color, ...values) {
  g.beginPath();
  for (let i = 0; i < values.length; i += 2) g.lineTo(values[i], values[i+1]);
  g.closePath();
  fill(g, color);
}
function wash(gradient, colors) {
  colors.forEach((color,i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

function pencil(g, width) {
  const left = -width / 2, end = width / 2, wood = left + 22;
  const yellow = wipe(g, -8, 8, ['#ffe27a','#ffc32d','#f4a71a','#db7508']);
  rect(g, left + 4, -8, width - 4, 16, 7, '#9c5a17');
  poly(g, '#eecc8d', left,0,wood,-8,wood,8);
  poly(g, '#ffebb9',left,0,wood,-8,wood,-3);
  poly(g, '#b87738',left,0,wood,3,wood,8);
  poly(g, '#273642',left-1,0,left+7,-2.8,left+7,2.8);
  rect(g, wood-4,-8,width-36,16,2,yellow);
  rect(g, wood-4,-7.6,width-34,4.3,1.6,'#ffdd53');
  rect(g, wood-6,-3.2,width-32,6.2,2,'#ffb41c');
  rect(g, wood-4,3,width-36,4.6,1.5,'#dd8105');
  rect(g, wood-3,-7.5,width-35,.9,.4,'#fff6aa');
  rect(g, end-23,-8,23,16,[0,7,7,0],wipe(g,-8,8,['#ffada0','#ff8174','#eb655f','#a7333d']));
  rect(g, end-27,-8.2,12,16.4,1,wipe(g,-8,8,['#f5f8f0','#9ea9a7','#fff3cc','#8e8f80','#5a6156']));
  for (let i = 0; i < 3; i++) rect(g,end-25+i*4,-7.5,.8,15,.4,'#47545299');
}

function wipe(g, a, b, colors) {
  return wash(g.createLinearGradient(0, a, 0, b), colors);
}

function obstacle(g, item) {
  const {x,y,width:w,height:h,round:r,kind} = item;
  g.save();
  g.translate(x + 3, y + 6);
  g.rotate(item.angle);
  g.shadowBlur = 6;
  g.shadowColor = '#01251fe6';
  rect(g,-w/2,-h/2,w,h,r,'#073e27aa');
  g.restore();
  g.save();
  g.translate(x, y);
  g.rotate(item.angle);
  if (kind === 'pencil') pencil(g, w);
  if (kind === 'eraser') {
    rect(g,-w/2,-h/2+2,w,h,r,'#a53036');
    rect(g,-w/2,-h/2,w,h-2,r,wipe(g,-h/2,h/2,['#ff9980','#fb665d','#da5052']));
    rect(g,-w/2,-h/2,w,h-8,r,'#ff8574');
    rect(g,-w/2+4,-h/2+1,w-8,1,.5,'#ffc1a0');
    rect(g,-12,-h/2,24,h+1,1,wipe(g,-h/2,h/2,['#fff7d1','#f4e5c5','#ead6b3','#b49b83']));
    rect(g,-9,-h/2,2,h-1,0,'#bc4c42');
    rect(g,7,-h/2,2,h-1,0,'#bc4c42');
  }
  if (kind === 'pin') {
    dot(g,0,0,r,'#8b3429');
    dot(g,0,-1,r-1,'#ffe194');
    dot(g,0,-2,r-2,wash(g.createRadialGradient(-6,-9,1,0,0,r),['#ffb543','#ff512b','#ba2d1b']));
    dot(g,-4,-8,4,'#ffdfa0aa');
  }
  g.restore();
}

function felt(g, id) {
  const rng = random(id + 880);
  rect(g,0,0,W,H,0,'#173b33');
  rect(g,2,2,W-4,H-4,18,'#447761');
  rect(g,4,4,W-8,H-8,16,'#285743');
  rect(g,9,9,W-18,H-18,12,'#143b2e');
  const colors = [
    ['#95ce58','#36ac65','#13835b','#0e5846'],
    ['#bbda58','#54ae5d','#31885a','#096547'],
    ['#79ce80','#37b584','#088764','#075448']
  ][id % 3];
  g.save();
  rect(g,11,11,W-22,H-22,10,wash(g.createLinearGradient(5,0,320,H),colors));
  g.clip();
  for (let y=-300; y<H; y+=100) poly(g, '#ffffff12',0,y,W,y+218,W,y+268,0,y+50);
  const sunlight = g.createLinearGradient(0,0,136,184);
  sunlight.addColorStop(0,'#fff28657');
  sunlight.addColorStop(.5,'#faff990d');
  sunlight.addColorStop(1,'#ffffff00');
  rect(g,0,0,W,H,0,sunlight);
  for (let i=0;i<53500;i++) {
    g.fillStyle = rng() < .6 ? '#f9ffd227' : '#092e292c';
    g.fillRect(rng()*W,rng()*H,.3+rng()*.85,.3+rng());
  }
  g.strokeStyle = '#f5ffdb70';
  g.setLineDash([3,5]);
  g.lineWidth = .85;
  g.beginPath();
  g.roundRect(19,19,W-38,H-38,9);
  g.stroke();
  g.restore();
  for (const x of [7,W-7]) for (const y of [7,H-7]) {
    dot(g,x,y,3,'#072e24');
    dot(g,x,y-.5,2.4,'#d8b76a');
    rect(g,x-1.5,y-.9,3,.8,.3,'#795628');
  }
}

function cup(g, [x, y], number) {
  g.save();
  g.translate(x,y);
  dot(g,0,0,15.4,'#c0df98');
  dot(g,0,0,14.1,'#18332a');
  dot(g,0,1.6,12.4,wipe(g,-12,14,['#041512','#0b241f','#295041']));
  poly(g,'#08271f5c',-1,-5,41,18,70,17,56,11,39,15,1,-5);
  rect(g,-1.9,-62,3.8,55,1.8,'#795634');
  rect(g,-1.9,-64,2.6,56,1.3,'#fff4c6');
  dot(g,-.3,-64,3,'#ffce55');
  poly(g,'#c9341c',1,-61,35,-50,1,-39);
  poly(g,'#ff542a',1,-61,35,-50,1,-44);
  g.fillStyle = '#fffbe9';
  g.font = 'bold 11px Arial,sans-serif';
  g.textAlign = 'center';
  g.fillText(String(number),11,-47);
  g.restore();
}

export function background(canvas, hole, id, number) {
  const layer = document.createElement('canvas');
  layer.width = canvas.width;
  layer.height = canvas.height;
  const g = layer.getContext('2d');
  g.scale(layer.width / W, layer.height / H);
  felt(g, id);
  for (const [x,y] of hole.ports) {
    dot(g,x,y,19,'#204a46');
    dot(g,x,y,17,'#8cf6ff');
    dot(g,x,y,14,'#176b94');
    dot(g,x,y,10,'#102f59');
    g.strokeStyle = '#70e3ff'; g.lineWidth = 1.7;
    g.beginPath();
    g.arc(x,y,7,-2.5,2.55);
    g.arc(x,y,3.5,2.6,7.4);
    g.stroke();
  }
  cup(g,hole.cup,number);
  for (const item of hole.items) obstacle(g,item);
  return layer;
}

function drawBall(g, ball, scale) {
  g.save();
  g.translate(ball.x,ball.y);
  g.scale(scale,scale);
  dot(g,3,4,R+.3,'#0b302b70');
  dot(g,0,0,R,wash(g.createRadialGradient(-3,-4,1,0,0,R),['#fff','#fffcee','#ede8ce','#b2b6a9']));
  for (const [x,y] of [[0,0],[-4,-2],[3,-2],[0,-5],[4,2],[-4,2],[0,4]]) {
    dot(g,x,y,.86,'#6b7a7c44');
    dot(g,x,y+.48,.69,'#ffffff9c');
  }
  g.restore();
}

export function draw(canvas, layer, hole, ball, aim, trail, finish, calm) {
  const g = canvas.getContext('2d');
  g.drawImage(layer,0,0);
  g.save();
  g.scale(canvas.width/W,canvas.height/H);
  if (!ball.sunk && !(ball.vx || ball.vy)) {
    const points = guide(ball,hole,aim.angle,aim.power);
    for (const {x,y,stop,warp} of points) {
      if (stop || warp) {
        g.strokeStyle = '#fffbe3'; g.lineWidth = 1.9;
        g.beginPath(); g.arc(x,y,R,0,Math.PI*2); g.stroke();
      } else {
        dot(g,x+.5,y+1,2.8,'#0052448c');
        dot(g,x,y,2.5,'#fffce8');
      }
    }
    g.save();
    g.translate(ball.x,ball.y);
    g.rotate(aim.angle);
    poly(g, '#fff9da', 10,-5,19,0,10,5);
    if (aim.pulling) {
      rect(g,-13-aim.power*.55,-3,aim.power*.55,6,3,'#142b28aa');
      rect(g,-13-aim.power*.55,-2,aim.power*.55,4,2,'#ffdf65');
    }
    g.restore();
  }
  if (!calm) {
    trail.forEach(({x,y}, index) => {
      dot(g,x,y,1+index*.42,'#fffffc44');
    });
    if (ball.sunk) {
      for (let i=0;i<14;i++) {
        const angle = i*Math.PI/7, d = 14+Math.sin(finish*Math.PI/2)*(25+(i%4)*9);
        dot(g,ball.x+Math.cos(angle)*d,ball.y+Math.sin(angle)*d+finish*10,3*(1-finish),i%2?'#fff4bc':'#ffcc39');
      }
    }
  }
  if (!ball.sunk || finish < .38) drawBall(g,ball,Math.max(.01,1-finish/.38));
  g.restore();
}
