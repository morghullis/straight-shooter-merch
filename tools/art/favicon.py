"""The favicon and home-screen icons: Stephen A.'s signature in gold on a black tile.

    python3 tools/art/favicon.py

Source: assets-src/signature/stephen-a-signature.png (the same ink as the hero signature). The long
stroke after "A." is left out, the signature is tilted up 12 degrees to fill the square, and its
lines are thickened so they still read at 16 px. Writes src/app/favicon.ico (16/32/48),
src/app/icon.png (192, rounded) and src/app/apple-icon.png (180, square: iOS rounds it).
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / "src/app"
GOLD = (240, 172, 40)
SOURCE = Image.open(ROOT / "assets-src/signature/stephen-a-signature.png").convert("RGBA")
# Where "A." ends and the long stroke begins, in the source's pixels.
SIGNATURE_END = 1210


def ink(thicken: int) -> Image.Image:
    alpha = SOURCE.getchannel("A").crop((0, 0, SIGNATURE_END, SOURCE.height))
    alpha = alpha.filter(ImageFilter.MaxFilter(thicken))
    alpha = alpha.crop(alpha.getbbox()).rotate(12, expand=True, resample=Image.BICUBIC)
    return alpha.crop(alpha.getbbox())


def tile(alpha: Image.Image, size: int, fill: float, radius: float) -> Image.Image:
    s = 1024
    canvas = Image.new("RGBA", (s, s), (0, 0, 0, 255))
    w, h = alpha.size
    k = min(s * fill / w, s * fill / h)
    nw, nh = round(w * k), round(h * k)
    mask = Image.new("L", (s, s), 0)
    mask.paste(alpha.resize((nw, nh), Image.LANCZOS), ((s - nw) // 2, (s - nh) // 2))
    canvas.paste(Image.new("RGBA", (s, s), GOLD + (255,)), (0, 0), mask)
    if radius:
        corners = Image.new("L", (s, s), 0)
        ImageDraw.Draw(corners).rounded_rectangle((0, 0, s - 1, s - 1), round(s * radius), fill=255)
        canvas.putalpha(corners)
    return canvas.resize((size, size), Image.LANCZOS)


bold, regular = ink(21), ink(15)
tile(bold, 256, 0.92, 0.2).save(APP / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
tile(regular, 192, 0.86, 0.2).save(APP / "icon.png", optimize=True)
tile(regular, 180, 0.8, 0).convert("RGB").save(APP / "apple-icon.png", optimize=True)
print("favicon.ico, icon.png, apple-icon.png written")
