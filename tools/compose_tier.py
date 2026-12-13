"""按档位合成房间预览图。用法: python compose_tier.py t1|t5|t12"""
import os
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"
ASSET_ROOT = r"D:\dsh-work\dsh-fish-house\assets"

TIERS = {
    "t1": {
        "background": "image-ebb9d179.jpg",
        "bed": "image-eeacefaf.jpg",
        "fire": "image-b465812a.jpg",
        "water": "image-75913fa6.jpg",
        "shelf": "image-a9d77978.jpg",
        "decor": "image-df86e631.jpg",
        "tools": "image-bc19645a.jpg",
        "hero": "image-fbde30c2.jpg",
        "slots": {
            "bed": (61, 64, 0.17, True),
            "water": (23, 60, 0.11, False),
            "shelf": (13, 74, 0.16, False),
            "fire": (83, 73, 0.14, False),
            "decor": (52, 22, 0.16, False),
            "tools": (70, 82, 0.10, False),
        },
        "hero_slot": (42, 62, 0.37),
    },
    "t5": {
        "background": "image-7166c3e9.jpg",
        "bed": "image-42d34014.jpg",
        "fire": "image-b212ce9f.jpg",
        "water": "image-d5d2fbf9.jpg",
        "shelf": "image-3596553c.jpg",
        "decor": "image-201b1df1.jpg",
        "tools": "image-6680de6a.jpg",
        "hero": "image-fbde30c2.jpg",
        "slots": {
            "bed": (62, 64, 0.20, False),
            "water": (16, 53, 0.15, False),
            "shelf": (12, 76, 0.13, False),
            "fire": (84, 72, 0.13, False),
            "decor": (64, 20, 0.11, False),
            "tools": (20, 88, 0.12, False),
        },
        "hero_slot": (41, 61, 0.35),
    },
    "t12": {
        "background": "image-02ef0467.jpg",
        "bed": "image-4cd9e1b7.jpg",
        "fire": "image-c0643d0a.jpg",
        "water": "image-774e24f2.jpg",
        "shelf": "image-aab82439.jpg",
        "decor": "image-f3e999ba.jpg",
        "tools": "image-fa5e8dbd.jpg",
        "hero": "image-fbde30c2.jpg",
        "slots": {
            "bed": (65, 70, 0.19, False),
            "water": (12, 51, 0.12, False),
            "shelf": (8, 82, 0.11, False),
            "fire": (85, 60, 0.19, False),
            "decor": (64, 18, 0.12, False),
            "tools": (18, 88, 0.12, False),
        },
        "hero_slot": (41, 60, 0.34),
    },
}


def cut_bg(img, tol=52):
    arr = np.array(img.convert("RGB")).astype(int)
    h, w, _ = arr.shape
    corners = np.array([arr[3, 3], arr[3, w - 4], arr[h - 4, 3], arr[h - 4, w - 4]])
    bg = np.median(corners, axis=0)
    dist = np.abs(arr - bg).sum(axis=2)
    alpha = np.where(dist < tol, 0, 255).astype(np.uint8)
    a = Image.fromarray(alpha).filter(ImageFilter.MinFilter(3))
    out = Image.fromarray(np.dstack([arr.astype(np.uint8), np.array(a)]), "RGBA")
    bbox = out.split()[3].getbbox()
    if bbox:
        out = out.crop(bbox)
    return out


def place(canvas, img, cx_pct, cy_pct, width_pct, flip=False):
    W, H = canvas.size
    if flip:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    target_w = int(W * width_pct)
    img = img.copy()
    img.thumbnail((target_w, int(target_w * 1.6)), Image.LANCZOS)
    cx, cy = W * cx_pct / 100, H * cy_pct / 100
    x = int(cx - img.width / 2)
    y = int(cy - img.height / 2)

    sw, sh = img.width, max(12, int(img.height * 0.24))
    shadow = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    d = ImageDraw.Draw(shadow)
    d.ellipse([sw * 0.14, 0, sw * 0.86, sh * 0.82], fill=(0, 0, 0, 105))
    shadow = shadow.filter(ImageFilter.GaussianBlur(6))
    canvas.alpha_composite(shadow, (x, int(y + img.height - sh * 0.45)))
    canvas.alpha_composite(img, (x, y))


def main():
    key = sys.argv[1] if len(sys.argv) > 1 else "t1"
    cfg = TIERS[key]
    out_dir = os.path.join(ASSET_ROOT, key)
    os.makedirs(out_dir, exist_ok=True)

    bg = Image.open(os.path.join(SRC, cfg["background"])).convert("RGBA")
    w, h = bg.size
    ratio = 5 / 4
    if w / h > ratio:
        nw = int(h * ratio)
        left = (w - nw) // 2
        bg = bg.crop((left, 0, left + nw, h))
    else:
        nh = int(w / ratio)
        top = (h - nh) // 2
        bg = bg.crop((0, top, w, top + nh))
    bg = bg.resize((1000, 800), Image.LANCZOS)
    canvas = bg.copy()

    ordered = sorted(cfg["slots"].items(), key=lambda kv: kv[1][1])
    for name, (px, py, scale, flip) in ordered:
        path = os.path.join(SRC, cfg[name])
        img = cut_bg(Image.open(path))
        place(canvas, img, px, py, scale, flip)

    hero_path = os.path.join(SRC, cfg["hero"])
    hero = cut_bg(Image.open(hero_path))
    place(canvas, hero, cfg["hero_slot"][0], cfg["hero_slot"][1], cfg["hero_slot"][2])

    final = os.path.join(out_dir, "preview.png")
    canvas.convert("RGB").save(final, quality=93)
    bg.save(os.path.join(out_dir, "background.png"))
    print("done:", key, canvas.size)


main()
