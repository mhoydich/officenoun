#!/usr/bin/env python3
"""Prints each of the walk's pictures into the log, small.

Some readers of a run can see its log and not its files. Each picture goes out as one line: PINGPIC, its name,
and the picture as base64. With Pillow it's a small JPEG. Without, it's the whole PNG.

    python3 Tools/pictures.py <folder of pictures>
"""
import base64
import io
import os
import sys

try:
    from PIL import Image
except ImportError:
    Image = None

folder = sys.argv[1] if len(sys.argv) > 1 else "pictures"
for name in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
    if not name.endswith(".png"):
        continue
    path = os.path.join(folder, name)
    if Image is None:
        with open(path, "rb") as whole:
            data = whole.read()
    else:
        with Image.open(path) as picture:
            small = picture.convert("RGB")
            small.thumbnail((540, 1400))
            out = io.BytesIO()
            small.save(out, "JPEG", quality=60)
            data = out.getvalue()
    print("PINGPIC %s %s" % (name[:-4], base64.b64encode(data).decode()))
