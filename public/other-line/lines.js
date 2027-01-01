/* five lines, six people in each, and nobody knows how long anybody's going to take. nothing here knows which line's yours */
export const LINES = 5, DEEP = 6;
/* everybody takes a little while, and now and then somebody's got a question */
const one = (rnd) => .35 - Math.log(1 - rnd()) * .65;
/* when each person in each line is done */
export const morning = (rnd = Math.random) => Array.from({ length: LINES }, () => { let t = 0; return Array.from({ length: DEEP }, () => t += one(rnd)); });
/* who's out of the door first. you're at the back of yours, next to whoever's at the back of theirs */
export const order = (m) => m.map((l, i) => [l[DEEP - 1], i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
export const first = (m) => order(m)[0], place = (m, you) => order(m).indexOf(you) + 1;
export const many = (n, rnd = Math.random) => Array.from({ length: n }, () => first(morning(rnd)));
export const SAYS = ["You were first. Tell somebody. They won’t believe you.", "You were second. So close.", "You were third. Somebody had a question.", "You were fourth. He’s paying in coins.", "You were last. She’s gone to find a price."];
