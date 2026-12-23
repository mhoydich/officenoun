import hashlib, os, warnings, soundfile as sf
from script import *
P = lambda who, say: '/tmp/wk/news/say/' + hashlib.sha1(f"{'|'.join(map(str, CAST[who][:3]))}|{say}".encode()).hexdigest()[:16] + '.wav'
def lines():
    out = [('ANN', ANN_OPEN)]
    for k, tag, ch, ls in S: out += [(l[1], l[2]) for l in ls if l[1]]
    return out
if __name__ == '__main__':
    warnings.filterwarnings('ignore'); from kokoro_onnx import Kokoro; k = None; n = 0
    for w, t in lines():
        p = P(w, t)
        if os.path.exists(p): continue
        k = k or Kokoro('/tmp/tts/kokoro-v1.0.onnx', '/tmp/tts/voices-v1.0.bin'); v, sp, lang = CAST[w][:3]; a, sr = k.create(t, voice=v, speed=sp, lang=lang); sf.write(p, a, sr); n += 1
        if n % 25 == 0: print(n, flush=True)
    d = {}; [d.__setitem__(w, d.get(w, 0) + sf.info(P(w, t)).duration) for w, t in lines()]; print('made', n, 'lines', len(lines()), 'seconds', round(sum(d.values()), 1), {k: round(v, 1) for k, v in d.items()})
