"""britain: a chip shop's letterboard, a few letters gone walkabout, everything free."""
from common3 import *
fonts('oswald/700', 'oswald/400', 'ibm-plex-mono/700', 'caveat/700')
WH, YEL, RED, BK = '#f4f1e6', '#ffd23a', '#c31f1f', '#0f0f10'
OS, M = 'Oswald', "'IBM Plex Mono'"
def B(x, y, s, size, fill=WH, a='start', mx=None, wt=700, ls=2): return T(x, y, s, size, fill, OS, wt, a, mx, extra=f'letter-spacing="{ls}" filter="url(#peg)"')
o = '<defs><filter id="peg" x="-5%" y="-30%" width="110%" height="170%"><feDropShadow dx="2" dy="4" stdDeviation="1.2" flood-color="#000" flood-opacity=".9"/></filter></defs>'
# tiled wall, the lit sign
o += f'<rect width="{W}" height="{H}" fill="#e8ece6"/>' + ''.join(f'<path d="M{x} 0V{H}" stroke="#b9c2bc" stroke-width="3"/>' for x in range(0, W, 100)) + ''.join(f'<path d="M0 {y}H{W}" stroke="#b9c2bc" stroke-width="3"/>' for y in range(0, H, 100))
o += f'<rect x="30" y="20" width="1140" height="128" rx="14" fill="{RED}" stroke="#7a1010" stroke-width="6"/><rect x="44" y="34" width="1112" height="100" rx="8" fill="none" stroke="{WH}" stroke-width="4"/>'
o += T(600, 112, 'THE OFFICE NOUN CHIPPY', 76, WH, OS, 700, 'middle', 1060, extra='letter-spacing="4"')
# the board
o += '<rect x="30" y="164" width="1140" height="1152" rx="8" fill="#a9adb0"/><rect x="38" y="172" width="1124" height="1136" rx="4" fill="#6e7276"/>'
o += f'<rect x="48" y="182" width="1104" height="1116" fill="#17181a"/>' + ''.join(f'<path d="M48 {y}H1152" stroke="#050506" stroke-width="5"/><path d="M48 {y + 4}H1152" stroke="#2c2e31" stroke-width="2"/>' for y in range(194, 1296, 17))
o += B(600, 292, 'FANCY COMING IN?', 108, YEL, 'middle', 1040)
o += B(600, 398, 'THE KETTLE’S ON.', 96, WH, 'middle', 1040)
o += f'<rect x="70" y="426" width="1060" height="118" fill="{RED}"/>' + T(600, 476, 'IT’S NOT A REAL JOB.', 48, WH, OS, 700, 'middle', 1020, extra='letter-spacing="2"') + T(600, 526, 'NO PAY, NO INTERVIEW, NOTHING TO FILL IN.', 40, WH, OS, 700, 'middle', 1020)
def item(y, n, name): return B(84, y, n, 46, YEL) + B(140, y, name, 46, WH, 'start', 810) + B(1116, y, 'FREE', 48, YEL, 'end')
def link(y, s): return T(140, y, s, 40, WH, M, 700, extra='filter="url(#peg)"')
def itemf(y, n, name, tail='FREE', c=YEL): return B(84, y, n, 46, YEL) + B(140, y, name, 46, WH, 'start', 810) + B(1116, y, tail, 48, c, 'end')
o += itemf(616, '1', 'A CHAIR') + link(666, 'officenoun.xyz/live')
o += itemf(742, '2', 'A CUP OF TEA') + B(140, 792, 'BRING A CUP. AND, IF YOU CAN, SOME TEA.', 34, '#cfd3d6', wt=400)
o += itemf(872, '3', 'A PICTURE, ONE EACH') + B(140, 922, 'REPLY WITH A TEZOS ADDRESS:', 34, '#cfd3d6', wt=400) + T(606, 922, 'wallet.kukai.app', 36, WH, M, 700, extra='filter="url(#peg)"')
o += itemf(1002, '4', 'THE MEMECOIN', 'OFF', RED) + B(140, 1052, 'NOT ON THE MENU IN BRITAIN. FAIR ENOUGH.', 34, '#cfd3d6', wt=400)
# the extras, with one letter upside down and one that has fallen off
o += B(84, 1176, 'SCRAPS', 36, WH) + B(230, 1176, 'FREE', 36, YEL) + B(376, 1176, 'MUSHY PE', 36, WH) 
pass
o += f'<g transform="rotate(180 566 1163)">{B(556, 1176, "A", 36)}</g>' + B(579, 1176, 'S', 36) + B(636, 1176, 'OFF', 36, RED)
o += B(818, 1176, 'CHIP', 36, WH) + f'<g transform="rotate(34 912 1190)">{B(902, 1200, "S", 36)}</g>' + B(942, 1176, 'ARE OFF', 36, RED, mx=170)
o += B(600, 1232, 'OPEN ALL NIGHT, INCLUDING TONIGHT.  @officenoun', 32, WH, 'middle', 1040, 400, 1)
o += B(600, 1276, 'NOBODY HERE WILL ASK FOR A PASSWORD OR SECRET WORDS.', 32, YEL, 'middle', 1040, 400, 1)
# the counter, three regulars and their chips
o += '<rect x="0" y="1446" width="1200" height="54" fill="#8d9399"/><rect x="0" y="1446" width="1200" height="9" fill="#dfe3e6"/>'
for spec, x in ((('red', 'ketchup', 'square-black'), 96), (('yellow', 'potato' if 'head-potato' in PART['heads'] else 'peanut', 'square-blue'), 520), (('darkbrown', 'mustard', 'square-black'), 944)):
    o += nsvg(spec, x, 1446 - 160 + 0, 5) 
def cone(x):
    s = ''.join(f'<rect x="{x - 42 + i * 13}" y="{1350 - (i % 3) * 12}" width="11" height="60" rx="3" fill="#f2c14e" stroke="#b9821f" stroke-width="2" transform="rotate({(i - 3) * 5} {x - 36 + i * 13} 1400)"/>' for i in range(7))
    return s + f'<path d="M{x - 56} 1380H{x + 56}L{x} 1446Z" fill="#fffaf0" stroke="#8a8a84" stroke-width="3"/><path d="M{x - 40} 1394H{x + 40}" stroke="{RED}" stroke-width="6"/>'
o += cone(380) + cone(820)


im = render(o)
rng = np.random.default_rng(9)
# fluorescent tube somewhere above
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); v = 1.05 - .12 * (((xx - 600) / 800) ** 2 + ((yy - 380) / 1200) ** 2)
save(paper(np.clip(im * v[..., None], 0, 255).astype(np.uint8), 1, .022))
