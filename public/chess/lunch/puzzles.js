// Numbered in playing order. The first seven positions also open on the full board.
// One of these is today's board. The first was December 31, 2026, and after the last one they go round again.
const firstDay = Date.UTC(2026,11,31)
export function boardFor(date) {
  // Whole calendar days where the player is, so a clock change can't skip or repeat one.
  const day = Math.round((Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-firstDay)/864e5)
  return ((day%puzzles.length)+puzzles.length)%puzzles.length
}

export const puzzles = [
  {
    "title": "The missing queen",
    "copy": "they took my queen. i have one move left. i’m going to use it.",
    "link": "https://officenoun.xyz/chess/#g=e2e4e7e5g1f3d7d6f1c4c8g4b1c3g7g6f3e5g4d1c4f7e8e7&v=office&me=w",
    "fen": "rn1q1bnr/ppp1kB1p/3p2p1/4N3/4P3/2N5/PPPP1PPP/R1BbK2R w KQ - 1 7",
    "side": "w",
    "color": "Gold",
    "san": "Nd5#",
    "uci": "c3d5",
    "hint": "Which horse is still waiting for a turn in the spotlight?",
    "why": "The knight from c3 checks on d5. The other knight and the bishop on f7 guard the exit squares. Gray can keep the queen.",
    "card": {
      "name": "Knight",
      "serial": "01",
      "key": "01-knight",
      "alt": "Ivory knight in red frames, blue shirt and a lightning bolt on yellow."
    }
  },
  {
    "title": "Early lunch",
    "copy": "three moves in. somebody’s already going home.",
    "link": "https://officenoun.xyz/chess/#g=f2f3e7e5g2g4&v=office&me=b",
    "fen": "rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2",
    "side": "b",
    "color": "Gray",
    "san": "Qh4#",
    "uci": "d8h4",
    "hint": "Follow the gap left by the two pawns.",
    "why": "The queen slips from d8 to h4. When the pawn went from f2 to f3 it opened the diagonal to the king. Gold has no time to close it.",
    "card": {
      "name": "Queen",
      "serial": "02",
      "key": "02-queen",
      "alt": "Midnight queen in a gold crown and orange stripes on sky blue."
    }
  },
  {
    "title": "Two against one",
    "copy": "the guard is here. so is my plus one.",
    "link": "https://officenoun.xyz/chess/#g=e2e4e7e5f1c4b8c6d1h5g8f6&v=office&me=w",
    "fen": "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    "side": "w",
    "color": "Gold",
    "san": "Qxf7#",
    "uci": "h5f7",
    "hint": "Find the square both long-range pieces can reach.",
    "why": "The queen takes f7. The bishop on c4 protects her, so the king can’t take her back. The queen also covers the empty escape square on e7.",
    "card": {
      "name": "Bishop",
      "serial": "03",
      "key": "03-bishop",
      "alt": "Peach bishop in blue frames with a dark jacket and tie on coral."
    }
  },
  {
    "title": "Exit interview",
    "copy": "our corner office has a very small door.",
    "link": "https://officenoun.xyz/chess/#g=e2e4e7e5g1f3b8c6f1c4c6d4f3e5d8g5e5f7g5g2h1f1g2e4c4e2&v=office&me=b",
    "fen": "r1b1kbnr/pppp1Npp/8/8/3nq3/8/PPPPBP1P/RNBQKR2 b Qkq - 1 7",
    "side": "b",
    "color": "Gray",
    "san": "Nf3#",
    "uci": "d4f3",
    "hint": "The knight can jump over a very crowded desk.",
    "why": "The knight jumps from d4 to f3. Gold’s bishop on e2 can’t take it. Moving the bishop would let the gray queen check down the e-file.",
    "card": {
      "name": "Clock",
      "serial": "04",
      "key": "04-clock",
      "alt": "Red chess clock with two push buttons and a checked shirt on lavender."
    }
  },
  {
    "title": "The back door",
    "copy": "i was looking at the wrong queen.",
    "link": "https://officenoun.xyz/chess/#g=d2d4e7e5d4e5b8c6g1f3d8e7c1f4e7b4f4d2b4b2d2c3f8b4d1d2b4c3d2c3&v=office&me=b",
    "fen": "r1b1k1nr/pppp1ppp/2n5/4P3/8/2Q2N2/PqP1PPPP/RN2KB1R b KQkq - 0 8",
    "side": "b",
    "color": "Gray",
    "san": "Qc1#",
    "uci": "b2c1",
    "hint": "Look one step diagonally from the attacking queen.",
    "why": "Gray’s queen steps from b2 to c1. The pawn on c2 blocks the gold queen from coming back to defend. The check runs straight along the first rank.",
    "card": {
      "name": "King",
      "serial": "05",
      "key": "05-king",
      "alt": "Golden king in a bow tie and blue frames on mint."
    }
  },
  {
    "title": "Small promotion",
    "copy": "the smallest person in the room has the last word.",
    "link": "https://officenoun.xyz/chess/#g=e2e4e7e5g1f3f7f6f3e5f6e5d1h5e8e7h5e5e7f7f1c4f7g6e5f5g6h6d2d4g7g5h2h4h6g7f5f7g7h6&v=office&me=w",
    "fen": "rnbq1bnr/pppp1Q1p/7k/6p1/2BPP2P/8/PPP2PP1/RNB1K2R w KQ - 3 11",
    "side": "w",
    "color": "Gold",
    "san": "hxg5#",
    "uci": "h4g5",
    "hint": "Can one capture give two checks?",
    "why": "The h4 pawn takes on g5 and checks the king on h6. Moving it also opens the h-file for the rook. The king has nowhere to go.",
    "card": {
      "name": "Pawn",
      "serial": "06",
      "key": "06-pawn",
      "alt": "Ivory pawn in red frames and a blue shirt with a gold cross on pink."
    }
  },
  {
    "title": "Last one out",
    "copy": "we’ve given away nearly everything. the last piece turns out the lights.",
    "link": "https://officenoun.xyz/chess/#g=e2e4e7e5g1f3d7d6d2d4c8g4d4e5g4f3d1f3d6e5f1c4g8f6f3b3d8e7b1c3c7c6c1g5b7b5c3b5c6b5c4b5b8d7e1c1a8d8d1d7d8d7h1d1e7e6b5d7f6d7b3b8d7b8&v=office&me=w",
    "fen": "1n2kb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 w k - 0 17",
    "side": "w",
    "color": "Gold",
    "san": "Rd8#",
    "uci": "d1d8",
    "hint": "Follow the open file beside the king.",
    "why": "The rook travels from d1 to d8. The bishop on g5 guards the rook and cuts off e7. In this classic finish, the queen bought the rook a clear path.",
    "card": {
      "name": "Rook",
      "serial": "07",
      "key": "07-rook",
      "alt": "Dark blue rook in yellow frames and an orange striped shirt on periwinkle."
    }
  },
  {
    "title": "Crowded elevator",
    "copy": "everybody got in. now nobody can get out.",
    "fen": "6rk/6pp/8/6N1/8/8/6PP/2R3K1 w - - 3 38",
    "uci": "g5f7",
    "san": "Nf7#",
    "hint": "Black has filled every square beside the king. Which piece can jump the queue?",
    "why": "The knight on f7 checks h8, and nobody can take it. Black’s own rook and pawns block every exit for a smothered mate.",
    "side": "w",
    "color": "Gold"
  },
  {
    "title": "Top floor",
    "copy": "lovely view. no stairs.",
    "fen": "2k5/1ppp4/8/8/n3N3/8/6P1/5RK1 w - - 1 42",
    "uci": "f1f8",
    "san": "Rf8#",
    "hint": "Those three pawns have turned a whole row into a narrow hallway.",
    "why": "The rook on f8 checks along the back rank and covers both b8 and d8. The pawns block the way down, and Black’s knight is too far away to help.",
    "side": "w",
    "color": "Gold"
  },
  {
    "title": "Two signatures",
    "copy": "it only counts if we both sign.",
    "fen": "5rk1/3n1ppp/8/8/8/7Q/2B3P1/6K1 w - - 2 36",
    "uci": "h3h7",
    "san": "Qxh7#",
    "hint": "Two pieces are looking at the same pawn. Which one should stay behind?",
    "why": "The queen takes h7, checking g8 and covering h8. The bishop on c2 protects the queen, and Black’s own pieces fill the other exits.",
    "side": "w",
    "color": "Gold"
  },
  {
    "title": "Out of office",
    "copy": "i got more done by leaving.",
    "fen": "8/8/p7/k1K1P3/p4B2/8/8/8 w - - 0 48",
    "uci": "f4d2",
    "san": "Bd2#",
    "hint": "Your king already guards three squares. Try stepping away from the action.",
    "why": "From d2 the bishop checks all the way to a5. The white king guards b4, b5 and b6, while Black’s pawns occupy a4 and a6.",
    "side": "w",
    "color": "Gold"
  },
  {
    "title": "One step short",
    "copy": "it’s a very small step. that’s all that was left.",
    "fen": "5kr1/1p6/4PK2/7B/8/8/8/8 w - - 1 45",
    "uci": "e6e7",
    "san": "e7#",
    "hint": "Trace the bishop’s diagonal all the way to the back rank. What work is left?",
    "why": "The pawn on e7 checks f8 under the protection of its king, who also guards f7 and g7. The bishop covers e8, and Black’s rook blocks g8.",
    "side": "w",
    "color": "Gold"
  },
  {
    "title": "Double booking",
    "copy": "sorry, we’re both in this one.",
    "fen": "r5k1/6pp/4R3/8/2B5/8/8/6K1 w - - 1 40",
    "uci": "e6e8",
    "san": "Re8#",
    "hint": "One of your pieces is standing in a colleague’s way. Can they both give check?",
    "why": "The rook lands on e8 and opens the bishop’s diagonal from c4, so taking the rook would still leave the king in check. The rook covers f8 and h8, the bishop covers f7, and two black pawns block the rest.",
    "side": "w",
    "color": "Gold"
  },
  {
    "title": "The boss steps aside",
    "copy": "the best thing the boss did all week was move.",
    "fen": "8/8/8/8/NN1k1K1R/8/8/2B5 w - - 5 51",
    "uci": "f4f5",
    "san": "Kf5#",
    "hint": "The knights and bishop guard five escape squares. Keep an eye on e5 when you open the fourth rank.",
    "why": "The king steps to f5, uncovering the rook’s check along the fourth rank while keeping e5 guarded. The knights cover c3, c5, d3 and d5, and the bishop guards e3.",
    "side": "w",
    "color": "Gold"
  },
  {
    "title": "The horse that stayed",
    "copy": "he’d have left if he could. now there’s a gap where he was standing.",
    "fen": "r4rk1/p1p2ppp/2pb4/4p3/P7/1P1P1bPq/2P2P1P/R1B1QRK1 b - - 0 14",
    "side": "b",
    "color": "Gray",
    "san": "Qg2#",
    "uci": "h3g2",
    "hint": "The bishop on f3 is already watching the square next to the king.",
    "why": "The queen steps to g2 and checks the king. The bishop on f3 protects her, so the king can’t take her. She covers h1, and Gold’s own rook and pawns fill the other exits."
  }
]
