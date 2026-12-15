"""把三个小朋友统一到同一「角色高度」（以战士为基准），并输出透明底 PNG。

做法：
1. 从图片边缘做 flood-fill 去掉白底 → 得到透明图
2. 裁到角色本体 bbox
3. 以战士的 bbox 高度为基准，等比缩放其余两张
4. 拼一张同尺寸对比图
"""
import os
from collections import deque

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DIR = os.path.join(ROOT, "scratch", "img2img")
OUTDIR = os.path.join(DIR, "kids-scaled")
os.makedirs(OUTDIR, exist_ok=True)

SRC = {
    "warrior": "D:/dsh-work/dsh-image-gen/image-b797e614.jpg",
    "mage": "D:/dsh-work/dsh-image-gen/image-562a807a.jpg",
    "ranger": "D:/dsh-work/dsh-image-gen/image-0ad9dafe.jpg",
}


def cut_white(im):
    """从四周 flood-fill 去白底，返回 RGBA。"""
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
    out = np.dstack([np.array(rgb), alpha])
    return Image.fromarray(out, "RGBA")


def crop_bbox(im):
    arr = np.array(im)
    alpha = arr[..., 3]
    ys, xs = np.where(alpha > 0)
    if len(ys) == 0:
        return im
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def main():
    cut = {}
    for k, p in SRC.items():
        im = Image.open(p)
        c = crop_bbox(cut_white(im))
        cut[k] = c
        print(f"{k:8s} 裁切后 {c.size}")

    ref_h = cut["warrior"].size[1]  # 以战士为基准
    print("基准高度（战士）:", ref_h)

    scaled = {}
    for k, c in cut.items():
        if c.size[1] != ref_h:
            ratio = ref_h / c.size[1]
            c = c.resize((round(c.size[0] * ratio), ref_h), Image.LANCZOS)
        scaled[k] = c
        out = os.path.join(OUTDIR, f"{k}.png")
        c.save(out)
        print(f"{k:8s} -> {c.size}  {out}")

    # 对比图
    CELL = 460
    PAD = 20
    LABEL = 36
    W = PAD * 2 + (CELL + PAD) * 3
    H = PAD * 2 + CELL + LABEL
    sheet = Image.new("RGB", (W, H), (250, 250, 252))
    d = ImageDraw.Draw(sheet)
    for i, (k, c) in enumerate(scaled.items()):
        x = PAD + i * (CELL + PAD)
        maxw = CELL
        ratio = min(maxw / c.size[0], CELL / c.size[1])
        im2 = c.resize((round(c.size[0] * ratio), round(c.size[1] * ratio)), Image.LANCZOS)
        cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        cell.alpha_composite(im2, ((CELL - im2.size[0]) // 2, (CELL - im2.size[1]) // 2))
        sheet.paste(cell, (x, PAD), cell)
        d.text((x + 2, PAD + CELL + 12), k, fill=(40, 45, 55))
    out = os.path.join(DIR, "kids-same-size.png")
    sheet.save(out)
    print("out:", out, sheet.size)


if __name__ == "__main__":
    main()
