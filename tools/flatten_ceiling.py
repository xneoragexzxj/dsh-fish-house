"""把「正视」的家具素材压成贴着天花板（或地板）的等轴平行四边形。

天花板平面在屏幕上由两个方向张开：
  u 方向 = 沿墙的那条边（用背景里窗顶边/墙顶边的实测角度）
  v 方向 = 朝屋内的那条边（通常是 -26 度左右，等轴 2:1 时是 -26.57）
把素材按这两个方向做仿射映射，看起来就是"平贴/嵌在天花板上"，而不是"挂着一块板垂下来"。

用法（参数默认就是 t14 中央空调的那组）：
  python tools/flatten_ceiling.py --src A.webp --dst B.webp
  python tools/flatten_ceiling.py --src A.webp --dst B.webp --angle-u 21.3 --angle-v -25.8 --len-u 108 --len-v 74

注意：处理完直接覆盖 assets/tN/xxx.webp 后必须重启 DSH 才生效；
      别再用 build_assets_iso.py 重跑这一件，否则会被覆盖回原样。
"""
import argparse
import math

from PIL import Image


def flatten(src, dst, angle_u, angle_v, len_u, len_v, quality=94):
    im = Image.open(src).convert("RGBA")
    w, h = im.size

    rad_u = math.radians(angle_u)
    rad_v = math.radians(angle_v)
    ux, uy = len_u * math.cos(rad_u), len_u * math.sin(rad_u)
    vx, vy = len_v * math.cos(rad_v), len_v * math.sin(rad_v)

    xs = [0, ux, vx, ux + vx]
    ys = [0, uy, vy, uy + vy]
    ox, oy = -min(xs), -min(ys)
    out_w = int(round(max(xs) - min(xs)))
    out_h = int(round(max(ys) - min(ys)))

    # 源图 (s,t) -> 输出：P = s*(u/w) + t*(v/h) + origin，求逆给 PIL 的 AFFINE 用
    a, b = ux / w, vx / h
    d, e = uy / w, vy / h
    det = a * e - b * d
    if abs(det) < 1e-9:
        raise SystemExit("角度选得太接近平行，变换会退化")
    ia, ib = e / det, -b / det
    id_, ie = -d / det, a / det
    c = -(ia * ox + ib * oy)
    f = -(id_ * ox + ie * oy)

    out = im.transform((out_w, out_h), Image.AFFINE, (ia, ib, c, id_, ie, f),
                       resample=Image.BICUBIC)
    out.save(dst, "WEBP", quality=quality, method=6)
    print(f"{src} {im.size} -> {dst} {out.size}  "
          f"u=({ux:.0f},{uy:.0f}) v=({vx:.0f},{vy:.0f})")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--dst", required=True)
    ap.add_argument("--angle-u", type=float, default=21.3,
                    help="沿墙那条边的屏幕倾角（默认 t14 窗顶边实测值）")
    ap.add_argument("--angle-v", type=float, default=-25.8,
                    help="朝屋内那条边的倾角（等轴 2:1 约 -26.57）")
    ap.add_argument("--len-u", type=float, default=108.0)
    ap.add_argument("--len-v", type=float, default=74.0)
    args = ap.parse_args()
    flatten(args.src, args.dst, args.angle_u, args.angle_v, args.len_u, args.len_v)


if __name__ == "__main__":
    main()
