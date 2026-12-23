"""where each part of the show starts, for the guide.   SHOW=zh python3 chapters.py"""
import json, show as S
C = S.W_.CHAPTERS; out = []; first = {}
for (a, b), l in zip(S.SPAN, S.LINES): first.setdefault(l[0], a)
for k, name, line in C: out.append((0 if not out else int(first[k] - .4), name, line))
json.dump(out, open(f'{S.OUT}/chapters.json', 'w'), ensure_ascii=False); print(out)
