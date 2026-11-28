"""Builds one contact sheet per theme and mode from the audit's 390 px screenshots.

    python3 scripts/contact-sheet.py   ->  e2e-audit/sheets/<genre>-<mode>.jpg
"""
import glob, os
from PIL import Image, ImageDraw, ImageFont

SRC = 'e2e-audit/shots'
OUT = 'e2e-audit/sheets'
os.makedirs(OUT, exist_ok=True)
COLS, W = 4, 300  # thumbnails 300 px wide
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16)
    big = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
except OSError:
    font = big = ImageFont.load_default()
for d in sorted(glob.glob(f'{SRC}/*')):
    shots = sorted(glob.glob(f'{d}/*.png'))
    if not shots:
        continue
    thumbs = []
    for p in shots:
        im = Image.open(p).convert('RGB')
        h = round(im.height * W / im.width)
        thumbs.append((os.path.basename(p)[3:-4].replace('_', '/') or '/', im.resize((W, h))))
    th = max(t.height for _, t in thumbs)
    rows = (len(thumbs) + COLS - 1) // COLS
    pad, head, cap = 16, 56, 26
    sheet = Image.new('RGB', (COLS * (W + pad) + pad, head + rows * (th + cap + pad) + pad), (240, 240, 240))
    dr = ImageDraw.Draw(sheet)
    name = os.path.basename(d)
    dr.text((pad, 14), f'Grimore · {name.replace("-", " · ")} · 390 px', fill=(20, 20, 20), font=big)
    for i, (label, t) in enumerate(thumbs):
        x = pad + (i % COLS) * (W + pad)
        y = head + (i // COLS) * (th + cap + pad)
        dr.text((x, y), label, fill=(60, 60, 60), font=font)
        sheet.paste(t, (x, y + cap))
    sheet.save(f'{OUT}/{name}.jpg', quality=82)
    print('wrote', f'{OUT}/{name}.jpg')
