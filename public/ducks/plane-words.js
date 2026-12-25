/* Plain, everyday words allowed on the sky banner plane (public/ducks/).
   Only the plane uses this list — the cloth at /just-now/ does not.
   About 1,500 plain, everyday words safe over your grandmother's dinner table:
   family, food, animals, weather, the house, the street, the sea, school,
   music, games, colors, numbers, small feelings, and the little words that
   hold a sentence together.
   Allows ordinary endings (s, es, ed, ing, er, est, ly, 's, n't) and numbers
   of up to three digits. CC0. */

const CATEGORIES = {
  // Little words that hold a sentence together
  little: `
a about above across after again against ago ahead all almost alone along already also
always am among an and another any anyone anything anywhere apart are aren't around as
at away back be because been before behind being below beside best better between both but by
can can't could couldn't did didn't do does doesn't don't done down during each either
else enough even ever every everybody everyday everyone everything everywhere except far
fast few for from front full further get go goes going got had hadn't has hasn't have haven't he he'd
he'll he's her here here's hers herself him himself his how however i i'd i'll i'm i've
if in indeed inside instead into is isn't it it's its itself just less let let's like
little long lot may maybe me might more most much must mustn't my myself near nearby
nearly neither never next no nobody none nor not nothing now nowhere of off often oh
okay on once one only onto or other our ours ourselves out outside over own perhaps
please quite rather really right same several shall she she'd she'll she's should
shouldn't since so some somebody someday somehow someone something sometime sometimes
somewhat somewhere soon still such than that that's the their theirs them themselves then
there there's these they they'd they'll they're they've thing this those though through
till to today together tomorrow tonight too toward under unless until up upon us very
was wasn't way we we'd we'll we're we've well were weren't what what's whatever when
whenever where wherever whether which while who who's whoever whole whom whose why will
with within without won't would wouldn't yes yet you you'd you'll you're you've your
yours yourself
`,

  // Everyday verbs & common irregular forms
  verbs: `
add agree answer appear arrive ask ate awake bake balance bark blink bloom blow blew
boil borrow bounce break broke broken bring brought brush build built bump buy bought
call came camp care carry catch caught celebrate change chase chat check cheer chew
chirp choose chose clap clean clear climb close collect color comb come cook copy count
cover crawl create cross cry cuddle curl dance decide decorate deliver dig dug dine dip
dive draw drew drawn dream dress drift drink drank drip drive drove drop dry eat eaten
echo enjoy enter expect explain explore fade fall fell feed fed feel felt fetch fill
find found finish fit fix flap flash float flock flood flow fly flew fold follow forget
forgot freeze froze frozen fry gather gave gaze giggle give given glance gleam glide
glow go went gone grab greet grow grew grown guess hang hung happen hear heard help hid
hide hike hit hold held hop hope hug hum hurry imagine invite jog join joke jump keep
kept kiss knew knit knock know known land laugh launch lay laid lead led leak lean leap
learn leave left lend lent lift light lit like listen live load lock look loop  lost
love made make march mark match matter mean meant measure meet met melt mend meow mind
miss mix moo mop move mow nap need nibble nod notice nudge open pack paddle paint park
pass pat patch pause peek peel peep perch pet pick picnic pinch place plan plant play
plop pluck plug point poke pop pour practice praise prefer prepare present press pretend
print promise puff pull pump purr push put quack race rain raise rake ran reach read
ready remember remind remove repair repeat reply rest return ride rode ring rang rinse
rise rose roar roast rock roll row rub run rung rush sail sang sat save saw say said
scamper scatter scoop score scrape scratch scream scrub see seen seem send sent serve
set settle sew shade shake shook share shine shone shiver shop shout shovel show shown
shrug shuffle shut sigh sign sing sink sip sit skate ski skip sleep slept slide slid
slip slow smell smile snack snap sneeze sniff snore snow snuggle soak soar solve sort
sound sparkle speak spoke spend spent spill spin splash split spread spring sprinkle
sprint sprout squeeze stack stamp stand stood stare start stay steer step stew stick
stuck stir stitch stop store stretch stride stroll study stumble sweep swept swim swam
swing swirl switch swoop tag take taken took talk tap taste taught teach tell told tend
thank thaw think thought throw threw thrown tick tickle tidy tie tilt tiptoe toast toss
touch tour tow trace track trail train travel treat trim trip trot try tuck tug tumble
tune turn tweet twinkle twirl twist type unfold unpack unwrap use visit waddle wade wag
wait wake woke walk wander want warm wash watch water wave wear wore weave wove welcome
whisper whistle wiggle win won wind wink wipe wish wobble work worry wrap write wrote
yawn yell zoom
`,

  // Family & plain everyday roles
  family: `
aunt baby boy brother buddy buyer child children cousin dad daddy daughter family father
friend grandma grandmother grandpa grandparent grandson granddaughter guest husband kid
lady mama man men mom mommy mother mum neighbor nephew niece nurse parent partner people
person sibling sister son toddler twin uncle wife woman women
`,

  // Food & everyday non-alcoholic drinks
  food: `
almond apple apricot avocado bagel banana basil bean beef beet berry biscuit blackberry
blueberry bread breakfast broccoli broth brownie bun burger butter cabbage cake candy
caramel carrot celery cereal cheese cherry chicken chili chips chocolate cinnamon clam
cocoa coconut coffee cookie corn cracker cream crumb crust cucumber cupcake dessert
dinner dish donut dough doughnut dumpling egg fig flour food fries fruit fudge garlic
ginger granola grape grapefruit gravy grocery ham hamburger herb honey ice icing jam
jelly juice kale kiwi lemon lemonade lettuce lime loaf lunch lunchbox mango maple
marshmallow meal melon milk milkshake mint muffin mushroom mustard noodle nut oatmeal
oil olive omelet onion orange pancake parsley pasta pastry pea peach peanut pear peas
pecan pepper peppermint pickle pie pineapple pizza plum popcorn potato pretzel pudding
pumpkin radish raisin raspberry recipe rice roast roll salad salmon salt sandwich sauce
sausage scone seaweed shiitake shrimp snack soda soup spaghetti spice spinach squash
stew strawberry sugar supper sushi syrup taco tea teacup teapot toast tomato tuna turkey
vanilla vegetable waffle walnut water watermelon wheat yogurt zucchini
`,

  // Animals
  animals: `
animal ant bear beaver bee beehive beetle bird birdhouse bug bumblebee bunny butterfly
calf camel canary cat caterpillar chick chicken chipmunk clam cockatoo colt cow crab
crane cricket crocodile crow cub deer dog dolphin donkey dove dragonfly duck duckling
eagle elephant elk fawn feather finch firefly fish flamingo flea flock foal fox frog
geese giraffe goat goldfish goose grasshopper gull hamster hare hawk hedgehog hen herd
heron hippo hive horse hummingbird insect jay kangaroo kitten koala ladybug lamb lark
leopard lion lizard llama lobster magpie mice mole monkey moose moth mouse nest octopus
otter owl oyster panda parrot peacock pelican penguin pet pig pigeon pony poodle possum
pup puppy quail rabbit raccoon raven robin rooster salmon seagull seahorse seal sheep
shell shrimp snail snake songbird sparrow spider squid squirrel starfish stork swan
tadpole tiger toad tortoise trout turkey turtle whale wolf woodpecker worm wren zebra
`,

  // Weather, sky & outdoors
  weather: `
acorn air autumn bark bay beach bloom blossom branch breeze brook bush cactus canyon
cave cedar cliff cloud cloudy clover coast comet creek daffodil daisy damp dandelion
dawn day daylight degree desert dew drizzle dune dusk dust dusty earth elm fern field
fir flower fog foggy forest frost frosty gale garden gardener grass greenhouse grove
hail hay hedge hill hillside horizon ice icicle island ivy kelp lagoon lake lavender
lawn leaf leafy lilac lily lotus maple marsh meadow mist misty moon moonlight moss mossy
mountain mud muddy nature oak ocean orchard orchid palm pansy pasture path pathway peak
pebble petal pine pinecone planet plant plum pond pool poppy prairie puddle rainbow
raincoat raindrop rainfall rainy redwood reed reef ridge river rock rocky root rose sand
sandbox sandy sea seashell seashore season seed seedling shade shadow shady shore sky
skyline sleet slope snow snowball snowflake snowman snowy soil spring sprout spruce star
starlight starry stem stone stony storm stormy stream sun sunbeam sunflower sunlight
sunny sunrise sunset sunshine surf swamp thaw thunder tide timber trail tree tulip
twilight valley vine violet waterfall wave weather wildflower wildlife willow wind
windmill windy winter wood wooden woods
`,

  // The house, kitchen & everyday objects (above-neck + hands, feet, arms, legs only)
  house: `
apron arm armchair attic backpack bag basket bath bed bedroom bell blanket blender board
book bookcase bookmark boot bottle bowl box bracelet broom brush bubble bucket button
cabin cabinet cable cage candle cap card cardigan carpet cart case ceiling chair chalk
chimney chin clock closet cloth clothes coat collar comb comfort comfy cord cork corner
cottage cotton couch counter cover cradle crib cup cupboard curtain cushion deck desk
dish door doorbell doormat doorstep drawer dress dryer ear eye fabric face fan faucet
fireplace flashlight floor fork frame fridge furniture garage gate glass glove glue hair
haircut hammock hand handful handle hat head heater hinge home homemade hood hook hose
house iron jacket jar jeans jug kettle key keyboard kitchen lace ladder ladle lamp
lantern latch laundry lid light linen lock lodge loft mailbox mat match mattress mirror
mitt mitten mop mug nail napkin neck necklace needle nose notebook oven pad page pail
pajamas pan pantry paper paperclip patch patio peg pen pencil phone photo pillow pin
pitcher plate pocket porch pot pottery quilt rack radio rag ribbon ring robe roof room
rope rug sack saddle saucer scarf screen seat shelf shelter shirt shoe shorts shutter
sill sink sleeve slipper soap sock sofa spoon spout stair staircase stamp stool stove
strap straw string suit suitcase sweater table tablecloth tablet tag tail tape teapot
teddy telephone telescope tent thread tile tissue tooth teeth toothbrush towel toy tray
tub tube umbrella vase velvet wall washer watch wheel wheelbarrow window wire wool
wreath yarn zipper
`,

  // The street, town, sea & travel
  street: `
airplane airport alley anchor avenue bakery balloon barn bike bridge boat booth
boulevard bus cab cafe canal canoe car cart castle center channel city coach coast
corner country court cove crosswalk curb cycle dock downtown drive driver driveway ferry
flight foot feet footpath footprint footstep harbor highway hotel inn journey kayak lane
leg library lighthouse line link mail mailbox mailman map marina mile motel neighborhood
park parking passenger pier pilot plane plaza port postcard poster rail railroad railway
ramp road rocket route rowboat runway sailboat sailor sidewalk sign signal site sled
sleigh square stable station street suburb subway surfboard surfer taxi theater ticket
tower town track tractor traffic trail trailer train tram trolley truck tunnel van
village voyage wagon walk walker wharf yacht yard
`,

  // School, books, art & craft
  school: `
alphabet art artist atlas backpack book bookmark brush calendar chalk chapter chart
class classroom clay clip cloth code collage color crayon crochet desk diary doodle
easel eraser essay example exercise fact file film folder frame gallery glue grade graph
grid history homework idea ink journal knit knot label language lesson letter library
line list map mark marker math measure memo memory meter mosaic museum needle note
notebook novel number origami page paint paintbrush painter painting paper pattern pen
pencil phrase picture poem poet poetry pottery print printer project pupil puzzle quilt
quiz quote read reader ruler school science scrapbook script sculpture seam sew shape
sheet sketch skill stitch story stripe student studio study style sum teacher text
thimble thread title triangle tutor type verse watercolor weave weaver word yarn
`,

  // Music & games
  music: `
band banjo bass beat bell bells brass carol cello checkers chess chime choir chord
chorus clarinet concert cymbal dance dancer dice domino drum drummer duet echo fiddle
flute folk game gong guitar harmony harp hobby hockey hoop horn hum jazz jigsaw jingle
jump key keyboard kite march melody music musical musician note oboe opera orchestra
organ piano ping pitch play player playground polka prize puck puppet puzzle quartet
race racer racket radio reed rhythm riddle rink round saxophone scale score seesaw sing
singer skate skateboard ski sled slide soccer solo song songbird sound stage stereo
strum swing symphony tag team tempo tennis toy trampoline tricycle trio trombone trophy
trumpet tuba tune ukulele verse viola violin vocal voice volley volleyball waltz whistle
xylophone
`,

  // Colors, shapes, sizes, textures & wholesome qualities
  qualities: `
amazing amber aqua bare beautiful beige big blue bright brisk bronze brown calm careful
certain cheerful clean clear clever close cloudy cold colorful comfy common cool copper
coral cozy creamy crisp curious curly cute daily damp dark darling deep delicate
different dim double dreamy dry dusty eager early easy electric emerald empty exact
excellent extra fair familiar fancy fast favorite fine firm flat fluffy foggy fond
fragrant free fresh friendly frosty full fun funny furry fuzzy gem gentle giant glad
gold golden good gorgeous grand grateful gray great green grey handy happy hard healthy
hearty heavy high hollow honest hot huge humble icy ideal ivory jolly joyful juicy kind
large last late leafy light likely little lively local lonely long loose loud lovely low
lucky lush magic main major maroon mellow merry middle mighty mild mini modest moist
mossy muddy musical narrow natural neat new nice nimble noisy normal northern okay old
older olive open orange ordinary oval pale pastel peaceful pink plaid plain pleasant
plush polite popular precious pretty price prompt proper proud pure purple quaint quick
quiet radiant rainy rapid rare raw ready real red regular ripe rosy rough round ruby
rustic safe salty sandy scarlet serene sheer shiny short shy silent silky silver similar
simple single sleek sleepy slender slight slim slippery slow small smart smooth snug
snowy soft solar solid solo special spicy splendid starry steady steep sticky stiff
still stony stormy straight strong sturdy sunny super superb sure sweet swift tall tame
tan tart tasty tender terrific thick thin tidy tight tiny tranquil trim tropical true
turquoise twin unusual upright useful usual vanilla vibrant violet vivid warm wavy
welcome western wet white wide wild windy wise wonderful wooden woolly yellow young
yummy
`,

  // Numbers, time, calendar & holidays (holidays only, no other religion)
  time: `
zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen
fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy
eighty ninety hundred thousand first second third fourth fifth sixth seventh eighth
ninth tenth eleventh twelfth half quarter dozen pair double triple once twice morning
midday noon afternoon evening twilight dusk night midnight sunrise sunset dawn hour
minute second moment time today tonight tomorrow yesterday week weekday weekend month
year season spring summer autumn winter january february march april may june july
august september october november december monday tuesday wednesday thursday friday
saturday sunday holiday birthday christmas easter halloween thanksgiving valentine xmas
yule
`,

  // Small feelings, pleasantries & everyday household nouns
  feelings: `
ahh awe bit block bravo bye calm cheer cheerful cheers comfort cozy curious delight dot
drop eager ease end enjoy excited exciting excuse fine fond glad glee good goodbye
goodnight gosh grateful greet greeting heap hello hey hi hooray hope hopeful hug humor
hunger hungry joy joyful kind kindness knot laugh laughter line loop love lovely luck
lucky lump merry mirth neat nice ooh pardon part peace peaceful piece pile please
pleasure point polite proud quiet relief rest safe sell shy sigh sleepy smile sold sorry
spot snug stack step stuff surprise sweet thanks thank thankful thrill tidy tired top
turn welcome whoa wish wonder wonderful wow yay yeah yum yummy
`
};

export const WORDS = new Set(
  Object.values(CATEGORIES)
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
);

const ORDINARY_ENDINGS = ["s", "es", "ed", "ing", "er", "est", "ly"];

const hasStem = (stem) => stem.length >= 3 && WORDS.has(stem);

// Short CVC words (like hat, hop, tap, pin, pet) double their consonant before -ed/-ing/-er/-est
// rather than taking a bare suffix (so "hat" + "ed" does not match "hated").
function isShortCVC(stem) {
  return stem.length <= 3 && /^[^aeiou]*[aeiou][bcdfghjklmnpqrstvz]$/.test(stem);
}

/** Check if one normalized lowercase token is allowed on the sky banner plane. */
export function wordOk(raw) {
  const w = String(raw || "").normalize("NFKC").toLowerCase().replace(/’/g, "'");
  if (!w) return false;
  // Plain numbers of 1 to 3 digits (0-999)
  if (/^\d{1,3}$/.test(w)) return true;
  // Direct allowlist hit (includes common irregulars and contractions)
  if (WORDS.has(w)) return true;

  // Possessive 's
  if (w.endsWith("'s")) {
    const base = w.slice(0, -2);
    return base.length >= 2 && (WORDS.has(base) || wordOk(base));
  }

  // Negative contraction n't
  if (w.endsWith("n't")) {
    const base = w.slice(0, -3);
    return WORDS.has(base);
  }

  if (!/^[a-z]+$/.test(w)) return false;

  // -ies / -ied / -ier / -iest / -ily -> -y
  if (w.endsWith("ies") && hasStem(w.slice(0, -3) + "y")) return true;
  if (w.endsWith("ied") && hasStem(w.slice(0, -3) + "y")) return true;
  if (w.endsWith("ier") && hasStem(w.slice(0, -3) + "y")) return true;
  if (w.endsWith("iest") && hasStem(w.slice(0, -4) + "y")) return true;
  if (w.endsWith("ily") && hasStem(w.slice(0, -3) + "y")) return true;

  for (const end of ORDINARY_ENDINGS) {
    if (!w.endsWith(end)) continue;
    const stem = w.slice(0, -end.length);
    const vowelSuffix = end === "ed" || end === "ing" || end === "er" || end === "est";
    if (hasStem(stem) && !(vowelSuffix && isShortCVC(stem))) return true;
    // Silent-e restoration (baked, making, nicer, largest)
    if (vowelSuffix && stem.length >= 3 && hasStem(stem + "e")) return true;
    // -le -> -ly (gently -> gentle, simply -> simple)
    if (end === "ly" && hasStem(w.slice(0, -1) + "e")) return true;
    // Doubled final consonant (dropped, running, bigger, hottest)
    if (
      vowelSuffix &&
      stem.length >= 3 &&
      stem[stem.length - 1] === stem[stem.length - 2] &&
      hasStem(stem.slice(0, -1))
    ) {
      return true;
    }
  }

  return false;
}

/** True only if the entire stitch consists of plain punctuation and allowed everyday words. */
export function planeOk(raw) {
  const s = String(raw ?? "").normalize("NFKC").replace(/’/g, "'").trim();
  if (!s) return false;
  // Reject any non-plain characters ($, @, #, %, /, _, *, <, >, etc.)
  if (/[^a-zA-Z0-9\s.,!?;:'"()—–-]/.test(s)) return false;
  const tokens = s
    .split(/[\s.,!?;:"()—–-]+/)
    .map((t) => t.replace(/^'+|'+$/g, ""))
    .filter(Boolean);
  if (!tokens.length) return false;
  return tokens.every((tok) => wordOk(tok));
}
