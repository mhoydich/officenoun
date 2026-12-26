"""Lossless container conversion; original TTFs and font coverage stay intact.
Reproduce with fonttools==4.60.2 and brotli==1.2.1 in a temporary venv.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
for source in (Path(__file__).resolve().parent.parent / 'public/pools/fonts').glob('*.ttf'):
    font = TTFont(source)
    font.flavor = 'woff2'
    font.save(source.with_suffix('.woff2'))
