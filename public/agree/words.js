/* clause(n): the same number always says the same thing. what somebody wrote by hand is in written.js.
   everything between is put together here, out of halves that were written to go together. */
import { WRITTEN, HEADINGS } from "./written.js";

export const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
const hash = (n, salt = 0) => { let x = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(salt + 7, 0x165667b1); x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 13; return x >>> 0; };
const list = (s) => s.trim().split("\n").map((x) => x.trim());
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/* walks the whole of a list in a jumbled order before it comes round */
const pick = (a, k, salt) => { let step = 7 + (salt % 23); while (gcd(step, a.length) > 1) step++; return a[(k * step + salt) % a.length]; };
const join = (...p) => p.filter(Boolean).join(" ");
/* a family of clauses: a bank of firsts and a bank of seconds. k is how many times it's been asked */
const pair = (a, b, frame = join) => Object.assign((k, n, salt) => frame(pick(a, k, salt), pick(b, (k % a.length) + Math.floor(k / a.length), salt + 3)), { size: a.length * b.length, firsts: a });
/* the same, but the first time round each first goes out on its own */
const bare = (a, b, frame = join) => Object.assign((k, n, salt, tag) => {
  const first = k < a.length;
  return first && !tag ? pick(a, k, salt) : frame(pick(a, k, salt), pick(b, (k % a.length) + Math.floor(k / a.length) + b.length - 1, salt + 3));
}, { size: a.length * b.length, firsts: a });

/* ---------- 20 to 100: things start turning up ---------- */
const lend = pair(list(`
a phone charger
the good scissors
an umbrella
a biro
the stepladder
a jumper that was on the back of a chair
the tape
a mug
the only tea towel
a pair of reading glasses
the hole punch
a plaster
the big saucepan
a folding chair
the bike pump
a tupperware lid
the remote
somebody's lip balm
the measuring tape
a corkscrew
an adapter from a holiday
the nail clippers
a torch
the sellotape dispenser
a phone, to look something up
the cushion`), list(`
you may borrow it for as long as nobody is looking for it.
borrowing it makes you the last person who had it, permanently.
it comes back to the exact place or it has not come back.
the owner will say 'keep it' and mean 'don't'.
ask first. asking afterwards is called telling.
you may not lend it on to a third person, however nice they are about it.
if it was like that when you got it, say so before you use it, not after.
returning it warm is allowed. returning it sticky is not.
it will be wanted eleven seconds after you pick it up.
two people may not borrow it from each other in a circle.
you will be asked about it at the next big meal.
leaving it 'where they'll see it' is not returning it.`), (a, b) => `${a}: ${b}`);

const words2 = bare(list(`
'tidy' means you can't see it from the door.
'washed up' includes the baking tray. it has always included the baking tray.
'a quick question' means a question with a chair.
'i've started dinner' means a pan is out.
'on my way' means shoes are being considered.
'nearly finished' means a second wind is expected.
'leftovers' means food with a future. the future is short.
'sorry, go on' means both of you will now speak at once again.
'we'll see' means no, said slowly.
'just looking' means please stand slightly further off.
'somewhere safe' means lost, with confidence.
'i had a system' means do not move anything.
'it'll come to me' means it will come at twenty past three in the morning.
'a small slice' means two, separately.
'i'm listening' means start again from the beginning.
'early night' means a late night with good intentions.
'five more minutes' means fifteen, with the eyes shut.
'no offence' means brace yourself.
'i'll have a look' means i have looked, from here.
'it's in the post' means it is on a table near the door.
'whenever you're ready' means now would be lovely.
'we must have you round' means goodbye.
'i didn't want to bother you' means you are about to be quite bothered.
'it's probably nothing' means everyone sit down.
'long story' means a short story with a grudge in it.
'to be honest' means the next bit has been rehearsed.
'let me just find it' means four hundred photographs of the floor.
'it's not a big thing' means it is the size of a wardrobe.
'i've nearly got it' means do not offer to help.
'you first' means the doorway is now closed to both of you.
'i won't stay' means take your coat off them.
'is that new' means i have noticed and i have a view.
'we're not doing presents' means one of you is doing presents.
'have it, honestly' means watch my face while you do.
'home by nine' means home.
'i'm not fussed' means i am, a little, about one of them.
'leave it with me' means it will be left.
'something light' means a full meal, apologised for.
'we're nearly out' means we are out.
'it was like that' means it has been like that since shortly after i touched it.
'i'll text you' means a warm feeling and nothing further.
'can i be honest' means the first part was not.
'it's your choice' means choose correctly.
'the other one' means a third one nobody has mentioned.
'give me a hand' means both hands, and the back.
'in a sec' means after this bit.
'i barely touched it' means i touched it.
'we should go' means a further hour in the hall.
'it's fine, i'll do it' means watch.
'sort of' means no.
'have you lost weight' means hello.`), list(`
on sundays it means the opposite.
this applies to adults only. children mean what they say, at volume.
the definition is different in other people's houses.
you knew this already.
disputes go to whoever is older.
it has meant this since before you were born.
saying it twice does not strengthen it.
this is not negotiable, and yet.`));

const turns = pair(list(`
water the plant
take the bins out
say the meeting's over
open the window
ring about the noise the radiator makes
choose what to watch
drive
remember the card
break the silence in the lift
taste it and say if it needs salt
go and see what that bang was
tell them the fly's undone
change the toilet roll
start the conga
deal with the spider
answer the door in that
say it's getting late
get up and turn the big light off
say goodbye first on the phone
hold the ladder`), list(`
it has been your turn since wednesday.
doing it loudly does not count double.
you may pass, but only to somebody taller.
everybody will find somewhere else to look.
you will be thanked by no one and it will still count.
there is no rota. there is only a feeling in the room.
if you wait long enough it becomes a bigger job and is still yours.
you may trade it for one of equal awfulness.
announcing that you're about to do it is not doing it.
the last person did it wrong, and you are to say nothing.
you can't be made to. you can be looked at.
it is easier than it was in your head.`), (a, b) => `if it falls to you to ${a}: ${b}`);

const conduct = pair(list(`
hum the part of a song you don't know
say 'you look tired' as a greeting
start a story with 'you won't know him'
put an empty box back in the cupboard
clap when somebody drops a glass
read over a shoulder and then comment
explain the ending
sigh at a queue you joined on purpose
ask 'did you get my message' while holding your phone
leave one spoonful so as not to wash the dish
stand in a doorway to think
say 'i told you so' with your eyebrows
reply to all
take the seat next to the only other person on the bus
whistle indoors
begin eating while the other one is still fetching forks
call something 'the thing' and be upset when it isn't fetched
ask how long is left for a third time
move somebody's bookmark
say 'calm down' to anybody at all
crunch during the quiet bit
offer help after the heavy part
phone instead of saying it
do the voice`), list(`
unless everybody else has started.
, however strong the case.
more than once before lunch.
within earshot of anyone who cares.
, even if you have a very good reason, which you'll keep to yourself.
on a day that is already going badly for somebody.
, except when you are certain you're alone, and check.
in front of a visitor.
, on the grounds that you're allowed.
, if asked not to, and you will be asked not to.`), (a, b) => `you agree not to ${a}${b.startsWith(",") ? "" : " "}${b}`);

const rights = pair(list(`
leave a party without saying goodbye to the whole room
not know what you want to eat
keep a tab open since spring
laugh a little late
reread a message you sent, admiringly
eat standing up over the sink
say 'what' and then understand before they repeat it
sit in the parked car for a bit
own one drawer that makes no sense
change your order while they're writing it down
like the song everyone's sick of
go to bed before the guests have left your head
wear the same thing on tuesday
wave at a dog and not its person
keep the box the thing came in
pretend to look for your keys while you think
cross the room to straighten one picture
have no opinion about the new logo of anything`), list(`
this right does not carry over to next week.
you may not lend it to anybody.
use it gently.
somebody will mention it. let them.
it is yours as long as you don't explain it.
exercising it twice in a row is showing off.
nobody else has to like it.
it lapses at midnight and comes back at breakfast.
you don't need to tell us.
we'd do it too.
it has never once been challenged successfully.
there is a form. don't ask for the form.`), (a, b) => `you have the right to ${a}. ${b}`);

const events = pair(list(`
two people arriving in the same jumper
a wasp
a silence after a joke
the bottom of the bag splitting
somebody saying 'speech'
a smell nobody will own
the wrong name, said warmly, twice
a balloon nobody knows what to do with
a baby being handed to somebody unready
the good plates coming out
a dog under the table
an unexplained single shoe
the last bus going past early
two people thanking each other until it becomes a problem
a jar that will not open
somebody's phone playing something out loud
a knock while you're in the bath
the lights going out`), list(`
everybody is to look at the newest person.
somebody must say 'well' and stand up.
do nothing for a moment and see whether it goes.
the matter passes to whoever is nearest, who did not ask.
one person may take charge. it should not be the one who wants to.
put the kettle on. this fixes nothing and helps.
there will be two theories, and they will be about the past.
whoever laughs first has to explain.
pretend it is normal for as long as your face allows.
it becomes a story, and in the story you handled it.`), (a, b) => `in the event of ${a}, ${b}`);

/* ---------- 100 to 400: the lawyer's tired ---------- */
const said = list(`
you may carry on as you were.
nobody has to do anything about it.
the answer is still no, but kindly.
this shall be read in a flat voice.
it is somebody else's job until proven yours.
the biscuit provisions remain in force.
you are presumed to have meant well.
we withdraw the word 'forthwith'.
the matter is to be slept on.
two wrongs make a long afternoon.
any remaining soup goes to the tired party.
the thing is to be put back where it lives.
a shrug is accepted as a signature.
whoever noticed it now owns it.
all of this is to be done sitting down.
the deadline is the day somebody asks.
no further questions will be encouraged.
the window stays how it was.
you may round up.
this counts as having talked about it.
an apology sent late is still sent.
we are all to pretend that was on purpose.
everyone gets one go.
the lid goes on loosely, at the next person's risk.`);
const because = list(`which we regret|which you skipped|which was a good one|which i no longer understand|and only on weekdays|as far as anybody can tell|whatever it said|which contradicts this, bravely|which was written after lunch|if you can find it`.replaceAll("|", "\n"));
const openers = ["subject to %,", "notwithstanding %,", "further to %,", "despite %,", "having regard to %,", "as threatened in %,"];
const refs = Object.assign((k, n) => {
  const back = 3 + hash(n, 11) % Math.max(1, n - 8);
  return `${openers[k % openers.length].replace("%", `${num(back)}, ${pick(because, k, 4)}`)} ${pick(said, k + Math.floor(k / 24), 9)}`;
}, { size: Infinity });

const unused = bare(list(`
'forenoon' means the part of the morning when you still believe in the day.
'hereinafter' means from now on, or until lunch.
'the premises' means here, and also the bit of pavement you can see from here.
'a sundry' means one small item of no fixed purpose.
'the undersigned' means whoever was left holding the pen.
'the aforementioned' means him again.
'force majeure' means it rained.
'a fortnight' means two weeks that nobody counted.
'the incumbent' means the cat on the thing you need.
'an instrument' means a spoon, if a spoon is all there is.
'the vendor' means a machine with one packet stuck.
'a chattel' means anything you'd be sad to see on the pavement.
'quorum' means enough people that somebody can be blamed.
'mutatis mutandis' means you know what i mean.
'the estate' means everything in the second drawer.
'indemnify' means to say 'don't worry, that was my fault' before anyone has checked.
'good faith' means you did look, but not very hard.
'bad faith' means you knew where it was the whole time.
'material breach' means you used the good towel.
'due diligence' means reading the back of the packet.
'the counterparty' means the person at the other end of the sofa.
'perpetuity' means longer than the guarantee.
'best endeavours' means one real try and a sit down.
'reasonable endeavours' means the sit down.
'without prejudice' means i'm going to say something and then not have said it.
'the schedule' means a list we intend to write.
'consideration' means letting somebody finish.
'a lien' means keeping their casserole dish until they ask about yours.
'the lessee' means whoever is on the floor doing a jigsaw.
'hitherto' means up to the biscuit.
'whereas' means hang on.
'heretofore' means before all this.`), list(`
it does not appear anywhere else in this document.
i will not be using it.
we have never needed it until now, and we don't now.
this was looked up once.
pronounce it how you like.
it sounded better out loud.
please don't use it on me.`));

const sits = pair(list(`
the person who hums
whoever has the loud keyboard
the one with the desk fan
anybody eating crisps
the person who says 'bless you' from across the room
the one who knows where the spare bulbs are
whoever brought the plant and then left it
the person who takes calls standing up
anyone with a lucky pen
the one who is always cold
whoever is always warm
the person who laughs before the end
the quiet one with the excellent sandwiches
anybody who says 'right' and slaps their knees
the person who prints things to read them
whoever owns the single slipper
the one who knows your birthday
the person who is about to move house and will tell you`), list(`
sits near the door, for everybody's sake.
sits by the window and is responsible for it.
sits with their back to the clock, at their own request.
sits wherever they like, because nobody wants the argument.
sits next to the radiator until march.
sits opposite their opposite.
sits where they can be found but not reached.
sits at the end, and passes things.
sits under the vent and has stopped mentioning it.
sits between two people who aren't speaking, and hasn't been told.
sits on the chair with the lever nobody touches.
sits by the biscuits, on trust.`));

const soup = bare(list(`
soup made on sunday is assumed to be still going on tuesday.
a soup with a skin on it is closed for business.
'there's soup' is an offer, a warning and an apology.
soup may be eaten from a mug by a person who has given up in a nice way.
bread brought to soup becomes the property of the soup.
nobody may say what's in it until everybody has had some.
the last bowl is mostly lentil, by operation of law.
a soup that was meant to be something else keeps its new name.
croutons are a promise. do not mention them unless you have them.
soup carried across a room has right of way.
a person blowing on a spoon may not be asked anything.
tasting from the pot with the serving spoon is done alone or not at all.
'it needs something' is not help.
soup that has been frozen without a label is a surprise, and surprises are binding.
a second bowl is evidence, and the cook may rely on it.
the flask was always going to leak.
a soup may be reheated twice. the third time it is stock.
whoever lifts the lid must report.
if it's green, someone will ask. answer 'green'.
the ladle is never where the soup is.
soup offered twice may be refused once.
a pot left on the step is returned with something in it.
the person who salts last is responsible for the salt.
pea soup has no right of appeal.
soup is not to be announced more than ten minutes early.
a ladle handed over is a duty accepted.
soup eaten standing up was eaten, and need not be mentioned.
whoever says 'just a little' receives a normal bowl.
the skin belongs to the maker.
noodles that leave the bowl are no longer the soup's concern.
a soup may be improved by waiting. the eater may not.
leftover soup takes the shape of the only free container.
nobody owns the recipe, least of all the person who wrote it down.
a tomato soup near a white shirt is put on notice.
stirring somebody else's soup requires an invitation.
broth is soup that is keeping its options open.`), list(`
see the soup already mentioned.
this has been litigated at some length, at our table.
no exceptions, except broth.
i had a cheese sandwich while drafting this.
the other side did not turn up to argue.
minestrone is exempt and knows why.
this survives termination.
initial here, then eat.`));

const warrant = bare(list(`
you have at least once waved back at somebody who was waving past you
you know which of your cupboard doors doesn't shut
you have never fully finished a tube of anything
you have walked into a room and left it none the wiser
you have nodded at a name you should have known
you are not completely sure what day the bins go
you have said 'you too' to a waiter who wished you a nice meal
you have practised a phone call and then got voicemail
you have an item you are keeping in case, and no idea of what
you have laughed at something you didn't hear
you meant to water it
you have hidden from the door with the television still on
you have typed a long reply and deleted it for 'ok'
you still think about the thing you should have said
you have pushed a door that said pull, while somebody watched
you have been wrong about a song lyric for years
you know exactly where one of your other gloves is
you have turned the radio down to see better
you have saved a box of chocolates for later and found it later than that
you have waved a wasp away with dignity, briefly
you have said 'i know' before finding out what
you have held a door and then had to hold it for eight more people
you have a password with a former pet in it
you have rehearsed being surprised
you have checked the fridge, shut it, and checked again in case
you have carried every bag in one go to prove something
you have put a lid on the wrong pot and persisted
you have replied to a question nobody asked you
you once clapped at the wrong moment and have not forgotten
you have stepped over the thing on the stairs more than twice
you have sat on a remote and blamed the television
you have looked for your glasses through your glasses
you have pretended the photo was lovely
you have agreed to plans in a season that seemed far away
you have said goodbye and then walked the same way
you have eaten the last one and left the packet`).map((x) => `you warrant that ${x}.`), list(`
and you stand by it.
and you would do it again.
to the best of your knowledge, which we've seen.
and you'll say nothing about ours.
or you are not telling the truth, which is also covered.
and nobody was hurt.
more than once, if we're honest, and we are being.
and this is the first time anyone has asked.
and it went better than you remember.
in which respect you are like everybody on the schedule.`), (a, b) => `${a.slice(0, -1)}, ${b}`);

const doubt = bare(list(`
a jacket over the shoulders is not being worn
a biscuit broken in two is one biscuit when counted and two when eaten
a nap taken by accident is a nap
going to 'check something' and staying there is leaving
reading this far is not the same as agreeing
it is possible to be both early and in the wrong place
a thing put on the stairs is not on its way upstairs
thinking about replying is not replying
the pile is not a filing system, even if you can find things in it
a list with one item already crossed off was written afterwards
saying 'i'm not hungry' does not protect your chips
an open book face down counts as being read
a cancelled plan is a present
one sock is not a pair, whatever it has been told
the dog did not say you could
assembling it wrong and calling it finished is finishing it
a tin with no label is not a mystery you may solve alone
standing near the washing up is not doing it
a biscuit eaten over the bin still happened
the second alarm was never a serious offer
a towel on the floor has not been hung up by being looked at
'i was about to' is not a time
food off somebody else's plate counts as yours once it's swallowed
a walk to the shop for one thing may return with nine
an apology with 'but' in it is two things
closing your eyes on the sofa is going to bed, badly
telling the story again does not improve your part in it
a plant with one green leaf is alive
the last step is there whether or not you believed in it
saying a thing to the dog does not count as telling anyone
an empty jar kept for jam is an empty jar
a shirt worn once is neither clean nor dirty and lives on the chair`).map((x) => `for the avoidance of doubt, ${x}.`), list(`
this has always been so.
please stop asking.
i can't believe it needs saying, and it did.
we've had it checked by someone who was there.
the other view is noted and not shared.
it was agreed on a train.
there's a diagram, but not here.
both parties are now looking at their shoes.
and that goes for the weekend.
that is the whole of the clause.`));

const tired = bare(list(`
i have lost my place and will continue from a different one.
the following has been agreed by everyone who was still awake.
this clause replaces a longer and worse clause.
please take the next part as read. somebody should.
there was an objection to this, from me, and i overruled it.
i'm numbering these by feel now.
if you're still checking these, you're the only one, including me.
this was going to be in latin.
the parties have stopped calling each other 'the parties' over lunch.
i've put this in so the page doesn't look thin.
an earlier draft of this made somebody cry. it was the margins.
there's a comment in the file here that just says 'really'.
i asked whether we needed this. nobody looked up.
here i had written 'and so on'. and so on.
this clause was requested by somebody who has since left the room.
i have been told to define 'clause'. i decline.
there was a clause here about umbrellas. somebody borrowed it.
the next few are all from the same afternoon.
i've read this one back and i can't fault it, or follow it.
this is the clause i'd like to be remembered for. it isn't much.
i have started using the small chair.
by order of nobody in particular, this stands.
a colleague suggested a diagram. we no longer speak of it.
i had the wording for this in the bath.
this one's for my mother, who asked what i do.
the margin here says 'lunch?'.
everything above was proofread by a man with somewhere to be.
i've stopped numbering in roman.
this has been moved up from further down, where it was no better.
we tried this as a song.
i'm told people skip these. hello to whoever didn't.
two of us wrote this and neither will say which half.`), list(`
carry on.
no action is required.
initial nowhere.
we move on with dignity.
you didn't see that.
see the next one, which is better.
it won't come up again.
i'm going to get a biscuit.
thank you for your patience, which is doing well.
this has the force of a suggestion.`));

/* ---------- 400 to 1,500: somebody else is typing ---------- */
const sky = bare(list(`
it's drizzling.
a cloud like a loaf.
the streetlamps came on one at a time.
there's a gull walking about as if it's been asked in.
the rain's gone sideways.
somebody's car alarm, briefly.
the sky's gone the colour of an old vest.
a plane, very high, not for us.
the windows across the road are yellow now.
a carrier bag is crossing the car park on its own.
it's stopped. no. it hasn't.
fog. can't see the far wall.
a man with an enormous plant went by.
wind in the gutter.
there's a bit of pink left over there.
something ticked.
a fox, or a very confident cat.
the bin lid lifted and thought better of it.
one star. it might be a crane.
puddles with lights in.
it smells of rain on warm paving.
the trees are doing a lot.
someone's having chips.
an ice cream van, far off, in this.
the moon's behind the chimney.
a bicycle with no lights and great belief.
frost on one car and not the others.
thunder, or a wheelie bin.`), list(`
anyway.
thought you should know.
you can't see it from there.
i'll keep an eye on it.
not that it matters to the terms.
lovely, really.
i may have imagined that.
there it goes.
write it down if you like.
still.`));

const indoors = bare(list(`
the radiator just said something.
the kettle's gone cold again.
someone's chair is still turned out, as if they'll be back.
something in the next room woke up, did nothing, and went back off.
i found the teaspoon.
there's a single glove on the stairs.
the clock in here is four minutes fast and proud of it.
i've eaten the emergency biscuit.
the plant's leaning at me.
my tea has a skin.
one of the lights is humming.
i opened the soup drawer by mistake.
the fridge shuddered.
i've got one shoe off.
somebody's drawn a horse on an envelope, i think.
the chair squeaked and i apologised to it.
somebody's cardigan is keeping their place.
the tap's counting.
i've arranged the pens by how much i like them.
my foot's gone to sleep.
there's a button in the saucer. not mine.
the floorboard by the door has opinions.
someone's left half a crossword.
the clock ticked twice as if catching up.
the tea towel's on the floor. it can stay.
i've opened a window and regretted it.
a paperclip chain. somebody was bored before me.
the chair goes round. i've checked.
the door does that on its own.
there was one crisp left. was.
i've written your number down. this one.
the other lamp's better.`), list(`
don't mind me.
carrying on.
that's that.
i thought it was you.
not in the job description.
it's fine.
i'll mention it to nobody.
where were we.
no idea whose.
tell me if i'm going on.`));

const asides = bare(list(`
are you comfortable.
have you eaten.
this is a short one.
i've stopped reading the earlier ones.
what's it like at your end.
i type with two fingers. you may have noticed.
that last one came out well.
i don't think this is legally anything.
you scroll nicely.
i've no idea how long this is.
did you hear that.
my back's gone.
i keep wanting to sign off.
if there's a rule, i don't know it.
do you ever just look at a wall.
i'd make you a tea if i could reach.
some of these are just me now.
he wrote 'see above' a lot. i don't.
you're allowed to blink.
i'm saving the good ones.
i can see the edge of the desk and nothing wrong with it.
no one's coming to check these.`), list(`
no need to answer.
there.
next one.
sorry.
you know how it is.
i'll carry on.
only asking.
as you were.
don't put that in.`));

const binding = pair(list(`
you may yawn
you can lean back
hats may be removed
shoes are optional from here
you may hum
it is now acceptable to have your feet up
a blanket is permitted
you can read the next few lying down
slippers count as dressed
snacks are no longer declared
you may talk to the screen
one eye may be closed
socks are a personal matter
the good biscuits may now be opened
you may put your glasses on your head
sighing is free
you can leave that cup where it is
a second cushion is allowed`), list(`
that's in the terms now.
until further notice.
i've decided.
it's late enough.
nobody's about.
i won't say anything.
if you keep it to yourself.
from this line down.
for the rest of the evening.
and about time.`), (a, b) => `${a}. ${b}`);

/* ---------- 1,500 on: quiet, kind, a bit strange ---------- */
const may = bare(list(`
you can read this one slowly.
you don't have to remember any of it.
you may think about nothing until the next number.
you can let the next one wait.
you are not behind on this.
you can rest your thumb.
you may look up from the page and come back, or not.
you needn't be good at this.
you can leave the message until tomorrow.
you may stay exactly as you are.
you don't owe this page an ending.
you can stop holding your shoulders up there.
you may breathe out. there's time.
you can be undecided for a while longer.
you don't have to make anything of today.
you may keep scrolling for no reason whatever.
you can forgive yourself the small one first.
you needn't finish the cup.
you may close your eyes for one clause. we'll hold your place.
you can go to bed in the middle of things.
you don't have to be anybody's idea of busy.
you may miss something.
you can change your mind without telling the room.
you needn't have an answer by the bottom. there isn't one.`), list(`
it's allowed.
we won't count it.
this one's on us.
nothing here will mind.
people do.
there's no rush on it.
that's in the terms now.
the rest can wait in the drawer.
it was always allowed, as it turns out.
take the long way if you like.`));

const somewhere = pair(list(`
somewhere a kettle is just clicking off
somewhere a child is explaining a very long dream
somewhere two old friends are not saying anything, comfortably
somewhere a dog has turned round three times and lain down
somewhere the last bus is waiting a moment for a runner
somewhere someone has found the other glove
somewhere a window has been left open for a cat
somewhere bread is proving under a cloth
somewhere a person is humming while they fold things
somewhere a light has been left on in a hall on purpose
somewhere a jigsaw has one piece to go
somewhere a letter is being started again, more gently
somewhere a person who was worried has just been rung
somewhere the tide is going out without telling anyone
somewhere a plant nobody expected has flowered
somewhere a grandmother is pretending to lose at cards
somewhere a snail is nearly across
somewhere the washing has dried
somewhere a choir is one person short and singing anyway
somewhere a man is putting a blanket over somebody asleep
somewhere a lost hat is sitting on a post, waiting
somewhere soup is being kept warm for a late arrival
somewhere a shopkeeper is turning the sign round
somewhere a boat is knocking softly against its post`), list(`
and it has nothing to do with you, which is restful.
and you may picture it.
while you read this.
and nobody is writing it down, except here.
and it will be all right.
right about now.
as usual.
and that's the whole news.
with no thought of the time.
and you'd like it there.`), (a, b) => `${a}, ${b}`);

const allright = pair(list(`
not to know what you're for yet
to have liked a day for one small thing in it
to be the one who goes home early
to miss somebody at an odd moment
to have kept something broken because of who gave it
to be pleased with a very ordinary lunch
to have no news when asked for it
to start the same book again
to want the same walk as yesterday
to have cried at an advert
to talk to the plant
to be slow to come round to things
to have left it too late for some things and not for others
to enjoy being the only one awake
to not have a favourite
to feel better for no reason you can find
to still be cross about something tiny
to wave at trains
to have nothing to show for an afternoon
to like your own company more than you let on
to be quiet at a table and glad to be at it
to keep the voicemail`), list(`
most people do, and don't say.
it has been looked into.
we'd put it higher up if anybody read that far.
nothing needs doing about it.
somebody else is doing it tonight as well.
you can leave it there.
that isn't a fault.
it may even be the point, but we won't push it.
you'll get no argument here.
it's a good sign, if anything.`), (a, b) => (hash(a.length, b.length) & 1 ? `${a} is all right. ${b}` : `it is all right ${a}. ${b}`));

const kept = pair(list(`
we kept you the corner piece
there's a chair by the window that's nobody's
the last page isn't coming, so we've put the kettle on
we saved you a dry bit of bench
the fox came back
the car park's empty now and looks enormous
the lamp has a moth who is doing fine
someone drew a small boat in the margin and didn't sign it
it has stopped raining and the gutter hasn't heard
the biscuit tin was not empty after all
we've turned the big light off
the heating has one more tick in it
there's a coat here if you're cold
the pressed flower from earlier was a daisy
the stapler says nothing, and means it kindly
it's nearly light at one edge`), list(`
for when you want it.
no need to get up.
thought you'd want to know.
it'll still be here.
help yourself.
nothing else to report.
we liked having someone to tell.
stay as long as that takes.
that's all this one is.
mind how you go, when you go.`), (a, b) => `${a}. ${b}`);

const was = pair(list(`
the way a house sounds when somebody else is making breakfast
the first mouthful when you hadn't known you were hungry
a bed with clean sheets
being driven home half asleep
a noise stopping that you hadn't known was bothering you
a bath that was exactly the right heat
finding a note you wrote to yourself that was encouraging
the walk back after saying the difficult thing
an old friend's laugh, unchanged
rain when you're already in
a parking space right outside
a jumper warm off the radiator
somebody remembering how you take it
the last bit of something you made yourself
a long table with the plates not cleared yet
a phone call that was only good news
the smell of an orange in a cold room
being wrong about how bad it would be`), list(`
you have had that. it counts.
there will be another one.
we have nothing to add to it.
hold on to it for a clause or two.
it was not on any list at the time.
you needn't have earned it.
nobody can take that one back off you.
it happens more than gets reported.
that was a good one.
we hope somebody noticed for you.`), (a, b) => `${a}. ${b}`);

const small = bare(list(`
the light has moved a few inches along the wall.
a moth has found the lamp and seems pleased.
the floor is cool if you'd like something cool.
there is a smell of toast from a long way off.
the clock can't be heard unless you try.
one curtain is moving, slowly, in and out.
a cup has left a ring and nobody minds.
the kettle is full, for later.
somebody's socks are warming on the radiator.
the rain has settled into something you could sleep to.
a book is open where it was left, still waiting.
there's one window lit across the way, and it waved. probably.
the fridge has stopped, and you can hear how quiet it was all along.
a cat walked through and did not stop for us.
the last of the washing up can see itself in the window.
there is half an orange on a plate.
the stairs have finished creaking.
a train, a long way off, taking people home.`), list(`
it was like that yesterday too.
we thought you'd want one small thing.
no action is required.
that's all that's happening.
it can stay like that.
you're welcome to it.
we checked twice, gently.
it isn't going anywhere.
nobody has to see it but you.
there, that's one.`));

/* which families work a stretch. each gets one go in every round, in a jumbled order */
export const ERAS = [
  { from: 1, to: 100, families: [lend, words2, turns, conduct, rights, events] },
  { from: 100, to: 400, families: [refs, unused, sits, soup, warrant, doubt, tired, conduct, words2] },
  { from: 400, to: 1500, families: [sky, indoors, asides, binding, sky, indoors, asides] },
  { from: 1500, to: Infinity, families: [may, somewhere, small, allright, kept, was] }
];
const FAMILIES = [...new Set(ERAS.flatMap((e) => e.families))];
export const eraOf = (n) => ERAS.findIndex((e) => n >= e.from && n < e.to);

/* the round n is in, and which family gets it */
function turn(n, era) {
  const F = era.families.length, i = n - era.from, round = Math.floor(i / F);
  const order = (r) => { const a = [...Array(F).keys()]; for (let j = F - 1; j > 0; j--) { const s = hash(r, j + era.from) % (j + 1); [a[j], a[s]] = [a[s], a[j]]; } return a; };
  const now = order(round);
  /* never the same family either side of a round */
  if (round > 0) { const last = order(round - 1)[F - 1]; if (era.families[now[0]] === era.families[last]) [now[0], now[1]] = [now[1], now[0]]; }
  const at = now[i % F], family = era.families[at];
  /* how many goes this family's had before, counting rounds where it's in twice */
  const times = era.families.filter((f) => f === family).length, nth = now.slice(0, i % F).filter((x) => era.families[x] === family).length;
  return { family, k: round * times + nth + (era.from === 100 && ERAS[0].families.includes(family) ? 18 : 0), per: F / times };
}
/* once a quiet family has said everything it has, it says one of its own and then one of somebody else's */
const sentence = (family) => family.firsts.map((x) => (family === somewhere ? `${x}.` : family === allright ? `it is all right ${x}.` : family === was || family === kept || family === binding ? `${x}.` : x));
let others = null;
function twice(family, k, salt) {
  others ||= new Map([ERAS[2], ERAS[3]].flatMap((e) => [...new Set(e.families)].map((f) => [f, [...new Set(e.families)].filter((o) => o !== f).flatMap(sentence)])));
  const own = sentence(family), rest = others.get(family), q = Math.floor(k / own.length);
  /* a different place to start in the others for each of its own, so neighbours don't say the same thing */
  return q < rest.length ? `${pick(own, k, salt)} ${rest[(hash(k % own.length, salt) + q) % rest.length]}` : null;
}
function made(n) {
  const era = ERAS[eraOf(n)], { family, k, per } = turn(n, era), salt = FAMILIES.indexOf(family) * 5 + 1;
  if (!(k >= family.size)) return family(k, n, salt, eraOf(n) === 1 && n % 10 === 4);
  const more = eraOf(n) >= 2 && twice(family, k - family.size, salt);
  if (more) return more;
  /* a very long way down. it's been round everything. it says so, with a number, so it's still not word for word */
  return `${family(k % family.size, n, salt)} (as at ${num(n - Math.round(family.size * per))}, more or less.)`;
}

export function clause(n) {
  const w = WRITTEN[n];
  if (w === undefined) return { n, text: made(n), parts: [] };
  return Array.isArray(w) ? { n, text: w[0], parts: w.slice(1) } : { n, text: w, parts: [] };
}
export const plain = (n) => { const c = clause(n); return [c.text, ...c.parts.map((p, i) => `${num(n)}.${i + 1} ${p}`)].join(" "); };
export const heading = (n) => HEADINGS[n] || "";
