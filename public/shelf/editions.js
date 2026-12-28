// Each game has a home plate in the collection. Slugs and deal numbers are
// public addresses. Only the slug and deal travel with a challenge link.
export const museumGames = [
  ["misfiled","Misfiled","socks","Look","Find a flower by following a cat.","Follow the filing labels to a new picture."],
  ["cut-room","Cut Room","milk","Solve","Piece a painting back together.","Tap two squares to trade places. Put all nine pieces back in the frame."],
  ["double-take","Double Take","cats","Memory","Find six pairs, solo or together.","Turn over two prints at a time. Find all six pairs."],
  ["pond-post","Pond Post","pond","Action","Land a letter on a lily pad.","Set the throw, then send the letter. Land on three lily pads. Watch the wind."],
  ["keyhole","Keyhole","lamp","Look","Recognize a picture by one detail.","Which print is under the lens? Zoom out if you need a wider view."],
  ["wet-paint","Wet Paint","cactus","Solve","Wash the canvas in a single ink.","Start in the top left. Pick a neighboring ink to absorb every patch it touches."],
  ["afterimage","Afterimage","pup","Memory","Catch the print that slips away.","Study the wall, then cover it. One print will disappear. Which one?"],
  ["night-mail","Night Mail","cube","Solve","Skate the mail across a waxed floor.","Slide until you hit a cabinet. Pick up the letter, then slide through the mail slot."],
  ["time-machine","Time Machine","bronze","Look","Hang a show in time order.","Tap the oldest object first. Work your way to the newest of the five."],
  ["switchboard","Switchboard","pens","Solve","Wire up the reading lamp.","Turn the wires until one unbroken line runs from the plug to the lamp through every tile."],
  ["vault","The Vault","oval","Solve","Crack a three-picture combination.","Choose three different prints in order. Each guess tells you how many are in the right place or misplaced."],
  ["cat-nap","Cat Nap","tiger","Action","Spot the tiger before it hides.","Tap the tiger pillow as it moves around the wall. Let the other cats sleep."],
  ["lost-type","Lost Type","mug","Look","Rebuild three scrambled labels.","Use the picture and clue to spell a word. Tap the letters or type on your keyboard."],
  ["carbon-copy","Carbon Copy","plant","Memory","Trace a route from memory.","Memorize the numbered trail. Cover it, then retrace the route in order."],
  ["last-call","Last Call","after","Solve","Take the last print, solo or together.","Take one, two or three prints from a single row. Whoever takes the last print wins."],
  ["in-tray","In Tray","neon","Action","Stack incoming files on a tiny desk.","Stop each file over the stack. Only the overlap stays. Try for ten deliveries."]
].map(([id, title, art, group, line, rules], index) => ({
  id, title, art, group, line, rules, number: index + 1, duet: ["double-take","last-call"].includes(id)
}));

export const museumDay = (when = Date.now()) => Math.floor(when / 86400000);

export function gameAddress(key, today = museumDay()) {
  if (!key) return { game: null, seed: today };
  const [id, number, ...extra] = key.split("/");
  const game = museumGames.find(g => g.id === id);
  if (!game || extra.length || (number !== undefined && (!/^[1-9][0-9]{0,8}$/.test(number) || id === "misfiled"))) {
    throw Error("That game ticket isn’t in the collection. Open Games for a fresh one.");
  }
  return { game, seed: number === undefined ? today : Number(number) };
}

// Stable across browsers and the standalone edition. A game has its own
// sequence, so a change to the rotation cannot change a shared puzzle.
export function gameRandom(id, seed) {
  let state = seed;
  for (const ch of id) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function mix(items, random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function museumTour(day) {
  // A no-clock tour, including one game from each of three different rooms.
  return [["Look"],["Memory"],["Solve"]].map((rooms, i) => {
    const games = museumGames.filter(g => g.id !== "misfiled" && rooms.includes(g.group));
    const order = mix(games, gameRandom("tour" + i, Math.floor(day / games.length)));
    return order[day % games.length];
  });
}

// Ranges in the catalog can overlap (the lamp, pond and archive lamps).
// Draw at most one from each band and leave undated work out altogether.
export const dateBands = [
  ["bronze"], ["tiger"], ["pup"], ["milk"], ["cats"], ["lamp","pond","pens"],
  ["oval"], ["socks"], ["cube"], ["plant"], ["after","mug","neon"]
];

export function hangShow(random) {
  const bands = [mix([0,1,2,3],random)[0], mix([4,5,6],random)[0], mix([7,8,9,10],random)[0]];
  const spare = mix(dateBands.map((_, i) => i).filter(i => !bands.includes(i)),random).slice(0,2);
  const order = [...bands,...spare].sort((a,b) => a-b).map(i => mix(dateBands[i],random)[0]);
  const wall = mix(order,random);
  if (wall.every((item, i) => item === order[i])) wall.reverse();
  return { order, wall };
}

export const typeCases = [
  ["socks","CURTAIN","A drape that can close a stage."],
  ["cats","ETCHING","An image printed from a plate bitten by acid."],
  ["bronze","BRONZE","Copper and tin make this metal."],
  ["tiger","PILLOW","A place for your head, even when it’s ceramic."],
  ["cactus","PETALS","The parts that open around a flower’s center."],
  ["plant","WINDOW","The glass between a desk and the day outside."],
  ["oval","PHONE","It used to ring right on the desk."],
  ["milk","PITCHER","A vessel with a spout and a handle."],
  ["pup","PUPPY","A dog with a lot of growing left to do."],
  ["lamp","GLASS","Sand and heat can make this clear material."],
  ["pond","LILIES","Flowers that float on Monet’s pond."],
  ["neon","GALAXY","A family of stars, like the Milky Way."],
  ["pens","PAPER","A blank sheet before the ink arrives."],
  ["cube","CHAIR","A desk’s closest companion. Take a seat."],
  ["mug","SHADOW","It follows a mug when the light moves."],
  ["after","LAPTOP","A computer that folds shut."]
];

export function typeDeal(random) {
  return mix(typeCases,random).slice(0,3).map(([id,word,clue]) => {
    const tiles = mix(word,random);
    if (tiles.join("") === word) tiles.push(tiles.shift());
    return { id, word, clue, tiles };
  });
}

export function vaultClue(code, guess) {
  let exact = 0, near = 0;
  for (const [i, item] of guess.entries()) {
    if (code[i] === item) exact++;
    else if (code.includes(item)) near++;
  }
  return { exact, near };
}

export function vaultOptions(items, history) {
  const available = [];
  for (const a of items) for (const b of items) for (const c of items) {
    if (a === b || b === c || a === c) continue;
    const code = [a,b,c];
    if (history.every(({ guess, exact, near }) => {
      const result = vaultClue(code,guess);
      return result.exact === exact && result.near === near;
    })) available.push(code);
  }
  return available;
}

export function takePrints(rows, row, many) {
  if (!Number.isInteger(many) || many < 1 || many > 3 || !Number.isInteger(row) || !(rows[row] >= many)) return null;
  return rows.map((value,i) => i === row ? value - many : value);
}

// A perfect opponent would be no fun for a first visit. The desk sometimes
// leaves a winning move, but will always claim the final row if it can.
export function deskMove(rows, random) {
  const moves = [];
  for (let i = 0; i < rows.length; i++) for (let many = 1; many <= Math.min(3,rows[i]); many++) {
    const next = takePrints(rows,i,many);
    if (!next.some(Boolean)) return { row:i, many };
    moves.push({row:i, many, balance:next.reduce((x,n) => x ^ (n % 4),0)});
  }
  const win = moves.find(move => !move.balance);
  return win && random() < .6 ? win : mix(moves,random)[0];
}

// The pinboard variant plays with labels already on screen. Never include a
// note in a URL or hand outside images to a game or its souvenir generator.
export function pairLabels(items) {
  const labels = new Map();
  for (const item of items) {
    const letters = Array.from(item.title.normalize("NFC").replace(/\s+/gu," ").trim());
    const title = letters.length > 18 ? letters.slice(0,17).join("").trimEnd() + "…" : letters.join("");
    const key = title.toLowerCase();
    if (key && !labels.has(key)) labels.set(key,{title});
  }
  return [...labels.values()];
}
