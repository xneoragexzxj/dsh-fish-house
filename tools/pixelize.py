"""把任意来源的图统一成「同一套像素格」——本地 ComfyUI 和 Seedream 的图过同一道管线后风格才能一致。

用法：
  python tools/pixelize.py <输入图> <输出图> [--width 256] [--colors 32] [--scale 2] [--cut]

  --width   降采样后的宽度（像素格数），默认 256
  --colors  限色数量，默认 32
  --scale   最近邻放大的倍数，默认 2（输出宽度 = width * scale）
  --cut     去掉接近白色的背景（变成透明），给家具素材用
"""
import argparse
import os

from PIL import Image


def cut_white(im: Image.Image, tol: int = 22) -> Image.Image:
    """把接近白色的背景变成透明（边缘做一点羽化，避免硬边）。"""
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and r >= 255 - tol and g >= 255 - tol and b >= 255 - tol:
                px[x, y] = (r, g, b, 0)
    return im


def pixelize(src: str, out: str, width: int, colors: int, scale: int, cut: bool) -> None:
    im = Image.open(src)
    if cut:
        im = cut_white(im)
    im = im.convert("RGBA")

    # 1) 降采样：把画面压到 width 个像素格宽
    h = max(1, round(im.height * width / im.width))
    small = im.resize((width, h), Image.LANCZOS)

    # 2) 限色：只在 RGB 上量化，alpha 单独保留
    alpha = small.split()[3]
    rgb = small.convert("RGB").quantize(colors=colors, method=Image.MEDIANCUT, dither=Image.NONE)
    quant = rgb.convert("RGBA")
    quant.putalpha(alpha)

    # 3) 最近邻放大：让每个像素格变成整齐的方块
    final = quant.resize((width * scale, h * scale), Image.NEAREST)

    os.makedirs(os.path.dirname(os.path.abspath(out)) or ".", exist_ok=True)
    final.save(out)
    print(f"{os.path.basename(src)} -> {out}  {final.size[0]}x{final.size[1]}  "
          f"格子 {width}x{h} · {colors} 色 · 放大 {scale}x")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("out")
    ap.add_argument("--width", type=int, default=256)
    ap.add_argument("--colors", type=int, default=32)
    ap.add_argument("--scale", type=int, default=2)
    ap.add_argument("--cut", action="store_true")
    a = ap.parse_args()
    pixelize(a.src, a.out, a.width, a.colors, a.scale, a.cut)


if __name__ == "__main__":
    main()
