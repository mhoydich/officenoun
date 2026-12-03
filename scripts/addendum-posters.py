# Dev-only: draws the two Office Noun Addendum posters (hero ad + parts list) as PNGs.
#   python3 scripts/addendum-posters.py
# Needs Pillow and the Bitstream Charter / Inter fonts (falls back to Caladea / DejaVu).
# Run `node scripts/addendum.mjs` first; this reads public/addendum/v1/addendum.json and nouns/*.png.
# Look: an Ogilvy-era corporate print ad (one picture, one headline, plain long copy, logo bottom right),
# with art deco rules, midcentury type and a little 2027 glitch on the picture.
import json, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "public/addendum/v1")
M = json.load(open(os.path.join(OUT, "addendum.json")))
PAPER, INK, GOLD, SOFT = (245, 242, 234), (20, 20, 22), (176, 136, 40), (92, 92, 96)
CYAN, MAGENTA = (69, 250, 255), (249, 56, 216)


def font(names, size):
    for name in names:
        for folder in ("/usr/share/fonts/X11/Type1", "/usr/share/fonts/opentype/inter", "/usr/share/fonts/truetype/crosextra", "/usr/share/fonts/truetype/dejavu"):
            path = os.path.join(folder, name)
            if os.path.exists(path):
                return ImageFont.truetype(path, size)
    return ImageFont.load_default()


SERIF_BOLD = lambda s: font(["c0632bt_.pfb", "Caladea-Bold.ttf", "DejaVuSerif-Bold.ttf"], s)
SERIF = lambda s: font(["c0648bt_.pfb", "Caladea-Regular.ttf", "DejaVuSerif.ttf"], s)
SERIF_ITALIC = lambda s: font(["c0649bt_.pfb", "Caladea-Italic.ttf", "DejaVuSerif.ttf"], s)
SANS_BLACK = lambda s: font(["InterDisplay-Black.otf", "Inter-Black.otf", "DejaVuSans-Bold.ttf"], s)
SANS_SEMI = lambda s: font(["InterDisplay-SemiBold.otf", "Inter-SemiBold.otf", "DejaVuSans.ttf"], s)


def noun(slug, px):
    return Image.open(os.path.join(OUT, f"nouns/{slug}.png")).convert("RGB").resize((px, px), Image.NEAREST)


def glitch(img):
    # Two torn rows, one through the noggles and one through the suit: the slice slides sideways,
    # its red channel slips a little further, and the gap it leaves fills with cyan or magenta.
    out = img.copy()
    w, h = img.size
    for at, band, shift, fringe in ((0.41, 10, 18, CYAN), (0.78, 8, -12, MAGENTA)):
        y = int(h * at)
        strip = img.crop((0, y, w, y + band))
        r, g, b = strip.split()
        r = r.transform(r.size, Image.AFFINE, (1, 0, -6 if shift > 0 else 6, 0, 1, 0))
        out.paste(Image.merge("RGB", (r, g, b)), (shift, y))
        edge = 0 if shift > 0 else w + shift
        out.paste(Image.new("RGB", (abs(shift), band), fringe), (edge, y))
    return out


def rules(d, y, x0, x1):
    d.line((x0, y, x1, y), fill=GOLD, width=3)
    d.line((x0, y + 8, x1, y + 8), fill=GOLD, width=1)


def sunrise(d, cx, y, s=4):
    # The addendum's deco sunrise as a tiny ornament.
    for dx, dy in [(-5, 0), (-4, 1), (-3, 2), (-2, 3), (5, 0), (4, 1), (3, 2), (2, 3)]:
        d.rectangle((cx + dx * s, y + dy * s, cx + dx * s + s - 1, y + dy * s + s - 1), fill=GOLD)
    for dy in range(4):
        d.rectangle((cx - s // 2 - s // 2, y + dy * s, cx + s, y + dy * s + s - 1), fill=GOLD)
    for i, half in enumerate([2, 3, 4]):
        d.rectangle((cx - half * s + s // 2, y + (4 + i) * s, cx + half * s + s // 2 - 1, y + (5 + i) * s - 1), fill=GOLD)


def wrap(d, text, f, width):
    words, lines, line = text.split(), [], ""
    for w in words:
        test = (line + " " + w).strip()
        if d.textlength(test, font=f) <= width:
            line = test
        else:
            lines.append(line)
            line = w
    lines.append(line)
    return lines


def kicker(d, x, y, text, size=18):
    f = SANS_SEMI(size)
    for ch in text:
        d.text((x, y), ch, font=f, fill=INK)
        x += d.textlength(ch, font=f) + size * 0.22
    return x


def signoff(d, W, y):
    f = SANS_BLACK(40)
    label = "Office Noun"
    d.text((W - 90 - d.textlength(label, font=f), y), label, font=f, fill=INK)
    small = SANS_SEMI(16)
    tag = "officenoun.xyz/addendum"
    d.text((W - 90 - d.textlength(tag, font=small), y + 52), tag, font=small, fill=SOFT)


def hero(tear=True, name="poster-hero.png"):
    W, H = 1200, 1500
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    rules(d, 64, 90, W - 90)
    kicker(d, 90, 92, "OFFICE NOUN ADDENDUM  ·  VOLUME 1  ·  2027")
    pic = noun("the-copywriter", 576)
    pic = glitch(pic) if tear else pic
    img.paste(pic, ((W - 576) // 2, 150))
    hf = SERIF_BOLD(76)
    d.text((90, 770), "Twelve new parts.", font=hf, fill=INK)
    d.text((90, 852), "No rights reserved.", font=hf, fill=INK)
    body = SERIF(23)
    left = ("We drew five heads, three pairs of noggles, three accessories and a navy pinstripe "
            "suit for the Nouns. A typewriter. A punch card. The filing cabinet with the drawer "
            "that sticks. The water cooler, where the real meetings happen. A limestone tower, "
            "all corner offices.")
    right = ("Each part sits on the same 32 by 32 grid, in the same palette, in the same format "
             "as the Nouns themselves, so it drops into any Nouns tool. Every one is CC0. Put it "
             "in your product, your game or your ad. You don't have to ask us. Credit is kind, "
             "never required.")
    y0 = 968
    for col, text in ((90, left), (630, right)):
        y = y0
        for line in wrap(d, text, body, 480):
            d.text((col, y), line, font=body, fill=INK)
            y += 34
    strip = [n["slug"] for n in M["nouns"] if n["slug"] != "the-copywriter"]
    x, size = 90, 84
    gap = (W - 180 - size * len(strip)) / (len(strip) - 1)
    for slug in strip:
        img.paste(noun(slug, size), (int(x), 1218))
        x += size + gap
    rules(d, 1340, 90, W - 90)
    d.text((90, 1372), "Unofficial addendum to the Nouns. Not endorsed by Nouns DAO.", font=SERIF_ITALIC(18), fill=SOFT)
    signoff(d, W, 1366)
    img.save(os.path.join(OUT, name), optimize=True)


def parts_list():
    W, H = 1200, 1600
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    rules(d, 64, 90, W - 90)
    kicker(d, 90, 92, "OFFICE NOUN ADDENDUM  ·  VOLUME 1  ·  CC0")
    d.text((90, 140), "The parts list.", font=SERIF_BOLD(66), fill=INK)
    d.text((90, 222), "Twelve parts, each shown on a whole Noun. Same grid, same palette, same format.", font=SERIF(22), fill=SOFT)
    traits = {t["filename"]: t for t in M["traits"]}
    tile, cols = 220, 4
    gx = (W - 180 - tile * cols) / (cols - 1)
    for i, n in enumerate(M["nouns"]):
        t = traits[n["features"]]
        x = int(90 + (i % cols) * (tile + gx))
        y = 290 + (i // cols) * 400
        img.paste(noun(n["slug"], tile), (x, y))
        d.text((x, y + tile + 14), f"No. {i + 1:02d}", font=SANS_SEMI(15), fill=GOLD)
        size = 22
        while d.textlength(t["label"].capitalize(), font=SERIF_BOLD(size)) > tile + 20 and size > 14:
            size -= 1
        d.text((x, y + tile + 36), t["label"].capitalize(), font=SERIF_BOLD(size), fill=INK)
        yy = y + tile + 68
        for line in wrap(d, t["line"], SERIF(16), tile + 10)[:3]:
            d.text((x, yy), line, font=SERIF(16), fill=SOFT)
            yy += 22
    rules(d, 1478, 90, W - 90)
    d.text((90, 1506), "All twelve are CC0. Use them for anything.", font=SERIF_ITALIC(20), fill=INK)
    signoff(d, W, 1498)
    img.save(os.path.join(OUT, "poster-parts.png"), optimize=True)


def card(slug, tear=False, size=1200):
    # A square card for one Noun: the picture, its name, the part it shows and one plain line.
    W = H = size
    k = size / 1200
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    rules(d, int(70 * k), int(90 * k), W - int(90 * k))
    kicker(d, int(90 * k), int(96 * k), "OFFICE NOUN ADDENDUM  ·  VOLUME 1  ·  CC0", size=max(12, int(17 * k)))
    n = next(n for n in M["nouns"] if n["slug"] == slug)
    t = next(t for t in M["traits"] if t["filename"] == n["features"])
    no = [x["slug"] for x in M["nouns"]].index(slug) + 1
    px = int(704 * k)
    pic = noun(slug, px)
    img.paste(glitch(pic) if tear else pic, ((W - px) // 2, int(150 * k)))
    x0 = (W - px) // 2
    y = int(150 * k) + px + int(34 * k)
    d.text((x0, y), f"No. {no:02d}  ·  {t['label'].upper()}", font=SANS_SEMI(max(12, int(16 * k))), fill=GOLD)
    d.text((x0, y + int(28 * k)), n["name"] + ".", font=SERIF_BOLD(int(52 * k)), fill=INK)
    yy = y + int(96 * k)
    for line in wrap(d, t["line"], SERIF(int(25 * k)), px)[:2]:
        d.text((x0, yy), line, font=SERIF(int(25 * k)), fill=SOFT)
        yy += int(34 * k)
    rules(d, H - int(96 * k), int(90 * k), W - int(90 * k))
    mark, tag = SANS_BLACK(int(26 * k)), SANS_SEMI(max(11, int(14 * k)))
    d.text((W - int(90 * k) - d.textlength("Office Noun", font=mark), H - int(70 * k)), "Office Noun", font=mark, fill=INK)
    d.text((int(90 * k), H - int(62 * k)), "officenoun.xyz/addendum", font=tag, fill=SOFT)
    return img


def reel(out, size=1080, tear=True):
    # Twelve cards in turn, each held a moment, with a two-frame tear between them.
    frames, durations = [], []
    slugs = [n["slug"] for n in M["nouns"]]
    for i, slug in enumerate(slugs):
        clean = card(slug, size=size)
        frames.append(clean); durations.append(1100)
        if tear:
            torn = card(slugs[(i + 1) % len(slugs)], tear=True, size=size)
            frames.append(torn); durations.append(90)
    pal = [f.convert("P", palette=Image.ADAPTIVE, colors=128) for f in frames]
    pal[0].save(out, save_all=True, append_images=pal[1:], duration=durations, loop=0, optimize=True, disposal=1)


if __name__ == "__main__":
    hero()
    parts_list()
    card("the-chairman").save(os.path.join(OUT, "card-the-chairman.png"), optimize=True)
    card("the-hotfix", tear=True).save(os.path.join(OUT, "card-the-hotfix.png"), optimize=True)
    reel(os.path.join(OUT, "reel.gif"))
    # Plain versions with no torn rows, for a launch without the glitch.
    hero(tear=False, name="poster-hero-plain.png")
    reel(os.path.join(OUT, "reel-plain.gif"), tear=False)
    print("wrote posters, two cards, reel.gif and the plain versions")
