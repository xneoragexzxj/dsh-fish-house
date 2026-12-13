"""20 档总览图：按游戏里的实际摆位把每档合成一张缩略图，排成 5x4 网格。

用法：python tools/build_showcase.py
产出：assets/showcase-20.png（2000x1436）
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W, H = 1000, 800
ITEM_ORDER = ["shelf", "bed", "fire", "water", "decor", "tools"]

COLS, ROWS = 5, 4
CELL_W, CELL_H = 400, 320
LABEL_H = 38
GAP = 10
PAD = 16

FONT_CANDIDATES = [
    r"C:\Windows\Fonts\msyh.ttc",
    r"C:\Windows\Fonts\msyhbd.ttc",
    r"C:\Windows\Fonts\simhei.ttf",
]


def font(size):
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


def scaled(path, width_px):
    img = Image.open(path).convert("RGBA")
    ratio = width_px / img.width
    return img.resize((max(1, width_px), max(1, round(img.height * ratio))), Image.LANCZOS)


def compose_tier(tier, slots):
    canvas = Image.open(os.path.join(ROOT, "assets", tier, "background.png")).convert("RGBA")
    if canvas.size != (W, H):
        canvas = canvas.resize((W, H), Image.LANCZOS)
    for name in ITEM_ORDER:
        slot = slots.get(name)
        path = os.path.join(ROOT, "assets", tier, f"{name}.webp")
        if not slot or not os.path.exists(path):
            continue
        img = scaled(path, int(W * slot[2]))
        cx, cy = W * slot[0] / 100, H * slot[1] / 100
        canvas.alpha_composite(img, (int(cx - img.width / 2), int(cy - img.height / 2)))

    hero = slots.get("hero", [52, 64, 0.19])
    hero_path = os.path.join(ROOT, "assets", "hero", tier, "idle.webp")
    if os.path.exists(hero_path):
        img = scaled(hero_path, int(W * hero[2]))
        cx, cy = W * hero[0] / 100, H * hero[1] / 100
        canvas.alpha_composite(img, (int(cx - img.width / 2), int(cy - img.height / 2)))
    return canvas.convert("RGB")


def main():
    layout = json.load(open(os.path.join(ROOT, "data", "layout.json"), encoding="utf-8"))
    tiers = json.load(open(os.path.join(ROOT, "data", "tiers.json"), encoding="utf-8"))["tiers"]
    names = {str(t["tier"]): t["name"] for t in tiers}

    total_w = PAD * 2 + COLS * CELL_W + (COLS - 1) * GAP
    total_h = PAD * 2 + ROWS * (CELL_H + LABEL_H) + (ROWS - 1) * GAP
    sheet = Image.new("RGB", (total_w, total_h), (18, 20, 26))
    draw = ImageDraw.Draw(sheet)
    f_label = font(20)

    for index in range(20):
        tier_no = index + 1
        key = str(tier_no)
        if key not in layout:
            continue
        col, row = index % COLS, index // COLS
        x0 = PAD + col * (CELL_W + GAP)
        y0 = PAD + row * (CELL_H + LABEL_H + GAP)

        room = compose_tier(f"t{tier_no}", layout[key]).resize((CELL_W, CELL_H), Image.LANCZOS)
        sheet.paste(room, (x0, y0))
        label = f"{tier_no}. {names.get(key, '')}"
        draw.rectangle([x0, y0 + CELL_H, x0 + CELL_W - 1, y0 + CELL_H + LABEL_H - 1], fill=(28, 31, 40))
        draw.text((x0 + 10, y0 + CELL_H + 8), label, font=f_label, fill=(226, 232, 240))
        print(f"t{tier_no} -> {label}")

    # 输出到 docs/ 并压成 WebP：GitHub 的 raw 图片在国内很慢，3.8MB 的 PNG 会拖垮详情页
    out = os.path.join(ROOT, "docs", "showcase-20.webp")
    w = 1600
    sheet = sheet.resize((w, round(sheet.height * w / sheet.width)), Image.LANCZOS)
    sheet.save(out, "WEBP", quality=86, method=6)
    print("out:", out, sheet.size, f"{os.path.getsize(out) / 1024:.0f} KB")


if __name__ == "__main__":
    main()
