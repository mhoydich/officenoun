#!/usr/bin/env python3
"""Draws the app icon: the middle of the poster, with two of its rings. Needs Pillow.

    python3 Tools/icon.py Resources/Assets.xcassets/AppIcon.appiconset/icon-1024.png

The App Store wants 1024 x 1024 with no transparency, and rounds the corners itself.
"""
import math
import sys
from PIL import Image, ImageChops, ImageDraw

PAPER, PINK, TEAL, CYAN = (0xF1, 0xE9, 0xD8), (0xE8, 0x24, 0x6F), (0x1F, 0x7A, 0x78), (0x15, 0x96, 0xD6)
OVER = 3                      # drawn three times the size, then brought down, so the edges are smooth
SIDE = 1024 * OVER
K = SIDE / 820.0              # the poster's middle 820 units fill the icon
MID = SIDE / 2


def layer():
    return Image.new("RGB", (SIDE, SIDE), (255, 255, 255))


def rings():
    sheet = layer()
    pen = ImageDraw.Draw(sheet)
    pitch, tilt = 21.0, 0.26
    cos, sin = math.cos(tilt), math.sin(tilt)
    n = int(480 / pitch) + 2
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            gx, gy = i * pitch, j * pitch
            x, y = gx * cos - gy * sin, gx * sin + gy * cos
            r = math.hypot(x, y)
            for near, far, size in ((214, 276, 1.0), (330, 392, 0.8)):
                if near <= r <= far:
                    d = pitch * 0.44 * size * K
                    cx, cy = MID + (x - 5) * K, MID + (y + 4) * K
                    pen.ellipse((cx - d, cy - d, cx + d, cy + d), fill=PINK)
    return sheet


def middle():
    core = 150 * K
    sheet = layer()
    lines = Image.new("RGB", (SIDE, SIDE), (255, 255, 255))
    pen = ImageDraw.Draw(lines)
    step, thick = 15 * K, 7.5 * K
    y = -SIDE
    while y < SIDE * 2:
        pen.line((-SIDE, y, SIDE * 2, y), fill=TEAL, width=int(round(thick)))
        y += step
    lines = lines.rotate(math.degrees(0.6), resample=Image.BICUBIC, center=(MID, MID), fillcolor=(255, 255, 255))
    mask = Image.new("L", (SIDE, SIDE), 0)
    ImageDraw.Draw(mask).ellipse((MID - core, MID - core, MID + core, MID + core), fill=255)
    sheet.paste(lines, (0, 0), mask)
    halo = ImageDraw.Draw(sheet)
    r, ox, oy = core + 2 * K, 7 * K, -5 * K
    halo.ellipse((MID + ox - r, MID + oy - r, MID + ox + r, MID + oy + r), outline=CYAN, width=int(round(4 * K)))
    return sheet


def main(out):
    paper = Image.new("RGB", (SIDE, SIDE), PAPER)
    printed = ImageChops.multiply(ImageChops.multiply(paper, rings()), middle())
    printed.resize((1024, 1024), Image.LANCZOS).save(out, "PNG", optimize=True)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "icon-1024.png")
