"""把第 1 档素材拼成一张房间预览图（按用户的标注布局）。"""
import os
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"
OUT = r"D:\dsh-work\dsh-fish-house\assets\t1"
os.makedirs(OUT, exist_ok=True)

ASSETS = {
    "background": "image-ebb9d179.jpg",
    "bed": "image-eeacefaf.jpg",
    "fire": "image-b465812a.jpg",
    "water": "image-75913fa6.jpg",
    "shelf": "image-a9d77978.jpg",
    "decor": "image-df86e631.jpg",
    "tools": "image-bc19645a.jpg",
}

# (x%, y%, 宽度占比, 是否左右镜像)
SLOTS = {
    "bed": (61, 64, 0.17, True),
    "water": (23, 60, 0.11, False),
    "shelf": (13, 74, 0.16, False),
    "fire": (83, 73, 0.14, False),
    "decor": (52, 22, 0.16, False),
    "tools": (70, 82, 0.10, False),
}

HERO = (42, 62, 0.37)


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


def place(canvas, img, cx_pct, cy_pct, width_pct, flip=False, shadow=True):
    W, H = canvas.size
    if flip:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    target_w = int(W * width_pct)
    target_h = int(target_w * 1.15)
    img = img.copy()
    img.thumbnail((target_w, target_h), Image.LANCZOS)
    cx, cy = W * cx_pct / 100, H * cy_pct / 100
    x = int(cx - img.width / 2)
    y = int(cy - img.height / 2)
    if shadow:
        sw, sh = img.width, max(12, int(img.height * 0.24))
        shadow_img = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
        d = ImageDraw.Draw(shadow_img)
        d.ellipse([sw * 0.14, 0, sw * 0.86, sh * 0.82], fill=(0, 0, 0, 105))
        shadow_img = shadow_img.filter(ImageFilter.GaussianBlur(6))
        canvas.alpha_composite(shadow_img, (x, int(y + img.height - sh * 0.45)))
    canvas.alpha_composite(img, (x, y))


def main():
    bg = Image.open(os.path.join(SRC, ASSETS["background"])).convert("RGBA")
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

    # 先放后排（y 小的），再放前排（y 大的），保证前后遮挡正确
    ordered = sorted(SLOTS.items(), key=lambda kv: kv[1][1])
    for key, (px, py, scale, flip) in ordered:
        img = cut_bg(Image.open(os.path.join(SRC, ASSETS[key])))
        place(canvas, img, px, py, scale, flip)
        img.save(os.path.join(OUT, f"{key}.png"))

    hero_src = os.path.join(SRC, "image-fbde30c2.jpg")
    if os.path.exists(hero_src):
        hero = cut_bg(Image.open(hero_src))
        place(canvas, hero, HERO[0], HERO[1], HERO[2])

    final = os.path.join(OUT, "preview.png")
    canvas.convert("RGB").save(final, quality=93)
    bg.save(os.path.join(OUT, "background.png"))
    print("done:", canvas.size)


main()
