import { museumGames } from "./editions.js";
import { pad } from "./desk.js";

// A real sheet of played games, built entirely from the local plates.
// A shared challenge link is independent of this private souvenir.
export async function souvenir(art,stamps) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1536;
  const ctx = canvas.getContext("2d");
  const pictures = new Map();
  await Promise.all([...stamps].map(async id => {
    const game = museumGames.find(g => g.id === id);
    const img = new Image();
    img.src = art(game.art).image;
    await img.decode();
    pictures.set(id,img);
  }));
  await document.fonts?.ready;
  const ink = "#182d40", red = "#b33a21";
  function write(words,x,y,font,color = ink,limit = 1040) {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(words,x,y,limit);
  }
  ctx.fillStyle = "#f7f4eb";
  ctx.fillRect(0,0,1200,1536);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(36,36,1128,1464);
  write("OFFICE NOUN   /   MUSEUM ADMISSION",80,110,"28px Plex, monospace");
  write("Museum games.",76,221,"94px Young, Georgia",ink,800);
  ctx.save();
  ctx.translate(989,158);
  ctx.rotate(-.09);
  ctx.strokeStyle = red;
  ctx.lineWidth = 5;
  ctx.strokeRect(-112,-58,224,116);
  ctx.strokeRect(-103,-49,206,98);
  write(pad(stamps.size) + " / 16",-87,12,"36px Plex, monospace",red,172);
  ctx.restore();
  for (const {number,id,title} of museumGames) {
    const x = 80 + ((number-1)%4)*264;
    const y = 280 + Math.floor((number-1)/4)*280;
    const img = pictures.get(id);
    ctx.setLineDash([6,6]);
    ctx.strokeStyle = img ? ink : "#b2b1a6";
    ctx.strokeRect(x,y,244,254);
    ctx.setLineDash([]);
    if (img) {
      const scale = Math.max(220/img.naturalWidth,184/img.naturalHeight);
      const w = 220/scale, h = 184/scale;
      ctx.drawImage(img,(img.naturalWidth-w)/2,(img.naturalHeight-h)/2,w,h,x+12,y+12,220,184);
      ctx.fillStyle = "#f9df91";
      ctx.beginPath();
      ctx.arc(x+198,y+162,24,0,Math.PI*2);
      ctx.fill();
      write(pad(number),x+184,y+170,"22px Plex, monospace");
    } else {
      write(pad(number),x+73,y+130,"76px Young, Georgia","#b2b1a6");
    }
    write(title,x+14,y+233,"24px Young, Georgia",img ? ink : "#636b6c",216);
  }
  write("Play   officenoun.xyz/shelf/#games",80,1430,"26px Plex, monospace");
  write("Credits   officenoun.xyz/shelf/#sources",80,1466,"24px Plex, monospace");
  const data = await new Promise(resolve => canvas.toBlob(resolve,"image/png"));
  if (!data) throw Error("The printer is out of paper.");
  const a = document.createElement("a");
  a.download = "museum-stamps.png";
  a.href = URL.createObjectURL(data);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),30000);
}
