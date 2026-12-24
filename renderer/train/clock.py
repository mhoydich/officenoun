"""when things happen in one reel: the stop, the sunset, the advertisement, and how far the train has gone."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cities
FPS, T = 30, 360; ease = lambda u: (lambda q: q * q * (3 - 2 * q))(max(0., min(1., u)))
class Clock:
    def __init__(s, k):
        s.C = C = cities.CITY[k]; s.STOP, s.GO = C.get('stop', 56.), C.get('go', 206.); s.AD = (C.get('ad', 240.), C.get('ad', 240.) + 36.); s.MAP = (C['map'], C['map'] + 36.) if C.get('map') else (-9., -9.); s.SET = None
        if C.get('pt'): hh, mm = map(int, C['at'].split(':')); a, b, c = map(int, C['pt'].split(':')); s.SET = float((a * 3600 + b * 60 + c - hh * 3600 - mm * 60) % 86400)
        s.P = np.cumsum([0.] + [s.speed(i / FPS) / FPS for i in range(T * FPS)]); s.BOARD = [s.STOP + 10, s.STOP + 30] if s.STOP else []; s.end = C.get('end', False)
    def speed(s, t):
        if not s.STOP: return 1.
        return 1 - ease((t - s.STOP + 22) / 22) if t < s.STOP else (0. if t < s.GO else ease((t - s.GO) / 26))
    def pos(s, t): return float(s.P[max(0, min(len(s.P) - 1, int(t * FPS)))])
    def when(s, x): return np.searchsorted(s.P, x) / FPS                              # the time the train gets to x
