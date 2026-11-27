from __future__ import annotations

import math
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


ROOT = Path(__file__).resolve().parent
W, H, FPS = 1920, 1080, 30
OUT = ROOT / "自驾自由-2.0-1080p.mp4"
POSTER = ROOT / "封面.png"
FFMPEG = Path(r"C:\Users\Administrator\AppData\Local\ffmpeg\ffmpeg-7.1.1-full_build\bin\ffmpeg.exe")


def load_screen(name: str, crop_bottom: int | None = None) -> Image.Image:
    image = Image.open(ROOT / name).convert("RGB")
    if crop_bottom is not None:
        image = image.crop((0, 0, image.width - 12, crop_bottom))
    else:
        image = image.crop((0, 0, image.width - 12, image.height))
    # Remove the Next.js development badge from the captured browser surface.
    x0, y0, x1, y1 = 12, image.height - 64, 185, image.height - 10
    if y0 > image.height * .75:
        patch = image.crop((x1, y0, min(image.width, x1 + (x1 - x0)), y1))
        if patch.size != (x1 - x0, y1 - y0):
            patch = patch.resize((x1 - x0, y1 - y0), Image.Resampling.BICUBIC)
        image.paste(patch, (x0, y0))
    return image


INPUT = load_screen("01-input.png", 820)
RESULT_SUZHOU = load_screen("02-results-viewport.png")
RESULT_YANGZHOU = load_screen("05-yangzhou-viewport.png")
EVIDENCE = load_screen("03-evidence-viewport.png")
EVIDENCE_LATER = load_screen("04-evidence-later-viewport.png")


def fit_image(image: Image.Image, width: int, height: int) -> Image.Image:
    scale = min(width / image.width, height / image.height)
    new_size = (round(image.width * scale), round(image.height * scale))
    return image.resize(new_size, Image.Resampling.LANCZOS)


def cover_image(image: Image.Image) -> Image.Image:
    scale = max(W / image.width, H / image.height)
    resized = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.LANCZOS)
    left = (resized.width - W) // 2
    top = (resized.height - H) // 2
    return resized.crop((left, top, left + W, top + H))


def make_background(image: Image.Image) -> Image.Image:
    backdrop = cover_image(image).filter(ImageFilter.GaussianBlur(36))
    tint = Image.new("RGB", (W, H), (212, 237, 232))
    backdrop = Image.blend(backdrop, tint, .60)
    shade = Image.new("RGBA", (W, H), (235, 246, 241, 52))
    return Image.alpha_composite(backdrop.convert("RGBA"), shade)


def make_screen(image: Image.Image, max_width: int = 1580) -> tuple[Image.Image, tuple[int, int]]:
    foreground = fit_image(image, max_width, H)
    x = (W - foreground.width) // 2
    y = (H - foreground.height) // 2
    # Rounded corners and a quiet edge separate the live capture from its blurred backdrop.
    mask = Image.new("L", foreground.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, foreground.width - 1, foreground.height - 1), 22, fill=255)
    foreground = foreground.convert("RGBA")
    foreground.putalpha(mask)
    return foreground, (x, y)


SCREENS = {
    "input": make_screen(INPUT),
    "suzhou": make_screen(RESULT_SUZHOU),
    "yangzhou": make_screen(RESULT_YANGZHOU),
    "evidence": make_screen(EVIDENCE),
    "evidence_later": make_screen(EVIDENCE_LATER),
}
BACKGROUNDS = {key: make_background(image) for key, image in {
    "input": INPUT,
    "suzhou": RESULT_SUZHOU,
    "yangzhou": RESULT_YANGZHOU,
    "evidence": EVIDENCE,
    "evidence_later": EVIDENCE_LATER,
}.items()}


def cursor(draw: ImageDraw.ImageDraw, x: float, y: float, scale: float = 1.0) -> None:
    points = [(0, 0), (0, 28), (7, 21), (13, 33), (18, 30), (12, 18), (22, 18)]
    shape = [(x + px * scale, y + py * scale) for px, py in points]
    draw.polygon(shape, fill=(255, 255, 255, 245), outline=(37, 65, 59, 255), width=2)
    inner = [(x + px * scale, y + py * scale) for px, py in [(2, 4), (2, 23), (8, 18), (14, 29), (16, 28), (10, 16), (18, 16)]]
    draw.polygon(inner, fill=(32, 55, 51, 255))


def screen_for(name: str, zoom: float = 1.0) -> Image.Image:
    foreground, pos = SCREENS[name]
    result = BACKGROUNDS[name].copy()
    if zoom != 1.0:
        w, h = round(foreground.width * zoom), round(foreground.height * zoom)
        scaled = foreground.resize((w, h), Image.Resampling.LANCZOS)
        result.alpha_composite(scaled, (round(pos[0] - (w - foreground.width) / 2), round(pos[1] - (h - foreground.height) / 2)))
    else:
        result.alpha_composite(foreground, pos)
    return result


def drag_frame(progress: float, time: float) -> Image.Image:
    result = screen_for("input", 1.01 + .01 * math.sin(time * 2))
    # Pointer movement shows the actual drag gesture from the arrow handle.
    source_x, source_y = 314, 583
    scale = INPUT.height and (H / INPUT.height)
    frame_x = (W - SCREENS["input"][0].width) / 2
    frame_y = (H - SCREENS["input"][0].height) / 2
    x = frame_x + (source_x + 150 * progress) * scale
    y = frame_y + source_y * scale
    d = ImageDraw.Draw(result, "RGBA")
    cursor(d, x, y)
    return result


def map_closeup(source: Image.Image) -> Image.Image:
    # This is a direct crop of the AMap canvas in the captured application screen.
    crop = source.crop((590, 465, source.width - 68, source.height - 2))
    enlarged = fit_image(crop, 1420, 980)
    result = make_background(source)
    mask = Image.new("L", enlarged.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, enlarged.width - 1, enlarged.height - 1), 28, fill=255)
    result.alpha_composite(enlarged.convert("RGBA"), ((W - enlarged.width) // 2, (H - enlarged.height) // 2))
    return result


MAP_VIEW = map_closeup(RESULT_YANGZHOU)


def ease(value: float) -> float:
    value = max(0, min(1, value))
    return value * value * (3 - 2 * value)


def scene(time: float) -> Image.Image:
    if time < 6:
        return screen_for("input", 1 + .018 * math.sin(time * .65))
    if time < 8:
        return drag_frame(ease((time - 6) / 1.8), time)
    if time < 14:
        return screen_for("suzhou", 1 + .014 * math.sin((time - 8) * .7))
    if time < 17:
        blend = ease((time - 14) / 1.4)
        a, b = screen_for("suzhou"), screen_for("yangzhou")
        return Image.blend(a, b, blend)
    if time < 21:
        return Image.blend(screen_for("yangzhou"), MAP_VIEW, ease((time - 17) / 1.1))
    if time < 26:
        return Image.blend(MAP_VIEW, screen_for("evidence"), ease((time - 21) / 1.2))
    if time < 27:
        return Image.blend(screen_for("evidence"), screen_for("evidence_later"), ease(time - 26))
    return screen_for("evidence_later", 1 + .018 * math.sin((time - 27) * .7))


def main():
    command = [str(FFMPEG), "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(OUT)]
    proc = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    assert proc.stdin is not None
    frames = 30 * FPS
    for i in range(frames):
        im = scene(i / FPS)
        if i == 90:
            im.convert("RGB").save(POSTER)
        proc.stdin.write(im.convert("RGB").tobytes())
        if i % (FPS * 5) == 0:
            print(f"rendered {i}/{frames} frames", flush=True)
    proc.stdin.close()
    stderr = proc.stderr.read() if proc.stderr else b""
    code = proc.wait()
    if code:
        raise RuntimeError(stderr.decode("utf-8", "replace")[-5000:])
    print(f"created {OUT} ({OUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
