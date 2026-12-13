"""把各档等轴背景抠成透明、对齐到同一尺寸与位置。"""
import os
from PIL import Image, ImageFilter
import numpy as np

SRC = r"D:\dsh-work\dsh-image-gen"
OUT = r"D:\dsh-work\dsh-fish-house\tools\aligned"
os.makedirs(OUT, exist_ok=True)

BACKGROUNDS = {
    "t1": "image-f0738647.jpg",
    "t2": "image-c6100f7d.jpg",
    "t3": "image-f5c01c9d.jpg",
    "t4": "image-5b87fcf5.jpg",
    "t5": "image-578d89ee.jpg",
    "t6": "image-1cd66d73.jpg",
    "t7": "image-91326f3e.jpg",
    "t8": "image-c4b128ec.jpg",
    "t9": "image-ef5ff80c.jpg",
    "t10": "image-632ec15e.jpg",
    "t11": "image-3d7ded44.jpg",
    "t12": "image-8e4f93b7.jpg",
    "t13": "image-da41324d.jpg",
    "t14": "image-c1444f0e.jpg",
    "t15": "image-4e41aea9.jpg",
    "t16": "image-abc4455a.jpg",
    "t17": "image-45cd77fa.jpg",
    "t18": "image-23425395.jpg",
    "t19": "image-d9cc004d.jpg",
    "t20": "image-f97e8c16.jpg",
}

W, H = 1000, 800
TARGET_W = 900
TARGET_MAX_H = 770
BOTTOM_Y = 792

# 每档的垂直微调：让各档房间的「地板最远点」对齐，家具坐标才能通用
# t16 改用「放大」而不是「上移」来纠正偏下：它的底边本身是镂空的浮岛口，
# 一上移就会把毛边露到画面中间，放大能让底边继续贴住画布底边。
Y_OFFSET = {"t1": 0, "t2": 0, "t3": 0, "t4": 0, "t5": -56, "t6": 0, "t7": 0, "t8": 0, "t9": 0, "t10": 0, "t11": 0, "t12": -8, "t13": 0, "t14": 0, "t15": 0, "t16": 0, "t17": 0, "t18": -56, "t19": 0, "t20": 0}

# t16 额外放大倍率（房间本身只有 527 高，撑不满 800 的画布）
SCALE_BOOST = {}
# 这几档改成垂直居中（而不是底对齐），因为重做后的房间底边是干净的刀切线
CENTER_Y = set()
# 这几档抠图后要清一遍边缘（去掉零碎的小黑块、把半透明边缘推成硬边）
TIDY_ALPHA = set()
# 这几档不做抠图：房间底色和背景几乎同色，抠了必穿墙。
# 直接整张图缩放到画布大小，靠「背景色一致」做到无缝。
NO_CUT = {"t16"}


def cut_gray(img, tol=42):
    """从图像四边向内扩散，只抠掉「和背景色接近且与边缘连通」的像素。
    这样墙内部的浅色区域不会被误抠穿。"""
    from collections import deque

    arr = np.array(img.convert("RGB")).astype(int)
    h, w, _ = arr.shape
    corners = np.array([arr[2, 2], arr[2, w - 3], arr[h - 3, 2], arr[h - 3, w - 3]])
    bg = np.median(corners, axis=0)
    dist = np.abs(arr - bg).sum(axis=2)
    near_bg = dist < tol

    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if near_bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if near_bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))

    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and near_bg[ny, nx] and not visited[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(visited, 0, 255).astype(np.uint8)
    a = Image.fromarray(alpha).filter(ImageFilter.MinFilter(3))
    return Image.fromarray(np.dstack([arr.astype(np.uint8), np.array(a)]), "RGBA")


def drop_small_blobs(room, min_area=300):
    """抠图后房间周围会剩一些零碎的小黑块（背景里的小暗点被当成了房间）。
    按连通块面积过滤，只留主体。"""
    from collections import deque

    arr = np.array(room)
    alpha = arr[..., 3].copy()
    h, w = alpha.shape
    mask = alpha > 60
    seen = np.zeros((h, w), dtype=bool)
    removed = 0

    for sy in range(h):
        for sx in range(w):
            if not mask[sy, sx] or seen[sy, sx]:
                continue
            q = deque([(sy, sx)])
            seen[sy, sx] = True
            comp = []
            while q:
                y, x = q.popleft()
                comp.append((y, x))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        q.append((ny, nx))
            if len(comp) < min_area:
                removed += 1
                for y, x in comp:
                    alpha[y, x] = 0

    arr[..., 3] = alpha
    if removed:
        print(f"  去掉 {removed} 个零碎块")
    return Image.fromarray(arr, "RGBA")


def smooth_bottom(room, win=81, thresh=60, shrink=34):
    """房间底边是原图画出来的「地块碎边」，抠图后留成一圈白斑。
    按列取滑动中位数把底边压平（大弧形保留），再整体上收 shrink 像素把斑驳切掉。"""
    arr = np.array(room)
    alpha = arr[..., 3].copy()
    h, w = alpha.shape
    bot = np.full(w, h - 1, dtype=float)
    for x in range(w):
        col = np.where(alpha[:, x] > thresh)[0]
        if len(col):
            bot[x] = col[-1]
    pad = win // 2
    padded = np.pad(bot, pad, mode="edge")
    sm = np.array([np.median(padded[i:i + win]) for i in range(w)])
    for x in range(w):
        cut = int(sm[x]) - shrink + 1
        if cut < h:
            alpha[max(0, cut):, x] = 0
    arr[..., 3] = alpha
    return Image.fromarray(arr, "RGBA")


def darken_bottom(room, height=80, floor=0.38):
    """原图房间底部是白色的「地块截面」，在深色底上看着像碎毛边。
    把最底部一段按渐变压暗，读作房间投下的阴影/底座。"""
    arr = np.array(room).astype(float)
    h = arr.shape[0]
    band = min(height, h)
    for i in range(band):
        y = h - 1 - i
        f = floor + (1 - floor) * (i / band) ** 0.8
        arr[y, :, :3] *= f
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")


def glass_translucent(room, top_ratio=0.52, lo=42, hi=125, alpha_scale=0.24):
    """穹顶玻璃是一片深灰蓝，抠图抠不掉它，就把它压成半透明：
    这样游戏里的星空能从玻璃后面透出来，金属骨架保持不透明。"""
    arr = np.array(room).astype(float)
    h = arr.shape[0]
    lum = arr[..., :3].mean(axis=2)
    r, b = arr[..., 0], arr[..., 2]
    ygrid = np.arange(h)[:, None] / h
    mask = (lum >= lo) & (lum <= hi) & (b > r + 4) & (ygrid < top_ratio)
    arr[..., 3] = np.where(mask, arr[..., 3] * alpha_scale, arr[..., 3])
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")


for key, fn in BACKGROUNDS.items():
    img = Image.open(os.path.join(SRC, fn)).convert("RGB")
    # 浅灰地板/纯白墙这类和背景几乎同色的档位，容差要收紧
    # （t16 重做后的房间底色比背景亮，反而要放大容差才能把背景清干净）
    if key in NO_CUT:
        # 不抠：保留整张矩形图，放大到铺满画布宽度，左右不留接缝
        room = img.convert("RGBA")
        scale = W / room.width
        new_w = int(room.width * scale)
        new_h = int(room.height * scale)
        room = room.resize((new_w, new_h), Image.LANCZOS)
        left = max(0, (new_w - W) // 2)
        top = max(0, (new_h - H) // 2)
        room.crop((left, top, left + W, top + H)).save(os.path.join(OUT, f"{key}.png"))
        print(f"{key}: {room.size} -> crop -> {(W, H)} (no cut)")
        continue

    if key == "t16":
        tol = 82
    elif key == "t18":
        # 重做后的穹顶基地：背景深炭灰，玻璃是半透的蓝灰 —— 容差开大点把玻璃也抠掉
        tol = 70
    elif key in ("t14", "t17", "t19", "t20"):
        tol = 18
    else:
        tol = 64
    room = cut_gray(img, tol=tol)

    bbox = room.split()[3].getbbox()
    if bbox:
        room = room.crop(bbox)

    # t2 的背景更宽扁，按高度对齐（宽了左右裁一点）
    if key in ("t2", "t3", "t4", "t6", "t7", "t8", "t9", "t11", "t12", "t13", "t14", "t15", "t16", "t18", "t19", "t20"):
        scale = TARGET_MAX_H / room.height
    else:
        scale = min(TARGET_W / room.width, TARGET_MAX_H / room.height)
    new_w, new_h = int(room.width * scale), int(room.height * scale)
    new_w = int(new_w * SCALE_BOOST.get(key, 1))
    new_h = int(new_h * SCALE_BOOST.get(key, 1))
    # 像素艺术用最近邻，保硬边；细密纹理（砖墙）缩放后不会糊成麻点
    room = room.resize((new_w, new_h), Image.NEAREST)
    # t16 背景里散落的小暗点会被当成房间抠出来，形成小黑块，按面积去掉
    if key in TIDY_ALPHA:
        room = drop_small_blobs(room)
    # t18 的穹顶玻璃压成半透明，让星空透进来
    if key == "t18":
        room = glass_translucent(room)

    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    x = (W - new_w) // 2
    if key in CENTER_Y:
        y = max(0, (H - new_h) // 2)
    else:
        y = max(0, BOTTOM_Y - new_h + Y_OFFSET.get(key, 0))
    canvas.alpha_composite(room, (x, y))
    canvas.save(os.path.join(OUT, f"{key}.png"))
    print(f"{key}: {room.size} @ ({x},{y})")
