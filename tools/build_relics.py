"""4 件终极物品：Seedream 原图 → 透明底 webp（2 倍战利品大小：320px 高）→ assets/relics/。"""
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC_DIR = r"D:\dsh-work\dsh-image-gen"
OUT_DIR = os.path.join(ROOT, "assets", "relics")
HEIGHT = 320

MAP = {
    "relic-tl": "image-c88dfadc.jpg",  # 大海的拥抱
    "relic-tr": "image-757601e3.jpg",  # 渴望与索取
    "relic-bl": "image-decd3c6f.jpg",  # 抹去的伤痕
    "relic-br": "image-e51d54b1.jpg",  # 颠覆的梦境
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
    os.makedirs(OUT_DIR, exist_ok=True)
    for relic_id, filename in MAP.items():
        src = os.path.join(SRC_DIR, filename)
        im = crop_bbox(cut_white(Image.open(src)))
        w = round(im.width * HEIGHT / im.height)
        im = im.resize((w, HEIGHT), Image.LANCZOS)
        out = os.path.join(OUT_DIR, relic_id + ".webp")
        im.save(out, "WEBP", quality=92, method=6)
        print(relic_id, im.size, os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    main()
