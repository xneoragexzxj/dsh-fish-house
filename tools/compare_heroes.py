"""把原版大肥鱼 + 三个新形象拼成一张对比图。"""
import os

from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DIR = os.path.join(ROOT, "scratch", "img2img")
OUT = os.path.join(DIR, "three-heroes.png")

CELL_W, CELL_H = 320, 500
PAD = 20
LABEL = 40
BG = (22, 25, 32)
FG = (228, 233, 242)

items = [
    ("Original", os.path.join(DIR, "ref-768.png")),
    ("Warrior  (denoise .78)", os.path.join(DIR, "sword3-dsh-i2i-sword3_00001_.png")),
    ("Mage  (denoise .78)", os.path.join(DIR, "mage-dsh-i2i-mage_00001_.png")),
    ("Ranger  (denoise .78)", os.path.join(DIR, "ranger-dsh-i2i-ranger_00001_.png")),
]

W = PAD * 2 + (CELL_W + PAD) * len(items)
H = PAD * 2 + CELL_H + LABEL
sheet = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(sheet)

for i, (label, path) in enumerate(items):
    x = PAD + i * (CELL_W + PAD)
    if not os.path.exists(path):
        d.text((x + 10, PAD + 10), "missing", fill=(255, 90, 90))
        continue
    im = Image.open(path).convert("RGBA")
    ratio = min(CELL_W / im.width, CELL_H / im.height)
    im = im.resize((round(im.width * ratio), round(im.height * ratio)), Image.LANCZOS)
    cell = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    cell.alpha_composite(im, ((CELL_W - im.width) // 2, (CELL_H - im.height) // 2))
    sheet.paste(cell, (x, PAD), cell)
    d.text((x + 4, PAD + CELL_H + 12), label, fill=FG)

sheet.save(OUT)
print("out:", OUT, sheet.size)
