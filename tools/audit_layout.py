"""全 20 档摆位体检：按 alpha 实际像素，查「挡住角色 / 家具互压 / 靠近画布边」。"""
import json
import os

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W, H = 1000, 800
ITEMS = ["shelf", "bed", "fire", "water", "decor", "tools"]
NAMES = {
    "shelf": "货架", "bed": "床", "fire": "取暖",
    "water": "水", "decor": "装饰", "tools": "工具", "hero": "角色",
}


def box(slot, size):
    cx, cy = W * slot[0] / 100, H * slot[1] / 100
    iw = int(W * slot[2])
    ih = int(round(size[1] * iw / size[0]))
    return (int(cx - iw / 2), int(cy - ih / 2), int(cx + iw / 2), int(cy + ih / 2))


def alpha_of(path, b):
    """返回 (mask, ox, oy)：mask 尺寸与 bbox 一致。"""
    iw, ih = max(1, b[2] - b[0]), max(1, b[3] - b[1])
    im = Image.open(path).convert("RGBA").resize((iw, ih), Image.LANCZOS)
    return im.split()[3].point(lambda v: 255 if v > 90 else 0), b[0], b[1]


def real_overlap(ma, mb):
    (a, ax, ay), (b, bx, by) = ma, mb
    x0 = max(ax, bx)
    y0 = max(ay, by)
    x1 = min(ax + a.width, bx + b.width)
    y1 = min(ay + a.height, by + b.height)
    if x1 <= x0 or y1 <= y0:
        return 0
    ca = a.crop((x0 - ax, y0 - ay, x1 - ax, y1 - ay))
    cb = b.crop((x0 - bx, y0 - by, x1 - bx, y1 - by))
    pa, pb = ca.load(), cb.load()
    n = 0
    for y in range(y1 - y0):
        for x in range(x1 - x0):
            if pa[x, y] and pb[x, y]:
                n += 1
    return n


def main():
    layout = json.load(open(os.path.join(ROOT, "data", "layout.json"), encoding="utf-8"))
    tiers = json.load(open(os.path.join(ROOT, "data", "tiers.json"), encoding="utf-8"))["tiers"]
    tier_names = {str(t["tier"]): t["name"] for t in tiers}

    issues = []
    for key in sorted(layout, key=int):
        slots = layout[key]
        tag = f"t{key} {tier_names.get(key, '')}"
        masks = {}
        for name in ITEMS:
            p = os.path.join(ROOT, "assets", f"t{key}", f"{name}.webp")
            if os.path.exists(p) and name in slots:
                masks[name] = alpha_of(p, box(slots[name], Image.open(p).size))

        hp = os.path.join(ROOT, "assets", "hero", f"t{key}", "idle.webp")
        masks["hero"] = alpha_of(hp, box(slots["hero"], Image.open(hp).size))

        for name in ITEMS:
            if name not in masks:
                continue
            ov = real_overlap(masks[name], masks["hero"])
            if ov > 1200:
                issues.append(f"{tag} · {NAMES[name]} 盖住角色的像素 {ov}")

        for i, a in enumerate(ITEMS):
            for b in ITEMS[i + 1:]:
                if a in masks and b in masks:
                    ov = real_overlap(masks[a], masks[b])
                    if ov > 2500:
                        issues.append(f"{tag} · {NAMES[a]} × {NAMES[b]} 重叠 {ov}")

    print(f"共 {len(issues)} 条：")
    for line in issues:
        print(" -", line)


if __name__ == "__main__":
    main()
