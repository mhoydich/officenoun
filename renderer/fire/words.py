"""what people sent in: cleaned, laid out on a sheet of paper, and read out loud."""
import os, sys, re, json, hashlib, unicodedata, warnings
import numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
warnings.filterwarnings('ignore')
sys.dont_write_bytecode = True
sys.path[:0] = ['/tmp/live/renderer/fifteen', '/tmp/live/renderer']
import show                                             # the fonts, the parts and the sticker class

SHEET_W, SHEET_H = 420, 290
_DJ = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
_JOST = set(TTFont(show.J7).getBestCmap())
_HAVE = _JOST | set(TTFont(show.N7, fontNumber=2).getBestCmap()) | set(TTFont(_DJ).getBestCmap())
STAFF = [('the printer', 'paper jam. (its own.)', 'printer'), ('the calculator', 'rounding.', 'calculator'), ('the microwave', "somebody's fish.", 'microwave'), ('the owl', '8 am.', 'owl'),
         ('the mailbox', "we've updated our privacy policy.", 'mailbox'), ('the stapler', 'being borrowed.', 'stapler'), ('the clock', 'quick calls.', 'watch'), ('the mug', "world's okayest.", 'mug'),
         ('the paperclip', 'the budget, version nine.', 'paperclip'), ('the cone', 'caution.', 'cone'), ('the fax machine', 'the cover sheet.', 'fax-machine'), ('the pillow', 'early starts.', 'pillow'),
         ('the toaster', 'setting six.', 'toaster'), ('the whale', 'low tide.', 'whale')]


def clean(s, most):
    """anything a stranger typed, made safe to draw: no control characters, nothing we have no letter for, not too long"""
    s = unicodedata.normalize('NFC', str(s if s is not None else ''))[:600]
    out, marks = [], 0
    for c in s:
        if c.isspace(): out.append(' '); marks = 0; continue
        cat = unicodedata.category(c)
        if cat[0] == 'C' or ord(c) not in _HAVE: continue
        marks = marks + 1 if cat[0] == 'M' else 0
        if marks <= 2: out.append(c)
    s = re.sub(' +', ' ', ''.join(out)).strip()
    return s if len(s) <= most else s[:most - 1].rstrip() + '\u2026'


def noun_of(p, seed):
    """their three parts if they're real ones, otherwise ones picked from their name"""
    r = np.random.default_rng(int(hashlib.sha1(seed.encode()).hexdigest()[:8], 16))
    q = p if isinstance(p, (list, tuple)) and len(p) == 3 else (None, None, None)
    out = []
    for kind, pre, v, safe in (('heads', 'head-', q[0], ('mug', 'cone', 'toaster', 'owl', 'pillow', 'stapler')), ('bodies', 'body-', q[1], show.BODY), ('glasses', 'glasses-square-', q[2], show.SPEC)):
        v = str(v) if v is not None else ''
        v = v[len(pre):] if v.startswith(pre) else v[8:] if pre.startswith('glasses') and v.startswith('glasses-') else v
        if v.startswith('square-'): v = v[7:]
        out.append(v if pre + v in show.PART[kind] else safe[int(r.integers(len(safe)))])
    return out


def load(path):
    if path is None: raw = [dict(name=n, text=t, noun=[h, show.BODY[i % 6], show.SPEC[i % 6]]) for i, (n, t, h) in enumerate(STAFF)]
    else:
        with open(path, encoding='utf-8', errors='replace') as f: raw = json.load(f)
    out = []
    for p in raw if isinstance(raw, list) else []:
        if not isinstance(p, dict): continue
        name, words = clean(p.get('name'), 30) or 'somebody', clean(p.get('text'), 80)
        if words: out.append(dict(name=name, text=words, noun=noun_of(p.get('noun'), name)))
    return out


_CJK = re.compile('[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]')


def _tokens(s):
    """latin in words, chinese a character at a time, and no line starting with a full stop"""
    t = []
    for m in re.finditer('[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60] ?|[^ \u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]+ ?| ', s):
        w = m.group()
        if t and t[-1].strip() and t[-1].strip()[-1] in '\u201c\u2018\uff08\u300c\u300e\u300a': t[-1] += w
        elif t and w.strip() and w.strip()[0] in '\u201d\u2019\u300b\u3002\uff0c\uff01\uff1f\u3001\uff1a\uff1b\uff09\u300d\u300f.,!?;:)\u2026': t[-1] += w
        else: t.append(w)
    return t


def wrap(s, f, room, hard):
    lines, cur = [], ''
    for w in _tokens(s):
        if f.getlength((cur + w).rstrip()) <= room: cur += w; continue
        if cur.strip(): lines.append(cur.rstrip()); cur = ''
        if f.getlength(w.rstrip()) <= room: cur = w; continue
        if not hard: return None
        for c in w:                                     # one enormous word: it gets cut
            if f.getlength(cur + c) > room and cur: lines.append(cur); cur = ''
            cur += c
    if cur.strip(): lines.append(cur.rstrip())
    return lines


def layout(words, room=372, tall=196):
    for z in range(62, 21, -2):
        f = show.font(z, words)
        L = wrap(words, f, room, hard=z <= 30)
        if L and len(L) * z * 1.17 <= tall and len(L) <= 5 and (len(L) <= 3 or z <= 40 or _CJK.search(words)): return z, f, L
    f = show.font(24, words)
    return 24, f, wrap(words, f, room, True)[:6]


def sheet(name, words):
    """cream paper, the name small, the words big. returns BGRA"""
    W, H = SHEET_W, SHEET_H
    im = Image.new('RGBA', (W, H), (255, 238, 203, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((0, H - 7, W, H), fill=(232, 209, 168, 255))
    d.rectangle((0, 0, W - 1, H - 1), outline=(214, 188, 146, 255), width=2)
    z = show.fit(name, 28, 372, w=5, low=14)
    f = show.font(z, name, 5)
    while f.getlength(name) > 372 and len(name) > 2: name = name[:-2].rstrip('\u2026') + '\u2026'
    d.text((W / 2, 40), name, font=f, fill=(176, 40, 16, 255), anchor='ms')
    d.line((W / 2 - 34, 55, W / 2 + 34, 55), fill=(214, 172, 130, 255), width=2)
    z, f, L = layout(words)
    lead = z * 1.17
    mid = 68 + (H - 7 - 68) / 2 - 4
    y = mid - lead * len(L) / 2 + lead / 2
    for line in L:
        d.text((W / 2, y), line, font=f, fill=(19, 32, 77, 255), anchor='mm')
        y += lead
    return np.array(im)[:, :, [2, 1, 0, 3]].copy()


class Voice:
    """kokoro, offline, unhurried. every line is kept in /tmp/fire/build/say"""
    C = '/tmp/fire/build/say'

    def __init__(s): s.en = s.zh = None

    def _one(s, words):
        chinese = bool(_CJK.search(words))
        words = re.sub(r'[()\[\]{}<>*_#|~^`\\/\u2026"\u201c\u201d]+', ' ', words)
        words = re.sub(' +', ' ', words).strip()
        if not any(c.isalnum() for c in words): return np.zeros(4800, np.float32), 24000
        os.makedirs(s.C, exist_ok=True)
        p = f'{s.C}/{hashlib.sha1((("zh|" if chinese else "en|") + words).encode()).hexdigest()[:16]}.wav'
        if os.path.exists(p): return sf.read(p, dtype='float32')
        from kokoro_onnx import Kokoro
        if chinese:
            if s.zh is None:
                import jieba; jieba.dt.tmp_dir = '/tmp/fire/build'
                from misaki import zh
                s.zh = (Kokoro('/tmp/tts/kokoro-v1.1-zh.onnx', '/tmp/tts/voices-v1.1-zh.bin', vocab_config='/tmp/tts/config-zh.json'), zh.ZHG2P(version='1.1'))
            r = s.zh[1](words)
            a, sr = s.zh[0].create(r[0] if isinstance(r, tuple) else r, voice='zf_001', speed=.9, is_phonemes=True)
        else:
            if s.en is None: s.en = Kokoro('/tmp/tts/kokoro-v1.0.onnx', '/tmp/tts/voices-v1.0.bin')
            a, sr = s.en.create(words if words[-1] in '.!?' else words + '.', voice='bf_emma', speed=.86, lang='en-gb')
        sf.write(p, a, sr)
        return a, sr

    def say(s, name, words):
        """the name, a breath, the words. 48 kHz mono, all at the same loudness"""
        from scipy.signal import resample_poly
        out = []
        for i, t in enumerate((name, words)):
            try: a, sr = s._one(t)
            except Exception as e:
                print('voice: could not read one line:', type(e).__name__, file=sys.stderr); a, sr = np.zeros(4800, np.float32), 24000
            a = resample_poly(np.asarray(a, np.float64), 48000, sr)
            loud = a[np.abs(a) > .015]
            if len(loud): a = a * (.105 / np.sqrt((loud ** 2).mean()))
            on = np.nonzero(np.abs(a) > .006)[0]
            a = a[max(0, on[0] - 1200):on[-1] + 4800] if len(on) else a[:4800]
            out.append(a)
            if i == 0: out.append(np.zeros(int(.38 * 48000)))
        return np.concatenate(out)
