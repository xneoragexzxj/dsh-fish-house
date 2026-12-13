"""测试：给家具加轻微透视形变，看能否贴合地面走向。"""
import os
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"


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


def find_coeffs(pa, pb):
    matrix = []
    for p1, p2 in zip(pa, pb):
        matrix.append([p1[0], p1[1], 1, 0, 0, 0, -p2[0] * p1[0], -p2[0] * p1[1]])
        matrix.append([0, 0, 0, p1[0], p1[1], 1, -p2[1] * p1[0], -p2[1] * p1[1]])
    A = np.matrix(matrix, dtype=float)
    B = np.array(pb).reshape(8)
    return np.linalg.solve(A, B).reshape(8)


def perspective_squash(img, amount=0.07):
    """顶部缩窄 amount，模拟俯视纵深；NEAREST 保住像素感。"""
    w, h = img.size
    inset = w * amount
    target = [(inset, 0), (0, h), (w, h), (w - inset, 0)]
    source = [(0, 0), (0, h), (w, h), (w, 0)]
    coeffs = find_coeffs(target, source)
    return img.transform((w, h), Image.PERSPECTIVE, coeffs, Image.NEAREST)


def demo():
    bed = cut_bg(Image.open(os.path.join(SRC, "image-4cd9e1b7.jpg")))
    bed.thumbnail((260, 300), Image.LANCZOS)

    out = Image.new("RGBA", (560, 340), (40, 34, 28, 255))
    out.alpha_composite(bed, (20, 20))
    squashed = perspective_squash(bed.convert("RGBA"), 0.08)
    out.alpha_composite(squashed, (300, 20))

    path = r"D:\dsh-work\dsh-fish-house\assets\perspective-test.png"
    out.convert("RGB").save(path, quality=94)
    print("saved", path, out.size)


demo()
