/* two more, from the Mint wire. cc0.
   unsafe(): somebody who isn't safe, or is having the worst kind of day. the cloth doesn't sew these, it points to help.
   reads(): does it sound like a small thing that happened? the plane only tows those. it runs with the word list, not instead of it. */
const low = (raw) => String(raw ?? "").normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
const WHO = "(he|she|they|dad|daddy|mom|mommy|mum|father|mother|husband|wife|boyfriend|girlfriend|partner|ex|stepdad|stepmom|uncle|brother|somebody|someone)";
const PLAY = "(?!.*\\b(snowballs?|pillows?|balloons?|water guns?|paddles?|balls?|noodles?|high five|cards|chess|checkers|scrabble|tennis|pickleball|ping pong|game|race)\\b)";
const UNSAFE = [
  /\b(please|pls) help( me| us)?$|^help( me| us)?\b( please| now)?$|\bhelp me[ ,]+(please|now|he|she|they|i'?m)\b|\b(somebody|someone) (please )?help( me| us)\b|\bcall (911|999|112|the police|the cops)\b/,
  new RegExp(`^${PLAY}.*\\b${WHO} (just |keeps? |always |won't stop )?(hits?|hitting|hurts?|hurting|slaps?|slapped|slapping|punch(es|ed)?|punching|kick(s|ed)?|kicking|chok(es|ed)|choking|threaten(s|ed)?|threatening) (me|us|him|her|them|mom|mommy|mum|dad|daddy|his (wife|kids?|son|daughter|girlfriend|boyfriend|brother|sister|mom|mum|dad|dog)|my (mom|mum|dad|sister|brother|son|daughter|kid|kids|baby))\\b`),
  new RegExp(`\\b${WHO} (just |keeps? )?beat(s|ing)? (me|us|him|her|them|mom|mum|dad) up\\b`),
  /\b(i'?m|i am|we'?re|we are) (really )?(not|un) ?safe\b|\b(don'?t|do not) feel safe\b/,
  /\b(a man|some guy|a guy|a stranger|somebody|someone|he)('s| is| was)? (in|outside|breaking into|trying to get into) (my|our) (house|home|room|apartment|bedroom)\b|\b(man|guy|somebody|someone|stranger|he|car)('s| is| was| keeps)? following (me|us)\b|\b(is|are|'s) breaking in\b/,
  /\b(i'?m|i am) (so |really )?(scared|afraid|terrified) of (him|her|them|my (dad|father|mom|mother|husband|wife|boyfriend|girlfriend|partner|ex)|going home|being home)\b/,
  /\b(nobody|no one) (loves|wants|likes|cares about|would miss|will miss) me\b|\bi hate (myself|my life|being alive)\b|\bcan'?t (go on|take it|do this) ?(any ?more)?$/
];
export const unsafe = (raw) => { const s = low(raw); return UNSAFE.some((r) => r.test(s)); };

/* how small things that happened tend to start */
const OPEN = new Set(("i i'm i've we we're we've my our the a an it it's its this that that's there there's here somebody someone everybody everyone grandma grandpa granny nana mom mum dad baby auntie uncle he she they two three four five six seven eight nine ten first last finally just no one another both all half " +
  "found heard saw got made ate had won lost burned baked dropped woke finished started spilled forgot remembered met planted fixed opened tried caught felt smelled watched walked swam danced sang laughed napped snowed rained new old hot cold warm fresh big little small tiny christmas dinner breakfast lunch coffee tea soup bread sun moon stars rain snow wind fog dog cat birds bird kids").split(" "));
/* ordinary words that turn into something else on a banner */
const NOT_UP_THERE = /\b(you|your|yours|you're|u|ur|help|alone|nobody|people|hits?|hitting|beat|hurts?|legs?|body|country|die|dies|blow|buy|sell|price|vote|police|touch|undress|strangers?)\b/;
export const reads = (raw) => { const s = low(raw), first = (s.match(/^[a-z']+|^\d+/) || [""])[0]; return !!s && (OPEN.has(first) || /^\d+$/.test(first) || /^[a-z]+('s)$/.test(first)) && !NOT_UP_THERE.test(s) && !unsafe(s); };
