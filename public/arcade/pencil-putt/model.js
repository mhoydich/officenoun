export const W = 360, H = 432, EDGE = 11, R = 8.5;
export const STEP = 1 / 120;
const DRAG = 348;
const clip = (v, limit) => Math.max(-limit, Math.min(limit, v));
const distance = (p, xy) => Math.hypot(p.x - xy[0], p.y - xy[1]);

export function rest([x, y]) {
  return {x, y, vx:0, vy:0, sunk:false, portal:-1};
}

export function shoot(ball, angle, power) {
  if (ball.sunk || ball.vx || ball.vy || !Number.isFinite(angle) || !Number.isFinite(power) || power <= 0) return false;
  const length = 760 * Math.pow(Math.min(100, power) / 100, 1.42);
  const speed = Math.sqrt(2 * DRAG * length);
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  return true;
}

// Signed distance to a rounded rectangle, in its local frame.
// This also covers the circular pins, whose inner rectangle has zero size.
export function contact(ball, item) {
  const c = Math.cos(item.angle), s = Math.sin(item.angle);
  const dx = ball.x - item.x, dy = ball.y - item.y;
  const x = dx * c + dy * s, y = -dx * s + dy * c;
  const u = item.width / 2 - item.round, v = item.height / 2 - item.round;
  let nx = x - clip(x, u), ny = y - clip(y, v);
  const d = Math.hypot(nx, ny);
  let push = R + item.round - d;
  if (push <= 0) return null;
  if (d > 1e-8) {
    nx /= d; ny /= d;
  } else if (u - Math.abs(x) < v - Math.abs(y)) {
    nx = Math.sign(x) || 1; ny = 0; push += u - Math.abs(x);
  } else {
    nx = 0; ny = Math.sign(y) || 1; push += v - Math.abs(y);
  }
  return {nx:nx * c - ny * s, ny:nx * s + ny * c, push};
}

export function playable(ball, course) {
  const border = EDGE + R - .001;
  return Number.isFinite(ball.x) && Number.isFinite(ball.y) &&
    ball.x >= border && ball.y >= border && ball.x <= W - border && ball.y <= H - border &&
    !course.items.some(item => (contact(ball, item)?.push ?? 0) > .001);
}

function resolve(ball, nx, ny, push, bounce) {
  ball.x += nx * push;
  ball.y += ny * push;
  const dot = ball.vx * nx + ball.vy * ny;
  if (dot >= 0) return false;
  ball.vx -= nx * dot * (1 + bounce);
  ball.vy -= ny * dot * (1 + bounce);
  return true;
}

function rails(ball, course) {
  const low = EDGE + R;
  let event = '';
  for (let pass = 0; pass < 4; pass++) {
    let bumped = false;
    for (const item of course.items) {
      const hit = contact(ball, item);
      if (hit && hit.push > 1e-7) {
        if (resolve(ball, hit.nx, hit.ny, hit.push, item.bounce)) event = item.kind;
        bumped = true;
      }
    }
    const px = Math.max(low, Math.min(W - low, ball.x)) - ball.x;
    const py = Math.max(low, Math.min(H - low, ball.y)) - ball.y;
    if (px && resolve(ball, Math.sign(px), 0, Math.abs(px), .82)) event = 'edge';
    if (py && resolve(ball, 0, Math.sign(py), Math.abs(py), .82)) event = 'edge';
    if (!bumped && !px && !py) break;
  }
  return event;
}

// At full power one step is < 6.1 desk units. Crossing a rail or the center of the cup
// between two frames is impossible even when the screen refresh rate drops.
export function step(ball, course) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (ball.sunk || !speed) return '';
  const next = Math.max(0, speed - DRAG * STEP);
  const scale = (speed + next) * .5 * Math.min(STEP, speed / DRAG) / speed;
  ball.x += ball.vx * scale;
  ball.y += ball.vy * scale;
  ball.vx *= next / speed;
  ball.vy *= next / speed;
  const event = rails(ball, course);
  if (course.ports.length) {
    if (ball.portal !== -1 && distance(ball, course.ports[ball.portal]) > 22) ball.portal = -1;
    for (let i = 0; i < 2; i++) {
      if (i === ball.portal || distance(ball, course.ports[i]) > 14) continue;
      ball.portal = 1 - i;
      [ball.x, ball.y] = course.ports[ball.portal];
      return 'warp';
    }
  }
  const d = distance(ball, course.cup);
  if (d < 7 || (d <= 14 && next < 335)) {
    [ball.x, ball.y] = course.cup;
    ball.sunk = true;
    ball.vx = ball.vy = 0;
    return 'sink';
  }
  return event;
}

// The aiming dots run the actual physics up to the second bank, never a separate approximation.
export function guide(ball, course, angle, power) {
  const probe = {...ball};
  if (!shoot(probe, angle, power)) return [];
  const dots = [];
  let path = 0, next = 15, banks = 0;
  for (let frame = 0; frame < 280; frame++) {
    const {x, y} = probe;
    const event = step(probe, course);
    if (event === 'warp') {
      dots.push({x:probe.x,y:probe.y,warp:true});
      continue;
    }
    path += Math.hypot(probe.x - x, probe.y - y);
    if (event && event !== 'sink' && ++banks > 1) break;
    if (path > 240) break;
    if (probe.sunk || !(probe.vx || probe.vy)) {
      dots.push({x:probe.x, y:probe.y, stop:true});
      break;
    }
    if (path >= next) {
      dots.push({x:probe.x, y:probe.y});
      next += 12;
    }
  }
  return dots;
}
