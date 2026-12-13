"""等轴房间三档合成：环境填充 + 房间软边 + 家具布局。"""
import json
import os
import random
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"
ROOT = r"D:\dsh-work\dsh-fish-house\assets"

TIERS = {
    "t1": {
        "bg": "image-f0738647.jpg",
        "env": ("grass", (58, 82, 52), (96, 134, 72)),
        "items": {
            "bed": ("image-eeacefaf.jpg", 38, 55, 0.17),
            "decor": ("image-df86e631.jpg", 72, 33, 0.12),
            "water": ("image-75913fa6.jpg", 20, 65, 0.10),
            "fire": ("image-b465812a.jpg", 72, 57, 0.13),
            "shelf": ("image-a9d77978.jpg", 29, 76, 0.14),
            "tools": ("image-bc19645a.jpg", 68, 77, 0.10),
        },
    },
    "t2": {
        "bg": "image-c6100f7d.jpg",
        "env": ("dirt", (96, 84, 62), (120, 108, 78)),
        "items": {
            "bed": ("image-31054a95.jpg", 38, 55, 0.17),
            "decor": ("image-9395cb43.jpg", 72, 33, 0.12),
            "water": ("image-d9dcd3ae.jpg", 20, 65, 0.11),
            "fire": ("image-25d21dc0.jpg", 72, 57, 0.14),
            "shelf": ("image-625b3b77.jpg", 34, 72, 0.14),
            "tools": ("image-9ed289e4.jpg", 67, 71, 0.11),
        },
    },
    "t3": {
        "bg": "image-f5c01c9d.jpg",
        "env": ("dirt", (100, 80, 58), (124, 104, 74)),
        "items": {
            "bed": ("image-ebb9aa7a.jpg", 38, 55, 0.17),
            "decor": ("image-8f659c08.jpg", 72, 33, 0.12),
            "water": ("image-b0bddd73.jpg", 20, 65, 0.12),
            "fire": ("image-e6b09dcd.jpg", 72, 57, 0.14),
            "shelf": ("image-5f5ddbdc.jpg", 34, 72, 0.14),
            "tools": ("image-a7c3358e.jpg", 67, 71, 0.11),
        },
    },
    "t4": {
        "bg": "image-5b87fcf5.jpg",
        "env": ("dirt", (104, 88, 62), (128, 112, 82)),
        "items": {
            "bed": ("image-29d0917f.jpg", 38, 55, 0.17),
            "decor": ("image-def39b46.jpg", 72, 33, 0.12),
            "water": ("image-66f8dbb8.jpg", 20, 65, 0.11),
            "fire": ("image-246fc543.jpg", 72, 57, 0.13),
            "shelf": ("image-200fdee8.jpg", 34, 72, 0.14),
            "tools": ("image-60bc1a2e.jpg", 67, 71, 0.12),
        },
    },
    "t6": {
        "bg": "image-1cd66d73.jpg",
        "env": ("grass", (58, 82, 52), (96, 134, 72)),
        "items": {
            "bed": ("image-31942682.jpg", 38, 55, 0.18),
            "decor": ("image-d73a628f.jpg", 72, 33, 0.12),
            "water": ("image-d7c3fb5e.jpg", 20, 65, 0.11),
            "fire": ("image-b4b1c295.jpg", 72, 57, 0.13),
            "shelf": ("image-9ac94b7b.jpg", 34, 72, 0.14),
            "tools": ("image-34557e73.jpg", 67, 71, 0.12),
        },
    },
    "t7": {
        "bg": "image-91326f3e.jpg",
        "env": ("dirt", (92, 78, 58), (118, 104, 78)),
        "items": {
            "bed": ("image-73560ab5.jpg", 38, 55, 0.18),
            "decor": ("image-4658bf5f.jpg", 72, 33, 0.13),
            "water": ("image-7f9039f6.jpg", 20, 65, 0.11),
            "fire": ("image-299b56ce.jpg", 72, 57, 0.13),
            "shelf": ("image-c6931eb6.jpg", 34, 75, 0.14),
            "tools": ("image-783989d1.jpg", 67, 71, 0.12),
        },
    },
    "t8": {
        "bg": "image-c4b128ec.jpg",
        "env": ("dirt", (78, 72, 60), (104, 98, 84)),
        "items": {
            "bed": ("image-e4a0d903.jpg", 43, 56, 0.18),
            "decor": ("image-0bd2567a.jpg", 72, 40, 0.11),
            "water": ("image-7970719c.jpg", 19, 66, 0.12),
            "fire": ("image-9b758429.jpg", 72, 68, 0.13),
            "shelf": ("image-6263f49d.jpg", 29, 74, 0.14),
            "tools": ("image-61ffb1bc.jpg", 68, 77, 0.12),
        },
    },
    "t9": {
        "bg": "image-ef5ff80c.jpg",
        "env": ("grass", (58, 82, 52), (96, 134, 72)),
        "items": {
            "bed": ("image-6f8da0fb.jpg", 43, 61, 0.18),
            "decor": ("image-8913fa64.jpg", 76, 38, 0.12),
            "water": ("image-c66de40c.jpg", 20, 66, 0.11),
            "fire": ("image-bfee4e8a.jpg", 77, 62, 0.13),
            "shelf": ("image-87d50d55.jpg", 32, 74, 0.15),
            "tools": ("image-6f5142d8.jpg", 67, 75, 0.11),
        },
    },
    "t10": {
        "bg": "image-632ec15e.jpg",
        "env": ("stone", (104, 100, 94), (86, 82, 78)),
        "items": {
            "bed": ("image-4cd9e1b7.jpg", 43, 61, 0.18),
            "decor": ("image-f3e999ba.jpg", 72, 30, 0.11),
            "water": ("image-0e16949d.jpg", 20, 68, 0.12),
            "fire": ("image-ea64516e.jpg", 81, 69, 0.14),
            "shelf": ("image-fcc9ff0a.jpg", 32, 77, 0.12),
            "tools": ("image-fa5e8dbd.jpg", 73, 80, 0.12),
        },
    },
    "t11": {
        "bg": "image-3d7ded44.jpg",
        "env": ("grass", (62, 84, 56), (100, 138, 76)),
        "items": {
            "bed": ("image-0545567a.jpg", 38, 55, 0.18),
            "decor": ("image-334f606b.jpg", 66, 51, 0.10),
            "water": ("image-a36a64c0.jpg", 25, 63, 0.11),
            "fire": ("image-51ff69f9.jpg", 77, 60, 0.12),
            "shelf": ("image-3e8c9868.jpg", 32, 74, 0.14),
            "tools": ("image-3105e040.jpg", 66, 76, 0.11),
        },
    },
    "t13": {
        "bg": "image-da41324d.jpg",
        "env": ("grass", (58, 82, 52), (96, 134, 72)),
        "items": {
            "bed": ("image-84979419.jpg", 38, 55, 0.18),
            "decor": ("image-46fddc9a.jpg", 80, 70, 0.12),
            "water": ("image-cd393e80.jpg", 20, 68, 0.13),
            "fire": ("image-e0812a33.jpg", 20, 45, 0.10),
            "shelf": ("image-67984b40.jpg", 32, 74, 0.13),
            "tools": ("image-bbab8b62.jpg", 69, 78, 0.11),
        },
    },
    "t14": {
        "bg": "image-c1444f0e.jpg",
        "env": ("night", (9, 11, 20), (30, 26, 44)),
        "items": {
            "bed": ("image-2ffcdf41.jpg", 38, 56, 0.18),
            "fire": ("image-cfeeae69.jpg", 44, 12, 0.10),
            "water": ("image-444edb22.jpg", 18, 48, 0.07),
            "decor": ("image-0e6f2065.jpg", 87, 81, 0.09),
            "shelf": ("image-80c497cc.jpg", 26, 75, 0.12),
            "tools": ("image-7e3eb92e.jpg", 69, 78, 0.13),
        },
    },
    "t15": {
        "bg": "image-4e41aea9.jpg",
        "env": ("dirt", (70, 66, 62), (94, 88, 82)),
        "items": {
            "bed": ("image-7b0a19a1.jpg", 34, 58, 0.19),
            "fire": ("image-2e0c260a.jpg", 22, 56, 0.13),
            "water": ("image-c073f500.jpg", 16, 64, 0.12),
            "decor": ("image-7f3679e1.jpg", 78, 72, 0.10),
            "shelf": ("image-710c618f.jpg", 30, 76, 0.12),
            "tools": ("image-816ea2a2.jpg", 16, 82, 0.12),
        },
    },
    "t16": {
        "bg": "image-fed00e90.jpg",
        "env": ("plain", (214, 214, 214), (214, 214, 214)),
        "items": {
            "bed": ("image-36fd81e2.jpg", 36, 56, 0.18),
            "fire": ("image-a6327605.jpg", 22, 38, 0.11),
            "water": ("image-1ef616f1.jpg", 72, 52, 0.11),
            "decor": ("image-6603ee3e.jpg", 46, 72, 0.13),
            "shelf": ("image-3783de66.jpg", 24, 72, 0.11),
            "tools": ("image-a4a97ebc.jpg", 69, 78, 0.12),
        },
    },
    "t17": {
        "bg": "image-45cd77fa.jpg",
        "env": ("space", (10, 13, 26), (0, 0, 0)),
        "items": {
            "bed": ("image-37557dc9.jpg", 38, 58, 0.17),
            "fire": ("image-daf27327.jpg", 22, 58, 0.10),
            "water": ("image-c70d5fe1.jpg", 72, 56, 0.10),
            "decor": ("image-07be3fdf.jpg", 39, 42, 0.10),
            "shelf": ("image-8b1d6550.jpg", 30, 74, 0.12),
            "tools": ("image-2ac93149.jpg", 69, 78, 0.11),
        },
    },
    "t18": {
        "bg": "image-039c62fa.jpg",
        "env": ("space_moon", (8, 11, 24), (0, 0, 0)),
        "items": {
            "bed": ("image-3d1ce2bd.jpg", 40, 58, 0.17),
            "fire": ("image-5e7fb201.jpg", 31, 72, 0.09),
            "water": ("image-0e27a220.jpg", 72, 58, 0.10),
            "decor": ("image-a2555ca4.jpg", 39, 80, 0.09),
            "shelf": ("image-ab77b8ff.jpg", 33, 80, 0.10),
            "tools": ("image-e333a0b2.jpg", 70, 78, 0.12),
        },
    },
    "t19": {
        "bg": "image-d9cc004d.jpg",
        "env": ("plain", (198, 200, 205), (0, 0, 0)),
        "items": {
            "bed": ("image-02a29fea.jpg", 40, 58, 0.16),
            "fire": ("image-ed7eceac.jpg", 19, 70, 0.10),
            "water": ("image-32dfbcd4.jpg", 80, 74, 0.10),
            "decor": ("image-26a79690.jpg", 24, 36, 0.09),
            "shelf": ("image-b7301cd4.jpg", 30, 76, 0.13),
            "tools": ("image-60134ad1.jpg", 69, 78, 0.10),
        },
    },
    "t20": {
        "bg": "image-f97e8c16.jpg",
        "env": ("plain", (6, 5, 12), (0, 0, 0)),
        "items": {
            "bed": ("image-34c30a10.jpg", 38, 58, 0.16),
            "fire": ("image-3969580c.jpg", 22, 60, 0.11),
            "water": ("image-7c7cf16d.jpg", 74, 56, 0.10),
            "decor": ("image-160168d5.jpg", 74, 76, 0.10),
            "shelf": ("image-26747680.jpg", 27, 74, 0.12),
            "tools": ("image-810d47ba.jpg", 69, 78, 0.11),
        },
    },
    "t5": {
        "bg": "image-9d1df572.jpg",
        "env": ("dirt", (92, 76, 54), (116, 108, 66)),
        "items": {
            "bed": ("image-75cbe941.jpg", 38, 55, 0.18),
            "decor": ("image-201b1df1.jpg", 72, 33, 0.11),
            "water": ("image-d5d2fbf9.jpg", 20, 65, 0.15),
            "fire": ("image-b212ce9f.jpg", 72, 57, 0.12),
            "shelf": ("image-4fae8659.jpg", 34, 72, 0.13),
            "tools": ("image-d0deb4ac.jpg", 67, 71, 0.11),
        },
    },
    "t12": {
        "bg": "image-8e4f93b7.jpg",
        "env": ("grass", (62, 84, 56), (100, 138, 76)),
        "items": {
            "bed": ("image-6edab53a.jpg", 38, 55, 0.18),
            "decor": ("image-cfa5251d.jpg", 72, 14, 0.13),
            "water": ("image-3bf7a9e7.jpg", 17, 57, 0.10),
            "fire": ("image-02a86294.jpg", 30, 34, 0.11),
            "shelf": ("image-f8906659.jpg", 32, 74, 0.13),
            "tools": ("image-d103c722.jpg", 68, 75, 0.12),
        },
    },
}

HERO = ("image-fbde30c2.jpg", 52, 64, 0.19)
W, H = 1000, 800

LAYOUT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "layout.json")


def overlay_layout(tiers):
    """data/layout.json 是摆位的唯一真源，TIERS 里的坐标只是缺省值。"""
    if not os.path.exists(LAYOUT_FILE):
        return tiers
    with open(LAYOUT_FILE, encoding="utf-8") as f:
        layout = json.load(f)
    for key, slots in layout.items():
        cfg = tiers.get(f"t{key}") or tiers.get(key)
        if not cfg:
            continue
        for name, slot in slots.items():
            if name not in cfg["items"]:
                continue
            fn = cfg["items"][name][0]
            cfg["items"][name] = (fn, slot[0], slot[1], slot[2])
    return tiers


TIERS = overlay_layout(TIERS)


def environment(kind, base, accent):
    # t16 这类「浅色房间 + 大留白」的档位，用带颗粒的 noise 底会显得脏，
    # 换成极轻的垂直渐变纯色底。
    if kind == "plain":
        img = Image.new("RGB", (W, H))
        d = ImageDraw.Draw(img)
        for y in range(H):
            t = y / max(1, H - 1)
            shade = 0.96 + 0.10 * t
            d.line([(0, y), (W, y)], fill=tuple(int(c * shade) for c in base))
        return img

    # 太空舱这类「在宇宙里」的档位：深空渐变 + 星云 + 星星
    if kind == "space":
        img = Image.new("RGB", (W, H))
        d = ImageDraw.Draw(img)
        for y in range(H):
            t = y / max(1, H - 1)
            shade = int(7 + 15 * t)
            d.line([(0, y), (W, y)], fill=(shade, shade + 3, shade + 16))

        rnd_s = random.Random(7)
        neb = Image.new("RGB", (W, H), (0, 0, 0))
        dn = ImageDraw.Draw(neb)
        for _ in range(6):
            cx, cy = rnd_s.randint(-80, W + 80), rnd_s.randint(-40, H + 40)
            rr = rnd_s.randint(90, 240)
            tint = rnd_s.choice([(30, 26, 62), (22, 34, 70), (40, 28, 58)])
            dn.ellipse([cx - rr, cy - rr // 2, cx + rr, cy + rr // 2], fill=tint)
        neb = neb.filter(ImageFilter.GaussianBlur(70))
        img = ImageChops.add(img, neb)

        d = ImageDraw.Draw(img)
        for _ in range(460):
            sx, sy = rnd_s.randint(0, W - 1), rnd_s.randint(0, H - 1)
            b = rnd_s.randint(110, 255)
            d.point((sx, sy), fill=(b, b, min(255, b + 12)))
            if b > 232:
                d.point((sx + 1, sy), fill=(b, b, 255))
                d.point((sx, sy + 1), fill=(b, b, 255))
        return img

    # 月球基地这类「穹顶基地」：上半星空（穹顶玻璃会透出背景），
    # 只在画面最底部铺一条月面，让基地有地方坐，又不会和穹顶里的月面叠成两层。
    if kind == "space_moon":
        img = Image.new("RGB", (W, H))
        d = ImageDraw.Draw(img)
        for y in range(H):
            t = y / max(1, H - 1)
            shade = int(7 + 15 * t)
            d.line([(0, y), (W, y)], fill=(shade, shade + 3, shade + 16))

        rnd_s = random.Random(7)
        for _ in range(420):
            sx, sy = rnd_s.randint(0, W - 1), rnd_s.randint(0, H - 1)
            b = rnd_s.randint(110, 255)
            d.point((sx, sy), fill=(b, b, min(255, b + 12)))

        horizon = int(H * 0.64)
        gh = H - horizon
        rnd_m = random.Random(11)
        ground = Image.new("RGB", (W, gh), (176, 174, 168))
        dg = ImageDraw.Draw(ground)
        for _ in range(2200):
            gx, gy = rnd_m.randint(0, W - 1), rnd_m.randint(0, gh - 1)
            s = rnd_m.randint(-13, 9)
            dg.point((gx, gy), fill=(176 + s, 174 + s, 168 + s))
        for _ in range(9):
            cx = rnd_m.randint(-20, W + 20)
            cy = rnd_m.randint(6, max(7, gh - 6))
            r = rnd_m.randint(7, 26)
            dg.ellipse([cx - r, cy - int(r * 0.42), cx + r, cy + int(r * 0.42)],
                       fill=(160, 158, 152), outline=(138, 136, 130))
        img.paste(ground, (0, horizon))
        return img

    # 高层公寓外的城市夜空：深蓝黑底 + 稀稀几颗星 + 地平线一点暖色光污染
    if kind == "night":
        img = Image.new("RGB", (W, H))
        d = ImageDraw.Draw(img)
        for y in range(H):
            t = y / max(1, H - 1)
            r = int(9 + 30 * t * t)
            g = int(11 + 26 * t * t)
            b = int(20 + 24 * t)
            d.line([(0, y), (W, y)], fill=(r, g, b))
        rnd_n = random.Random(13)
        for _ in range(90):
            sx = rnd_n.randint(0, W - 1)
            sy = rnd_n.randint(0, int(H * 0.72))
            b = rnd_n.randint(130, 235)
            d.point((sx, sy), fill=(b, b, min(255, b + 15)))
        return img

    rng = np.random.default_rng(3)
    low = rng.integers(-14, 15, size=(H // 8, W // 8, 1)).astype(float)
    low = np.repeat(np.repeat(low, 8, axis=0), 8, axis=1)[:H, :W]
    fine = np.random.default_rng(5).integers(-5, 6, size=(H, W, 1)).astype(float)
    arr = np.array(base, dtype=float).reshape(1, 1, 3) + low + fine
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))

    d = ImageDraw.Draw(img)
    rnd = random.Random(11)

    if kind == "moon":
        horizon = int(H * 0.70)
        # 上半：深空 + 星星
        sky = Image.new("RGB", (W, horizon), (12, 16, 30))
        ds = ImageDraw.Draw(sky)
        for i in range(horizon):
            t = i / max(1, horizon)
            shade = int(12 + 18 * t)
            ds.line([(0, i), (W, i)], fill=(shade, shade + 4, shade + 16))
        for _ in range(260):
            sx, sy = rnd.randint(0, W - 1), rnd.randint(0, horizon - 1)
            b = rnd.randint(130, 255)
            ds.point((sx, sy), fill=(b, b, min(255, b + 18)))
        img.paste(sky, (0, 0))

        # 下半：月面
        gh = H - horizon
        ground = Image.new("RGB", (W, gh), (178, 176, 170))
        dg = ImageDraw.Draw(ground)
        for _ in range(4200):
            gx, gy = rnd.randint(0, W - 1), rnd.randint(0, gh - 1)
            s = rnd.randint(-14, 10)
            dg.point((gx, gy), fill=(178 + s, 176 + s, 170 + s))
        for _ in range(16):
            cx = rnd.randint(-20, W + 20)
            cy = rnd.randint(14, gh - 6)
            r = rnd.randint(7, 30)
            dg.ellipse(
                [cx - r, cy - int(r * 0.42), cx + r, cy + int(r * 0.42)],
                fill=(160, 158, 152),
                outline=(138, 136, 130),
            )
        img.paste(ground, (0, horizon))
        return img

    if kind == "stone":
        step = 26
        for y in range(-step, H, step):
            off = (y // step % 2) * (step // 2)
            for x in range(-step, W, step):
                shade = rnd.randint(-8, 7)
                color = tuple(int(c + shade) for c in base)
                d.rectangle([x + off, y, x + off + step - 2, y + step - 2], fill=color, outline=accent)
    else:
        for _ in range(5200):
            x, y = rnd.randint(0, W - 2), rnd.randint(3, H - 2)
            d.line([(x, y), (x + rnd.choice([-1, 0, 1]), y - rnd.randint(2, 4))], fill=accent)
    return img


def cut_gray(img, tol=42):
    arr = np.array(img.convert("RGB")).astype(int)
    h, w, _ = arr.shape
    corners = np.array([arr[3, 3], arr[3, w - 4], arr[h - 4, 3], arr[h - 4, w - 4]])
    bg = np.median(corners, axis=0)
    dist = np.abs(arr - bg).sum(axis=2)
    alpha = np.where(dist < tol, 0, 255).astype(np.uint8)
    a = Image.fromarray(alpha).filter(ImageFilter.MinFilter(3))
    return Image.fromarray(np.dstack([arr.astype(np.uint8), np.array(a)]), "RGBA")


def cut_sprite(img, tol=52):
    arr = np.array(img.convert("RGB")).astype(int)
    h, w, _ = arr.shape
    corners = np.array([arr[3, 3], arr[3, w - 4], arr[h - 4, 3], arr[h - 4, w - 4]])
    bg = np.median(corners, axis=0)
    dist = np.abs(arr - bg).sum(axis=2)
    alpha = np.where(dist < tol, 0, 255).astype(np.uint8)
    a = Image.fromarray(alpha).filter(ImageFilter.MinFilter(3))
    out = Image.fromarray(np.dstack([arr.astype(np.uint8), np.array(a)]), "RGBA")
    bbox = out.split()[3].getbbox()
    if bbox:
        out = out.crop(bbox)
    return out


def soften(room):
    r, g, b, a = room.split()
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.6))
    return Image.merge("RGBA", (r, g, b, a))


def place(canvas, img, cx_pct, cy_pct, width_pct):
    target = int(canvas.size[0] * width_pct)
    img = img.copy()
    img.thumbnail((target, int(target * 1.6)), Image.LANCZOS)
    cx, cy = canvas.size[0] * cx_pct / 100, canvas.size[1] * cy_pct / 100
    x, y = int(cx - img.width / 2), int(cy - img.height / 2)

    sw, sh = img.width, max(12, int(img.height * 0.20))
    shadow = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    d = ImageDraw.Draw(shadow)
    d.ellipse([sw * 0.18, 0, sw * 0.82, sh * 0.80], fill=(0, 0, 0, 95))
    shadow = shadow.filter(ImageFilter.GaussianBlur(6))
    canvas.alpha_composite(shadow, (x, int(y + img.height - sh * 0.42)))
    canvas.alpha_composite(img, (x, y))


def main():
    key = sys.argv[1]
    cfg = TIERS[key]
    out_dir = os.path.join(ROOT, key)
    os.makedirs(out_dir, exist_ok=True)

    kind, base, accent = cfg["env"]
    canvas = environment(kind, base, accent).convert("RGBA")

    flip = bool(cfg.get("flip"))

    # 已对齐、已抠图的房间图层（tools/align_rooms.py 产出，放在 tools/aligned 不进插件包）
    ALIGNED = os.path.join(os.path.dirname(os.path.abspath(__file__)), "aligned")
    room = Image.open(os.path.join(ALIGNED, f"{key}.png")).convert("RGBA")
    if flip:
        room = room.transpose(Image.FLIP_LEFT_RIGHT)
    room = soften(room)

    # 落地投影：房间下方一圈软阴影，顺便把抠图残留的底边毛边压掉
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    shadow.putalpha(
        room.split()[3].filter(ImageFilter.GaussianBlur(18)).point(lambda v: int(v * 0.42))
    )
    canvas.alpha_composite(shadow, (0, 20))
    canvas.alpha_composite(room, (0, 0))

    # t20 星际宫殿：原图两侧是灰色的外墙，和深空宫殿不搭，刷成近黑
    if key == "t20":
        arr = np.array(canvas.convert("RGB")).astype(int)
        lum = arr.mean(axis=2)
        r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
        gray = (np.abs(r - g) < 16) & (np.abs(g - b) < 18) & (lum > 95) & (lum < 248)
        side = np.zeros_like(gray)
        side[:, :160] = True
        side[:, 840:] = True
        arr[gray & side] = [6, 5, 12]
        canvas = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert("RGBA")

    # 先存一份「只有环境和房间」的背景，供界面使用
    canvas.convert("RGB").save(os.path.join(out_dir, "background.png"), quality=95)

    for name, (fn, px, py, sc) in sorted(cfg["items"].items(), key=lambda kv: kv[1][2]):
        if flip:
            px = 100 - px
        place(canvas, cut_sprite(Image.open(os.path.join(SRC, fn))), px, py, sc)

    hx = 100 - HERO[1] if flip else HERO[1]
    place(canvas, cut_sprite(Image.open(os.path.join(SRC, HERO[0]))), hx, HERO[2], HERO[3])

    final = os.path.join(out_dir, "preview.png")
    canvas.convert("RGB").save(final, quality=94)
    print("done:", key, "->", final)


main()
