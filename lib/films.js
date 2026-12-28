/* the film, and the one before it. a longer one takes over at the start of a round, when the old one has just finished its last part, so nobody who's watching
   sees the join. tools/longer.mjs works out when that is and writes this.
   from: which six minutes it starts with, counted from the first one ever. cc: what the packet counters had got to by then.
   reels: in the order they play. v is the folder in public/film. rest is the folder everything after the first thirty seconds is in, if that's another one, and more is
   how many packets the new first thirty seconds has over the old one. cc is how many packets each stream sends in six minutes. */
export default [
 {"from":0,"cc":{},"reels":[
  {"v":"w11","cc":{"0":180,"17":12,"256":117979,"257":24740,"4096":180}},
  {"v":"w12","cc":{"0":180,"17":12,"256":92876,"257":24734,"4096":180}},
  {"v":"w20","cc":{"0":180,"17":12,"256":102600,"257":24755,"4096":180}},
  {"v":"w14","cc":{"0":180,"17":12,"256":82909,"257":24743,"4096":180}},
  {"v":"w15","cc":{"0":180,"17":12,"256":91402,"257":24754,"4096":180}},
  {"v":"w16","cc":{"0":180,"17":12,"256":107021,"257":24751,"4096":180}},
  {"v":"w17","cc":{"0":180,"17":12,"256":90832,"257":24733,"4096":180}},
  {"v":"w18","cc":{"0":180,"17":12,"256":96916,"257":24748,"4096":180}}]},
 {"from":1368,"cc":{"0":0,"17":0,"256":13,"257":2,"4096":0},"reels":[
  {"v":"w21","rest":"w11","more":{"256":-5},"cc":{"0":180,"17":12,"256":117974,"257":24740,"4096":180}},
  {"v":"w22","rest":"w12","more":{"256":20},"cc":{"0":180,"17":12,"256":92896,"257":24734,"4096":180}},
  {"v":"w23","rest":"w20","more":{"256":15},"cc":{"0":180,"17":12,"256":102615,"257":24755,"4096":180}},
  {"v":"w24","rest":"w14","more":{"256":6},"cc":{"0":180,"17":12,"256":82915,"257":24743,"4096":180}},
  {"v":"w25","rest":"w15","more":{"256":4},"cc":{"0":180,"17":12,"256":91406,"257":24754,"4096":180}},
  {"v":"w26","rest":"w16","more":{"256":-46},"cc":{"0":180,"17":12,"256":106975,"257":24751,"4096":180}},
  {"v":"w27","rest":"w17","more":{"256":8},"cc":{"0":180,"17":12,"256":90840,"257":24733,"4096":180}},
  {"v":"w28","rest":"w18","more":{"256":7},"cc":{"0":180,"17":12,"256":96923,"257":24748,"4096":180}},
  {"v":"w29","cc":{"0":180,"17":12,"256":87032,"257":24743,"4096":180}}]}];
