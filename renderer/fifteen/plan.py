"""who's on when. fifteen seconds each, twenty four to a reel. reel 0 slot 0 is the first thing on."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from people import P, line
O = {int(k): v for k, v in json.load(open('/tmp/private/orders.json')).items()}
PER, FIRST = 24, 12                                    # to a reel; and the first reel's number on the channel
HOUSE = {0: 'open', 23: 'h0', 47: 'h1', 71: 'h2', 84: 'h3', 112: 'moon', 135: 'h5'}     # 112 is 28 minutes in: 5:28 when it starts at 5
def slots():
    ppl = sorted(P); H = dict(HOUSE); N = 7 * PER
    for k in (135, 71, 23, 47, 84):                                       # when it's crowded, the house gives up its seats
        if len(ppl) + len(H) + 1 <= N: break
        H.pop(k)
    assert len(ppl) + len(H) + 1 <= N, 'time for an eighth reel'; H[N - 1] = 'you'; free = N - len(ppl) - len(H)
    for e, k in zip(('h7', 'h6', 'h8'), (95, 124, 150)):                  # and when it isn't, the house fills in
        if free: H[k] = e; free -= 1
    assert not free, free; it = iter(ppl); out = [H[i] if i in H else next(it) for i in range(N)]; assert next(it, None) is None; return out
if __name__ == '__main__': s = slots(); print(len(s), len(s) // PER, [(i, x) for i, x in enumerate(s) if isinstance(x, str)])
