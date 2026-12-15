"""ComfyUI（上）vs Seedream（下）三个职业的对比图。"""
import os

from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DIR = os.path.join(ROOT, "scratch", "img2img")
OUT = os.path.join(DIR, "compare-seedream.png")

CELL_W, CELL_H = 330, 500
PAD = 20
HEAD = 46
ROWLABEL = 30
BG = (22, 25, 32)
FG = (228, 233, 242)

cols = ["Warrior", "Mage", "Ranger"]
rows = [
    (
        "ComfyUI  (img2img, denoise .78)",
        [
            os.path.join(DIR, "sword3-dsh-i2i-sword3_00001_.png"),
            os.path.join(DIR, "mage-dsh-i2i-mage_00001_.png"),
            os.path.join(DIR, "ranger-dsh-i2i-ranger_00001_.png"),
        ],
    ),
    (
        "Seedream  (image edit, 2K)",
        [
            "D:/dsh-work/dsh-image-gen/image-88de74e6.jpg",
            "D:/dsh-work/dsh-image-gen/image-dabed6cc.jpg",
            "D:/dsh-work/dsh-image-gen/image-ee72c5fe.jpg",
        ],
    ),
]

W = PAD + (CELL_W + PAD) * len(cols)
H = PAD + HEAD + (CELL_H + ROWLABEL + PAD) * len(rows)
sheet = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(sheet)

for c, name in enumerate(cols):
    x = PAD + c * (CELL_W + PAD)
    d.text((x + 6, 16), name, fill=FG)

y = PAD + HEAD
for label, paths in rows:
    d.text((PAD + 4, y), label, fill=(160, 210, 255))
    y += ROWLABEL
    for c, path in enumerate(paths):
        x = PAD + c * (CELL_W + PAD)
        if not os.path.exists(path):
            d.text((x + 8, y + 8), "missing", fill=(255, 90, 90))
            continue
        im = Image.open(path).convert("RGBA")
        ratio = min(CELL_W / im.width, CELL_H / im.height)
        im = im.resize((round(im.width * ratio), round(im.height * ratio)), Image.LANCZOS)
        cell = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
        cell.alpha_composite(im, ((CELL_W - im.width) // 2, (CELL_H - im.height) // 2))
        sheet.paste(cell, (x, y), cell)
    y += CELL_H + PAD

sheet.save(OUT)
print("out:", OUT, sheet.size)
