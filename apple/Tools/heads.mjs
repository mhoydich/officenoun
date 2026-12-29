// Pick who could be new here. There are 254 Nouns heads, all of them CC0. These are the ones people can act out,
// each with the name a stranger would shout. Nobody rude, drunk or violent, nobody holy, nobody you'd have to have
// explained to you, and no brands. The list is chosen by hand. To add somebody, look at them on the sheet first.
//
//   git show origin/main:public/stamps/nouns-all.js > nouns-all.js
//   node Tools/heads.mjs nouns-all.js [sheet.html]     writes Resources/Phone/Heads.json, and a sheet to look at
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";

// A night's ten is four easy ones, three middling, two silly and a hard one, so this is twelve nights of them.
const EACH = { easy: 48, middling: 36, silly: 24, hard: 12 };
const WALLS = ["frog", "cat", "skeleton", "dozen", "animal", "place", "thing", "present"];

// The drawing's name in the Nouns' own file, what to call it, whose glasses, and which of the museum's walls.
const PICKED = {
  "easy": `
    banana            | banana         | sky           | place
    baseball-gameball | baseball       | blue          | place
    basketball        | basketball     | sky           | place
    bat               | bat            | yellow        | dozen
    bear              | bear           | yellow        | present
    bigfoot           | bigfoot        | teal          | animal
    cake              | birthday cake  | green-blue    | place
    dictionary        | book           | sky           | present
    boxingglove       | boxing glove   | teal          | animal
    rangefinder       | camera         | frog green    | cat
    car               | car            | yellow        | cat
    cat               | cat            | yellow-orange | skeleton
    cow               | cow            | magenta       | place
    croc-hat          | crocodile      | red           | cat
    crown             | crown          | blue          | place
    dino              | dinosaur       | magenta       | present
    dog               | dog            | teal          | animal
    flower            | flower         | grass         | frog
    frog              | frog           | pink-purple   | place
    ghost-B           | ghost          | magenta       | place
    heart             | heart          | teal          | animal
    horse-deepfried   | horse          | sky           | animal
    kangaroo          | kangaroo       | orange        | frog
    laptop            | laptop         | red           | dozen
    ape               | monkey         | grass         | present
    moose             | moose          | yellow        | cat
    pencil-tip        | pencil         | deep teal     | cat
    piano             | piano          | watermelon    | dozen
    pillow            | pillow         | magenta       | place
    pirateship        | pirate ship    | blue          | dozen
    pizza             | pizza          | sky           | frog
    plane             | plane          | red           | place
    rabbit            | rabbit         | orange        | cat
    shark             | shark          | frog green    | present
    shower            | shower         | yellow-orange | present
    skateboard        | skateboard     | sky           | skeleton
    green-snake       | snake          | magenta       | cat
    spaghetti         | spaghetti      | green-blue    | skeleton
    taxi              | taxi           | blue          | skeleton
    thumbsup          | thumbs up      | blue          | place
    tiger             | tiger          | green-blue    | animal
    toothbrush-fresh  | toothbrush     | orange        | thing
    tornado           | tornado        | sky           | thing
    fir               | tree           | rose          | skeleton
    unicorn           | unicorn        | deep teal     | thing
    volcano           | volcano        | yellow        | dozen
    wizardhat         | wizard         | frog green    | present
    werewolf          | wolf           | grass         | skeleton
  `,
  "easy silly": `
    bubblegum         | bubble gum     | grass         | frog
    saguaro           | cactus         | pink-purple   | cat
    chicken           | chicken        | green-blue    | animal
    crab              | crab           | sky           | place
    flamingo          | flamingo       | teal          | frog
    helicopter        | helicopter     | yellow        | thing
    highheel          | high heel      | frog green    | animal
    pufferfish        | puffer fish    | sky           | place
    robot             | robot          | yellow        | present
    ducky             | rubber duck    | deep teal     | cat
    snowman           | snowman        | green-blue    | dozen
    tuba              | tuba           | blue          | cat
  `,
  "middling": `
    box               | box            | rose          | cat
    brain             | brain          | grass         | place
    wall              | brick wall     | sky           | frog
    burger-dollarmenu | burger         | rose          | animal
    cash-register     | cash register  | yellow-orange | present
    cheese            | cheese         | deep teal     | cat
    chefhat           | chef           | magenta       | place
    mug               | coffee         | red           | place
    cotton-candy      | cotton candy   | deep teal     | frog
    crystalball       | crystal ball   | guava         | animal
    island            | desert island  | pink-purple   | cat
    goldfish          | fish bowl      | frog green    | skeleton
    goat              | goat           | yellow        | skeleton
    hotdog            | hot dog        | green-blue    | place
    house             | house          | pink-purple   | frog
    igloo             | igloo          | watermelon    | place
    ketchup           | ketchup        | teal          | animal
    lipstick2         | lipstick       | guava         | cat
    mailbox           | mailbox        | yellow-orange | skeleton
    microwave         | microwave      | orange        | thing
    mirror            | mirror         | red           | animal
    mouse             | mouse          | yellow        | present
    onion             | onion          | frog green    | place
    panda             | panda          | watermelon    | place
    pie               | pie            | rose          | thing
    pyramid           | pyramid        | pink-purple   | animal
    rainbow           | rainbow        | blue          | frog
    sand-castle       | sand castle    | sky           | skeleton
    stapler           | stapler        | green-blue    | cat
    star-sparkles     | star           | magenta       | place
    trashcan          | trash can      | yellow        | dozen
    treasurechest     | treasure chest | rose          | frog
    ufo               | ufo            | frog green    | thing
    console-handheld  | video game     | sky           | thing
    watermelon        | watermelon     | teal          | cat
    whale-alive       | whale          | orange        | thing
  `,
  "middling silly": `
    bagpipe           | bagpipe        | yellow        | present
    egg               | egg            | red           | place
    gnome             | garden gnome   | magenta       | cat
    chilli            | hot pepper     | teal          | animal
    jellyfish         | jellyfish      | frog green    | frog
    mosquito          | mosquito       | teal          | animal
    pineapple         | pineapple      | blue          | skeleton
    toaster           | toaster        | watermelon    | dozen
    cone              | traffic cone   | grass         | place
    vending-machine   | vending machine| teal          | animal
    washingmachine    | washing machine| pink-purple   | place
    hair              | wig            | blue          | frog
  `,
  "hard": `
    chart-bars        | bar chart      | deep teal     | dozen
    blackhole         | black hole     | grass         | thing
    capybara          | capybara       | teal          | animal
    chameleon         | chameleon      | rose          | skeleton
    hanger            | coat hanger    | watermelon    | place
    curling-stone     | curling stone  | orange        | dozen
    fax-machine       | fax machine    | magenta       | present
    firehydrant       | fire hydrant   | frog green    | animal
    pickle            | pickle         | guava         | skeleton
    potato            | potato         | yellow        | present
    satellite         | satellite      | deep teal     | skeleton
    snowglobe         | snow globe     | guava         | frog
  `,
};

if (!process.argv[2]) {
  console.error("Usage: node Tools/heads.mjs <nouns-all.js> [sheet.html]");
  process.exit(2);
}
await import(pathToFileURL(resolve(process.argv[2])));
const all = globalThis.NOUNS_ALL, drawings = new Map(all.heads);
const resource = path => fileURLToPath(new URL(`../Resources/${path}`, import.meta.url));
const roster = JSON.parse(readFileSync(resource("Station/Roster.json"), "utf8"));
const layer = (kind, label) => Buffer.from(roster[kind].find(one => one.label === label).pixels, "base64");

const heads = Object.entries(PICKED).flatMap(([kind, table]) => table.trim().split("\n").map(line => {
  const [drawing, name, glasses, wall] = line.split("|").map(part => part.trim()), [grade, silly] = kind.split(" ");
  assert(drawings.has(drawing), `no drawing called ${drawing}`);
  assert(WALLS.includes(wall), `${name}: no wall called ${wall}`);
  assert(roster.glasses.some(one => one.label === `${glasses} noggles`), `${name}: nobody wears ${glasses}`);
  // The first byte only says which paints, and there's one set. Then it's the box, then how many squares of what.
  const squares = Buffer.from(drawings.get(drawing).replace(/^0x/, ""), "hex").subarray(1);
  return { name, grade, ...(silly && { silly: true }), glasses, wall, squares: squares.toString("base64") };
}));
const count = test => heads.filter(test).length;
assert.equal(new Set(heads.map(head => head.name)).size, heads.length, "two people with one name");
assert.equal(count(head => head.silly), EACH.silly);
for (const grade of ["easy", "middling", "hard"]) assert.equal(count(head => head.grade === grade && !head.silly), EACH[grade], grade);

const palette = all.palette.map(hex => parseInt(hex || "0", 16));
const json = `{"palette":${JSON.stringify(palette)},\n"heads":[\n${heads.map(head => JSON.stringify(head)).join(",\n")}\n]}\n`;
writeFileSync(resource("Phone/Heads.json"), json);
console.log(`${heads.length} people, ${Math.round(json.length / 1024)} KB`);

// The sheet: everybody whole, with their glasses on, on their own wall.
if (process.argv[3]) {
  const color = value => `#${value.toString(16).padStart(6, "0")}`;
  const dot = (i, fill) => `<path fill="${fill}" d="M${i % 32} ${i >> 5}h1.02v1.02h-1.02z"/>`;
  const flat = pixels => [...pixels].map((p, i) => p ? dot(i, color(roster.palette[p])) : "").join("");
  const drawn = squares => {
    const [top, right, , left, ...runs] = Buffer.from(squares, "base64");
    let x = left, y = top, out = "";
    for (let i = 0; i < runs.length; i += 2) {
      for (let n = 0; n < runs[i]; ++n) {
        if (runs[i + 1]) out += dot(y * 32 + x, color(palette[runs[i + 1]]));
        if (++x >= right) { x = left; ++y; }
      }
    }
    return out;
  };
  const people = heads.map(head => `<figure><svg viewBox="0 0 32 32">${flat(layer("bodies", "white body"))}${flat(layer("accessories", "office ID"))}${drawn(head.squares)}` +
    `${flat(layer("glasses", `${head.glasses} noggles`))}</svg><figcaption><b>${head.name}</b> ${head.grade}${head.silly ? ", silly" : ""}</figcaption></figure>`);
  writeFileSync(process.argv[3], `<!doctype html><meta charset="utf-8"><title>New here</title><style>body{display:grid;grid-template-columns:repeat(auto-fill,150px);gap:12px;font:14px system-ui}` +
    `figure{margin:0}svg{width:150px;background:#446}</style>${people.join("")}`);
}
