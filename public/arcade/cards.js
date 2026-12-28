import {daily, dayLabel, format, games, challengeUrl} from './records.js';

const el = tag => document.createElement(tag);

export function shareScore(game, day, score, note) {
  const url = challengeUrl(game, day, score);
  const title = games[game].title + ' · Office Arcade';
  const text = 'My ' + dayLabel(day) + ' ' + games[game].title + ' score was ' + format(game, score) + '. Can you beat it?';
  return shareLink({title, text, url}, note);
}

export async function shareLink({title, text, url}, note) {
  if (navigator.share) {
    try { await navigator.share({title, text, url}); return; }
    catch (error) { if (error.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    note.textContent = 'Challenge link copied. It opens the same challenge.';
  } catch {
    note.textContent = 'Copy your challenge link';
    const field = el('input');
    field.readOnly = true;
    field.value = url;
    field.setAttribute('aria-label', 'Challenge link');
    note.append(field);
    field.select();
  }
}

async function download(canvas, name) {
  const data = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!data) throw new Error('PNG unavailable');
  const a = el('a');
  a.download = name + '.png';
  a.href = URL.createObjectURL(data);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export async function saveCard(game, day, score, detail, note) {
  try {
    const art = document.getElementById('stamp');
    await art.decode();
    const canvas = el('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#faf7ef';
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.drawImage(art, 0, 0, 1080, 1080);
    const shade = ctx.createLinearGradient(0, 648, 0, 1080);
    shade.addColorStop(0, 'rgba(3,12,25,0)');
    shade.addColorStop(1, games[game].color);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 648, 1080, 432);
    ctx.fillStyle = '#fff';
    ctx.font = '500 32px Plex, monospace';
    ctx.fillText('OFFICE ARCADE    /    ' + dayLabel(day).toUpperCase(), 62, 872);
    ctx.font = '400 112px Arcade, Georgia, serif';
    ctx.fillText(games[game].title, 55, 1010, 965);
    ctx.fillStyle = '#192331';
    ctx.font = 'bold 70px Arial, sans-serif';
    ctx.fillText(format(game, score), 56, 1170, 965);
    ctx.font = '38px Arial, sans-serif';
    ctx.fillText(detail, 58, 1235, 960);
    ctx.font = '500 28px Plex, monospace';
    ctx.fillText(challengeUrl(game, day, score).replace('https://', ''), 58, 1310, 960);
    await download(canvas, game + '-' + day);
    note.textContent = 'Your score card is ready.';
  } catch { note.textContent = 'Couldn’t make the image. You can still share the challenge link.'; }
}

// Draw from the same local covers used by the shelf. The score never leaves the device
// unless the player chooses a destination for the image or the challenge link.
export async function saveShift(day, scores, note) {
  try {
    const art = daily.map(id => document.querySelector('[data-game="' + id + '"] img'));
    await Promise.all([...art.map(image => image.decode()), document.fonts.ready]);
    const canvas = el('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const g = canvas.getContext('2d');
    const ink = '#182435', cream = '#faf7ef', red = '#ce3a23';
    const label = (text, font, x, y, color, width) => {
      g.fillStyle = color;
      g.font = font;
      g.fillText(text, x, y, width);
    };
    g.fillStyle = cream;
    g.fillRect(0, 0, 1080, 1350);
    label('OFFICE NOUN   /   ARCADE', '500 32px Plex, monospace', 66, 89, ink, 550);
    label('Daily shift', '400 107px Arcade, serif', 58, 224, ink, 702);
    g.save();
    g.translate(887,151);
    g.rotate(.13);
    g.strokeStyle = red;
    for (const r of [106,95]) {
      g.lineWidth = r === 106 ? 7 : 2;
      g.beginPath();
      g.arc(0,0,r,0,2*Math.PI);
      g.stroke();
    }
    g.textAlign = 'center';
    label('★', 'bold 34px Arial', 0,-43,red,60);
    label('3 / 3', '400 53px Arcade, serif', 0,18,red,157);
    label('COMPLETE', '500 21px Plex, monospace', 0,57,red,134);
    g.restore();
    for (const [i,id] of daily.entries()) {
      const game = games[id], y = 298 + i*289;
      g.save();
      g.beginPath();
      g.roundRect(63,y,954,263,36);
      g.clip();
      g.fillStyle = game.color;
      g.fillRect(63,y,954,263);
      g.drawImage(art[i],62,y-58,385,385);
      const shade = g.createLinearGradient(287,0,449,0);
      shade.addColorStop(0,game.color+'00');
      shade.addColorStop(1,game.color);
      g.fillStyle = shade;
      g.fillRect(287,y,163,263);
      label('0' + (i+1) + '   /   ' + game.title.toUpperCase(), '500 30px Plex, monospace', 470, y+98, cream, 500);
      label(format(id,scores[id]), 'bold 67px Arial, sans-serif', 467, y+182, '#ffffff', 505);
      g.restore();
    }
    g.strokeStyle = '#968e7d';
    g.lineWidth = 3;
    g.setLineDash([12,10]);
    g.beginPath(); g.moveTo(64,1198); g.lineTo(1015,1198); g.stroke();
    label('officenoun.xyz/arcade', '500 34px Plex, monospace', 64, 1282, ink, 548);
    g.textAlign = 'right';
    label(day.slice(0,4) + ' / ' + day.slice(4,6) + ' / ' + day.slice(6), '500 33px Plex, monospace', 1016, 1282, red, 350);
    await download(canvas, 'office-arcade-' + day);
    note.textContent = 'Your shift card is ready.';
  } catch { note.textContent = 'Couldn’t make the image. You can still share the challenge link.'; }
}
