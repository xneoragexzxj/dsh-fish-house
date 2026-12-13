"""摆位预览：完全按游戏里的画法（背景 + 6 件家具 + 角色，宽按百分比、中心对齐）。

用法：
  python tools/preview_layout.py t17
  python tools/preview_layout.py t17 --set bed=40,62,0.17 water=72,70,0.11
  python tools/preview_layout.py t17 --grid --no-hero
  python tools/preview_layout.py t17 --no-items --no-hero --grid
  python tools/preview_layout.py t17 --set ... --apply   # 写回 data/layout.json
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W, H = 1000, 800
ITEM_ORDER = ["shelf", "bed", "fire", "water", "decor", "tools"]
LAYOUT_FILE = os.path.join(ROOT, "data", "layout.json")
SCRATCH = os.path.join(ROOT, "scratch")


def load_layout():
    with open(LAYOUT_FILE, encoding="utf-8") as f:
        return json.load(f)


def save_layout(layout):
    """紧凑格式：每档一行，便于手改与查看 diff。"""
    def num(v):
        return str(int(v)) if float(v) == int(v) else f"{float(v):.2f}"

    lines = []
    for tier in sorted(layout, key=lambda k: int(k)):
        parts = [f'"{k}": [{num(v[0])}, {num(v[1])}, {num(v[2])}]'
                 for k, v in layout[tier].items()]
        lines.append('  "' + tier + '": {' + ", ".join(parts) + "}")
    text = "{\n" + ",\n".join(lines) + "\n}\n"
    with open(LAYOUT_FILE, "w", encoding="utf-8") as f:
        f.write(text)


def parse_args(argv):
    tier = argv[1]
    overrides = {}
    grid = False
    hero = True
    items = True
    apply_back = False
    outline = False
    out = None
    i = 2
    while i < len(argv):
        a = argv[i]
        if a == "--grid":
            grid = True
        elif a == "--outline":
            outline = True
        elif a == "--no-hero":
            hero = False
        elif a == "--no-items":
            items = False
        elif a == "--apply":
            apply_back = True
        elif a == "--out":
            out = argv[i + 1]
            i += 1
        elif a == "--set":
            j = i + 1
            while j < len(argv) and not argv[j].startswith("--"):
                name, _, val = argv[j].partition("=")
                parts = [float(p) for p in val.split(",")]
                if len(parts) != 3:
                    raise SystemExit(f"格式应为 key=x,y,scale：{argv[j]}")
                overrides[name] = parts
                j += 1
            i = j - 1
        else:
            raise SystemExit(f"未知参数 {a}")
        i += 1
    return tier, overrides, grid, hero, items, apply_back, outline, out


def scaled(path, width_px):
    img = Image.open(path).convert("RGBA")
    ratio = width_px / img.width
    size = (max(1, width_px), max(1, round(img.height * ratio)))
    return img.resize(size, Image.LANCZOS)


def compose(tier, slot_cfg, with_hero, with_items=True):
    bg_path = os.path.join(ROOT, "assets", tier, "background.png")
    canvas = Image.open(bg_path).convert("RGBA")
    if canvas.size != (W, H):
        canvas = canvas.resize((W, H), Image.LANCZOS)

    placed = []
    for name in ITEM_ORDER if with_items else []:
        slot = slot_cfg.get(name)
        if not slot:
            continue
        path = os.path.join(ROOT, "assets", tier, f"{name}.webp")
        if not os.path.exists(path):
            continue
        img = scaled(path, int(W * slot[2]))
        cx, cy = W * slot[0] / 100, H * slot[1] / 100
        pos = (int(cx - img.width / 2), int(cy - img.height / 2))
        canvas.alpha_composite(img, pos)
        placed.append((name, slot, pos, img.size))

    hero_info = None
    if with_hero:
        path = os.path.join(ROOT, "assets", "hero", tier, "idle.webp")
        if not os.path.exists(path):
            path = os.path.join(ROOT, "assets", "hero", "t1", "idle.webp")
        slot = slot_cfg.get("hero", [52, 64, 0.19])
        img = scaled(path, int(W * slot[2]))
        cx, cy = W * slot[0] / 100, H * slot[1] / 100
        pos = (int(cx - img.width / 2), int(cy - img.height / 2))
        canvas.alpha_composite(img, pos)
        hero_info = ("hero", slot, pos, img.size)

    return canvas, placed, hero_info


def draw_grid(canvas, placed, hero_info):
    d = ImageDraw.Draw(canvas)
    for pct in range(5, 100, 5):
        x = W * pct / 100
        major = pct % 10 == 0
        d.line([(x, 0), (x, H)], fill=(255, 60, 60, 150 if major else 70), width=1)
        if major:
            d.text((x + 2, 2), str(pct), fill=(255, 90, 90, 255))
            d.text((x + 2, H - 12), str(pct), fill=(255, 90, 90, 255))
    for pct in range(5, 100, 5):
        y = H * pct / 100
        major = pct % 10 == 0
        d.line([(0, y), (W, y)], fill=(80, 200, 255, 150 if major else 70), width=1)
        if major:
            d.text((2, y + 1), str(pct), fill=(120, 220, 255, 255))
            d.text((W - 24, y + 1), str(pct), fill=(120, 220, 255, 255))

    for name, slot, pos, size in placed + ([hero_info] if hero_info else []):
        x0, y0 = pos
        x1, y1 = x0 + size[0], y0 + size[1]
        color = (255, 220, 0, 200) if name == "hero" else (0, 255, 140, 200)
        d.rectangle([x0, y0, x1, y1], outline=color, width=1)
        cx, cy = x0 + size[0] / 2, y0 + size[1] / 2
        d.line([(cx - 6, cy), (cx + 6, cy)], fill=(255, 0, 0, 255), width=1)
        d.line([(cx, cy - 6), (cx, cy + 6)], fill=(255, 0, 0, 255), width=1)
        d.text((x0 + 3, y0 + 2), f"{name} {slot[0]:.0f},{slot[1]:.0f}", fill=color)
    return canvas


def floor_profile(tier, thresh=160):
    """Room silhouette from the aligned layer: lowest opaque pixel per column = floor front edge."""
    path = os.path.join(ROOT, "tools", "aligned", f"{tier}.png")
    img = Image.open(path).convert("RGBA")
    if img.size != (W, H):
        img = img.resize((W, H), Image.LANCZOS)
    alpha = img.split()[3].load()
    bottom = {}
    for x in range(W):
        yb = None
        for y in range(H - 1, -1, -1):
            if alpha[x, y] >= thresh:
                yb = y
                break
        bottom[x] = yb
    return bottom, img


def draw_outline(canvas, room, thresh=160):
    """Draw the room silhouette boundary as a thin magenta line."""
    alpha = room.split()[3].point(lambda v: 255 if v >= thresh else 0)
    edge = alpha.filter(ImageFilter.FIND_EDGES)
    tint = Image.new("RGBA", canvas.size, (255, 0, 200, 0))
    tint.putalpha(edge.point(lambda v: 200 if v > 40 else 0))
    canvas.alpha_composite(tint)
    return canvas


def audit(tier, placed, hero_info, bottom):
    print("  edge audit (positive = still inside the floor, negative = hanging past it)")
    for name, slot, pos, size in placed + ([hero_info] if hero_info else []):
        x0, y0 = pos
        cx = x0 + size[0] // 2
        feet = y0 + size[1]
        left = x0
        right = x0 + size[0]
        bl, bc, br = bottom.get(left), bottom.get(cx), bottom.get(right)
        def gap(b):
            return "n/a" if b is None else f"{b - feet:+d}"
        print(f"    {name:6s} feet={feet:3d}  floor @L{bl}/C{bc}/R{br}  margin L{gap(bl)} C{gap(bc)} R{gap(br)}")


def main():
    tier, overrides, grid, hero, items, apply_back, outline, out = parse_args(sys.argv)
    layout = load_layout()
    key = tier.lstrip("t")
    slot_cfg = dict(layout.get(key, {}))
    if not slot_cfg:
        raise SystemExit(f"layout.json 里没有 {key}")
    slot_cfg.update(overrides)

    canvas, placed, hero_info = compose(tier, slot_cfg, hero, items)
    bottom, room = floor_profile(tier)
    if outline:
        draw_outline(canvas, room)
    if grid:
        draw_grid(canvas, placed, hero_info)

    os.makedirs(SCRATCH, exist_ok=True)
    out = out or os.path.join(SCRATCH, f"layout-{tier}{'-grid' if grid else ''}.png")
    canvas.convert("RGB").save(out)

    for name, slot, pos, size in placed:
        print(f"  {name:6s} x={slot[0]:5.1f} y={slot[1]:5.1f} w={slot[2]:.2f} "
              f"box=({pos[0]},{pos[1]})-({pos[0] + size[0]},{pos[1] + size[1]})")
    print("  hero  ", hero_info[3] if hero_info else "(off)")
    if outline:
        audit(tier, placed, hero_info, bottom)
    print("out:", out)

    if apply_back:
        if not overrides:
            raise SystemExit("--apply 需要先用 --set 给改动")
        layout[key] = {**layout.get(key, {}), **overrides}
        save_layout(layout)
        print("已写回 data/layout.json")


if __name__ == "__main__":
    main()
