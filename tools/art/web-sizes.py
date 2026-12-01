"""Web copies of decorative art that the site serves as-is (CSS backgrounds, masks, border-images, an SVG
<image>), so next/image never resizes them. Re-run after changing a source; it only writes public/.

    python3 tools/art/web-sizes.py

- tape-gold-sm.webp: the gaffer tape at 60% (its border-image slices in globals.css are 60% of the
  source's 70px / 50px ends). Source: assets-src/art/tape-gold.webp.
- tex-paper-inv.webp: the paper texture with its light and dark swapped, a luminance mask. The coupon
  popup paints its paper (and concrete) through CSS masks (.popup-paper / .popup-concrete in
  globals.css), so a texture appearing 2.5 s in never counts as the page's largest paint.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "public/images/art"

tape = Image.open(ROOT / "assets-src/art/tape-gold.webp").convert("RGBA")
w, h = tape.size
tape.resize((round(w * 0.6), round(h * 0.6)), Image.LANCZOS).save(ART / "tape-gold-sm.webp", "WEBP", quality=86, alpha_quality=90, method=6)

paper = Image.open(ART / "tex-paper.webp").convert("L")
paper.point(lambda v: 255 - v).convert("RGB").save(ART / "tex-paper-inv.webp", "WEBP", quality=80, method=6)

for f in ["tape-gold-sm.webp", "tex-paper-inv.webp"]:
    p = ART / f
    print(f"{f}: {Image.open(p).size}, {p.stat().st_size // 1024} KB")
