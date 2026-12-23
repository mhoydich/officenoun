"""reads the show out loud, in chinese or english. every line's kept, so only new ones take time.   SHOW=zh python3 voice.py"""
import hashlib, os, sys, warnings, importlib, soundfile as sf
warnings.filterwarnings('ignore'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SHOW = os.environ.get('SHOW', 'zh'); W_ = importlib.import_module('words_' + SHOW); LINES, CAST = W_.LINES, W_.CAST
C = '/tmp/tts/lines'; os.makedirs(C, exist_ok=True)
SAID = {'Office Noun': 'office noun', 'Team Moon': 'team moon', 'objkt': 'object', 'akaSwap': 'aka swap', 'Tezos': 'tezos', 'tez': 'tez', 'Lilika': 'lee leeka', 'Eye on the Birdie': 'eye on the birdie', 'knock knock': 'knock knock', 'Gene': 'jean', 'Solana': 'solana'}
def path(who, say):  # a finished commercial brings its own sound: ('spot:beanie', 'spot', 'beanie', None, .3)
    if who == 'spot': return f'/tmp/spots/{say}/mono.wav'
    v, s = CAST[who]; return f'{C}/' + hashlib.sha1(f'{v}|{s}|{say}'.encode()).hexdigest()[:16] + '.wav'
if __name__ == '__main__':
    from kokoro_onnx import Kokoro
    if SHOW == 'zh':
        from misaki import zh
        k = Kokoro('/tmp/tts/kokoro-v1.1-zh.onnx', '/tmp/tts/voices-v1.1-zh.bin', vocab_config='/tmp/tts/config-zh.json'); g = zh.ZHG2P(version='1.1', en_callable=lambda s: k.tokenizer.phonemize(SAID.get(s.strip(), s), 'en-us'))
    else: k = Kokoro('/tmp/tts/kokoro-v1.0.onnx', '/tmp/tts/voices-v1.0.bin')
    miss = [v for v, _ in CAST.values() if v not in k.voices]; assert not miss, miss; n = 0
    for _, who, say, _, _ in LINES:
        p = path(who, say)
        if os.path.exists(p): continue
        v, s = CAST[who]
        if SHOW == 'zh': r = g(say); a, sr = k.create(r[0] if isinstance(r, tuple) else r, voice=v, speed=s, is_phonemes=True)
        else: a, sr = k.create(say, voice=v, speed=s, lang='en-gb' if v[0] == 'b' else 'en-us')
        sf.write(p + '.tmp.wav', a, sr); os.rename(p + '.tmp.wav', p); n += 1; print(n, round(len(a) / sr, 2), who, say[:40], flush=True)
    print('done', round(sum(sf.info(path(w, s)).duration for _, w, s, _, _ in LINES), 1), 's of talking')
