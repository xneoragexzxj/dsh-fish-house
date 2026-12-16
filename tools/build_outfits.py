"""三套特殊换装的立绘：Seedream 原图 → 透明底 webp（400px 高）→ assets/outfits/<id>/<action>.webp"""
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC_DIR = r"D:\dsh-work\dsh-image-gen"
OUT_DIR = os.path.join(ROOT, "assets", "outfits")
HEIGHT = 400

MAP = {
    "gold": {
        "idle": "image-1f9d9c5c.jpg",
        "work": "image-4ca5aa43.jpg",
        "work2": "image-31cc19c3.jpg",
        "hold": "image-3d5c5083.jpg",
        "rest": "image-bf442fc3.jpg",
        "welcome": "image-ad0ad4cc.jpg",
    },
    "mecha": {
        "idle": "image-8de5deb7.jpg",
        "work": "image-8534c2bb.jpg",
        "work2": "image-10b01c07.jpg",
        "hold": "image-3a0f302f.jpg",
        "rest": "image-04a2a552.jpg",
        "welcome": "image-2e56dfe5.jpg",
    },
    "eva": {
        "idle": "image-5f38413b.jpg",
        "work": "image-512b2dc2.jpg",
        "work2": "image-b2847105.jpg",
        "hold": "image-4317a2fd.jpg",
        "rest": "image-1628c484.jpg",
        "welcome": "image-75de9d47.jpg",
    },
}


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
    for outfit_id, actions in MAP.items():
        d = os.path.join(OUT_DIR, outfit_id)
        os.makedirs(d, exist_ok=True)
        for action, filename in actions.items():
            src = os.path.join(SRC_DIR, filename)
            im = crop_bbox(cut_white(Image.open(src)))
            w = round(im.width * HEIGHT / im.height)
            im = im.resize((w, HEIGHT), Image.LANCZOS)
            out = os.path.join(d, action + ".webp")
            im.save(out, "WEBP", quality=92, method=6)
            print(outfit_id, action, im.size, os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    main()
