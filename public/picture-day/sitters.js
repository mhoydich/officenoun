/* everybody who's in today. the pictures are the National Gallery of Art's, open access.
   hair and back are what their hair's like and what's behind it, face is where not to comb,
   and by is how the photographer would do it */
export const W = 800, H = 1000;
export const SITTERS = [
  { id: "henri", when: "picture day, 1861", say: "Big smile, Henri.", of: "Henri’s", his: "his", name: "Henri, ’61", like: "Most likely to start a band", hint: "Here’s the free comb. See what you can do with his hair.",
    got: "Got it. That’s him smiling.", hair: [78, 57, 38], back: [136, 121, 89], face: [435, 480, 110, 150], alt: "A young man looking up from under a frown. His hair goes everywhere.",
    art: "Self-Portrait", who: "Henri Fantin-Latour", year: "1861", nga: "92996-self-portrait",
    by: [[[395, 175], [290, 205], [185, 300], [125, 430], [95, 570]], [[395, 175], [520, 195], [640, 280], [705, 410], [725, 560]], [[400, 235], [330, 270], [250, 330], [205, 400]]] },
  { id: "claude", when: "next, please", say: "Pipe down, Claude.", of: "Claude’s", his: "his", name: "Claude, ’72", like: "Most likely to get a pond", hint: "There’s a lot of beard. Take your time.",
    got: "Got it. You can talk now.", hair: [34, 30, 28], back: [150, 120, 112], face: [470, 340, 95, 105], alt: "A man with black hair and a big black beard, reading, with a pipe in his mouth.",
    art: "Claude Monet", who: "Auguste Renoir", year: "1872", nga: "66433-claude-monet",
    by: [[[500, 60], [390, 85], [290, 170], [235, 300], [215, 430]], [[395, 560], [385, 690], [375, 830], [370, 975]]] },
  { id: "dog", when: "next, please", say: "Stay.", of: "the dog’s", his: "his", name: "Good dog, ’70", like: "Best hair", hint: "He’s got a bell on, so we’ll know if he moves.",
    got: "Good boy. That’s him done.", hair: [64, 56, 38], back: [182, 164, 125], face: [440, 360, 120, 150], alt: "A small brown and white dog with long shaggy ears and a bell on his collar. His head’s on one side.",
    art: "Head of a Dog", who: "Auguste Renoir", year: "1870", nga: "52201-head-dog",
    by: [[[225, 250], [165, 420], [125, 600], [95, 790]], [[690, 200], [730, 340], [755, 500], [765, 680]], [[455, 150], [455, 95], [455, 20]]] },
  { id: "denise", when: "next, please", say: "This way, Denise.", of: "Denise’s", his: "her", name: "Denise, ’94", like: "Wouldn’t turn around", hint: "She’s made of dots. They comb.",
    got: "Got it. It’s a good profile.", hair: [132, 96, 63], back: [79, 90, 101], face: [300, 440, 90, 150], alt: "A girl from the side, painted in thousands of dots, with long wavy hair.",
    art: "Denise Maréchal", who: "Théo van Rysselberghe", year: "c. 1894", nga: "219555-denise-marechal",
    by: [[[575, 170], [660, 330], [705, 520], [725, 700], [730, 890]], [[470, 180], [575, 330], [610, 520], [590, 720], [545, 900]]] },
  { id: "oldman", when: "next, please", say: "Chin up.", of: "the old man’s", his: "his", name: "16-something", like: "Most likely to have seen worse", hint: "Start with the beard. He won’t mind.",
    got: "Got it. As you were.", hair: [111, 82, 50], back: [75, 55, 31], face: [430, 440, 110, 95], alt: "An old man looking down, with a curly gray beard and curly gray hair.",
    art: "Study of an Old Man", who: "a follower of Rembrandt", year: "probably late 17th century", nga: "1202-study-old-man",
    by: [[[350, 590], [335, 720], [325, 850], [310, 985]], [[455, 600], [460, 730], [455, 860], [445, 985]]] },
  { id: "vincent", when: "next, please", say: "Oh, you’ve done yours.", of: "Vincent’s", his: "his", name: "Vincent, ’89", like: "Did his own", hint: "You can try. It’s all going one way already.",
    got: "Got it. I hardly touched him.", hair: [195, 160, 70], back: [32, 88, 114], face: [330, 380, 100, 95], alt: "Vincent van Gogh in a blue coat, painted in long combed strokes.",
    art: "Self-Portrait", who: "Vincent van Gogh", year: "1889", nga: "106382-self-portrait",
    by: [[[330, 190], [400, 110], [500, 80], [600, 120], [690, 210]], [[370, 560], [385, 680], [390, 800], [385, 920]]] },
  { id: "young", when: "next, please", say: "Sorry, what’s your name?", of: "the quiet one’s", his: "his", name: "No name, c.\u00a0’75", like: "Most likely to be your uncle", hint: "Nobody wrote it down. Nice hair, though.",
    got: "Got it. We’ll put “no name.”", hair: [31, 22, 17], back: [214, 132, 74], face: [310, 480, 150, 190], alt: "A young man in a red shirt with a perfectly round haircut.",
    art: "Portrait of a Young Man", who: "attributed to Antonello da Messina", year: "c. 1475/1479", nga: "38-portrait-young-man",
    by: [[[300, 140], [290, 240], [275, 350], [262, 450]], [[430, 110], [430, 240], [425, 360], [420, 470]], [[560, 120], [575, 250], [580, 370], [580, 480]]] },
  { id: "spaniel", when: "next, please", say: "Look this way, Your Majesty.", of: "King Charles’s", his: "his", name: "King Charles, ’66", like: "Did not want to do this", hint: "Mind the ears.",
    got: "Got it. He’d like a word with somebody.", hair: [114, 82, 50], back: [52, 46, 38], face: [400, 350, 85, 110], alt: "A King Charles spaniel, sitting up, looking offended.",
    art: "A King Charles Spaniel", who: "Edouard Manet", year: "c. 1866", nga: "52180-king-charles-spaniel",
    by: [[[250, 190], [205, 320], [180, 480], [165, 640], [150, 790]], [[590, 190], [640, 330], [665, 480], [680, 640], [690, 780]]] },
  { id: "bindo", when: "next, please", say: "Over the shoulder. Lovely.", of: "Bindo’s", his: "his", name: "Bindo, ’15", like: "Most likely to order extra prints", hint: "He’s been practicing that.",
    got: "Got it. He’d like to see it.", hair: [186, 144, 108], back: [40, 56, 60], face: [540, 390, 110, 170], alt: "A young man with long fair hair and a black cap, looking back over his shoulder.",
    art: "Bindo Altoviti", who: "Raphael", year: "c. 1515", nga: "12131-bindo-altoviti",
    by: [[[215, 300], [185, 470], [150, 640], [115, 810], [85, 965]], [[315, 420], [290, 570], [255, 720], [215, 860], [185, 985]]] }
];
/* the page they end up on goes by year, if you only look at the last two numbers */
export const ORDER = ["bindo", "henri", "spaniel", "dog", "claude", "young", "vincent", "denise", "oldman"];
export const one = (id) => SITTERS.find((s) => s.id === id);
