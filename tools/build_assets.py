"""把生成的 png/jpg 处理成可直接入库的 webp 素材。"""
import os
from PIL import Image, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"
OUT = r"D:\dsh-work\dsh-fish-house\assets"

# 各档素材
TIERS = {
    "t1": {
        "background": "image-ebb9d179.jpg",
        "bed": "image-eeacefaf.jpg",
        "fire": "image-b465812a.jpg",
        "water": "image-75913fa6.jpg",
        "shelf": "image-a9d77978.jpg",
        "decor": "image-df86e631.jpg",
        "tools": "image-bc19645a.jpg",
    },
    "t5": {
        "background": "image-7166c3e9.jpg",
        "bed": "image-42d34014.jpg",
        "fire": "image-b212ce9f.jpg",
        "water": "image-d5d2fbf9.jpg",
        "shelf": "image-3596553c.jpg",
        "decor": "image-201b1df1.jpg",
        "tools": "image-6680de6a.jpg",
    },
    "t12": {
        "background": "image-02ef0467.jpg",
        "bed": "image-4cd9e1b7.jpg",
        "fire": "image-c0643d0a.jpg",
        "water": "image-774e24f2.jpg",
        "shelf": "image-aab82439.jpg",
        "decor": "image-f3e999ba.jpg",
        "tools": "image-fa5e8dbd.jpg",
    },
}

HERO = {
    "idle": "image-fbde30c2.jpg",
    "work": "image-2755d958.jpg",
    "hold": "image-aa718acc.jpg",
    "rest": "image-7c3b40d6.jpg",
    "welcome": "image-d6285c0a.jpg",
}

CUSTOMERS = {
    "bakery": "image-b5a6887b.jpg",
    "mail": "image-2e6da8ee.jpg",
    "collector": "image-bbf9f65a.jpg",
}

FX = {"coin": "image-8a1c200e.jpg"}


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


def save_webp(img, path, quality=86):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "WEBP", quality=quality, method=6)
    return os.path.getsize(path)


total = 0
report = []

for tier, files in TIERS.items():
    for name, fn in files.items():
        src = os.path.join(SRC, fn)
        if not os.path.exists(src):
            report.append(f"缺: {tier}/{name}")
            continue
        img = Image.open(src).convert("RGBA")
        if name == "background":
            # 背景不抠，裁成 5:4 并压到 1000 宽
            w, h = img.size
            ratio = 5 / 4
            if w / h > ratio:
                nw = int(h * ratio)
                left = (w - nw) // 2
                img = img.crop((left, 0, left + nw, h))
            else:
                nh = int(w / ratio)
                top = (h - nh) // 2
                img = img.crop((0, top, w, top + nh))
            img = img.resize((1000, 800), Image.LANCZOS)
            size = save_webp(img, os.path.join(OUT, tier, f"{name}.webp"), 84)
        else:
            img = cut_bg(img)
            img.thumbnail((256, 320), Image.LANCZOS)
            size = save_webp(img, os.path.join(OUT, tier, f"{name}.webp"))
        total += size
        report.append(f"{tier}/{name}.webp  {size // 1024}KB")

for group, files, maxh in [
    ("hero", HERO, 320),
    ("customers", CUSTOMERS, 300),
    ("fx", FX, 160),
]:
    for name, fn in files.items():
        src = os.path.join(SRC, fn)
        if not os.path.exists(src):
            report.append(f"缺: {group}/{name}")
            continue
        img = cut_bg(Image.open(src).convert("RGBA"))
        img.thumbnail((400, maxh), Image.LANCZOS)
        size = save_webp(img, os.path.join(OUT, group, f"{name}.webp"))
        total += size
        report.append(f"{group}/{name}.webp  {size // 1024}KB")

print("\n".join(report))
print(f"\n总计: {total / 1024:.0f} KB")
