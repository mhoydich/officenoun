"""the fifth cat, found. both pictures are christina savvatianou's: the sleigh's from "santa comes to athens", the cat's from "make a wish and lets be friends".   python3 found.py out.jpg"""
import sys, base64, io
from badge import *
W, H = 1600, 2000
u = lambda a: (lambda b: (a.save(b, 'PNG'), 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO())
def scene():
    a = Image.open('/tmp/santa/53498.png').convert('RGB').resize((1464, 1464), Image.LANCZOS); c = Image.open('/tmp/santa/53499.png').convert('RGB').crop((672, 738, 832, 898)).resize((800, 800), Image.LANCZOS); X, Y = 68, 300; k = 1464 / 500
    s = [R(0, 0, W, H, '#b79bff'), T(50, 222, 'found it.', 262, 700, INK, sp=-12.8), R(X + 12, Y + 14, 1464, 1464, '#8f70d8'), R(X - 12, Y - 12, 1488, 1488, CREAM), f'<image href="{u(a)}" x="{X}" y="{Y}" width="1464" height="1464"/>']
    sx, sy, cx, cy, r = X + 104 * k, Y + 322 * k, 1010, 1130, 420
    s += [f'<defs><clipPath id="lens"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath></defs><ellipse cx="{sx}" cy="{sy}" rx="{34*k}" ry="{17*k}" fill="none" stroke="{SUN}" stroke-width="15"/><path d="M{sx+30*k} {sy-10*k}L{cx-r*.86} {cy-r*.5}M{sx+30*k} {sy+10*k}L{cx-r*.8} {cy+r*.6}" stroke="{SUN}" stroke-width="13"/>']
    s += [f'<circle cx="{cx}" cy="{cy}" r="{r+22}" fill="{SUN}"/><g clip-path="url(#lens)"><image href="{u(c)}" x="{cx-r}" y="{cy-r}" width="{2*r}" height="{2*r}"/></g>']
    s += [T(56, 1890, 'it was in the sleigh, keeping warm.', 92, 700, INK, sp=-3.5), T(58, 1962, 'both pictures by christina savvatianou', 44, 500, INK, sp=-1)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/fd.png')]); Image.open('/tmp/fd.png').convert('RGB').save(sys.argv[1], quality=90, subsampling=0)
