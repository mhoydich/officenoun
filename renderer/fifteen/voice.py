"""three little recordings each: the number, the name, the line.   python3 voice.py [n ...]"""
import os, sys, hashlib, warnings, soundfile as sf
warnings.filterwarnings('ignore'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json
from people import P
O = {int(k): v for k, v in json.load(open('/tmp/private/orders.json')).items()}; C = '/tmp/fifteen/say'; os.makedirs(C, exist_ok=True); BIG, SMALL = ('bm_george', 1.0), ('bf_emma', 1.06)
MORE = {'open-a': (BIG, "Good evening, and welcome."), 'open-b': (SMALL, "Tonight, everybody gets fifteen seconds. We've counted. It's enough."), 'you-a': (BIG, "And, you."), 'you-b': (SMALL, "This one's empty. It's for whoever comes next."),
        'h0-a': (BIG, "The house would like a moment."), 'h0-b': (SMALL, "That's the stapler. It cries at these."), 'h1-a': (BIG, "Please check under your seats."), 'h1-b': (SMALL, "It's just the floor. But it's good that you looked."), 'h2-a': (BIG, "A message about the curtain."), 'h2-b': (SMALL, "It's one person. It's the same person every time. She's called Joan, and she's a curtain."),
        'h3-a': (BIG, "We're about half way."), 'h3-b': (SMALL, "If you'd like to stand up, now would be good. The mug's going to."), 'moon-a': (BIG, "The moon."), 'moon-b': (SMALL, "Full at five twenty eight, on the twenty third of December. It gets fifteen seconds, like everybody else."),
        'tide-a': (BIG, "The tides."), 'tide-b': (SMALL, "The ocean drops nine feet in Los Angeles today. It isn't broken. It comes back."), 'bowl-a': (BIG, "The fishbowl."), 'bowl-b': (SMALL, "There's a drawing every day at noon. The winner gets a drawing."),
        'tour-a': (BIG, "The office tour."), 'tour-b': (SMALL, "There's an elevator now, and it talks. It won't stop at thirteen. We've asked."), 'h6-a': (BIG, "Lost and found."), 'h6-b': (SMALL, "Somebody left a sandwich in row four. It's doing well. It's been offered a job."), 'h7-a': (BIG, "The band."), 'h7-b': (SMALL, "There are two of them. One's a tape."), 'h8-a': (BIG, "The exits."), 'h8-b': (SMALL, "They're where you came in. Nobody's used them yet."),
        'piano-a': (BIG, "The piano."), 'piano-b': (SMALL, "It plays itself. It's always been very modest about that."), 'snack-a': (BIG, "The snacks."), 'snack-b': (SMALL, "B four is stuck. It's been stuck since November. We've named it."), 'coats-a': (BIG, "The cloakroom."), 'coats-b': (SMALL, "One of these coats is a snowman. He's been very good about it."),
        'timer-a': (BIG, "The timekeeper."), 'timer-b': (SMALL, "It's fifteen seconds each. This one only got fourteen. Nobody's told it."), 'under-a': (BIG, "The understudies."), 'under-b': (SMALL, "They know everybody's part. Nobody's been ill. They brought soup anyway."), 'rowf-a': (BIG, "Row F."), 'rowf-b': (SMALL, "You've been lovely. Row G knows what it did."),
        'light-a': (BIG, "Lighting, by the toaster."), 'light-b': (SMALL, "That's why it's warm in here. You're nearly done."), 'nap-a': (BIG, "There's somebody asleep in row two."), 'nap-b': (SMALL, "We'll do the rest of this quietly. No we won't."), 'thanks-a': (BIG, "We'd like to thank the stairs."), 'thanks-b': (SMALL, "Nobody ever does."),
        'front-a': (BIG, "The front row."), 'front-b': (SMALL, "Peas, Stan, Val, and Coded, were here this morning. We saved their seats."),
        'front-a': (BIG, "The front row."), 'front-b': (SMALL, "Peas, Stan, Val, and Coded, were here this morning. We saved their seats."), 'car-a': (BIG, "The director."), 'car-b': (SMALL, "The director's watching from the car. The director is the car."), 'fir-a': (BIG, "The tree."), 'fir-b': (SMALL, "It came in for one night in December. It's got a locker now."), 'owl-a': (BIG, "The critic."), 'owl-b': (SMALL, "There's one in tonight. It's an owl. It said, who? We said, everybody."),
        'call-a': (BIG, "Everybody back on, please."), 'call-b': (SMALL, "All of you. Mind the tuba."), 'call-c': (SMALL, "That's half. The stage is fine. We asked it."), 'call-d': (BIG, "And that's everybody."), 'call-e': (SMALL, "Thank you. It was a pleasure having you."), 'call-f': (SMALL, "If you see yourself, wave."), 'call-g': (SMALL, "Nearly there. The mug's on its third cup."),
        'h5-a': (BIG, "The judges have asked us to say something."), 'h5-b': (SMALL, "There aren't any judges. Everybody got the part.")}
def clips(n): name, line = P[n]; return [(BIG, f'Order {n}.'), (BIG, name or O[n]['name']), (SMALL, line)]
def path(n, k): return f'{C}/{n}-{k}.wav'
def key(v, s): return hashlib.sha1(f'{v}|{s}'.encode()).hexdigest()[:16]
def main(want):
    from kokoro_onnx import Kokoro
    k = Kokoro('/tmp/tts/kokoro-v1.0.onnx', '/tmp/tts/voices-v1.0.bin'); zk = None; done = 0
    def make(p, vs, s):
        nonlocal zk, done; (v, sp) = vs; tag = p[:-4] + '.' + key(vs, s)
        if os.path.exists(tag) and os.path.exists(p): return
        if s.startswith('zh:'):
            if zk is None:
                from misaki import zh
                zk = (Kokoro('/tmp/tts/kokoro-v1.1-zh.onnx', '/tmp/tts/voices-v1.1-zh.bin', vocab_config='/tmp/tts/config-zh.json'), zh.ZHG2P(version='1.1'))
            r = zk[1](s[3:]); a, sr = zk[0].create(r[0] if isinstance(r, tuple) else r, voice='zm_010' if vs == BIG else 'zf_001', speed=1.0, is_phonemes=True)
        elif s.startswith('fr:'): a, sr = k.create(s[3:], voice='ff_siwis', speed=1.0, lang='fr-fr')
        else: a, sr = k.create(s if s[-1] in '.!?' else s + '.', voice=v, speed=sp, lang='en-gb' if v[0] == 'b' else 'en-us')
        for f in os.listdir(C):
            if f.startswith(os.path.basename(p)[:-4] + '.') and not f.endswith('.wav'): os.remove(f'{C}/{f}')
        sf.write(p, a, sr); open(tag, 'w').close(); done += 1
        if done % 20 == 0: print(done, flush=True)
    for m, (vs, s) in MORE.items(): make(f'{C}/{m}.wav', vs, s)
    for n in want:
        for q, (vs, s) in zip('abc', clips(n)): make(path(n, q), vs, s)
    print('made', done, 'longest line', sorted(((round(sf.info(path(n, 'c')).duration, 2), n) for n in want), reverse=True)[:6], 'longest name', sorted(((round(sf.info(path(n, 'b')).duration, 2), n) for n in want), reverse=True)[:5])
if __name__ == '__main__': main([int(a) for a in sys.argv[1:]] or sorted(P))
