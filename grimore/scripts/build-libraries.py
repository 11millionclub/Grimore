"""Builds the eight library environments from the painted reference art.

The rooms keep their own painted bookcases: no bookcase is drawn on top.
The style's name painted in each arch is removed (texture inpainting), and the
Cottagecore room's painted books are replaced by copies of its empty shelf,
so every room starts empty and the reader's books stand on the painted
boards.

    pip install opencv-contrib-python-headless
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
# Where the painted name sits (y0, y1, x0, x1, in 1254 px art), how far a
# pixel must differ from its surroundings to count as lettering, and how much
# the mask grows. The emblems above the name stay (Sci-Fi, Dystopian).
NAME_BOXES = {
    'minimalist': ((38, 150, 426, 828), 22, 5),
    'fantasy': ((25, 155, 400, 852), 22, 5),
    'scifi': ((48, 178, 380, 890), 10, 15),
    'gothic': ((12, 205, 376, 878), 22, 5),
    'steampunk': ((12, 205, 351, 903), 22, 5),
    'coastal': ((12, 215, 376, 890), 22, 5),
    'dystopian': ((78, 182, 430, 840), 12, 9),
}


def remove_name(im, cfg):
    """Exemplar inpainting (opencv-contrib xphoto): the wall's own texture is
    rebuilt where the letters were, instead of a smooth, blurred patch."""
    (y0, y1, x0, x1), threshold, grow = cfg
    gray = cv2.cvtColor(im[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
    bg = cv2.medianBlur(gray, 41)
    m = (np.abs(gray.astype(np.int16) - bg.astype(np.int16)) > threshold).astype(np.uint8) * 255
    if threshold < 20:
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    m = cv2.dilate(m, np.ones((grow, grow), np.uint8))
    keep = np.full(im.shape[:2], 255, np.uint8)
    keep[y0:y1, x0:x1] = 255 - m
    out = np.zeros_like(im)
    cv2.xphoto.inpaint(im, keep, out, cv2.xphoto.INPAINT_FSR_FAST)
    return out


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
