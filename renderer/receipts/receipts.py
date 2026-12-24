"""a till receipt for everybody who had the holiday special.   python3 receipts.py [order numbers]   -> cards/receipt-NNN.png
orders.json is made on the spot from the wallet's own receipts and isn't kept in here."""
import json, sys, datetime, unicodedata, html
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from calls import *
from PIL import Image
MO = 'Liberation Mono'; GREY = '#6b7280'
HEAD = {322:'rangefinder',321:'moon',320:'index-card',319:'bear',318:'jellyfish',317:'cake',316:'pillow',315:'couch',314:'rosebud',313:'mug',312:'calculator',311:'milk',310:'calendar',309:'wallet',308:'fence',307:'mirror',306:'index-card',305:'bubble-speech',304:'diamond-blue',303:'stapler',302:'cd',301:'mug',300:'fir',299:'paintbrush',298:'igloo',297:'smile',296:'bag',295:'house',294:'ghost-B',293:'lightning-bolt',292:'gnome',291:'cone',290:'paperclip',289:'hanger',288:'watch',287:'toaster',286:'wallsafe',285:'pillow',284:'flower',283:'sunset',282:'diamond-red',281:'flower',280:'wave',279:'flamingo',278:'doughnut',277:'moose',276:'cow',275:'bonsai',274:'thumbsup',273:'heart',272:'treasurechest',271:'snowglobe',270:'bell',269:'mailbox',268:'ducky',267:'pencil-tip',266:'saturn',265:'clover',264:'firehydrant',263:'star-sparkles',262:'chilli',261:'rainbow',260:'chameleon',259:'taxi',258:'index-card',257:'oyster',256:'cookie',255:'cotton-candy',254:'robot',253:'goat',252:'heart',251:'crown',250:'pineapple',249:'thumbsup',248:'skateboard',247:'goldfish',246:'star-sparkles',245:'nigiri',244:'egg',243:'clover',242:'ghost-B',241:'spaghetti',240:'hotdog',239:'cone',238:'steak',237:'cash-register',236:'mixer',235:'shark',234:'bat',233:'hanger',232:'wallet',231:'whale-alive',230:'pencil-tip',229:'diamond-red',228:'vending-machine',227:'factory-dark',226:'fence',225:'orangutan',224:'pickle',223:'watermelon',222:'wall',221:'chain',220:'mushroom',219:'pizza',218:'queencrown',217:'crt-bsod',216:'shower',215:'piano',214:'tiger',213:'hockeypuck',212:'abstract',211:'hair',210:'drill',209:'turing',208:'onion',207:'bigfoot-yeti',206:'porkbao',205:'banana',204:'volleyball',203:'boxingglove',202:'highheel',201:'bag',200:'peanut',199:'burger-dollarmenu',198:'cannedham',197:'goat',196:'weight',195:'chicken',194:'pie',193:'basketball',192:'horse-deepfried',191:'faberge',190:'pumpkin',189:'retainer',188:'chips',187:'snowmobile',186:'cheese',185:'pirateship',184:'doughnut',183:'vent',182:'lint',181:'orca',180:'blueberry',179:'pillow',178:'curling-stone',177:'pop',176:'diamond-blue',175:'skilift',174:'cd',173:'frog',172:'sand-castle',171:'gnome',170:'crane',169:'bank',168:'croc-hat',167:'clutch',166:'cow',165:'microwave',164:'fax-machine',163:'raven',162:'boombox',161:'tooth',160:'wizardhat',159:'coffeebean',158:'moose',157:'squid',156:'treasurechest',155:'werewolf',154:'garlic',1:'earth',2:'ruler-triangular',3:'island',4:'milk',5:'car',6:'camcorder',7:'smile',8:'gavel',9:'lips',10:'dna',11:'blackhole',12:'egg',13:'fox',14:'beet',15:'snowglobe',16:'chefhat',17:'mustard',18:'outlet',19:'rgb',20:'hotdog',21:'shrimp-tempura',22:'fan',23:'ring',24:'capybara',25:'index-card',26:'sandwich',27:'beanie',28:'baseball-gameball',29:'whale',30:'potato',31:'bigfoot',32:'rabbit',33:'chipboard',34:'goldfish',35:'volcano',36:'bonsai',153:'aardvark',37:'wave',38:'oyster',39:'mug',40:'sandwich',41:'icepop-b',42:'lightning-bolt',43:'toaster',44:'panda',45:'cassettetape',46:'bonsai',47:'brain',48:'maze',49:'crown',50:'chocolate',51:'otter',52:'flamingo',53:'plane',54:'cat',55:'hardhat',56:'saw',57:'mailbox',58:'fir',59:'dog',60:'owl',61:'pyramid',62:'green-snake',63:'beluga',64:'laptop',65:'paintbrush',66:'cordlessphone',67:'road',68:'chameleon',69:'sailboat',70:'bell',71:'watch',72:'toothbrush-fresh',73:'igloo',74:'wallsafe',75:'tornado',76:'crystalball',77:'washingmachine',78:'console-handheld',79:'mountain-snowcap',80:'firehydrant',81:'duck',82:'snowman',83:'robot',84:'kangaroo',85:'cloud',86:'star-sparkles',87:'rosebud',88:'film-strip',89:'moon',90:'sunset',91:'mirror',92:'nigiri',93:'saturn',94:'thumbsup',95:'couch',96:'bear',97:'piggybank',98:'paperclip',99:'tuba',100:'cake',101:'helicopter',102:'calendar',103:'dino',104:'saguaro',105:'jellyfish',106:'pufferfish',107:'capybara',108:'pineapple',109:'calculator',110:'grouper',111:'flower',112:'skateboard',113:'ufo',114:'crab',115:'chart-bars',116:'clover',117:'noodles',118:'jupiter',119:'bagpipe',120:'mouse',121:'film-35mm',122:'cottonball',123:'zebra',124:'dictionary',125:'macaroni',126:'satellite',127:'lock',128:'cherry',129:'cookie',130:'stapler',131:'heart',132:'sponge',133:'boot',134:'bubblegum',135:'unicorn',136:'ducky',137:'cotton-candy',138:'rangefinder',139:'house',140:'rainbow',141:'bubble-speech',142:'backpack',143:'pyramid',144:'box',145:'taco-classic',146:'bell',147:'panda',148:'bonsai',149:'rock',150:'taxi',151:'chilli',152:'flower'}
GROUND = (('#ffb81f', '#c98a00'), ('#79d3bd', '#3f9c86'), ('#ff9fb0', '#d96a80'), ('#8fb4ff', '#4f78cc'), ('#ff5f3f', '#c23a1e'), ('#b79bff', '#7f5fd0'))
BODY = ('red', 'computerblue', 'green', 'gold', 'teal', 'purple'); SPEC = ('black', 'red', 'black', 'red', 'blue', 'black')
wide = lambda s: sum(1.02 if unicodedata.east_asian_width(c) in 'WF' else (.36 if c in "iljtfrI.,'| " else .82 if c in 'mwMW@' else .62 if c.isupper() else .53) for c in s)
def bars(sig, x, y, w, h):
    """their transaction, as a barcode"""
    al = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'; n = 0
    for c in sig: n = n * 58 + al.index(c)
    b = n.to_bytes(64, 'big')[:26]; runs = [1 + (v >> (2 * k) & 3) for v in b for k in range(4)]; u = w / sum(runs); o = []; on = True
    for r in runs:
        if on: o.append(R(round(x, 2), y, round(r * u, 2), h, INK))
        x += r * u; on = not on
    return ''.join(o)
def receipt(no, r):
    g, d = GROUND[no % 6]; X, PW, Y1 = 78, 1010, 1816; e = lambda s: html.escape(s, quote=False); MD = X + PW / 2; L, RT = X + 66, X + PW - 66
    t = datetime.datetime.fromtimestamp(r['t'], datetime.timezone(datetime.timedelta(hours=-8))); hh = t.strftime('%-I:%M:%S ') + ('am' if t.hour < 12 else 'pm'); nm = r['name']; z = min(150, 860 / max(1, wide(nm)))
    teeth = f'M{X} 86H{X+PW}V{Y1}' + ''.join(f'L{X+PW-(i+.5)*PW/20:.1f} {Y1+34}L{X+PW-(i+1)*PW/20:.1f} {Y1}' for i in range(20)) + 'Z'
    dash = lambda y: f'<path d="M{L} {y}H{RT}" stroke="{INK}" stroke-width="5" stroke-dasharray="14 12"/>'
    s = [R(0, 0, W, H, g), R(0, 1852, W, 148, INK), f'<path d="{teeth}" transform="translate(18 20)" fill="{d}"/>', f'<path d="{teeth}" fill="#fffdf6"/>', rr(30, 40, 1106, 78, 24, INK), R(66, 84, 1034, 12, '#050a1c')]
    s += [T(MD, 218, 'another day at the office', 74, 700, INK, 'middle', sp=-2.6), T(MD, 270, 'open late. mostly by accident.', 40, 500, GREY, 'middle', sp=-.9)]
    s += [T(L - 6, 506, f'order {no}', 218 if no < 100 else 196, 700, '#c92c12', sp=-10), T(L, 566 + z * .62, e(nm), round(z, 1), 700, INK, sp=round(-z * .03, 2))]
    y = 770; s.append(dash(y)); G = [('1 office noun', '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu'), ('1 team moon', 'As8u7KjSeu2SismVWfz5R9bKWmSim9qWSr9o5MxHitMB')]
    if no >= 240: G.append(('100 team moo', '3W51GaYhGyKVNR5zZrHYRr2FWQedj82mz5fvTVpKVLzF'))                       # the cows came at 11:41 on december 23
    G.append(('2 cents', 'in solana. for your thoughts'))
    if no >= 248: G.append(('2 more cents', 'in dollars. for the second thoughts'))
    st, a_, b_, c_ = {3: (128, 66, 31, 42), 4: (100, 56, 27, 34), 5: (79, 46, 23, 27)}[len(G)]
    for i, (q, code) in enumerate(G):
        yy = y + (92 if len(G) == 3 else 72 if len(G) == 4 else 56) + i * st; s += [T(L, yy, q, a_, 700, INK, sp=-a_ * .033), T(RT, yy, '$0.00', a_ - 6, 700, INK, 'end', fam=MO), T(L, yy + c_, code, b_, 400, GREY, fam=MO, sp=-.4)]
    y = 1196; s += [dash(y), T(L, y + 116, 'total', 116, 700, INK, sp=-4.6), T(RT, y + 112, '$0.00', 108, 700, INK, 'end', fam=MO, sp=-3)]
    s += [T(L, y + 180, f'paid by the office, {hh}, december {t.day}, 2026', 40, 500, INK, sp=-1.1), T(L, y + 230, f'you’re line {r["line"]} in the phone book', 40, 500, INK, sp=-1.1)]
    s += [bars(r['sig'], L, 1468, PW - 132, 150), T(L, 1662, 'this barcode is made out of your transaction', 36, 500, GREY, sp=-.8), T(MD, 1752, 'nothing to claim. nothing to sign.', 50, 700, INK, 'middle', sp=-1.6)]
    z = 14; s += [im(HEAD[no], BODY[(no // 6 + no) % 6], SPEC[(no // 6 + no) % 6], 1120, 1852 - 32 * z, z)]
    # the clock says when it was served, and under it how long that took
    cx, cy, q = 1352, 372, 176; tm = t.hour % 12 + t.minute / 60 + t.second / 3600; hand = lambda a, l, w, c: f'<path d="M{cx} {cy}L{cx+l*math.sin(math.radians(a)):.1f} {cy-l*math.cos(math.radians(a)):.1f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
    s += [f'<circle cx="{cx+12}" cy="{cy+14}" r="{q}" fill="{d}"/>', f'<circle cx="{cx}" cy="{cy}" r="{q}" fill="{INK}"/>', f'<circle cx="{cx}" cy="{cy}" r="{q-26}" fill="#fffdf6"/>'] + [f'<circle cx="{cx+118*math.sin(k*math.pi/6):.1f}" cy="{cy-118*math.cos(k*math.pi/6):.1f}" r="{9 if k%3 else 14}" fill="{INK}"/>' for k in range(12)]
    s += [hand(tm * 30, 66, 20, INK), hand(tm * 360, 100, 14, INK), hand(t.second * 6, 104, 6, '#c92c12'), f'<circle cx="{cx}" cy="{cy}" r="16" fill="#c92c12"/>']
    pl = lambda n, w: f'{n} {w}' + ('' if n == 1 else 's')
    if r['wait'] is None: s += [T(cx, 660, 'served at', 62, 500, INK, 'middle', sp=-1.8), T(cx, 768, t.strftime('%-I:%M'), 124, 700, INK, 'middle', sp=-4.6)]
    else:
        q = [(r['wait'] // 3600, 'hour'), (r['wait'] % 3600 // 60, 'minute'), (r['wait'] % 60, 'second')]
        while not q[0][0]: q.pop(0)
        a, b = pl(*q[0]), pl(*q[1]) if len(q) > 1 else ''
        s += [T(cx, 660, 'you waited', 62, 500, INK, 'middle', sp=-1.8), T(cx, 758, a, 104 if 'hour' in a else 88, 700, INK, 'middle', sp=-4)] + ([T(cx, 850, b, 84, 700, INK, 'middle', sp=-3.2)] if b else []) + [T(cx, 922 if b else 836, 'that one’s on us.', 48, 500, INK, 'middle', sp=-1.4)]
    s += [T(60, 1950, 'thanks for waiting.' if (r['wait'] or 9999) > 600 else 'thanks for coming.', 78, 700, CREAM, sp=-2.8), sig(1540, 1950, SUN, 50)]
    return svg(''.join(s), W, H)
def wide_card(no, r):
    """the same receipt, lying down, for when somebody passes the link on"""
    g, d = GROUND[no % 6]; CW, CH = 1600, 840; e = lambda x: html.escape(x, quote=False); X, PW, Y1 = 60, 1000, 676; L, RT = X + 56, X + PW - 56; z = min(118, 850 / max(1, wide(r['name'])))
    teeth = f'M{X} 40H{X+PW}V{Y1}' + ''.join(f'L{X+PW-(i+.5)*PW/22:.1f} {Y1+28}L{X+PW-(i+1)*PW/22:.1f} {Y1}' for i in range(22)) + 'Z'; dash = lambda y: f'<path d="M{L} {y}H{RT}" stroke="{INK}" stroke-width="5" stroke-dasharray="14 12"/>'
    s = [R(0, 0, CW, CH, g), R(0, 712, CW, 128, INK), f'<path d="{teeth}" transform="translate(16 16)" fill="{d}"/>', f'<path d="{teeth}" fill="#fffdf6"/>', rr(16, -30, 1088, 84, 22, INK)]
    s += [T(L - 5, 232, f'order {no}', 186, 700, '#c92c12', sp=-8.4), T(L, 280 + z * .72, e(r['name']), round(z, 1), 700, INK, sp=round(-z * .03, 2)), dash(424), T(L, 540, 'total', 112, 700, INK, sp=-4.4), T(RT, 536, '$0.00', 108, 700, INK, 'end', fam=MO, sp=-3), bars(r['sig'], L, 580, PW - 112, 74)]
    z = 12; k = (no // 6 + no) % 6; s += [im(HEAD[no], BODY[k], SPEC[k], 1138, 712 - 32 * z, z)]; cx = 1330; pl = lambda n, w: f'{n} {w}' + ('' if n == 1 else 's')
    if r['wait'] is not None:
        q = [(r['wait'] // 3600, 'hour'), (r['wait'] % 3600 // 60, 'minute'), (r['wait'] % 60, 'second')]
        while not q[0][0]: q.pop(0)
        s += [T(cx, 122, 'you waited', 60, 500, INK, 'middle', sp=-1.8), T(cx, 208, pl(*q[0]), 88, 700, INK, 'middle', sp=-3.4)] + ([T(cx, 288, pl(*q[1]), 74, 700, INK, 'middle', sp=-2.8)] if len(q) > 1 else [])
    s += [T(56, 796, f'officenoun.xyz/receipts/{no}', 62, 700, CREAM, sp=-2.2), sig(1546, 794, SUN, 46)]
    return svg(''.join(s), CW, CH)
if __name__ == '__main__':
    import os
    O_ = {int(k): v for k, v in json.load(open('/tmp/private/orders.json')).items()}; args = [a for a in sys.argv[1:] if a.isdigit()]; want = [int(a) for a in args] or sorted(O_); C = '/tmp/live/public/live/cards'; os.makedirs('/tmp/rc', exist_ok=True); os.makedirs('/tmp/live/public/live/receipts', exist_ok=True); RD = '/tmp/live/public/live/receipts'
    tall = [n for n in want if not os.path.exists(f'{C}/receipt-{n:03d}.png') or 'again' in sys.argv]
    shoot([(receipt(n, O_[n]), W, H, f'/tmp/rc/{n}.png') for n in tall] + [(wide_card(n, O_[n]), 1600, 840, f'/tmp/rc/w{n}.png') for n in want])
    for n in tall: Image.open(f'/tmp/rc/{n}.png').convert('RGB').resize((1080, 1350), Image.LANCZOS).quantize(64, dither=0).save(f'{C}/receipt-{n:03d}.png')
    for n in want:
        Image.open(f'/tmp/rc/w{n}.png').convert('RGB').resize((1200, 630), Image.LANCZOS).quantize(64, dither=0).save(f'{RD}/{n}.png')
        Image.open(f'{C}/receipt-{n:03d}.png').convert('RGB').resize((360, 450), Image.LANCZOS).save(f'{RD}/{n}.webp', quality=82, method=6)
    print(len(tall), 'tall,', len(want), 'wide and small')
