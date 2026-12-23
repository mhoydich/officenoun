"""the calendar as a one page pdf, 16 by 20 inches, drawn with shapes so it prints sharp"""
import genuary, floors, sys
from playwright.sync_api import sync_playwright
from slate import *
H='<!doctype html><meta charset="utf-8"><title>Genuary 2027, all 31 themes</title><style>'+floors.fonts()+'@page{size:16in 20in;margin:0}html,body{margin:0}svg{display:block;width:16in;height:20in}</style>'+genuary.poster()
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); g.set_content(H,wait_until='load'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(400); g.pdf(path=sys.argv[1],width='16in',height='20in',print_background=True,prefer_css_page_size=True); b.close()
