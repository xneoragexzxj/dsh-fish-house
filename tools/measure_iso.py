"""量各档房间墙脚线的斜率，反推等轴规格（2:1 = ±26.57 度）。"""
import math
import os

import numpy as np
from PIL import Image

ROOT = r"D:\dsh-work\dsh-fish-house\assets"


def cyan_line_trace(path):
    """找青色灯带的像素，按列取最下方那条，返回 (xs, ys)。"""
    im = Image.open(path).convert("RGB")
    a = np.array(im).astype(int)
    h, w, _ = a.shape
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mask = (b > 120) & (g > 120) & (b - r > 35) & (g - r > 10)
    xs, ys = [], []
    for x in range(0, w, 4):
        col = np.where(mask[:, x])[0]
        if len(col):
            xs.append(x)
            ys.append(col.max())
    return xs, ys


def fit_left_right(xs, ys, w):
    """把点按画面中线分成左右两段分别拟合。"""
    out = []
    for lo, hi, name in ((0, w // 2, "左墙脚"), (w // 2, w, "右墙脚")):
        px = [x for x, y in zip(xs, ys) if lo <= x < hi]
        py = [y for x, y in zip(xs, ys) if lo <= x < hi]
        if len(px) < 20:
            out.append((name, None))
            continue
        k, c = np.polyfit(px, py, 1)
        out.append((name, math.degrees(math.atan(k))))
    return out


for tier in ("t14", "t15", "t16", "t17", "t19", "t20"):
    p = os.path.join(ROOT, tier, "background.png")
    if not os.path.exists(p):
        continue
    xs, ys = cyan_line_trace(p)
    w = Image.open(p).width
    fits = fit_left_right(xs, ys, w)
    txt = "  ".join(f"{n}:{a:+.1f}°" if a is not None else f"{n}:n/a" for n, a in fits)
    print(f"{tier}: {txt}   points={len(xs)}")
