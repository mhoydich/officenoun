"""somebody said hi to the show. a visitor sticker.   python3 visitor.py kenzo 001 5:03pm out.png"""
import sys, base64
import floors
from slate import *
MK = base64.b64encode(open('data/marker.woff2', 'rb').read()).decode()
_f = floors.fonts
floors.fonts = lambda: _f() + '@font-face{font-family:Marker;src:url(data:font/woff2;base64,' + MK + ')}'
def visitor(name, no, time, who):
    z = min(300, 880 / (len(name) * .62))
    s = [R(0, 0, 1600, 900, MINT), R(0, 780, 1600, 120, INK), R(0, 770, 1600, 10, CREAM)]
    s.append('<g transform="rotate(-4 540 400)">' + f'<rect x="72" y="96" width="960" height="600" rx="54" fill="{INK}" opacity=".22" transform="translate(16 18)"/><rect x="72" y="96" width="960" height="600" rx="54" fill="{CORAL}"/>'
             + T(552, 214, 'hello', 128, 700, CREAM, 'middle', sp=-5) + T(552, 270, 'my name is', 46, 700, CREAM, 'middle')
             + f'<rect x="72" y="304" width="960" height="300" fill="#fbf8f0"/><text x="552" y="{454 + z * .33}" font-family="Marker" font-size="{z}" fill="{INK}" text-anchor="middle">{name}</text>'
             + T(552, 664, 'visitor ' + no + '  ·  the six minute show', 40, 700, CREAM, 'middle') + '</g>')
    s.append(f'<image href="{who}" x="1050" y="250" width="520" height="520" {PIX}/>')
    s.append(T(62, 858, 'said hi at ' + time + '. we waved.', 56, 700, SUN, sp=-1.5) + T(1538, 856, 'officenoun.xyz/live', 40, 700, CREAM, 'end'))
    return svg(''.join(s), 1600, 900)
if __name__ == '__main__':
    name, no, time, out = sys.argv[1:5]
    shoot([(visitor(name, no, time, N('wave', 'body-orange', 'sunset', 'square-blue')), 1600, 900, '/tmp/v.png')])
    Image.open('/tmp/v.png').convert('RGB').quantize(160, dither=0).save(out)
