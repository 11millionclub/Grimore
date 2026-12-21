"""Builds the eight library environments from the painted reference art.

The rooms keep their own painted bookcases: no bookcase is drawn on top.
The style's name painted in each arch is removed (inpainted), and the
Cottagecore room's painted books are replaced by copies of its empty shelf,
so every room starts empty and the reader's books stand on the painted
boards.

    pip install opencv-python-headless
    python3 scripts/build-libraries.py <dir with src-000.jpg .. src-007.jpg>  ->  assets/images/libraries/<id>.jpg

The source files are the eight library images of the GRIMORE Visual Design
specification, in order. Shelf positions are measured on these files and
live in src/components/library-scenes.ts (half these pixel values).
"""
import os
import sys

import cv2
import numpy as np

NAMES = ['minimalist', 'fantasy', 'cottagecore', 'scifi', 'gothic', 'steampunk', 'coastal', 'dystopian']
# Where the painted name sits (y0, y1, x0, x1, in 1254 px art).
NAME_BOXES = {
    'minimalist': (38, 150, 426, 828),
    'fantasy': (25, 155, 400, 852),
    'scifi': (12, 180, 338, 928),
    'gothic': (12, 205, 376, 878),
    'steampunk': (12, 205, 351, 903),
    'coastal': (12, 215, 376, 890),
    'dystopian': (38, 205, 439, 828),
}


def remove_name(im, box):
    y0, y1, x0, x1 = box
    roi = im[y0:y1, x0:x1]
    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
    bg = cv2.medianBlur(gray, 31)
    m = (np.abs(gray.astype(np.int16) - bg.astype(np.int16)) > 14).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((7, 7), np.uint8))
    mask = np.zeros(im.shape[:2], np.uint8)
    mask[y0:y1, x0:x1] = m
    im = cv2.inpaint(im, mask, 9, cv2.INPAINT_TELEA)
    blur = cv2.GaussianBlur(im[y0:y1, x0:x1], (0, 0), 5)
    soft = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 6)[..., None]
    im[y0:y1, x0:x1] = (im[y0:y1, x0:x1] * (1 - soft) + blur * soft).astype(np.uint8)
    return im


def empty_cottage_shelves(im):
    """Copy the empty shelf (576..684) over the two shelves with painted books."""
    strip = im[576:684, 200:1060].copy()
    for y in (252, 360, 468):
        im[y:y + 108, 200:1060] = strip
    im[226:252, 200:1060] = strip[:26]
    return im


def main(src):
    out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'images', 'libraries')
    for i, name in enumerate(NAMES):
        im = cv2.imread(os.path.join(src, f'src-{i:03d}.jpg'))
        if name in NAME_BOXES:
            im = remove_name(im, NAME_BOXES[name])
        if name == 'cottagecore':
            im = empty_cottage_shelves(im)
        cv2.imwrite(os.path.join(out, f'{name}.jpg'), im, [cv2.IMWRITE_JPEG_QUALITY, 84, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])


if __name__ == '__main__':
    main(sys.argv[1])
