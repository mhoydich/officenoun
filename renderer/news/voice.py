"""reads the script out loud. every line's kept, so only new ones take time.   python3 voice.py [n of 2]"""
import hashlib, os, sys, soundfile as sf, onnxruntime as ort
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from script import LINES, CAST
C = '/tmp/tts/lines'; os.makedirs(C, exist_ok=True)
def path(who, say): v, s = CAST[who]; return f'{C}/' + hashlib.sha1(f'{v}|{s}|{say}'.encode()).hexdigest()[:16] + '.wav'
if __name__ == '__main__':
    from kokoro_onnx import Kokoro
    k = Kokoro('/tmp/tts/kokoro-v1.0.onnx', '/tmp/tts/voices-v1.0.bin'); n = 0
    for _, who, say, _, _ in LINES:
        p = path(who, say)
        if os.path.exists(p): continue
        v, s = CAST[who]; a, sr = k.create(say, voice=v, speed=s, lang='en-gb' if v[0] == 'b' else 'en-us'); sf.write(p + '.tmp.wav', a, sr); os.rename(p + '.tmp.wav', p); n += 1; print(n, round(len(a) / sr, 2), who, say[:50], flush=True)
    print('done')
