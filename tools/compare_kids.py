"""三个小朋友 + 大肥鱼原版对比。"""
import os

from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DIR = os.path.join(ROOT, "scratch", "img2img")
OUT = os.path.join(DIR, "kids.png")

CELL_W, CELL_H = 330, 520
PAD = 20
LABEL = 44
BG = (250, 250, 252)
FG = (40, 45, 55)

items = [
    ("Big sister (original)", os.path.join(ROOT, "assets", "hero", "t1", "idle.webp")),
    ("Warrior kid (teal side ponytail)", "D:/dsh-work/dsh-image-gen/image-b797e614.jpg"),
    ("Mage kid (lavender twin buns)", "D:/dsh-work/dsh-image-gen/image-562a807a.jpg"),
    ("Ranger kid (dark bob, hood)", "D:/dsh-work/dsh-image-gen/image-0ad9dafe.jpg"),
]

W = PAD * 2 + (CELL_W + PAD) * len(items)
H = PAD * 2 + CELL_H + LABEL
sheet = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(sheet)

for i, (label, path) in enumerate(items):
    x = PAD + i * (CELL_W + PAD)
    if not os.path.exists(path):
        d.text((x + 8, PAD + 8), "missing", fill=(255, 90, 90))
        continue
    im = Image.open(path).convert("RGBA")
    ratio = min(CELL_W / im.width, CELL_H / im.height)
    im = im.resize((round(im.width * ratio), round(im.height * ratio)), Image.LANCZOS)
    cell = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    cell.alpha_composite(im, ((CELL_W - im.width) // 2, (CELL_H - im.height) // 2))
    sheet.paste(cell, (x, PAD), cell)
    d.text((x + 2, PAD + CELL_H + 14), label, fill=FG)

sheet.save(OUT)
print("out:", OUT, sheet.size)
