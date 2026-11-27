from __future__ import annotations

import math
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parent
W, H, FPS = 1920, 1080, 30
OUT = ROOT / "自驾自由-2.0-1080p.mp4"
FFMPEG = Path(r"C:\Users\Administrator\AppData\Local\ffmpeg\ffmpeg-7.1.1-full_build\bin\ffmpeg.exe")
FONT = Path(r"C:\Windows\Fonts\msyh.ttc")

input_img = Image.open(ROOT / "01-input.png").convert("RGBA")
results_img = Image.open(ROOT / "02-results-full.png").convert("RGBA")
evidence_img = Image.open(ROOT / "03-evidence-animation.png").convert("RGBA")

f_small = ImageFont.truetype(str(FONT), 24)
f_body = ImageFont.truetype(str(FONT), 30)
f_label = ImageFont.truetype(str(FONT), 26)
f_title = ImageFont.truetype(str(FONT), 58)
f_hero = ImageFont.truetype(str(FONT), 82)


def mix(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def background(t: float) -> Image.Image:
    base = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(base)
    for y in range(H):
        c = mix((239, 249, 242), (213, 239, 241), y / (H - 1))
        d.line((0, y, W, y), fill=c)
    glow = Image.new("RGBA", (W, H))
    gd = ImageDraw.Draw(glow)
    cx, cy = 1510 + 35 * math.sin(t * .42), 535 + 18 * math.cos(t * .31)
    for j in range(12, -1, -1):
        rx, ry = 105 + j * 52, 80 + j * 39
        gd.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(161, 222, 213, 2 + (12 - j)))
    base = Image.alpha_composite(base.convert("RGBA"), glow)
    d = ImageDraw.Draw(base, "RGBA")
    for i in range(7):
        radius = 170 + i * 108 + 9 * math.sin(t * 1.2 - i * .36)
        alpha = max(13, 38 - i * 3)
        d.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), outline=(70, 174, 169, alpha), width=2)
    d.ellipse((80, 60, W - 80, H - 60), outline=(255, 255, 255, 105), width=2)
    return base


def rounded_panel(im, xy, radius=34, fill=(255, 255, 255, 226), shadow=True):
    x, y, w, h = xy
    if shadow:
        pad = 28
        sh = Image.new("RGBA", (w + 2 * pad, h + 2 * pad))
        sd = ImageDraw.Draw(sh)
        sd.rounded_rectangle((pad, pad + 10, pad + w, pad + h + 10), radius, fill=(34, 87, 78, 35))
        sh = sh.filter(ImageFilter.GaussianBlur(14))
        im.alpha_composite(sh, (x - pad, y - pad))
    d = ImageDraw.Draw(im, "RGBA")
    d.rounded_rectangle((x, y, x + w, y + h), radius, fill=fill, outline=(255, 255, 255, 210), width=2)


def contain(img, box):
    x, y, w, h = box
    scale = min(w / img.width, h / img.height)
    size = (round(img.width * scale), round(img.height * scale))
    return img.resize(size, Image.Resampling.LANCZOS), (round(x + (w - size[0]) / 2), round(y + (h - size[1]) / 2))


def add_screenshot(im, img, box, alpha=1.0):
    fitted, pos = contain(img, box)
    if alpha < 1:
        fitted.putalpha(fitted.getchannel("A").point(lambda p: round(p * alpha)))
    rounded_panel(im, (pos[0] - 10, pos[1] - 10, fitted.width + 20, fitted.height + 20), 28)
    im.paste(fitted, pos, fitted)


def tag(draw, x, y, label):
    draw.rounded_rectangle((x, y, x + 188, y + 48), 24, fill=(255, 255, 255, 176), outline=(255, 255, 255, 230), width=1)
    draw.text((x + 22, y + 8), label, font=f_label, fill=(67, 109, 101, 255))


def ring(draw, x, y, color, label, metric):
    r = 53
    draw.ellipse((x-r, y-r, x+r, y+r), outline=(255, 255, 255, 225), width=11)
    draw.arc((x-r, y-r, x+r, y+r), -90, 220, fill=color, width=8)
    draw.text((x-r, y+68), label, font=f_label, fill=(39, 73, 67, 255))
    draw.text((x-r, y+105), metric, font=f_small, fill=(83, 115, 108, 255))


def frame(t: float) -> Image.Image:
    im = background(t).convert("RGBA")
    d = ImageDraw.Draw(im, "RGBA")

    # Opening: the ripple motif and the simple one-action promise.
    if t < 4:
        p = min(1, t / 1.1)
        d.text((150, 280), "自驾自由 2.0", font=f_hero, fill=(25, 58, 52, round(255 * p)))
        d.text((156, 410), "一句想法，三套度假路线", font=f_title, fill=(53, 96, 87, round(248 * p)))
        d.text((160, 505), "输入 · 拖入 · 出发", font=f_body, fill=(89, 128, 120, round(240 * p)))
        for j, lab in enumerate(("琉璃想法", "三套路线", "高德地图")):
            tag(d, 160 + j * 216, 610, lab)

    # Input: actual app capture paired with one clear instruction.
    elif t < 10:
        local = t - 4
        scale = 1 + .018 * math.sin(local * .75)
        bw, bh = 866 * scale, 840 * scale
        bx, by = 130, (H - bh) / 2
        add_screenshot(im, input_img, (bx, by, bw, bh))
        d = ImageDraw.Draw(im, "RGBA")
        d.text((1080, 275), "01", font=f_label, fill=(105, 154, 143, 255))
        d.text((1080, 332), "说出想去哪里", font=f_title, fill=(28, 67, 59, 255))
        d.text((1082, 430), "最近有点累，想去海边", font=f_body, fill=(75, 111, 103, 255))
        d.text((1082, 482), "从南京出发 · 3 天", font=f_body, fill=(75, 111, 103, 255))
        tag(d, 1080, 585, "主题自动归类")
        # The drag handle gives a single visual cue, then ripples outward.
        if local > 3.6:
            cx, cy = 130 + 243, by + 583
            r = 22 + (local - 3.6) * 58
            d.ellipse((cx-r, cy-r, cx+r, cy+r), outline=(76, 172, 160, max(35, 190 - int((local-3.6)*55))), width=4)
            d.line((cx + 15, cy, cx + 160, cy), fill=(67, 146, 135, 225), width=5)
            d.polygon([(cx+160, cy), (cx+136, cy-13), (cx+136, cy+13)], fill=(67, 146, 135, 225))

    # One drag transitions into three candidate trips and a route map.
    elif t < 20:
        local = t - 10
        add_screenshot(im, results_img, (1175, 35, 690, 1010))
        d = ImageDraw.Draw(im, "RGBA")
        d.text((145, 168), "02", font=f_label, fill=(105, 154, 143, 255))
        d.text((145, 220), "三套路线", font=f_title, fill=(28, 67, 59, 255))
        d.text((150, 310), "按主题与行程条件归类", font=f_body, fill=(75, 111, 103, 255))
        ring(d, 270, 485, (213, 151, 75, 255), "南京", "3 天 · 留白多")
        ring(d, 545, 485, (76, 181, 165, 255), "苏州", "6.3 小时 · 429 km")
        ring(d, 820, 485, (110, 161, 203, 255), "扬州", "3.9 小时 · 175 km")
        d.rounded_rectangle((145, 670, 1000, 676), 4, fill=(255, 255, 255, 180))
        d.rounded_rectangle((145, 670, 145 + round(855 * min(1, local/5)), 676), 4, fill=(90, 181, 164, 220))
        d.text((150, 730), "地图呈现去程与路线", font=f_body, fill=(75, 111, 103, 255))
        tag(d, 145, 810, "三案并列")
        tag(d, 360, 810, "地图核对")

    # Evidence animation: visually connect the original thought, theme, route, and trade-off.
    elif t < 27:
        local = t - 20
        add_screenshot(im, evidence_img, (1200, 38, 660, 995))
        d = ImageDraw.Draw(im, "RGBA")
        d.text((150, 170), "03", font=f_label, fill=(105, 154, 143, 255))
        d.text((150, 225), "依据动画", font=f_title, fill=(28, 67, 59, 255))
        labels = ["原话线索", "主题归类", "车程与停留", "方案取舍"]
        for i, label in enumerate(labels):
            yy = 365 + i * 120
            active = min(1, max(0, (local - i * 1.35) / .55))
            color = mix((177, 204, 195), (57, 147, 133), active)
            d.ellipse((157, yy + 4, 183, yy + 30), fill=(*color, 245))
            d.text((210, yy - 4), label, font=f_body, fill=(43, 79, 71, 255))
            d.rounded_rectangle((210, yy + 45, 850, yy + 51), 3, fill=(255, 255, 255, 165))
            d.rounded_rectangle((210, yy + 45, 210 + int(640 * active), yy + 51), 3, fill=(77, 175, 158, 235))
        d.text((150, 875), "10 秒，看懂方案为何这样安排", font=f_label, fill=(75, 111, 103, 255))

    # Close on the actual application and the complete loop.
    else:
        add_screenshot(im, results_img, (1050, 45, 760, 990))
        d = ImageDraw.Draw(im, "RGBA")
        d.text((150, 300), "把度假心情", font=f_title, fill=(28, 67, 59, 255))
        d.text((150, 385), "交给路线去承接", font=f_title, fill=(28, 67, 59, 255))
        d.text((155, 515), "想法 → 选择 → 地图", font=f_body, fill=(75, 111, 103, 255))
        tag(d, 155, 610, "自驾自由 2.0")

    return im.convert("RGB")


def main():
    if not FONT.exists():
        raise FileNotFoundError(f"Chinese font not found: {FONT}")
    command = [str(FFMPEG), "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(OUT)]
    proc = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    assert proc.stdin is not None
    total = 30 * FPS
    for i in range(total):
        proc.stdin.write(frame(i / FPS).tobytes())
        if i % (FPS * 5) == 0:
            print(f"rendered {i}/{total} frames", flush=True)
    proc.stdin.close()
    stderr = proc.stderr.read() if proc.stderr else b""
    code = proc.wait()
    if code:
        raise RuntimeError(stderr.decode("utf-8", "replace")[-5000:])
    print(f"created {OUT} ({OUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
