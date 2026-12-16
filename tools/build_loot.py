"""把 loot-map.json 里映射的 Seedream 原图处理成透明底 webp 图标（assets/loot/<id>.webp）。

用法：python tools/build_loot.py
"""
import json
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC_DIR = r"D:\dsh-work\dsh-image-gen"
MAP_FILE = os.path.join(ROOT, "scratch", "loot-map.json")
OUT_DIR = os.path.join(ROOT, "assets", "loot")
HEIGHT = 160


def cut_white(im):
    rgb = im.convert("RGB")
    a = np.array(rgb).astype(np.int16)
    white = (a[..., 0] > 236) & (a[..., 1] > 236) & (a[..., 2] > 236)
    h, w = white.shape
    visited = np.zeros_like(white, dtype=bool)
    dq = deque()
    for x in range(w):
        for y in (0, h - 1):
            if white[y, x] and not visited[y, x]:
                visited[y, x] = True
                dq.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if white[y, x] and not visited[y, x]:
                visited[y, x] = True
                dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and white[ny, nx]:
                visited[ny, nx] = True
                dq.append((ny, nx))
    alpha = np.where(visited, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([np.array(rgb), alpha]), "RGBA")


def crop_bbox(im):
    arr = np.array(im)
    alpha = arr[..., 3]
    ys, xs = np.where(alpha > 0)
    if len(ys) == 0:
        return im
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def main():
    with open(MAP_FILE, "r", encoding="utf-8") as f:
        mapping = json.load(f)
    os.makedirs(OUT_DIR, exist_ok=True)
    done = 0
    missing = []
    for loot_id, filename in mapping.items():
        src = os.path.join(SRC_DIR, filename)
        if not os.path.exists(src):
            missing.append((loot_id, filename))
            continue
        im = crop_bbox(cut_white(Image.open(src)))
        w = round(im.width * HEIGHT / im.height)
        im = im.resize((w, HEIGHT), Image.LANCZOS)
        out = os.path.join(OUT_DIR, loot_id + ".webp")
        im.save(out, "WEBP", quality=90, method=6)
        done += 1
    print("processed:", done, "missing:", missing[:10])


if __name__ == "__main__":
    main()
