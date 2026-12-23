"""a coat hook held for somebody:  python3 hook.py handle 'the tag' out.png"""
import sys
from floors import *
from folk import spr
from PIL import Image
who, tag, out = sys.argv[1:4]; P = lambda a: uri(Image.fromarray(a[:, :, [2, 1, 0, 3]])); W = H = 1600; pix = 'style="image-rendering:pixelated"'; G = '#1f6f5e'
o = [f'<rect width="{W}" height="{H}" fill="{SUN}"/><rect y="1290" width="{W}" height="310" fill="{INK}"/><rect y="1290" width="{W}" height="10" fill="{CORAL}"/>', T(60, 200, 'take your time.', 196, 700, INK, sp=-10)]
o.append(f'<rect x="150" y="330" width="1300" height="74" fill="{INK}"/>' + ''.join(f'<rect x="{x - 9}" y="380" width="18" height="52" fill="{INK}"/><circle cx="{x}" cy="436" r="24" fill="{CREAM}"/>' for x in (290, 545, 800, 1055, 1310)))
o.append(f'<circle cx="290" cy="500" r="44" fill="none" stroke="{CORAL}" stroke-width="20"/><path d="M290 544V700M290 640H334M290 690H350" stroke="{CORAL}" stroke-width="20" fill="none"/>')
o.append(f'<path d="M545 440V474a26 26 0 0 1 0 52" fill="none" stroke="{INK}" stroke-width="13"/><path d="M505 526H585L562 790H528Z" fill="{MINT}"/><path d="M545 526V790" stroke="{G}" stroke-width="6"/><rect x="536" y="786" width="18" height="44" fill="{INK}"/>')
o.append(f'<path d="M1010 560C1010 440 1100 440 1100 560" fill="none" stroke="{INK}" stroke-width="13"/><rect x="965" y="552" width="180" height="150" fill="{PINK}"/><rect x="965" y="552" width="180" height="56" fill="{BLUE}"/><rect x="1043" y="594" width="24" height="30" fill="{CREAM}"/>')
o.append(f'<path d="M1310 440V480" stroke="{INK}" stroke-width="10"/><path d="M1220 600H1400L1380 480H1240Z" fill="{CREAM}"/><rect x="1196" y="596" width="228" height="26" fill="{CREAM}"/><rect x="1231" y="556" width="158" height="36" fill="{CORAL}"/>')
rose = lambda x, y, r: f'<circle cx="{x}" cy="{y}" r="{r}" fill="#e23a4e"/><path d="M{x - r * .62} {y - r * .1}A{r * .62} {r * .62} 0 1 1 {x + r * .5} {y + r * .42}M{x - r * .28} {y + r * .2}A{r * .34} {r * .34} 0 1 1 {x + r * .3} {y}" fill="none" stroke="#a51c33" stroke-width="{r * .15}" stroke-linecap="round"/>'
o.append(f'<path d="M800 446L716 520M800 446L884 520" stroke="{INK}" stroke-width="7"/><path d="M800 650C806 740 796 800 802 880" fill="none" stroke="{G}" stroke-width="13"/><ellipse cx="842" cy="786" rx="42" ry="17" fill="{G}" transform="rotate(-32 842 786)"/><ellipse cx="762" cy="826" rx="42" ry="17" fill="{G}" transform="rotate(30 762 826)"/>' + rose(800, 688, 62) + f'<g transform="rotate(-3 800 570)"><rect x="652" y="512" width="296" height="116" fill="{CREAM}"/><rect x="662" y="522" width="276" height="96" fill="none" stroke="{INK}" stroke-width="5"/>' + T(800, 590, tag, 58, 700, INK, 'middle', sp=-2) + '</g>')
o.append(f'<image href="{P(spr(who))}" x="90" y="842" width="448" height="448" {pix}/><image href="{ROOF}" x="1062" y="842" width="448" height="448" {pix}/>')
o.append(T(60, 1444, 'the hook stays yours.', 112, 700, SUN, sp=-5) + T(62, 1536, 'something free goes on it when the tezos wallet is ready.', 52, 500, CREAM, sp=-1))
shoot([(svg(''.join(o), W, H), W, H, out)])
