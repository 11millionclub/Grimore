"""Builds the eight library environments with one canonical bookcase.

Every environment gets the exact same bookcase silhouette, bay, board
positions and plinth (so every style holds the same books in the same
places). Only the surroundings and the bookcase's materials change. The
style's name painted on the reference art is covered by the bookcase crown.

    python3 scripts/build-libraries.py <dir with <id>-src.jpg>  ->  assets/images/libraries/<id>.jpg

Geometry (1254 px source; the app uses half these numbers, see CANON in
src/components/library-room.tsx):
    frame  x 226..1028, y 40..1130      bay x 338..916
    boards (tops) 150, 265, 380, 495, 610, 725, 840 (the first is the ceiling)
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

SIZE = 1254
FRAME = (226, 40, 1028, 1130)
BAY = (338, 916)
BOARDS = [150, 265, 380, 495, 610, 725, 840]
BOARD_T = 16

MATERIALS = {
    # frame, board, back wall of the bay, trim (or None), extra
    'minimalist': ('#EDE3D3', '#C08F5E', '#D6BF9E', None, None),
    'fantasy': ('#4B2F3E', '#5E3A2C', '#3B2438', '#C9A55A', None),
    'cottagecore': ('#6E4524', '#7C4E28', '#4F2F18', None, 'planks'),
    'scifi': ('#2B363D', '#3E4B53', '#162228', '#43D9E6', 'glow'),
    'gothic': ('#4A1A1E', '#5B2C22', '#33101A', '#C49A55', None),
    'steampunk': ('#6B3D22', '#6E4024', '#3A2114', '#C8964A', 'rivets'),
    'coastal': ('#E6DED0', '#A88A64', '#3F6D78', None, 'planks'),
    'dystopian': ('#4A4943', '#5C4535', '#3B3A33', '#8A4E2C', 'rust'),
}


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def shade(c, k):
    """k > 1 lightens, k < 1 darkens."""
    if k >= 1:
        return tuple(min(255, int(v + (255 - v) * (k - 1))) for v in c)
    return tuple(int(v * k) for v in c)


def grain(w, h, vertical=False, seed=0):
    """Wood grain: random noise stretched along the grain."""
    import random
    rnd = random.Random(seed)
    small = Image.new('L', (max(1, w // 40), h) if not vertical else (w, max(1, h // 40)))
    small.putdata([rnd.randint(0, 255) for _ in range(small.width * small.height)])
    return small.resize((w, h), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2.5))


def textured(src, box, color, strength=0.35, blur=22, wood=0.16, vertical=False):
    """A colour carrying the light and shade of the original art underneath, with a wood grain."""
    region = src.crop(box).convert('L').filter(ImageFilter.GaussianBlur(blur))
    g = grain(region.width, region.height, vertical, seed=box[0] * 7 + box[1]).load()
    mean = sum(region.get_flattened_data() if hasattr(region, 'get_flattened_data') else region.getdata()) / (region.width * region.height)
    base = Image.new('RGB', region.size, color)
    out = Image.new('RGB', region.size)
    px, bx, ox = region.load(), base.load(), out.load()
    for y in range(region.height):
        for x in range(region.width):
            f = (1 + strength * (px[x, y] - mean) / 128) * (1 + wood * (g[x, y] - 128) / 128)
            ox[x, y] = tuple(max(0, min(255, int(v * f))) for v in bx[x, y])
    return out


def vgrad(draw, box, top, bottom):
    x0, y0, x1, y1 = box
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0 - 1)
        draw.line([(x0, y), (x1 - 1, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(top, bottom)))


def alpha_rect(img, box, color, alpha):
    over = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(over).rectangle(box, fill=color + (alpha,))
    img.alpha_composite(over)


def panel(draw, box, frame, trim):
    """A raised moulded panel on the bookcase frame."""
    x0, y0, x1, y1 = box
    draw.rectangle(box, outline=shade(frame, 0.72), width=3)
    draw.rectangle((x0 + 3, y0 + 3, x1 - 3, y1 - 3), outline=shade(frame, 1.18), width=2)
    if trim:
        draw.rectangle((x0 + 9, y0 + 9, x1 - 9, y1 - 9), outline=trim, width=1)


def build(sid, src_path, out_path):
    frame_c, board_c, back_c, trim_c, extra = MATERIALS[sid]
    frame, board, back = rgb(frame_c), rgb(board_c), rgb(back_c)
    trim = rgb(trim_c) if trim_c else None
    src = Image.open(src_path).convert('RGB').resize((SIZE, SIZE))
    img = src.convert('RGBA')
    fx0, fy0, fx1, fy1 = FRAME
    bx0, bx1 = BAY

    # A soft shadow the bookcase casts on the room around it.
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle((fx0 - 10, fy0 - 6, fx1 + 10, fy1 + 8), fill=(0, 0, 0, 150))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16)))

    # Frame body, textured from the art behind it.
    img.paste(textured(src, FRAME, frame, 0.45, wood=0.04 if sid in ('minimalist', 'scifi', 'coastal') else 0.08), (fx0, fy0))
    d = ImageDraw.Draw(img)
    # Crown with an empty plaque (the reference art's name label is covered here).
    alpha_rect(img, (fx0, fy0, fx1, BOARDS[0]), (0, 0, 0), 30)
    d = ImageDraw.Draw(img)
    d.rectangle((fx0, fy0, fx1, fy0 + 10), fill=shade(frame, 1.25))
    d.line([(fx0, BOARDS[0] - 12), (fx1, BOARDS[0] - 12)], fill=shade(frame, 0.65), width=3)
    cx = (fx0 + fx1) // 2
    panel(d, (cx - 150, fy0 + 26, cx + 150, BOARDS[0] - 26), frame, trim)
    # Side pilasters with two moulded panels each.
    for x0, x1 in ((fx0, bx0), (bx1, fx1)):
        mid = (BOARDS[0] + BOARDS[-1]) // 2
        panel(d, (x0 + 16, BOARDS[0] + 18, x1 - 16, mid - 10), frame, trim)
        panel(d, (x0 + 16, mid + 10, x1 - 16, BOARDS[-1] - 18), frame, trim)
        if extra == 'rivets':
            for y in range(BOARDS[0] + 14, BOARDS[-1] - 6, 46):
                for x in (x0 + 7, x1 - 8):
                    d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=trim, outline=shade(trim, 0.6))
        if extra == 'glow':
            d.rectangle((x1 - 6 if x0 == fx0 else x0, BOARDS[0], (x1 if x0 == fx0 else x0 + 6), BOARDS[-1]), fill=trim)

    # Back wall of the bay.
    back_img = textured(src, (bx0, BOARDS[0], bx1, BOARDS[-1]), back, 0.55, wood=0.03 if sid == 'scifi' else 0.07, vertical=extra == 'planks')
    bd = ImageDraw.Draw(back_img)
    if extra == 'planks':
        for x in range(0, bx1 - bx0, 64):
            bd.line([(x, 0), (x, back_img.height)], fill=shade(back, 0.72), width=2)
    if extra == 'rust':
        for i, x in enumerate(range(30, bx1 - bx0, 97)):
            bd.line([(x, 0), (x + (i % 3) * 6, back_img.height)], fill=shade(back, 0.82), width=3 + i % 2)
    img.paste(back_img, (bx0, BOARDS[0]))
    d = ImageDraw.Draw(img)
    # Shade from the frame onto the back wall.
    for i in range(22):
        a = int(110 * (1 - i / 22))
        alpha_rect(img, (bx0 + i, BOARDS[0], bx0 + i, BOARDS[-1]), (0, 0, 0), a)
        alpha_rect(img, (bx1 - 1 - i, BOARDS[0], bx1 - 1 - i, BOARDS[-1]), (0, 0, 0), a)

    # Boards: identical thickness and positions in every style.
    for k, y in enumerate(BOARDS):
        if k == 0:
            top_shadow_from = y
        else:
            d.rectangle((bx0, y, bx1 - 1, y + BOARD_T), fill=board)
            d.line([(bx0, y), (bx1 - 1, y)], fill=shade(board, 1.35), width=2)
            d.line([(bx0, y + BOARD_T), (bx1 - 1, y + BOARD_T)], fill=shade(board, 0.55), width=2)
            if trim and extra != 'glow':
                d.line([(bx0, y + BOARD_T - 4), (bx1 - 1, y + BOARD_T - 4)], fill=trim, width=1)
            top_shadow_from = y + BOARD_T
        if k < len(BOARDS) - 1:
            for i in range(26):
                alpha_rect(img, (bx0, top_shadow_from + i, bx1 - 1, top_shadow_from + i), (0, 0, 0), int(120 * (1 - i / 26)))
            if extra == 'glow':
                glow = Image.new('RGBA', img.size, (0, 0, 0, 0))
                ImageDraw.Draw(glow).rectangle((bx0 + 10, top_shadow_from + 1, bx1 - 10, top_shadow_from + 4), fill=trim + (230,))
                img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(5)))
                img.alpha_composite(glow)
        d = ImageDraw.Draw(img)

    # Plinth: a closed cabinet under the last board (no books there).
    py0 = BOARDS[-1] + BOARD_T
    alpha_rect(img, (fx0, py0, fx1, fy1), (0, 0, 0), 45)
    d = ImageDraw.Draw(img)
    w = (fx1 - fx0 - 48) // 2
    panel(d, (fx0 + 16, py0 + 18, fx0 + 16 + w, fy1 - 22), frame, trim)
    panel(d, (fx0 + 32 + w, py0 + 18, fx1 - 16, fy1 - 22), frame, trim)
    for x in (fx0 + 16 + w - 30, fx0 + 32 + w + 30):
        d.ellipse((x - 6, (py0 + fy1) // 2 - 6, x + 6, (py0 + fy1) // 2 + 6), fill=trim or shade(frame, 0.6))
    d.rectangle((fx0, fy1 - 12, fx1, fy1), fill=shade(frame, 0.6))

    img.convert('RGB').save(out_path, quality=84, optimize=True, progressive=True)


if __name__ == '__main__':
    src_dir = sys.argv[1]
    out_dir = os.path.join(os.path.dirname(__file__), '..', 'assets', 'images', 'libraries')
    for sid in MATERIALS:
        build(sid, os.path.join(src_dir, f'{sid}-src.jpg'), os.path.join(out_dir, f'{sid}.jpg'))
        print('built', sid)
