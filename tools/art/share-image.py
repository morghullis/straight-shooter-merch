"""The picture shown when a link to the site is shared (Open Graph / X card): the hero photo with the
shop's logo, 1200 x 630.

    python3 tools/art/share-image.py

Writes src/app/opengraph-image.jpg and src/app/twitter-image.jpg (Next.js adds them to every page
that has no picture of its own; product pages use their photo).
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
W, H = 1200, 630

photo = Image.open(ROOT / "public/images/hero/hero-photo.webp").convert("RGB")
photo = photo.resize((round(photo.width * H / photo.height), H), Image.LANCZOS)
# The photo sits on the right (he is left of its centre); the logo gets the black on the left.
canvas = Image.new("RGBA", (W, H), (0, 0, 0, 255))
offset = 420
canvas.paste(photo.crop((0, 0, W - offset, H)), (offset, 0))

# The photo's left edge melts into the black.
fade = Image.new("L", (W, 1), 0)
for i in range(W):
    fade.putpixel((i, 0), 255 if i < offset else max(0, round(255 * (1 - (i - offset) / 260))))
canvas.paste(Image.new("RGBA", (W, H), (0, 0, 0, 255)), (0, 0), fade.resize((W, H)))

logo = Image.open(ROOT / "public/images/brand/logo-stephen-a.webp").convert("RGBA")
lw = 400
logo = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
canvas.alpha_composite(logo, (56, (H - logo.height) // 2))

out = canvas.convert("RGB")
for name in ("opengraph-image.jpg", "twitter-image.jpg"):
    out.save(ROOT / "src/app" / name, quality=84, optimize=True, progressive=True)
print("share image written")
