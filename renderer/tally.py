"""it depends who's counting: what one ad has paid back, counted two ways.   python3 tally.py out.png [strict easy as-of]   (reads /swing/'s own numbers if there's nothing else)"""
import sys, json, subprocess
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from striker import *
def tally(strict, easy, asof, hrs):
    o = [R(0, 0, W2, H2, PAP), f'<rect x="38" y="38" width="{W2-76}" height="{H2-76}" fill="none" stroke="{RED2}" stroke-width="16"/>', f'<rect x="64" y="64" width="{W2-128}" height="{H2-128}" fill="none" stroke="{BLU}" stroke-width="5"/>']
    top = max(99, easy); X, T_, B_ = 350, 420, 1610; val = lambda v: B_ - 70 - max(0, v) * (B_ - T_ - 150) / max(99, top)
    o += [f'<path d="M{X-128} {B_+44}L{X-96} {T_-20}H{X+96}L{X+128} {B_+44}Z" fill="{BLU}" transform="translate(16 14)" opacity=".28"/>', f'<path d="M{X-128} {B_+44}L{X-96} {T_-20}H{X+96}L{X+128} {B_+44}Z" fill="{RED2}" stroke="{BLU}" stroke-width="10"/>', f'<path d="M{X-34} {B_}L{X-26} {T_-20}H{X+26}L{X+34} {B_}Z" fill="#fff8e2" stroke="{BLU}" stroke-width="6"/>']
    for i in range(14):
        k = i / 13; y = B_ - 10 - k * (B_ - T_ - 40); hw = 128 - 32 * (B_ + 44 - y) / (B_ + 64 - T_) - 22; o += [bulb(X - hw, y, i % 2 == 0), bulb(X + hw, y, i % 2 == 1)]
    # the bell, with what it's for written on it
    o += [f'<path d="M{X-124} {T_-34}q0 -156 124 -156t124 156Z" fill="{YEL}" stroke="{BLU}" stroke-width="10"/>', R(X - 146, T_ - 42, 292, 26, BLU), f'<circle cx="{X}" cy="{T_-196}" r="17" fill="{BLU}"/>', t(X, T_ - 104, 'paid for', 46, 'Alfa Slab One', BLU), t(X, T_ - 58, 'itself', 46, 'Alfa Slab One', BLU)]
    for v in (0, 25, 50, 75, 99): o.append(R(X - 34, val(v) - 2.5, 26, 5, BLU))
    L = 640; WW = 1490 - L
    o += [t(L, 158, 'HAS THE $99 AD PAID FOR ITSELF?', 58, 'Oswald', RED2, 'start', e=f'textLength="{WW}" lengthAdjust="spacingAndGlyphs"'), t(L - 4, 306, 'it depends', fit('it depends', 'Ultra', WW, 168), 'Ultra', BLU, 'start'), t(L - 4, 462, 'who counts.', fit('who counts.', 'Ultra', WW, 168), 'Ultra', BLU, 'start'), R(L, 514, WW, 8, RED2), R(L, 530, WW, 3, BLU)]
    def tag(v, y0, big, a, b, c):
        y = val(v); q = f'M{X+44} {y:.0f}L{L-120} {y0}H{L-26}'
        return ''.join([f'<path d="{q}" fill="none" stroke="{PAP}" stroke-width="22" stroke-linejoin="round"/>', f'<path d="{q}" fill="none" stroke="{c}" stroke-width="9" stroke-linejoin="round"/>', f'<rect x="{X-62}" y="{y-23:.0f}" width="124" height="46" rx="13" fill="{YEL if c == BLU else "#fff8e2"}" stroke="{c}" stroke-width="9"/>',
                        t(L - 6, y0 + 74, big, 220, 'Alfa Slab One', c, 'start'), t(L, y0 + 148, a, 50, 'Oswald', c, 'start', sp=.4), t(L, y0 + 210, b, 50, 'Oswald', c, 'start', sp=.4)])
    o += [tag(easy, 690, f'${easy:.0f}', 'earned back, next to the', 'quiet hour just before it.', RED2), tag(strict, 1130, f'${strict:.0f}', 'earned back, next to the whole', 'morning before it. we use this one.', BLU)]
    o += [f'<rect x="{X-196}" y="{B_+40}" width="392" height="58" rx="10" fill="{BLU}"/>', f'<ellipse cx="{X}" cy="{B_+38}" rx="70" ry="18" fill="{YEL}" stroke="{BLU}" stroke-width="7"/>']
    z = 9.0; nx, ny = 1330 - 16 * z, B_ + 98 - 32 * z; o += [im('fax-machine', 'computerblue', 'red', nx, ny, z)]
    o += [f'<g transform="translate({nx-104} {B_+98})"><g transform="rotate(16)"><rect x="-11" y="-190" width="22" height="150" rx="8" fill="#a86f34" stroke="{BLU}" stroke-width="7"/></g><g transform="rotate(16) translate(0 -52)"><rect x="-84" y="-46" width="168" height="92" rx="14" fill="{RED2}" stroke="{BLU}" stroke-width="9"/><rect x="-62" y="-46" width="16" height="92" fill="{YEL}"/><rect x="46" y="-46" width="16" height="92" fill="{YEL}"/></g></g>']
    o += [R(110, 1736, 1380, 3, BLU), R(110, 1746, 1380, 8, RED2)]
    o += [t(800, 1808, f'same ad, same afternoon. as of {asof}, {hrs} in. ten more to go.' if False else f'same ad, same afternoon, as of {asof}. it runs until 12:38 tonight.', 36, 'Jost', BLU, w=500), t(800, 1856, 'the count’s live, and so is how we do it: officenoun.xyz/swing', 36, 'Jost', BLU, w=700)]
    o += [t(112, 1914, 'we made the coin and we hold it. it promises nothing.', 35, 'Jost', RED2, 'start', w=700, sp=-.4), t(1488, 1914, '@officenoun', 40, 'Jost', RED2, 'end', w=700, sp=-.6)]
    return svg(''.join(o), W2, H2)
def now():
    js = "import {parse,count,at,FEED} from '/tmp/wk/ad99/public/swing/rules.js'; const r=await fetch(FEED,{headers:{accept:'application/json'}}); const d=parse(await r.json(), Date.now()/1000); const c=count(d); console.log(JSON.stringify({strict:c.strict*.009, easy:Math.max(c.extraHour,c.extraSix)*.009, asof:at(c.taken), hours:c.hours, since:c.since, price:c.priceChange, hour:c.hourBefore, six:c.sixAverage, bars:c.bars.map(b=>Math.round(b.volume))}))"
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', js], env={**os.environ, 'NODE_USE_ENV_PROXY': '1'}, capture_output=True, text=True, cwd='/tmp').stdout)
if __name__ == '__main__':
    n = now() if len(sys.argv) < 4 else dict(strict=float(sys.argv[2]), easy=float(sys.argv[3]), asof=sys.argv[4], hours=0); print(n)
    shoot([(tally(n['strict'], n['easy'], n['asof'], ''), W2, H2, '/tmp/crt/tally.png')]); pull('/tmp/crt/tally.png', sys.argv[1])
