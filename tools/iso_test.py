"""等轴房间：草地环境 + 房间软边 + 布局微调。"""
import os
import random
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"
OUT = r"D:\dsh-work\dsh-fish-house\assets\iso-test.png"

BG = "image-f0738647.jpg"

ITEMS = [
    ("image-df86e631.jpg", 72, 33, 0.12),   # 鱼骨挂饰（右墙，下移）
    ("image-eeacefaf.jpg", 42, 55, 0.17),   # 石床
    ("image-75913fa6.jpg", 27, 62, 0.10),   # 石水槽
    ("image-b465812a.jpg", 71, 57, 0.13),   # 篝火
    ("image-a9d77978.jpg", 33, 74, 0.14),   # 货台（上移回房间内）
    ("image-bc19645a.jpg", 67, 76, 0.10),   # 工具（上移回房间内）
]
HERO = ("image-fbde30c2.jpg", 50, 64, 0.19)

W, H = 1000, 800
GRASS = {"base": (58, 82, 52), "blade": (96, 134, 72)}


def grass_background():
    rng = np.random.default_rng(3)
    low = rng.integers(-14, 15, size=(H // 8, W // 8, 1)).astype(float)
    low = np.repeat(np.repeat(low, 8, axis=0), 8, axis=1)[:H, :W]
    fine = np.random.default_rng(5).integers(-5, 6, size=(H, W, 1)).astype(float)
    arr = np.array(GRASS["base"], dtype=float).reshape(1, 1, 3) + low + fine
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))

    d = ImageDraw.Draw(img)
    rnd = random.Random(11)
    for _ in range(5200):
        x, y = rnd.randint(0, W - 2), rnd.randint(3, H - 2)
        d.line([(x, y), (x + rnd.choice([-1, 0, 1]), y - rnd.randint(2, 4))], fill=GRASS["blade"])
    return img


def cut_gray(img, tol=42):
    arr = np.array(img.convert("RGB")).astype(int)
    h, w, _ = arr.shape
    corners = np.array([arr[3, 3], arr[3, w - 4], arr[h - 4, 3], arr[h - 4, w - 4]])
    bg = np.median(corners, axis=0)
    dist = np.abs(arr - bg).sum(axis=2)
    alpha = np.where(dist < tol, 0, 255).astype(np.uint8)
    a = Image.fromarray(alpha).filter(ImageFilter.MinFilter(3))
    return Image.fromarray(np.dstack([arr.astype(np.uint8), np.array(a)]), "RGBA")


def cut_sprite(img, tol=52):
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


def soften_room(room):
    """房间边缘轻微模糊，并压一圈柔和投影，让它坐进草地。"""
    r, g, b, a = room.split()
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    room = Image.merge("RGBA", (r, g, b, a))
    return room


def place(canvas, img, cx_pct, cy_pct, width_pct):
    target = int(canvas.size[0] * width_pct)
    img = img.copy()
    img.thumbnail((target, int(target * 1.6)), Image.LANCZOS)
    cx, cy = canvas.size[0] * cx_pct / 100, canvas.size[1] * cy_pct / 100
    x, y = int(cx - img.width / 2), int(cy - img.height / 2)

    sw, sh = img.width, max(12, int(img.height * 0.20))
    shadow = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    d = ImageDraw.Draw(shadow)
    d.ellipse([sw * 0.18, 0, sw * 0.82, sh * 0.80], fill=(0, 0, 0, 95))
    shadow = shadow.filter(ImageFilter.GaussianBlur(6))
    canvas.alpha_composite(shadow, (x, int(y + img.height - sh * 0.42)))
    canvas.alpha_composite(img, (x, y))


def main():
    canvas = grass_background().convert("RGBA")

    room = Image.open(os.path.join(SRC, BG)).convert("RGB")
    rw, rh = room.size
    ratio = 5 / 4
    if rw / rh > ratio:
        nw = int(rh * ratio)
        room = room.crop(((rw - nw) // 2, 0, (rw - nw) // 2 + nw, rh))
    else:
        nh = int(rw / ratio)
        room = room.crop((0, (rh - nh) // 2, rw, (rh - nh) // 2 + nh))
    room = room.resize((W, H), Image.LANCZOS)
    room = soften_room(cut_gray(room))

    # 房间投影
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    shadow.putalpha(room.split()[3].filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * 0.35)))
    canvas.alpha_composite(shadow, (0, 5))
    canvas.alpha_composite(room, (0, 0))

    for fn, px, py, sc in sorted(ITEMS, key=lambda t: t[2]):
        place(canvas, cut_sprite(Image.open(os.path.join(SRC, fn))), px, py, sc)

    place(canvas, cut_sprite(Image.open(os.path.join(SRC, HERO[0]))), HERO[1], HERO[2], HERO[3])

    canvas.convert("RGB").save(OUT, quality=94)
    print("saved", OUT)


main()
