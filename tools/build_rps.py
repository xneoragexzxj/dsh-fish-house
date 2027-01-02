"""猜拳头像：Seedream 原图 → 透明底方形 webp（256px）→ assets/rps/hero-win.webp、hero-lose.webp"""
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC_DIR = r"D:\dsh-work\dsh-image-gen"
OUT_DIR = os.path.join(ROOT, "assets", "rps")
SIZE = 256

MAP = {
    "hero-win": "image-ad8ea5f2.jpg",   # 大肥鱼赢了（开心）
    "hero-lose": "image-808e91df.jpg",  # 大肥鱼输了（鼓腮委屈）
    "hero-tie": "image-af69f284.jpg",   # 大肥鱼平局（墨镜 + 露齿闪光）
    "hero": "image-5e26dadf.jpg",       # 大肥鱼小头像
    "warrior": "image-94148436.jpg",    # 畅畅小头像
    "mage": "image-107b0d5d.jpg",       # 雯雯小头像
    "ranger": "image-e4496dff.jpg",     # 湘湘小头像
    # 三小只的猜拳表情：赢了 / 输了 / 平局
    "warrior-win": "image-14a18cca.jpg",
    "warrior-lose": "image-24806ef8.jpg",
    "warrior-tie": "image-f3a0e427.jpg",
    "mage-win": "image-0dc72461.jpg",
    "mage-lose": "image-2623b1ef.jpg",
    "mage-tie": "image-00628ba8.jpg",
    "ranger-win": "image-44440b7a.jpg",
    "ranger-lose": "image-b248a6c4.jpg",
    "ranger-tie": "image-58181e5e.jpg",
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


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for name, filename in MAP.items():
        src = os.path.join(SRC_DIR, filename)
        im = cut_white(Image.open(src))
        im = im.resize((SIZE, SIZE), Image.LANCZOS)
        out = os.path.join(OUT_DIR, name + ".webp")
        im.save(out, "WEBP", quality=92, method=6)
        print(name, im.size, os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    main()
