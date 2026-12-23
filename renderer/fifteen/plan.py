"""who's on when. fifteen seconds each, twenty four to a reel. reel 0 slot 0 is the first thing on."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from people import P, line
O = {int(k): v for k, v in json.load(open('/tmp/private/orders.json')).items()}
PER, FIRST = 24, 12                                    # to a reel; and the first reel's number on the channel
HOUSE = {0: 'open', 23: 'tide', 47: 'h1', 71: 'h2', 84: 'h3', 95: 'h7', 112: 'moon', 124: 'bowl', 135: 'h5', 150: 'tour'}   # 112 is 28 minutes in: 5:28 when it starts at 5
REELS, CALL = 12, 11                                   # twelve reels is an hour and twelve minutes. the last eleven slots before "you" are everybody walking back on
def slots():
    """nobody's slot moves when somebody new turns up: new people go on the end, and the house fills whatever's left before the curtain call"""
    N = REELS * PER; ppl = sorted(P); out = [HOUSE.get(i) for i in range(N)]; out[N - 1] = 'you'
    for i in range(N - 1 - CALL, N - 1): out[i] = 'call'
    free = [i for i in range(N) if out[i] is None]; assert len(ppl) <= len(free), 'time for a ninth reel'
    for i, n in zip(free, ppl): out[i] = n
    left = [i for i in range(N) if out[i] is None]; pool = ['h6', 'h8', 'piano', 'snack', 'h0', 'coats', 'timer', 'under', 'rowf', 'nap', 'light', 'thanks', 'car', 'fir', 'owl', 'front']
    for k, i in enumerate(reversed(left)): out[i] = pool[-1 - k % len(pool)]      # the best ones last, so newcomers take the seats of the worst
    return out
if __name__ == '__main__': s = slots(); print(len(s), len(s) // PER, [(i, x) for i, x in enumerate(s) if isinstance(x, str)])
