// One-ink separations from the same full Nouns used on /block/.
// Keep the noggles solid and let the lighter areas print through a halftone.
import { readFileSync } from "node:fs";
import { staffData } from "./new-starters.mjs";
import { unpack } from "../public/pets/pets.js";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");

export function portraitCuts() {
  const staff = staffData(read("public/billion/data.js"));
  const places = JSON.parse(read("data/block.json")).blocks;
  const site = id => places.find(p => p.id === id).noun;
  const portraits = {
    "Calendar Noun": site("officenoun"),
    "Frog Noun": { body:"blue sky", head:"frog", glasses:"square red" },
    "Gold coin Noun": site("nounsmoney"),
    "Road Noun": site("dotpath"),
    "Satellite Noun": site("noun-signal")
  };
  return Object.fromEntries(Object.entries(portraits).map(([name,parts])=>[name,separate(staff,parts)]));
}

function separate({images,palette}, parts) {
  const layer = (kind,name) => unpack(images[kind].find(([n]) => n === name)[1]);
  const body=layer("bodies",parts.body), head=layer("heads",parts.head), eyes=layer("glasses",parts.glasses);
  const inkAt = (x,y) => eyes[y]?.[x] || head[y]?.[x] || body[y]?.[x] || 0;
  const rect = (x,y,w,h) => "M"+x+" "+y+"h"+w+"v"+h+"h-"+w+"Z";
  const tones = palette.map(hex => {
    if (!hex) return 0;
    const [r,g,b] = hex.match(/../g).map(s => parseInt(s,16));
    const light = .30*r+.59*g+.11*b;
    return light<74 ? 25 : light<118 ? 21 : light<150 ? 18 :
      light<190 ? 13 : light<215 ? 9 : light<243 ? 6 : 0;
  });
  let d="";
  for (let y=0;y<32;y++) {
    for (let x=0;x<32;x++) {
      const c=inkAt(x,y);
      if(!c)continue;
      const a=x*25, b=y*25;
      if (eyes[y][x]) {
        if(palette[c]!=="ffffff")d+=rect(a,b,25,25);
        continue;
      }
      // Paper showing through the face separates it from the solid glasses.
      // Preserve even the white outside edge of the calendar.
      const size=tones[c];
      if(size===25){d+=rect(a,b,25,25);continue}
      const onLeft=!inkAt(x-1,y),onRight=!inkAt(x+1,y);
      const onTop=!inkAt(x,y-1),onBottom=!inkAt(x,y+1);
      if(!head[y][x] && size>15) {
        d+=rect(a,b,25,25);
        if((x+y)%2===0)d+=rect(a+6,b+6,13,13);
      } else if(onLeft||onRight||onTop||onBottom) {
        d+=rect(a,b,25,25);
      } else if(size) {
        const inset=Math.floor((25-size)/2);
        d+=rect(a+inset,b+inset,size,size);
      }
    }
  }
  return d;
}
