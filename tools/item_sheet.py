"""Each tier's 6 furniture sprites on a checkerboard, labelled, for layout work."""
import os
import sys

from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ITEMS = ["shelf", "bed", "fire", "water", "decor", "tools"]
CELL_W, CELL_H = 340, 300


def checker(w, h, size=16):
    img = Image.new("RGBA", (w, h), (240, 240, 240, 255))
    d = ImageDraw.Draw(img)
    for y in range(0, h, size):
        for x in range(0, w, size):
            if (x // size + y // size) % 2:
                d.rectangle([x, y, x + size - 1, y + size - 1], fill=(206, 206, 206, 255))
    return img


def main():
    tiers = sys.argv[1:] or [f"t{n}" for n in range(16, 21)]
    for tier in tiers:
        sheet = Image.new("RGBA", (CELL_W * 3, CELL_H * 2), (250, 250, 250, 255))
        d = ImageDraw.Draw(sheet)
        for i, name in enumerate(ITEMS):
            col, row = i % 3, i // 3
            x0, y0 = col * CELL_W, row * CELL_H
            cell = checker(CELL_W - 6, CELL_H - 6)
            path = os.path.join(ROOT, "assets", tier, f"{name}.webp")
            if os.path.exists(path):
                img = Image.open(path).convert("RGBA")
                w = min(CELL_W - 40, img.width)
                img = img.resize((w, round(img.height * w / img.width)), Image.LANCZOS)
                cell.alpha_composite(img, ((CELL_W - 6 - img.width) // 2, 26))
                d.text((x0 + 8, y0 + 8), f"{name} {img.width}x{img.height}", fill=(20, 20, 20, 255))
            else:
                d.text((x0 + 8, y0 + 8), f"{name} MISSING", fill=(200, 0, 0, 255))
            sheet.alpha_composite(cell, (x0 + 3, y0 + 3))
        os.makedirs(os.path.join(ROOT, "scratch"), exist_ok=True)
        out = os.path.join(ROOT, "scratch", f"items-{tier}.png")
        sheet.convert("RGB").save(out)
        print("out:", out)


if __name__ == "__main__":
    main()
