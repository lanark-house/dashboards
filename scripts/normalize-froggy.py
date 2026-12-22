#!/usr/bin/env python3
"""Normalize the Froggy asset set for the dashboards app.

Icons: crop the generated card away, strip the baked-in label, flood-cut the
card's white interior to transparency, then re-pad every icon onto the same
1024x1024 transparent canvas with the artwork fitted into a common 864px
content box. Output is WebP with alpha, so the artwork sits on whatever
themed surface the widget provides instead of a baked white box.

Heroes: uniform 1152x864 WebP. The 4:3 sources convert directly; the square
watercolours are centre-cropped to 4:3 (their scenes carry wide empty paper
margins, so the crop costs nothing).

Usage: python3 normalize.py [src_dir] [out_dir]
"""

import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ICON_CANVAS = 1024
ICON_CONTENT = 864
HERO_SIZE = (1152, 864)


def find_card_bbox(arr):
    """The card face is neutral white; the paper around it is warm cream.

    Luminance barely separates them, but warmth (R - B) does: the paper runs
    ~14 warmer than the card face.
    """
    warmth = arr[:, :, 0] - arr[:, :, 2]
    corner = np.concatenate([warmth[:40, :40].ravel(), warmth[:40, -40:].ravel(),
                             warmth[-40:, :40].ravel(), warmth[-40:, -40:].ravel()])
    mask = warmth < corner.mean() - 7
    rows = np.where(mask.any(axis=1))[0]
    cols = np.where(mask.any(axis=0))[0]
    return cols.min(), rows.min(), cols.max(), rows.max()


def strip_label(img):
    """Cut the card below the artwork, above the baked-in label text."""
    arr = np.asarray(img).astype(int)
    white = np.median(np.concatenate([
        arr[:20, :20].reshape(-1, 3), arr[:20, -20:].reshape(-1, 3)]), axis=0)
    dist = np.abs(arr - white).sum(axis=2)
    content_rows = (dist > 70).any(axis=1)
    h = len(content_rows)
    # Widest empty row run in the lower half that has content on both sides.
    best, run_start = None, None
    for y in range(h // 2, h):
        if not content_rows[y] and run_start is None:
            run_start = y
        elif content_rows[y] and run_start is not None:
            if content_rows[:run_start].any() and (best is None or y - run_start > best[1] - best[0]):
                best = (run_start, y)
            run_start = None
    if best and best[1] - best[0] >= 6:
        return img.crop((0, 0, img.width, (best[0] + best[1]) // 2))
    return img.crop((0, 0, img.width, int(h * 0.82)))


def cut_background(img):
    """Key out the card white: region-grow from the borders over every pixel
    close to the card's sampled white, and make that region transparent."""
    arr = np.asarray(img.convert("RGB")).astype(int)
    h, w = arr.shape[:2]
    samples = np.concatenate([
        arr[:15, :15].reshape(-1, 3), arr[:15, -15:].reshape(-1, 3),
        arr[-15:, :15].reshape(-1, 3), arr[-15:, -15:].reshape(-1, 3)])
    white = np.median(samples, axis=0)
    bg_like = np.abs(arr - white).sum(axis=2) < 42
    mask = np.zeros((h, w), bool)
    mask[0, :] = mask[-1, :] = True
    mask[:, 0] = mask[:, -1] = True
    mask &= bg_like
    while True:
        grown = mask.copy()
        grown[1:, :] |= mask[:-1, :]
        grown[:-1, :] |= mask[1:, :]
        grown[:, 1:] |= mask[:, :-1]
        grown[:, :-1] |= mask[:, 1:]
        grown &= bg_like
        if (grown == mask).all():
            break
        mask = grown
    alpha = np.where(mask, 0, 255).astype(np.uint8)
    alpha_img = Image.fromarray(alpha, "L").filter(ImageFilter.GaussianBlur(0.7))
    out = img.convert("RGBA")
    out.putalpha(alpha_img)
    return out


def normalize_icon(path, out_path):
    img = Image.open(path).convert("RGB")
    arr = np.asarray(img).astype(float)
    x0, y0, x1, y1 = find_card_bbox(arr)
    inset = 14
    img = img.crop((x0 + inset, y0 + inset, x1 - inset, y1 - inset))
    img = strip_label(img)
    img = cut_background(img)
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    scale = min(ICON_CONTENT / img.width, ICON_CONTENT / img.height)
    img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    canvas = Image.new("RGBA", (ICON_CANVAS, ICON_CANVAS), (0, 0, 0, 0))
    canvas.paste(img, ((ICON_CANVAS - img.width) // 2, (ICON_CANVAS - img.height) // 2), img)
    canvas.save(out_path, "WEBP", quality=92, method=6)
    return canvas


def normalize_hero(path, out_path):
    img = Image.open(path).convert("RGB")
    if img.size != HERO_SIZE:
        target_ratio = HERO_SIZE[0] / HERO_SIZE[1]
        ratio = img.width / img.height
        if ratio > target_ratio:
            nw = int(img.height * target_ratio)
            x = (img.width - nw) // 2
            img = img.crop((x, 0, x + nw, img.height))
        else:
            nh = int(img.width / target_ratio)
            y = (img.height - nh) // 2
            img = img.crop((0, y, img.width, y + nh))
        img = img.resize(HERO_SIZE, Image.LANCZOS)
    img.save(out_path, "WEBP", quality=88, method=6)
    return img


def contact_sheet(icons, out_path):
    """Every icon twice: on a deep evening plum and on pastel cream."""
    thumb = 220
    cols = 5
    rows = (len(icons) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * thumb * 2, rows * thumb), (24, 20, 28))
    dark = Image.new("RGBA", (thumb, thumb), (46, 36, 56, 255))
    light = Image.new("RGBA", (thumb, thumb), (243, 237, 224, 255))
    for i, icon in enumerate(icons):
        t = icon.resize((thumb, thumb), Image.LANCZOS)
        x, y = (i % cols) * thumb, (i // cols) * thumb
        d = dark.copy(); d.alpha_composite(t)
        sheet.paste(d.convert("RGB"), (x, y))
        l = light.copy(); l.alpha_composite(t)
        sheet.paste(l.convert("RGB"), (x + cols * thumb, y))
    sheet.save(out_path)


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(src, "webp")
    os.makedirs(out, exist_ok=True)
    icons = []
    for name in sorted(os.listdir(src)):
        if not name.endswith((".jpg", ".png")):
            continue
        stem = os.path.splitext(name)[0]
        path = os.path.join(src, name)
        if name.startswith("icon-"):
            icons.append(normalize_icon(path, os.path.join(out, stem + ".webp")))
            print("icon ", stem)
        elif name.startswith("hero-"):
            normalize_hero(path, os.path.join(out, stem + ".webp"))
            print("hero ", stem)
    contact_sheet(icons, os.path.join(src, "contact-sheet.png"))
    print("done:", len(os.listdir(out)), "files in", out)


if __name__ == "__main__":
    main()
