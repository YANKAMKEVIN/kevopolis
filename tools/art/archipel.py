#!/usr/bin/env python3
"""Visuels de l'archipel tirés du tableau d'ouverture (art/titre.webp), pour rester dans la même
direction artistique tant qu'il n'y a pas de tableau dédié (prompt « archipel » dans prompts.json) :
- art/archipel.webp : le tableau passé à l'heure bleue (le soir tombe sur l'archipel), fond de l'écran des îles ;
- art/motifs.webp : deux motifs peints de 128 px, la mer et les pavés, qui texturent les miniatures d'îles.
Usage : python3 tools/art/archipel.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ART = Path(__file__).resolve().parents[2] / "art"
src = Image.open(ART / "titre.webp").convert("RGB")

# heure bleue : tons froids, ombres plus profondes, fenêtres et ciel chaud gardés, léger vignettage
a = np.asarray(src).astype(np.float32) / 255
lum = a @ np.array([.299, .587, .114], dtype=np.float32)
nuit = np.array([.16, .22, .45], dtype=np.float32)
out = a * (.55 + .45 * lum[..., None]) * .82 + nuit * .18 * (1 - lum[..., None])
h, w = lum.shape
yy, xx = np.mgrid[0:h, 0:w]
vig = 1 - .35 * (((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2) / 2
out = np.clip(out * vig[..., None], 0, 1)
img = Image.fromarray((out * 255).astype(np.uint8)).resize((1600, 900), Image.LANCZOS)
img.save(ART / "archipel.webp", quality=80, method=6)

# motifs : la mer (au large, à droite) et les pavés de la place ; un carré de 64 px
# reflété en 2×2 donne un motif de 128 px qui se répète sans couture
def motif(box):
    m = src.crop(box)
    out = Image.new("RGB", (128, 128))
    out.paste(m, (0, 0)); out.paste(m.transpose(Image.FLIP_LEFT_RIGHT), (64, 0))
    out.paste(m.transpose(Image.FLIP_TOP_BOTTOM), (0, 64)); out.paste(m.transpose(Image.ROTATE_180), (64, 64))
    return out
strip = Image.new("RGB", (256, 128))
strip.paste(motif((1760, 940, 1824, 1004)), (0, 0))
strip.paste(motif((930, 830, 994, 894)), (128, 0))
strip.save(ART / "motifs.webp", quality=88, method=6)
print("art/archipel.webp, art/motifs.webp")
