"""处理房子外观图，输出 assets/<tier>/house.webp。"""
import os
from PIL import Image, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"
ROOT = r"D:\dsh-work\dsh-fish-house\assets"

HOUSES = {
    "t1": "image-f7954694.jpg",
    "t2": "image-1753d8e6.jpg",
    "t3": "image-305a7175.jpg",
    "t4": "image-5cf90206.jpg",
    "t5": "image-58cd3634.jpg",
    "t6": "image-dda6fb81.jpg",
    "t7": "image-5cee2138.jpg",
    "t8": "image-c40a9b85.jpg",
    "t9": "image-5950f7bd.jpg",
    "t10": "image-f1d92c55.jpg",
    "t11": "image-f74aa36c.jpg",
    "t12": "image-d4a00092.jpg",
    "t13": "image-59569c6d.jpg",
    "t14": "image-e0c6b0c1.jpg",
    "t15": "image-f9c11e01.jpg",
    "t16": "image-54e81f1c.jpg",
    "t17": "image-cc92e58b.jpg",
    "t18": "image-37835a4c.jpg",
    "t19": "image-03b418ab.jpg",
    "t20": "image-19b8f6c0.jpg",
}

MAX_W = 520
MAX_H = 400


def cut_bg(img, tol=64):
    from collections import deque

    arr = np.array(img.convert("RGB")).astype(int)
    h, w, _ = arr.shape
    corners = np.array([arr[2, 2], arr[2, w - 3], arr[h - 3, 2], arr[h - 3, w - 3]])
    bg = np.median(corners, axis=0)
    dist = np.abs(arr - bg).sum(axis=2)
    near_bg = dist < tol

    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if near_bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if near_bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and near_bg[ny, nx] and not visited[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(visited, 0, 255).astype(np.uint8)
    a = Image.fromarray(alpha).filter(ImageFilter.MinFilter(3))
    out = Image.fromarray(np.dstack([arr.astype(np.uint8), np.array(a)]), "RGBA")
    bbox = out.split()[3].getbbox()
    if bbox:
        out = out.crop(bbox)
    return out


total = 0
for key, fn in HOUSES.items():
    src = os.path.join(SRC, fn)
    if not os.path.exists(src):
        print("缺:", key, fn)
        continue
    img = cut_bg(Image.open(src))
    img.thumbnail((MAX_W, MAX_H), Image.LANCZOS)
    out = os.path.join(ROOT, key, "house.webp")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.save(out, "WEBP", quality=88, method=6)
    total += os.path.getsize(out)
    print(f"{key}/house.webp {img.size[0]}x{img.size[1]} {os.path.getsize(out) // 1024}KB")

print(f"总 {total / 1024:.0f} KB")
