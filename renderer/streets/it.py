"""italy: a 1920s aperitivo poster. one leap, one light, one espresso.   python3 it.py"""
from common3 import *
fonts('oswald/700', 'oswald/400', 'limelight/400', 'ibm-plex-mono/700')
BK, CREAM, O1, O2, O3 = '#0c0908', '#f6ead0', '#ff7a14', '#ffa62b', '#c94a0c'
OS, LM, M = 'Oswald', 'Limelight', "'IBM Plex Mono'"
def C(x, y, s, size, fill, fam=OS, wt=700, mx=None, extra=''): return T(x, y, s, size, fill, fam, wt, 'middle', mx, extra)
def S(x, y, s, size, fill, wt=700, mx=None, fam=OS): return T(x, y, s, size, fill, fam, wt, 'start', mx)
o = f'<rect width="{W}" height="{H}" fill="{BK}"/>'
# the one light: it comes up from the floor and throws the figure into the air
o += f'<defs><linearGradient id="l" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="{O3}" stop-opacity="0"/><stop offset=".45" stop-color="{O1}"/><stop offset="1" stop-color="{O2}"/></linearGradient><filter id="chalk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter></defs>'
o += f'<g transform="translate(0 -28)" filter="url(#chalk)"><path d="M40 772C300 740 330 560 430 420C540 260 700 170 900 190C1010 204 1090 290 1066 372C900 300 800 350 746 470C664 660 420 790 40 772Z" fill="url(#l)"/>'
o += f'<path d="M60 700C270 660 300 420 470 290C620 176 800 150 960 172" fill="none" stroke="{O2}" stroke-width="9" opacity=".8"/><path d="M130 776C420 776 640 690 730 520C790 410 880 380 1000 396" fill="none" stroke="{O1}" stroke-width="16"/></g>'
# the leaper
o += f'<g transform="rotate(-15 560 430)">{nsvg(("redpinkish", "coffeebean", "square-black"), 352, 208, 13)}</g>'
# the espresso, sent flying after it
o += '<g transform="rotate(17 960 600)">'
o += f'<ellipse cx="955" cy="690" rx="160" ry="34" fill="{CREAM}"/><ellipse cx="955" cy="682" rx="112" ry="20" fill="#d9c9a4"/>'
o += f'<path d="M1046 580C1116 560 1124 650 1032 656" fill="none" stroke="{CREAM}" stroke-width="22"/><path d="M852 560H1060C1056 640 1030 678 1000 682H912C882 678 856 640 852 560Z" fill="{CREAM}"/><ellipse cx="956" cy="560" rx="104" ry="24" fill="{CREAM}"/><ellipse cx="956" cy="561" rx="88" ry="17" fill="#4a1f0c"/><path d="M896 562q40 12 96-2" stroke="#b5651d" stroke-width="7" fill="none"/></g>'
o += f'<g fill="none" stroke="{CREAM}" stroke-linecap="round"><path d="M988 500C950 462 1026 440 990 396" stroke-width="12"/><path d="M1040 516C1012 488 1066 468 1040 436" stroke-width="7"/></g>'
# name
o += C(600, 118, 'UFFICIO NOUN', 104, CREAM, LM, 400, 1100)
o += T(46, 172, 'APERTO TUTTI I GIORNI', 27, O2, OS, 400)
# headline
o += C(600, 874, 'VIENI? C’È IL CAFFÈ.', 116, CREAM, OS, 700, 1110)
o += f'<rect x="40" y="900" width="1120" height="108" fill="{O1}"/>' + C(600, 948, 'Non è un lavoro vero.', 46, BK, mx=1080) + C(600, 994, 'Niente stipendio, niente colloquio, niente moduli.', 38, BK, mx=1080)
def step(y, n): return C(76, y + 24, n, 86, O1, LM, 400)
o += step(1046, '1') + S(130, 1048, 'Crea un indirizzo Solana', 35, CREAM, 400) + T(1156, 1050, 'phantom.com/download', 38, O2, M, 700, 'end', mx=600)
o += f'<path d="M130 1078H1160" stroke="{CREAM}" stroke-width="1.5" opacity=".35"/>'
o += step(1112, '2') + S(130, 1116, 'Crea un indirizzo Tezos', 35, CREAM, 400) + T(1156, 1118, 'wallet.kukai.app', 38, O2, M, 700, 'end')
o += f'<path d="M130 1146H1160" stroke="{CREAM}" stroke-width="1.5" opacity=".35"/>'
o += step(1196, '3') + S(130, 1190, 'Rispondi con uno dei due indirizzi.', 35, CREAM, 400, 1020) + S(130, 1238, 'Il pacco delle feste è gratis, uno a testa.', 40, O2, mx=1020)
o += S(130, 1276, 'Solana: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO e due centesimi di dollaro', 27, CREAM, 400, 1020) + S(130, 1308, 'Tezos: un’immagine Office Noun', 27, CREAM, 400)
o += f'<path d="M130 1326H1160" stroke="{CREAM}" stroke-width="1.5" opacity=".35"/>'
o += step(1366, '4') + S(130, 1366, 'Siamo anche su pump.fun', 35, CREAM, 400) + T(130, 1408, CA, 34, O2, M, 700, mx=1030)
o += C(600, 1452, 'È un memecoin: non promette niente.  @officenoun', 29, CREAM, OS, 400, 1100)
o += C(600, 1488, 'Nessuno dell’ufficio ti chiederà mai password o parole segrete.', 29, O2, OS, 400, 1100)
im = render(o)
# lithographic stone: speckle where the ink did not take
rng = np.random.default_rng(15); f = im.astype(np.float32)
tooth = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (3, 3), 0); lit = (f.sum(2) > 160)
f += ((tooth > .66) & ~lit)[..., None] * 7; f -= ((tooth > .68) & lit)[..., None] * 20
save(paper(np.clip(f, 0, 255).astype(np.uint8), 2, .02))
