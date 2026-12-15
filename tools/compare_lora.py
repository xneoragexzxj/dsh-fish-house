"""把「现有 Seedream 素材 / 新 LoRA 两张 / 旧 LoRA 一张」拼成对比图。"""
import os

from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEST = os.path.join(ROOT, "scratch", "comfy-test")
OUT = os.path.join(TEST, "compare.png")

LEFT = os.path.join(ROOT, "assets", "t1", "water.webp")
NEW1 = os.path.join(TEST, "a-dshcmp-a_00001_.png")
NEW2 = os.path.join(TEST, "a-dshcmp-a_00002_.png")
OLD = os.path.join(TEST, "old-dshcmp-old_00001_.png")

CELL = 380
PAD = 24
LABEL = 42
BG = (22, 25, 32)
FG = (225, 230, 240)

items = [
    ("Seedream (current asset t1/water)", LEFT),
    ("HD Pixelized Art v2  (new, s=1.0)", NEW1),
    ("HD Pixelized Art v2  (new, s=1.3)", NEW2),
    ("pixel-art-xl  (old)", OLD),
]


def load_cover(path, size):
    im = Image.open(path).convert("RGBA")
    im.thumbnail((size, size), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
    return canvas


W = PAD + (CELL + PAD) * len(items)
H = PAD * 2 + CELL + LABEL + 20
sheet = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(sheet)

for i, (label, path) in enumerate(items):
    x = PAD + i * (CELL + PAD)
    if not os.path.exists(path):
        d.text((x + 10, PAD + 10), "missing: " + os.path.basename(path), fill=(255, 80, 80))
        continue
    # 棋盘格底，方便看透明区域
    tile = Image.new("RGB", (CELL, CELL), (44, 48, 58))
    sheet.paste(tile, (x, PAD))
    cell = load_cover(path, CELL)
    sheet.paste(cell, (x, PAD), cell)
    d.text((x + 4, PAD + CELL + 14), label, fill=FG)

sheet.save(OUT)
print("out:", OUT, sheet.size)
