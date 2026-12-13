"""生成插件详情页用的 640x300 功能图（嵌进 SVG）。

思路：不写字，用「最破的一档 → 最豪华的一档」并排 + 中间一条发光箭头来表达「20 档养成」。
输出：docs/preview.svg（内部嵌一张 640x300 的 WebP）
"""
import base64
import io
import os

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W, H = 640, 300
PAD = 32

LEFT = Image.open(os.path.join(ROOT, "assets", "t1", "preview.png")).convert("RGB")
RIGHT = Image.open(os.path.join(ROOT, "assets", "t20", "preview.png")).convert("RGB")


def fit(img, box_w, box_h):
    ratio = min(box_w / img.width, box_h / img.height)
    return img.resize((round(img.width * ratio), round(img.height * ratio)), Image.LANCZOS)


def rounded(img, radius=10):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, img.width - 1, img.height - 1], radius, fill=255)
    out = img.convert("RGBA")
    out.putalpha(mask)
    return out


def main():
    canvas = Image.new("RGB", (W, H), (13, 17, 23))
    d = ImageDraw.Draw(canvas)
    # 背景：中间亮、四周暗的柔和光晕
    for y in range(H):
        t = 1 - abs(y - H / 2) / (H / 2)
        shade = int(8 + 14 * t)
        d.line([(0, y), (W, y)], fill=(shade, shade + 3, shade + 12))

    glow = Image.new("RGB", (W, H), (0, 0, 0))
    dg = ImageDraw.Draw(glow)
    dg.ellipse([W * 0.18, H * 0.05, W * 0.82, H * 1.05], fill=(22, 40, 62))
    glow = glow.filter(ImageFilter.GaussianBlur(48))
    canvas = Image.blend(canvas, Image.blend(canvas, glow, 0.55), 0.9)

    # 两张房间图：贴边留 32，宽高各自居中
    cell_w, cell_h = 232, 186
    left = rounded(fit(LEFT, cell_w, cell_h))
    right = rounded(fit(RIGHT, cell_w, cell_h))
    canvas = canvas.convert("RGBA")
    canvas.alpha_composite(left, (PAD, (H - left.height) // 2))
    canvas.alpha_composite(right, (W - PAD - right.width, (H - right.height) // 2))

    # 中间的箭头：一条由暗到亮的渐变线 + 箭头
    d = ImageDraw.Draw(canvas)
    x0, x1, cy = PAD + cell_w + 18, W - PAD - cell_w - 18, H // 2
    steps = 60
    for i in range(steps):
        xa = x0 + (x1 - x0) * i / steps
        xb = x0 + (x1 - x0) * (i + 1) / steps
        t = i / steps
        col = (int(40 + 60 * t), int(90 + 90 * t), int(150 + 80 * t))
        d.line([(xa, cy), (xb, cy)], fill=col, width=5)
    d.polygon([(x1 + 14, cy), (x1 - 4, cy - 11), (x1 - 4, cy + 11)], fill=(150, 200, 245))

    # 箭头下方三个小圆点，暗示「多档」（以箭头中点为中心）
    mid = (x0 + x1) / 2
    for i, offset in enumerate((-28, 0, 28)):
        cx, cy2 = mid + offset, cy + 46
        r = 3 if i != 1 else 4
        d.ellipse([cx - r, cy2 - r, cx + r, cy2 + r], fill=(110, 150, 200))

    buf = io.BytesIO()
    canvas.convert("RGB").save(buf, "WEBP", quality=88, method=6)
    data = base64.b64encode(buf.getvalue()).decode("ascii")

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="640" height="300" viewBox="0 0 640 300" role="img" aria-label="Twenty tiers of the big fish's home, from a stone cave to a star palace">
  <image href="data:image/webp;base64,{data}" x="0" y="0" width="640" height="300"/>
</svg>
'''
    out = os.path.join(ROOT, "docs", "preview.svg")
    with open(out, "w", encoding="utf-8") as f:
        f.write(svg)
    print(f"out: {out}  {len(svg) / 1024:.0f} KB (webp {len(buf.getvalue()) / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
