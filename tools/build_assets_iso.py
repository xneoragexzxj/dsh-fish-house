"""等轴版素材入库：背景压 webp、家具抠图压 webp、角色动作压 webp。"""
import os
from PIL import Image, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"
ROOT = r"D:\dsh-work\dsh-fish-house\assets"

ITEMS = {
    "t2": {
        "bed": "image-31054a95.jpg",
        "fire": "image-25d21dc0.jpg",
        "water": "image-d9dcd3ae.jpg",
        "decor": "image-9395cb43.jpg",
        "tools": "image-9ed289e4.jpg",
        "shelf": "image-625b3b77.jpg",
    },
    "t3": {
        "bed": "image-ebb9aa7a.jpg",
        "fire": "image-e6b09dcd.jpg",
        "water": "image-b0bddd73.jpg",
        "decor": "image-8f659c08.jpg",
        "tools": "image-a7c3358e.jpg",
        "shelf": "image-5f5ddbdc.jpg",
    },
    "t4": {
        "bed": "image-29d0917f.jpg",
        "fire": "image-246fc543.jpg",
        "water": "image-66f8dbb8.jpg",
        "decor": "image-def39b46.jpg",
        "tools": "image-60bc1a2e.jpg",
        "shelf": "image-200fdee8.jpg",
    },
    "t6": {
        "bed": "image-31942682.jpg",
        "fire": "image-b4b1c295.jpg",
        "water": "image-d7c3fb5e.jpg",
        "decor": "image-d73a628f.jpg",
        "tools": "image-34557e73.jpg",
        "shelf": "image-9ac94b7b.jpg",
    },
    "t7": {
        "bed": "image-73560ab5.jpg",
        "fire": "image-299b56ce.jpg",
        "water": "image-7f9039f6.jpg",
        "decor": "image-4658bf5f.jpg",
        "tools": "image-783989d1.jpg",
        "shelf": "image-c6931eb6.jpg",
    },
    "t8": {
        "bed": "image-e4a0d903.jpg",
        "fire": "image-9b758429.jpg",
        "water": "image-7970719c.jpg",
        "decor": "image-0bd2567a.jpg",
        "tools": "image-61ffb1bc.jpg",
        "shelf": "image-6263f49d.jpg",
    },
    "t9": {
        "bed": "image-6f8da0fb.jpg",
        "fire": "image-bfee4e8a.jpg",
        "water": "image-c66de40c.jpg",
        "decor": "image-8913fa64.jpg",
        "tools": "image-6f5142d8.jpg",
        "shelf": "image-87d50d55.jpg",
    },
    "t10": {
        "bed": "image-4cd9e1b7.jpg",
        "fire": "image-ea64516e.jpg",
        "water": "image-0e16949d.jpg",
        "decor": "image-f3e999ba.jpg",
        "tools": "image-fa5e8dbd.jpg",
        "shelf": "image-fcc9ff0a.jpg",
    },
    "t11": {
        "bed": "image-0545567a.jpg",
        "fire": "image-51ff69f9.jpg",
        "water": "image-a36a64c0.jpg",
        "decor": "image-334f606b.jpg",
        "tools": "image-3105e040.jpg",
        "shelf": "image-3e8c9868.jpg",
    },
    "t13": {
        "bed": "image-84979419.jpg",
        "fire": "image-e0812a33.jpg",
        "water": "image-cd393e80.jpg",
        "decor": "image-46fddc9a.jpg",
        "tools": "image-bbab8b62.jpg",
        "shelf": "image-67984b40.jpg",
    },
    "t14": {
        "bed": "image-2ffcdf41.jpg",
        "fire": "image-cfeeae69.jpg",
        "water": "image-444edb22.jpg",
        "decor": "image-0e6f2065.jpg",
        "tools": "image-7e3eb92e.jpg",
        "shelf": "image-80c497cc.jpg",
    },
    "t15": {
        "bed": "image-7b0a19a1.jpg",
        "fire": "image-2e0c260a.jpg",
        "water": "image-c073f500.jpg",
        "decor": "image-7f3679e1.jpg",
        "tools": "image-816ea2a2.jpg",
        "shelf": "image-710c618f.jpg",
    },
    "t16": {
        "bed": "image-36fd81e2.jpg",
        "fire": "image-a6327605.jpg",
        "water": "image-1ef616f1.jpg",
        "decor": "image-6603ee3e.jpg",
        "tools": "image-a4a97ebc.jpg",
        "shelf": "image-3783de66.jpg",
    },
    "t17": {
        "bed": "image-37557dc9.jpg",
        "fire": "image-daf27327.jpg",
        "water": "image-c70d5fe1.jpg",
        "decor": "image-07be3fdf.jpg",
        "tools": "image-2ac93149.jpg",
        "shelf": "image-8b1d6550.jpg",
    },
    "t18": {
        "bed": "image-3d1ce2bd.jpg",
        "fire": "image-5e7fb201.jpg",
        "water": "image-0e27a220.jpg",
        "decor": "image-a2555ca4.jpg",
        "tools": "image-e333a0b2.jpg",
        "shelf": "image-ab77b8ff.jpg",
    },
    "t19": {
        "bed": "image-02a29fea.jpg",
        "fire": "image-ed7eceac.jpg",
        "water": "image-32dfbcd4.jpg",
        "decor": "image-26a79690.jpg",
        "tools": "image-60134ad1.jpg",
        "shelf": "image-b7301cd4.jpg",
    },
    "t20": {
        "bed": "image-34c30a10.jpg",
        "fire": "image-3969580c.jpg",
        "water": "image-7c7cf16d.jpg",
        "decor": "image-160168d5.jpg",
        "tools": "image-810d47ba.jpg",
        "shelf": "image-26747680.jpg",
    },
    "t1": {
        "bed": "image-eeacefaf.jpg",
        "fire": "image-b465812a.jpg",
        "water": "image-75913fa6.jpg",
        "decor": "image-df86e631.jpg",
        "tools": "image-bc19645a.jpg",
        "shelf": "image-a9d77978.jpg",
    },
    "t5": {
        "bed": "image-75cbe941.jpg",
        "fire": "image-b212ce9f.jpg",
        "water": "image-d5d2fbf9.jpg",
        "decor": "image-201b1df1.jpg",
        "tools": "image-d0deb4ac.jpg",
        "shelf": "image-4fae8659.jpg",
    },
    "t12": {
        "bed": "image-6edab53a.jpg",
        "fire": "image-02a86294.jpg",
        "water": "image-3bf7a9e7.jpg",
        "decor": "image-cfa5251d.jpg",
        "tools": "image-d103c722.jpg",
        "shelf": "image-f8906659.jpg",
    },
}

HERO = {
    "idle": "image-10597575.jpg",
    "work": "image-49f73197.jpg",
    "hold": "image-b1fc48cd.jpg",
    "rest": "image-6b1265ca.jpg",
    "welcome": "image-0d6e62ba.jpg",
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

for tier, files in ITEMS.items():
    out_dir = os.path.join(ROOT, tier)

    bg_path = os.path.join(out_dir, "background.png")
    if os.path.exists(bg_path):
        bg = Image.open(bg_path).convert("RGB").resize((1000, 800), Image.LANCZOS)
        bg.save(os.path.join(out_dir, "background.webp"), "WEBP", quality=84, method=6)
        total += os.path.getsize(os.path.join(out_dir, "background.webp"))

    for name, fn in files.items():
        src = os.path.join(SRC, fn)
        if not os.path.exists(src):
            print("缺:", tier, name)
            continue
        img = cut_bg(Image.open(src))
        img.thumbnail((280, 340), Image.LANCZOS)
        out = os.path.join(out_dir, f"{name}.webp")
        img.save(out, "WEBP", quality=88, method=6)
        total += os.path.getsize(out)

hero_dir = os.path.join(ROOT, "hero")
os.makedirs(hero_dir, exist_ok=True)
for name, fn in HERO.items():
    src = os.path.join(SRC, fn)
    if not os.path.exists(src):
        print("缺 hero:", name)
        continue
    img = cut_bg(Image.open(src))
    img.thumbnail((400, 330), Image.LANCZOS)
    out = os.path.join(hero_dir, f"{name}.webp")
    img.save(out, "WEBP", quality=90, method=6)
    total += os.path.getsize(out)

print(f"总大小: {total / 1024:.0f} KB")
