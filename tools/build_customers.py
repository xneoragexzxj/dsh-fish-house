"""处理顾客立绘为 webp。"""
import os
from PIL import Image, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"
OUT = r"D:\dsh-work\dsh-fish-house\assets\customers"
os.makedirs(OUT, exist_ok=True)

CUSTOMERS = {
    # 已有
    "bakery": "image-b5a6887b.jpg",
    "mail": "image-2e6da8ee.jpg",
    "collector": "image-bbf9f65a.jpg",
    # 200 / 500 / 1000（可爱型）
    "dessert": "image-37d913d1.jpg",
    "florist": "image-8ab069ed.jpg",
    "bookworm": "image-4be50775.jpg",
    # 3000 / 5000 / 10000 / 30000 / 50000（夸张型）
    "alien": "image-57094cc3.jpg",
    "cthulhu": "image-e1d431d9.jpg",
    "cyborg": "image-89e44ff6.jpg",
    "hologram": "image-2ab7c36e.jpg",
    "traveler": "image-6416d92b.jpg",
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


total = 0
for name, fn in CUSTOMERS.items():
    src = os.path.join(SRC, fn)
    if not os.path.exists(src):
        print("缺:", name, fn)
        continue
    img = cut_bg(Image.open(src))
    img.thumbnail((360, 420), Image.LANCZOS)
    out = os.path.join(OUT, f"{name}.webp")
    img.save(out, "WEBP", quality=90, method=6)
    total += os.path.getsize(out)
    print(f"{name}.webp {os.path.getsize(out) // 1024}KB")

print(f"总 {total / 1024:.0f} KB")
