"""按档位处理角色立绘，输出到 assets/hero/<tier>/。"""
import os
import sys
from PIL import Image, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"
ROOT = r"D:\dsh-work\dsh-fish-house\assets\hero"

# rest（抱膝打盹）统一用"无道具、坐地上"的版本
SETS = {
    "t1": {
        "idle": "image-10597575.jpg",
        "work": "image-49f73197.jpg",
        "work2": "image-394fe355.jpg",
        "hold": "image-b1fc48cd.jpg",
        "rest": "image-aaecac17.jpg",
        "welcome": "image-0d6e62ba.jpg",
    },
    "t2": {
        "idle": "image-f3549448.jpg",
        "work": "image-da39ad5f.jpg",
        "work2": "image-3cde6e29.jpg",
        "hold": "image-fba07fc2.jpg",
        "rest": "image-ed348cb4.jpg",
        "welcome": "image-d4563050.jpg",
    },
    "t3": {
        "idle": "image-20dc77c6.jpg",
        "work": "image-bdf1e359.jpg",
        "work2": "image-ed3a7070.jpg",
        "hold": "image-4073255f.jpg",
        "rest": "image-fdd6660e.jpg",
        "welcome": "image-d436265e.jpg",
    },
    "t4": {
        "idle": "image-bbb83d75.jpg",
        "work": "image-a978975e.jpg",
        "work2": "image-118e94be.jpg",
        "hold": "image-9ab6bf37.jpg",
        "rest": "image-5b79a10b.jpg",
        "welcome": "image-bceb252b.jpg",
    },
    "t14": {
        "idle": "image-4e0e5ba3.jpg",
        "work": "image-38701c81.jpg",
        "work2": "image-8258134d.jpg",
        "hold": "image-62382f8b.jpg",
        "rest": "image-419c563c.jpg",
        "welcome": "image-3f48e693.jpg",
    },
    "t15": {
        "idle": "image-354c2973.jpg",
        "work": "image-a3c1a360.jpg",
        "work2": "image-98411ca1.jpg",
        "hold": "image-89895bc3.jpg",
        "rest": "image-81f9445d.jpg",
        "welcome": "image-48d98eb0.jpg",
    },
    "t16": {
        "idle": "image-b4cdeb45.jpg",
        "work": "image-f8702b2a.jpg",
        "work2": "image-9738642a.jpg",
        "hold": "image-4a131f7f.jpg",
        "rest": "image-22d6b3d1.jpg",
        "welcome": "image-7a5528f8.jpg",
    },
    "t17": {
        "idle": "image-0a40b518.jpg",
        "work": "image-f2b32466.jpg",
        "work2": "image-9a15746b.jpg",
        "hold": "image-65f54fc8.jpg",
        "rest": "image-74f52765.jpg",
        "welcome": "image-aacee77a.jpg",
    },
    "t18": {
        "idle": "image-3f42e3db.jpg",
        "work": "image-36030867.jpg",
        "work2": "image-e1d8f096.jpg",
        "hold": "image-558ed6c7.jpg",
        "rest": "image-fc4736e4.jpg",
        "welcome": "image-6023150e.jpg",
    },
    "t19": {
        "idle": "image-deff9107.jpg",
        "work": "image-09bffa29.jpg",
        "work2": "image-50f87a84.jpg",
        "hold": "image-aa7a68b0.jpg",
        "rest": "image-e8940038.jpg",
        "welcome": "image-40a7eeb9.jpg",
    },
    "t20": {
        "idle": "image-16af09ba.jpg",
        "work": "image-d0152385.jpg",
        "work2": "image-50ee3cd7.jpg",
        "hold": "image-9b74dd78.jpg",
        "rest": "image-44bba9a5.jpg",
        "welcome": "image-68d115a5.jpg",
    },
    "t5": {
        "idle": "image-29a18e83.jpg",
        "work": "image-e94ebef2.jpg",
        "work2": "image-dbca3fae.jpg",
        "hold": "image-99e09d46.jpg",
        "rest": "image-7855f34f.jpg",
        "welcome": "image-b35a29b9.jpg",
    },
    "t6": {
        "idle": "image-31c2760a.jpg",
        "work": "image-d86d9788.jpg",
        "work2": "image-376c0ad4.jpg",
        "hold": "image-50f0109a.jpg",
        "rest": "image-49a308ad.jpg",
        "welcome": "image-7399391a.jpg",
    },
    "t7": {
        "idle": "image-4911d18f.jpg",
        "work": "image-74eb8dbd.jpg",
        "work2": "image-719b1a67.jpg",
        "hold": "image-7812c651.jpg",
        "rest": "image-f978e98f.jpg",
        "welcome": "image-842d72a7.jpg",
    },
    "t8": {
        "idle": "image-27b2ba34.jpg",
        "work": "image-1fd65842.jpg",
        "work2": "image-2fb67c02.jpg",
        "hold": "image-2addd419.jpg",
        "rest": "image-26a2c86f.jpg",
        "welcome": "image-121f5fc3.jpg",
    },
    "t9": {
        "idle": "image-87ef8484.jpg",
        "work": "image-12d06508.jpg",
        "work2": "image-c824f5fb.jpg",
        "hold": "image-15324079.jpg",
        "rest": "image-132fb41f.jpg",
        "welcome": "image-baab0230.jpg",
    },
    "t10": {
        "idle": "image-86abe1b8.jpg",
        "work": "image-9af0cf26.jpg",
        "work2": "image-b8bb7e78.jpg",
        "hold": "image-3b9cac00.jpg",
        "rest": "image-7866c1d4.jpg",
        "welcome": "image-b8573011.jpg",
    },
    "t11": {
        "idle": "image-e82bb2ad.jpg",
        "work": "image-fdc9b7f6.jpg",
        "work2": "image-3c2aa0ff.jpg",
        "hold": "image-32e3fefd.jpg",
        "rest": "image-c511a8d8.jpg",
        "welcome": "image-cc238c25.jpg",
    },
    "t12": {
        "idle": "image-e5a0e6e8.jpg",
        "work": "image-d406dd7b.jpg",
        "work2": "image-a4b08c6f.jpg",
        "hold": "image-a63cae7c.jpg",
        "rest": "image-37219c20.jpg",
        "welcome": "image-3fd52d35.jpg",
    },
    "t13": {
        "idle": "image-43434565.jpg",
        "work": "image-5e7a281c.jpg",
        "work2": "image-67d8b657.jpg",
        "hold": "image-6ef9af28.jpg",
        "rest": "image-5a70bc99.jpg",
        "welcome": "image-aa5a9793.jpg",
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


which = sys.argv[1] if len(sys.argv) > 1 else "t1"
files = SETS[which]
out_dir = os.path.join(ROOT, which)
os.makedirs(out_dir, exist_ok=True)

for name, fn in files.items():
    src = os.path.join(SRC, fn)
    if not os.path.exists(src):
        print("缺:", name, fn)
        continue
    img = cut_bg(Image.open(src))
    img.thumbnail((400, 330), Image.LANCZOS)
    out = os.path.join(out_dir, f"{name}.webp")
    img.save(out, "WEBP", quality=90, method=6)
    print(f"{which}/{name}.webp {os.path.getsize(out) // 1024}KB")
