#!/usr/bin/env python3
"""The gallery channel's own copies of its pictures.

    python3 scripts/walls-pictures.py        after scripts/walls.mjs

objkt's picture server only answers objkt. A page on any other site that points at it gets nothing back, and it
looks fine on your own machine, because localhost is let in. So the artists' files come off IPFS once, when this
is run, and we keep small copies: public/live/walls/big/ (what's up on the wall, whole; the ones that move, move)
and public/live/walls/small/ (their other work, as thumbnails, each one linked to its own page).
Needs Pillow and ffmpeg. It only makes what's missing, and takes away what nothing points at any more.
"""
import base64, concurrent.futures as cf, io, json, os, re, subprocess, sys, tempfile, urllib.parse, urllib.request
from PIL import Image, ImageOps, ImageSequence

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "live", "walls")
GATEWAYS = ["https://ipfs.filebase.io/ipfs/", "https://ipfs.fileship.xyz/", "https://gateway.pinata.cloud/ipfs/"]
CIRCLE = "QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc"  # the same grey circle on every old Hic et Nunc token
Image.MAX_IMAGE_PIXELS = 200_000_000
key = lambda c, t: f"{c[3:11]}-{t[:16]}".lower()


def ask(url, data=None, wait=60):
    h = {"User-Agent": "officenoun-wall/2", **({"Content-Type": "application/json"} if data else {})}
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h), timeout=wait) as r:
        return r.read()


def tokens(want):
    q, out = "query($w:[token_bool_exp!]!){token(where:{_or:$w}){fa_contract token_id mime artifact_uri display_uri thumbnail_uri}}", {}
    want = sorted(want)
    for i in range(0, len(want), 50):
        w = [{"fa_contract": {"_eq": c}, "token_id": {"_eq": t}} for c, t in want[i:i + 50]]
        for r in json.loads(ask("https://data.objkt.com/v3/graphql", json.dumps({"query": q, "variables": {"w": w}}).encode()))["data"]["token"]:
            out[r["fa_contract"], r["token_id"]] = r
    return out


def file(uri):
    if re.match(r"data:image/[a-z+.-]+;base64,", uri or ""): return base64.b64decode(uri.split(",", 1)[1])  # kept on the chain itself
    m = re.fullmatch(r"ipfs://([A-Za-z0-9]{40,})(/[^?#]*)?(\?[^#]*)?", uri or "")
    if not m or m[1] == CIRCLE: return None
    for g in GATEWAYS:
        try: return ask(g + m[1] + urllib.parse.quote(m[2] or ""))
        except Exception: pass


def flat(b):
    im = Image.open(io.BytesIO(b)); im.seek(0); im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "PA") or "transparency" in im.info:
        im = im.convert("RGBA"); bg = Image.new("RGBA", im.size, "white"); bg.alpha_composite(im); im = bg
    return im.convert("RGB")


def picture(b, out, most, q):
    im = flat(b); k = most / max(im.size)
    if max(im.size) <= 64:  # drawn one pixel at a time, so every pixel stays a square
        im = im.resize((im.width * int(k), im.height * int(k)), Image.NEAREST); im.save(out, "WEBP", lossless=True, method=5); return im.size
    if k < 1: im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    im.save(out, "WEBP", quality=q, method=5); return im.size


def film(b, out, gif, most=720):
    with tempfile.TemporaryDirectory() as d:
        src = os.path.join(d, "in"); open(src, "wb").write(b)
        p = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", src], capture_output=True, text=True).stdout)
        w, h, long = p["streams"][0]["width"], p["streams"][0]["height"], float(p["format"].get("duration") or 0)
        if gif: long = sum(f.info.get("duration", 100) or 100 for f in ImageSequence.Iterator(Image.open(io.BytesIO(b)))) / 1000
        k = most / max(w, h); up = k >= 2 and gif; k = int(k) if up else min(1, k)
        W, H = round(w * k) // 2 * 2, round(h * k) // 2 * 2
        t = min(48, long * max(1, -(-8 // long)) if long else 8)  # short loops go round until there's eight seconds of them
        vf = f"format=rgba,split[a][b];[a]drawbox=c=white:t=fill:replace=1[w];[w][b]overlay=format=rgb,fps={25 if gif else 30},scale={W}:{H}:flags={'neighbor' if up else 'lanczos'},format=yuv420p"
        tmp = out + ".part.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", *(["-ignore_loop", "0"] if gif else []), "-i", src, "-t", f"{t:.3f}", "-an", "-filter_complex", vf, "-c:v", "libx264", "-preset", "medium", "-crf", "25", "-maxrate", "1000k", "-bufsize", "2000k", "-movflags", "+faststart", tmp], check=True)
        os.replace(tmp, out); return W, H


def main():
    art = json.load(open(os.path.join(HERE, "art.json"))); up = [p for p in art["pieces"] if p["kind"] != "set" and p["c"] != "solana"]
    near = {(x["c"], x["t"]) for f in art["people"] for x in (f.get("first"), f.get("last")) if x} | {(m[0], m[1]) for p in art["pieces"] for m in p.get("more") or []}
    near = {n for n in near if n[0] != "solana"}; T = tokens(near | {(p["c"], p["t"]) for p in up}); missing, keep = [], set()
    names = [key(*n) for n in near]; assert len(set(names)) == len(names), "two pictures want the same name"
    for d in ("big", "small"): os.makedirs(os.path.join(HERE, d), exist_ok=True)

    def small(n):
        out = os.path.join(HERE, "small", key(*n) + ".webp"); keep.add(out)
        if os.path.exists(out): return
        r = T.get(n) or {}
        for u in dict.fromkeys((r.get("thumbnail_uri"), r.get("display_uri"), r.get("artifact_uri"))):
            try:
                b = file(u)
                if b and picture(b, out, 264, 74): return
            except Exception: pass
        try: picture(ask(f"https://assets.objkt.media/file/assets-003/{n[0]}/{n[1]}/thumb400"), out, 264, 74); return  # a film or a 3D model with no cover: objkt took a picture
        except Exception: pass
        missing.append((n, "small"))

    def big(p):
        moves = p["kind"] in ("gif", "video"); out = os.path.join(HERE, "big", key(p["c"], p["t"]) + (".mp4" if moves else ".webp")); keep.add(out)
        if os.path.exists(out): return
        r = T.get((p["c"], p["t"])) or {}
        for u in dict.fromkeys(((r.get("artifact_uri"),) if moves or (r.get("mime") or "").startswith("image/") else ()) + (r.get("display_uri"), r.get("thumbnail_uri"))):
            try:
                b = file(u)
                if not b: continue
                if moves: film(b, out, p["kind"] == "gif"); return
                picture(b, out, 1000, 82); return
            except Exception as e: print("  ", p["name"], str(e)[:120])
        try:  # drawn by code, with no picture on file: objkt took one, so we go and get that, once
            picture(ask(f"https://assets.objkt.media/file/assets-003/{p['c']}/{p['t']}/social"), out, 1000, 82); return
        except Exception as e: print("  ", p["name"], str(e)[:120])
        missing.append(((p["c"], p["t"]), "big"))

    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(small, sorted(near)))
    print(len(near), "small", flush=True)
    with cf.ThreadPoolExecutor(2) as ex: list(ex.map(big, up))
    for d in ("big", "small"):
        for f in os.listdir(os.path.join(HERE, d)):
            if os.path.join(HERE, d, f) not in keep: os.remove(os.path.join(HERE, d, f))
    size = lambda d: sum(os.path.getsize(os.path.join(HERE, d, f)) for f in os.listdir(os.path.join(HERE, d))) / 1e6
    print(f"{len(up)} on the wall, {size('big'):.1f} MB; {len(near)} small ones, {size('small'):.1f} MB; missing: {missing}")


if __name__ == "__main__": main()
