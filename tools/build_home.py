"""
Furniture for the Sims-style build mode: crops pieces from the LPC Revised sheets
(Eliza Wyatt and contributors, OGA-BY 3.0) and draws a few extra pieces in the same style
(bathroom, beds, aquarium, stairs). Writes src/assets/home-*.png.

Run: python3 tools/build_home.py
"""
from PIL import Image, ImageDraw
import numpy as np, os

LPC = '/home/claude/LPC/Objects'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets')
made = []


def trim(im):
    a = np.array(im)[:, :, 3]
    ys, xs = np.nonzero(a > 8)
    if len(xs) == 0:
        return im
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def crop(key, sheet, rect, flip=False):
    im = Image.open(f'{LPC}/{sheet}').convert('RGBA')
    x, y, w, h = rect
    piece = trim(im.crop((x, y, x + w, y + h)))
    if flip:
        piece = piece.transpose(Image.FLIP_LEFT_RIGHT)
    piece.save(f'{OUT}/home-{key}.png')
    made.append(key)


# ---------- seating ----------
LOVE = 'Furniture/Seating/Loveseat, Small - Casual Solid B.png'
for i, c in enumerate(['yellow', 'red', 'blue', 'green']):
    crop(f'love-{c}', LOVE, (i * 64, 96, 64, 32))
for i, c in enumerate(['brown', 'navy', 'grey', 'cream']):
    crop(f'love-{c}', LOVE, (i * 64, 224, 64, 32))
CHAIR = 'Furniture/Seating/Chair, Sofa A.png'
for i, c in enumerate(['yellow', 'red', 'blue', 'green', 'brown', 'navy', 'grey', 'cream']):
    crop(f'chair-{c}', CHAIR, (0, i * 32, 32, 32))
OTT = 'Furniture/Seating/Ottoman, Long A.png'
for i, c in enumerate(['a', 'b', 'c', 'd']):
    crop(f'ottoman-{c}', OTT, (4 + i * 64, 66, 60, 28))

# ---------- storage ----------
CAB = 'Furniture/Cabinet.png'
crop('wardrobe', CAB, (0, 0, 32, 76))
crop('cupboard', CAB, (64, 0, 32, 76))
crop('drawers', CAB, (96, 0, 32, 76))
crop('dishes', CAB, (32, 96, 32, 76))
crop('bookcase', CAB, (64, 96, 32, 76))
crop('bookcase-b', CAB, (96, 96, 32, 76))
DRESSER = 'Furniture/Dresser.png'
crop('dresser-oak', DRESSER, (33, 6, 62, 40))
crop('dresser-honey', DRESSER, (161, 6, 62, 40))
crop('dresser-white', DRESSER, (289, 6, 62, 40))
crop('dresser-dark', DRESSER, (33, 262, 62, 40))
crop('chest', 'Furniture/Chest.png', (98, 0, 28, 27))

# ---------- tables ----------
crop('coffeetable', 'Furniture/Table, Ornate Wood.png', (0, 0, 32, 32))
crop('desk', 'Furniture/Desk, Office.png', (0, 10, 64, 44))
crop('vanity', 'Furniture/Desk, Vanity.png', (0, 10, 64, 72))

# ---------- light ----------
FL = 'Furniture/Lighting, Floor.png'
crop('lamp-a', FL, (0, 0, 32, 54))
crop('lamp-b', FL, (32, 0, 32, 54))
crop('lamp-c', FL, (0, 62, 32, 56))
crop('lamp-d', FL, (64, 62, 32, 56))
crop('lamp-e', FL, (128, 64, 32, 56))
crop('walllamp', 'Wall Items/Lighting, Wall.png', (0, 0, 32, 32))

# ---------- decoration ----------
crop('mirror', 'Furniture/Mirror, Standing.png', (0, 0, 64, 64))
crop('gclock-b', 'Furniture/Clock, Grandfather.png', (32, 16, 32, 80))
crop('gclock-c', 'Furniture/Clock, Grandfather.png', (64, 16, 32, 80))
crop('xmastree', 'Furniture/Christmas Tree.png', (0, 0, 96, 122))
VASE = 'Furniture/Vase-Studies.png'
crop('vase-a', VASE, (0, 0, 32, 50))
crop('vase-b', VASE, (0, 136, 32, 44))
crop('vase-c', VASE, (64, 136, 32, 44))
crop('vase-d', VASE, (0, 200, 32, 44))

# ---------- rugs ----------
crop('rug-rainbow', 'Furniture/Rugs/Rainbow Rug.png', (0, 0, 96, 64))
crop('rug-rainbow-b', 'Furniture/Rugs/Rainbow Rug.png', (96, 96, 96, 64))
crop('rug-vine', 'Furniture/Rugs/Swirling Vine Rug.png', (0, 0, 160, 64))
crop('rug-vine-b', 'Furniture/Rugs/Swirling Vine Rug.png', (0, 64, 160, 64))
crop('rug-check', 'Furniture/Rugs/Rainbow Checkered Rug.png', (76, 8, 104, 48))

# ---------- on the wall ----------
PL = 'Wall Items/Paintings, Landscape.png'
crop('art-mountain', PL, (7, 66, 82, 30))
crop('art-sea', PL, (7, 98, 82, 30))
crop('art-tall', PL, (10, 0, 44, 34))
crop('art-boat', PL, (10, 34, 44, 32))
crop('art-small', PL, (72, 0, 48, 34))
PA = 'Wall Items/Paintings, Abstract.png'
crop('art-abstract', PA, (33, 0, 88, 48))
crop('art-abstract-b', PA, (138, 0, 46, 32))
crop('art-whale', PA, (138, 32, 46, 32))
PS = 'Wall Items/Paintings, Still Life.png'
crop('art-fruit', PS, (96, 0, 32, 34))
crop('art-roses', PS, (64, 10, 31, 42))
crop('art-flowers', PS, (10, 0, 44, 33))
MIR = 'Wall Items/Mirrors.png'
crop('wallmirror', MIR, (74, 10, 46, 46))
crop('wallmirror-b', MIR, (0, 30, 30, 34))
CUR = 'Wall Items/Curtains.png'
crop('curtains', CUR, (0, 30, 98, 68))
crop('curtains-b', CUR, (0, 126, 98, 68))


# ---------- drawn pieces ----------
def save(key, im):
    im.save(f'{OUT}/home-{key}.png')
    made.append(key)


def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3]) + (255,)


OUTLINE = (40, 28, 30, 255)


def bed(key, blanket_xy, wood):
    """A double bed: a wooden headboard, the blanket (from LPC Double C) and a footboard."""
    sheet = Image.open(f'{LPC}/Furniture/Beds/Beds, Double C.png').convert('RGBA')
    bx, by = blanket_xy
    blanket = sheet.crop((bx, by, bx + 64, by + 64))
    W, H = 74, 92
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    # headboard with two posts
    d.rectangle([2, 6, W - 3, 30], fill=OUTLINE)
    d.rectangle([3, 7, W - 4, 29], fill=wood)
    d.rectangle([3, 7, W - 4, 9], fill=shade(wood, 1.25))
    d.rectangle([3, 26, W - 4, 29], fill=shade(wood, 0.75))
    for px in (0, W - 7):
        d.rectangle([px, 0, px + 6, 36], fill=OUTLINE)
        d.rectangle([px + 1, 1, px + 5, 35], fill=shade(wood, 0.9))
        d.rectangle([px + 1, 1, px + 2, 35], fill=shade(wood, 1.2))
        d.ellipse([px, -1, px + 6, 5], fill=shade(wood, 1.3), outline=OUTLINE)
    # a little heart carved in the middle
    cx = W // 2
    d.polygon([(cx - 5, 15), (cx, 21), (cx + 5, 15), (cx + 3, 12), (cx, 14), (cx - 3, 12)], fill=shade(wood, 0.7))
    # the mattress side and the blanket
    d.rectangle([4, 24, W - 5, H - 8], fill=OUTLINE)
    d.rectangle([5, 25, W - 6, H - 9], fill=(236, 230, 214, 255))
    im.alpha_composite(blanket, (5, 22))
    # footboard
    d.rectangle([2, H - 10, W - 3, H - 1], fill=OUTLINE)
    d.rectangle([3, H - 9, W - 4, H - 2], fill=wood)
    d.rectangle([3, H - 9, W - 4, H - 8], fill=shade(wood, 1.25))
    save(key, im)


OAK = (150, 96, 56, 255)
for key, xy, wood in [('bed-red', (0, 64), OAK), ('bed-yellow', (64, 64), OAK), ('bed-blue', (128, 64), (110, 70, 48, 255)),
                      ('bed-green', (128, 128), OAK), ('bed-grey', (256, 64), (210, 204, 190, 255)), ('bed-plaid', (64, 384), (110, 70, 48, 255)),
                      ('bed-teal', (192, 64), (210, 204, 190, 255)), ('bed-peach', (320, 128), OAK)]:
    bed(key, xy, wood)


def single_bed(key, blanket_xy, wood):
    sheet = Image.open(f'{LPC}/Furniture/Beds/Beds, Double C.png').convert('RGBA')
    bx, by = blanket_xy
    blanket = sheet.crop((bx + 16, by, bx + 48, by + 64))
    W, H = 42, 88
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    d.rectangle([1, 4, W - 2, 26], fill=OUTLINE)
    d.rectangle([2, 5, W - 3, 25], fill=wood)
    d.rectangle([2, 5, W - 3, 7], fill=shade(wood, 1.25))
    d.rectangle([3, 22, W - 4, H - 8], fill=OUTLINE)
    d.rectangle([4, 23, W - 5, H - 9], fill=(236, 230, 214, 255))
    im.alpha_composite(blanket, (5, 20))
    d.rectangle([1, H - 10, W - 2, H - 1], fill=OUTLINE)
    d.rectangle([2, H - 9, W - 3, H - 2], fill=wood)
    save(key, im)


single_bed('bed-single', (128, 0), OAK)


def bathtub():
    W, H = 84, 46
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    for fx in (8, W - 14):  # claw feet
        d.ellipse([fx, H - 8, fx + 6, H - 1], fill=(200, 160, 60, 255), outline=OUTLINE)
    d.rounded_rectangle([1, 6, W - 2, H - 5], radius=12, fill=OUTLINE)
    d.rounded_rectangle([2, 7, W - 3, H - 6], radius=11, fill=(244, 244, 248, 255))
    d.rounded_rectangle([2, 26, W - 3, H - 6], radius=11, fill=(214, 218, 228, 255))
    d.rounded_rectangle([7, 10, W - 8, 24], radius=7, fill=(120, 190, 230, 255))
    d.rounded_rectangle([7, 10, W - 8, 13], radius=3, fill=(170, 220, 245, 255))
    for bx, by, r in [(20, 14, 4), (30, 12, 3), (48, 15, 5), (60, 12, 3), (66, 17, 3)]:  # bubbles
        d.ellipse([bx - r, by - r, bx + r, by + r], fill=(255, 255, 255, 255), outline=(200, 220, 235, 255))
    d.rectangle([W - 14, 0, W - 10, 9], fill=(200, 160, 60, 255), outline=OUTLINE)  # tap
    d.rectangle([W - 20, 0, W - 10, 3], fill=(220, 180, 80, 255), outline=OUTLINE)
    # a rubber duck
    d.ellipse([12, 13, 20, 20], fill=(255, 214, 60, 255), outline=OUTLINE)
    d.ellipse([16, 9, 22, 15], fill=(255, 214, 60, 255), outline=OUTLINE)
    d.point((20, 11), fill=OUTLINE)
    d.polygon([(22, 12), (25, 13), (22, 14)], fill=(240, 120, 40, 255))
    save('bathtub', im)


def toilet():
    W, H = 26, 40
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([3, 0, W - 4, 14], radius=2, fill=OUTLINE)
    d.rounded_rectangle([4, 1, W - 5, 13], radius=2, fill=(244, 244, 248, 255))
    d.rectangle([4, 11, W - 5, 13], fill=(210, 214, 224, 255))
    d.rectangle([W - 9, 3, W - 6, 5], fill=(190, 190, 200, 255))  # flush handle
    d.ellipse([1, 12, W - 2, 34], fill=OUTLINE)
    d.ellipse([2, 13, W - 3, 33], fill=(244, 244, 248, 255))
    d.ellipse([6, 16, W - 7, 28], fill=(200, 226, 240, 255))
    d.rectangle([8, 32, W - 9, H - 1], fill=OUTLINE)
    d.rectangle([9, 32, W - 10, H - 2], fill=(226, 228, 236, 255))
    save('toilet', im)


def aquarium():
    W, H = 60, 58
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    d.rectangle([4, 34, W - 5, H - 1], fill=OUTLINE)  # stand
    d.rectangle([5, 35, W - 6, H - 2], fill=(110, 70, 48, 255))
    d.rectangle([5, 35, W - 6, 37], fill=(150, 96, 56, 255))
    d.rectangle([0, 0, W - 1, 36], fill=OUTLINE)
    d.rectangle([1, 3, W - 2, 35], fill=(90, 170, 210, 255))
    d.rectangle([1, 1, W - 2, 3], fill=(60, 60, 70, 255))
    d.rectangle([1, 30, W - 2, 35], fill=(214, 190, 140, 255))  # sand
    for gx in range(3, W - 3, 5):
        d.point((gx, 31), fill=(180, 150, 100, 255))
    for px, ph in [(8, 18), (12, 12), (50, 20), (46, 13)]:  # plants
        d.line([px, 30, px - 2, 30 - ph], fill=(60, 150, 70, 255), width=2)
    d.rectangle([2, 4, 5, 28], fill=(150, 210, 240, 255))  # glass shine
    # a tiny turtle
    d.ellipse([24, 15, 38, 24], fill=(70, 120, 60, 255), outline=(30, 60, 30, 255))
    d.ellipse([37, 17, 42, 22], fill=(130, 170, 90, 255), outline=(30, 60, 30, 255))
    d.point((40, 19), fill=OUTLINE)
    for fx, fy in [(25, 23), (34, 23), (25, 15), (34, 15)]:
        d.ellipse([fx - 2, fy - 1, fx + 2, fy + 2], fill=(130, 170, 90, 255))
    for bx, by in [(44, 10), (46, 6), (43, 3)]:
        d.ellipse([bx - 1, by - 1, bx + 1, by + 1], outline=(220, 240, 255, 255))
    save('aquarium', im)


def towels():
    W, H = 26, 36
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    d.rectangle([2, 0, 4, H - 1], fill=OUTLINE); d.rectangle([W - 5, 0, W - 3, H - 1], fill=OUTLINE)
    d.rectangle([2, 6, W - 3, 8], fill=(200, 160, 60, 255))
    d.rectangle([5, 7, W - 6, 26], fill=OUTLINE)
    d.rectangle([6, 8, W - 7, 25], fill=(240, 150, 170, 255))
    d.rectangle([6, 21, W - 7, 22], fill=(255, 255, 255, 255))
    d.rectangle([0, H - 3, W - 1, H - 1], fill=OUTLINE)
    save('towels', im)


def bathmat():
    W, H = 48, 26
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, W - 1, H - 1], radius=6, fill=(110, 160, 190, 255))
    d.rounded_rectangle([3, 3, W - 4, H - 4], radius=4, fill=(150, 200, 225, 255))
    for x in range(6, W - 6, 4):
        d.line([x, 5, x, H - 6], fill=(130, 185, 212, 255))
    save('bathmat', im)


def plush():
    """A big turtle plush."""
    W, H = 34, 26
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    for fx, fy in [(6, 18), (26, 18), (7, 8), (25, 8)]:
        d.ellipse([fx - 4, fy - 3, fx + 4, fy + 4], fill=(150, 200, 110, 255), outline=OUTLINE)
    d.ellipse([27, 9, 34, 18], fill=(150, 200, 110, 255), outline=OUTLINE)
    d.ellipse([4, 3, 29, 23], fill=(80, 140, 70, 255), outline=OUTLINE)
    d.ellipse([9, 7, 24, 19], fill=(110, 170, 90, 255))
    d.point((31, 12), fill=OUTLINE)
    save('plush', im)


def stairs(key, down=False):
    """Wooden stairs against the back wall (up) or a stair opening with a railing (down)."""
    W, H = 64, 100
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    wood, dark = (160, 104, 62, 255), (110, 70, 44, 255)
    if not down:
        steps = 8
        for i in range(steps):
            y0 = H - (i + 1) * 12
            d.rectangle([6, y0, W - 7, y0 + 12], fill=OUTLINE)
            d.rectangle([7, y0 + 1, W - 8, y0 + 11], fill=wood if i % 2 == 0 else shade(wood, 0.92))
            d.rectangle([7, y0 + 9, W - 8, y0 + 11], fill=dark)
        for x in (0, W - 6):
            d.rectangle([x, 4, x + 5, H - 1], fill=OUTLINE)
            d.rectangle([x + 1, 5, x + 4, H - 2], fill=shade(wood, 1.15))
        d.rectangle([7, 0, W - 8, 6], fill=(30, 20, 16, 255))
    else:
        d.rectangle([4, 30, W - 5, H - 8], fill=(30, 20, 16, 255))
        for i in range(5):
            y0 = 34 + i * 12
            d.rectangle([6, y0, W - 7, y0 + 9], fill=shade(wood, 0.5 + i * 0.12))
        for x in (0, W - 6):
            d.rectangle([x, 18, x + 5, H - 1], fill=OUTLINE)
            d.rectangle([x + 1, 19, x + 4, H - 2], fill=shade(wood, 1.15))
        d.rectangle([0, 16, W - 1, 21], fill=OUTLINE)
        d.rectangle([1, 17, W - 2, 20], fill=shade(wood, 1.2))
        for x in range(8, W - 6, 8):
            d.rectangle([x, 21, x + 1, 28], fill=dark)
    save(key, im)


def sink():
    W, H = 30, 44
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    d.rectangle([11, 14, W - 12, H - 1], fill=OUTLINE)
    d.rectangle([12, 14, W - 13, H - 2], fill=(236, 236, 242, 255))
    d.rounded_rectangle([0, 4, W - 1, 18], radius=5, fill=OUTLINE)
    d.rounded_rectangle([1, 5, W - 2, 17], radius=5, fill=(246, 246, 250, 255))
    d.ellipse([6, 7, W - 7, 14], fill=(200, 226, 240, 255))
    d.rectangle([13, 0, 16, 7], fill=(200, 160, 60, 255), outline=OUTLINE)
    save('basin', im)


bathtub(); toilet(); aquarium(); towels(); bathmat(); plush(); sink()
stairs('stairs-up'); stairs('stairs-down', True)

# contact sheet for checking
ims = [Image.open(f'{OUT}/home-{k}.png') for k in made]
cols = 10
cw, ch = 170, 140
sheet = Image.new('RGBA', (cols * cw, ((len(ims) + cols - 1) // cols) * ch), (70, 70, 80, 255))
dr = ImageDraw.Draw(sheet)
for i, (k, im) in enumerate(zip(made, ims)):
    x, y = (i % cols) * cw, (i // cols) * ch
    big = im.resize((im.width * 2 if im.width < 80 else im.width, im.height * 2 if im.width < 80 else im.height), Image.NEAREST)
    big.thumbnail((cw - 10, ch - 24))
    sheet.alpha_composite(big, (x + 5, y + 5))
    dr.text((x + 5, y + ch - 16), k, fill=(255, 255, 0, 255))
sheet.convert('RGB').save(os.environ.get('SHEET', '/tmp/home_sheet.png'))
print(len(made), 'pieces')

# ---------- floor tiles (tiled across the room) ----------
FLOOR = '/home/claude/LPC/Structure/Floor'
for key, sheet, rect in [
    ('herring', 'Herringbone A.png', (64, 0, 32, 96)), ('herring-grey', 'Herringbone A.png', (0, 0, 32, 96)),
    ('tiles-white', 'Tile A.png', (0, 0, 32, 32)), ('tiles-dark', 'Tile A.png', (64, 0, 32, 32)),
    ('tiles-blue', 'Tile B.png', (32, 0, 32, 32)), ('tiles-cream', 'Tile B.png', (0, 0, 32, 32)),
    ('diamond-red', 'Diamond Tile A.png', (224, 0, 32, 32)), ('diamond-green', 'Diamond Tile A.png', (160, 0, 32, 32)),
    ('diamond-blue', 'Diamond Tile A.png', (128, 0, 32, 32)), ('carpet-teal', 'Geometric Carpet C.png', (128, 0, 32, 32)),
    ('carpet-gold', 'Geometric Carpet C.png', (192, 0, 32, 32)), ('carpet-purple', 'Geometric Carpet C.png', (96, 0, 32, 32)),
    ('carpet-rose', 'Geometric Carpet C.png', (224, 0, 32, 32)), ('wood-pale', 'Wood Floor A.png', (128, 0, 32, 96)),
    ('wood-red', 'Wood Floor A.png', (32, 0, 32, 96)), ('wood-grey', 'Wood Floor A.png', (96, 96, 32, 96)),
]:
    im = Image.open(f'{FLOOR}/{sheet}').convert('RGBA')
    x, y, w, h = rect
    im.crop((x, y, x + w, y + h)).save(f'{OUT}/home-floor-{key}.png')
print('floors done')


# ---------- birthday pieces ----------
def balloons():
    W, H = 46, 78
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    spots = [(12, 14, (232, 70, 90, 255)), (30, 10, (90, 160, 230, 255)), (22, 24, (250, 200, 60, 255)), (36, 28, (120, 200, 110, 255)), (9, 32, (220, 120, 220, 255))]
    for x, y, _ in spots:
        d.line([x, y + 8, 23, H - 10], fill=(90, 80, 80, 255))
    for x, y, c in spots:
        d.ellipse([x - 7, y - 9, x + 7, y + 8], fill=OUTLINE)
        d.ellipse([x - 6, y - 8, x + 6, y + 7], fill=c)
        d.ellipse([x - 4, y - 6, x - 1, y - 2], fill=(255, 255, 255, 200))
        d.polygon([(x - 2, y + 8), (x + 2, y + 8), (x, y + 10)], fill=c)
    d.rectangle([19, H - 10, 27, H - 1], fill=OUTLINE)  # a little weight
    d.rectangle([20, H - 9, 26, H - 2], fill=(200, 160, 60, 255))
    save('balloons', im)


def gifts():
    W, H = 48, 38
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    for (x, y, w, h, c, r) in [(2, 14, 22, 23, (232, 70, 90, 255), (255, 220, 90, 255)), (24, 18, 22, 19, (90, 160, 230, 255), (255, 255, 255, 255)), (12, 2, 18, 14, (120, 200, 110, 255), (232, 70, 90, 255))]:
        d.rectangle([x, y, x + w, y + h], fill=OUTLINE)
        d.rectangle([x + 1, y + 1, x + w - 1, y + h - 1], fill=c)
        d.rectangle([x + 1, y + 1, x + w - 1, y + 3], fill=shade(c, 1.2))
        d.rectangle([x + w // 2 - 1, y + 1, x + w // 2 + 1, y + h - 1], fill=r)
        d.rectangle([x + 1, y + h // 2 - 1, x + w - 1, y + h // 2 + 1], fill=r)
        d.ellipse([x + w // 2 - 5, y - 4, x + w // 2 - 1, y + 1], outline=r, width=2)
        d.ellipse([x + w // 2 + 1, y - 4, x + w // 2 + 5, y + 1], outline=r, width=2)
    save('gifts', im)


def crown():
    W, H = 18, 12
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    d.polygon([(1, 11), (1, 3), (5, 7), (9, 1), (13, 7), (17, 3), (17, 11)], fill=OUTLINE)
    d.polygon([(2, 10), (2, 5), (5, 8), (9, 3), (13, 8), (16, 5), (16, 10)], fill=(250, 200, 50, 255))
    d.rectangle([2, 8, 16, 10], fill=(220, 160, 30, 255))
    for x, c in [(5, (232, 70, 90, 255)), (9, (90, 160, 230, 255)), (13, (120, 200, 110, 255))]:
        d.point((x, 9), fill=c)
    save('crown', im)


balloons(); gifts(); crown()
print('birthday pieces done')


def shop_counter():
    """A long wooden shop counter, seen from the front, with a cash register and a little bell."""
    W, H = 170, 46
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    wood, dark, light = (150, 96, 56, 255), (104, 64, 36, 255), (196, 140, 88, 255)
    d.rectangle([0, 14, W - 1, H - 1], fill=OUTLINE)
    d.rectangle([1, 15, W - 2, 21], fill=light)          # the top
    d.rectangle([1, 22, W - 2, H - 2], fill=wood)        # the front
    d.rectangle([1, 22, W - 2, 23], fill=dark)
    for x in range(6, W - 10, 32):                       # panels
        d.rectangle([x, 27, x + 26, H - 6], outline=dark)
        d.line([x + 1, 28, x + 25, 28], fill=light)
    # cash register
    d.rectangle([116, 0, 146, 16], fill=OUTLINE)
    d.rectangle([117, 1, 145, 15], fill=(200, 196, 186, 255))
    d.rectangle([120, 3, 134, 7], fill=(60, 140, 90, 255))
    for i in range(3):
        for j in range(2):
            d.rectangle([121 + i * 5, 9 + j * 3, 123 + i * 5, 10 + j * 3], fill=(90, 86, 80, 255))
    d.rectangle([138, 4, 143, 13], fill=(170, 160, 150, 255))
    # a little bell
    d.ellipse([28, 6, 38, 16], fill=OUTLINE); d.ellipse([29, 7, 37, 15], fill=(232, 184, 48, 255))
    d.rectangle([32, 4, 34, 6], fill=OUTLINE)
    d.point((31, 9), fill=(255, 238, 150, 255))
    save('shopcounter', im)


shop_counter()
