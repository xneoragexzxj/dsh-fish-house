"""猜拳入口小图标：Seedream 原图 → 透明底正方形 webp（128px）→ assets/rps/icon.webp"""
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = r"D:\dsh-work\dsh-image-gen\image-c77477b6.jpg"
OUT_PATH = os.path.join(ROOT, "assets", "rps", "icon.webp")
SIZE = 128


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
    ys, xs = np.where(arr[..., 3] > 0)
    if len(ys) == 0:
        return im
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def main():
    im = crop_bbox(cut_white(Image.open(SRC)))
    w, h = im.size
    s = max(w, h)
    canvas = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    canvas.paste(im, ((s - w) // 2, (s - h) // 2))
    canvas = canvas.resize((SIZE, SIZE), Image.LANCZOS)
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    canvas.save(OUT_PATH, "WEBP", quality=92, method=6)
    print("icon", canvas.size, os.path.getsize(OUT_PATH) // 1024, "KB")


if __name__ == "__main__":
    main()
