"""
Egyptian art for Internaat Hollowmere: the four amulets (scarab, eye, cat, ibis), a sarcophagus,
a cat statue, canopic jars, an obelisk, a small sphinx, a hieroglyph wall panel, papyrus scrolls,
a golden scarab trophy, the club emblem and a sheet of hieroglyphs for the decoder puzzle.
All drawn here, original. Run: python3 tools/build_egypt.py
"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets')
O = (42, 26, 16, 255)          # outline
GOLD, GOLD_D, GOLD_L = (232, 184, 48, 255), (176, 124, 24, 255), (255, 238, 150, 255)
LAPIS, LAPIS_D, LAPIS_L = (44, 78, 160, 255), (26, 42, 106, 255), (90, 130, 210, 255)
TURQ, CARN = (64, 176, 168, 255), (192, 64, 42, 255)
SAND, SAND_D, SAND_L = (216, 184, 128, 255), (172, 136, 84, 255), (238, 214, 168, 255)
STONE, STONE_D = (120, 116, 108, 255), (84, 80, 74, 255)
INK = (52, 34, 20, 255)


def new(w, h):
    im = Image.new('RGBA', (w, h))
    return im, ImageDraw.Draw(im)


def save(name, im):
    im.save(f'{OUT}/{name}.png')


def disc(d, size):
    """The round lapis backing of an amulet with a golden rim."""
    d.ellipse([1, 1, size - 2, size - 2], fill=O)
    d.ellipse([2, 2, size - 3, size - 3], fill=GOLD)
    d.ellipse([4, 4, size - 5, size - 5], fill=GOLD_D)
    d.ellipse([5, 5, size - 6, size - 6], fill=LAPIS)
    d.arc([5, 5, size - 6, size - 6], 200, 320, fill=LAPIS_L, width=2)
    d.arc([2, 2, size - 3, size - 3], 200, 300, fill=GOLD_L, width=1)


def scarab():
    im, d = new(40, 40)
    disc(d, 40)
    # the sun disc held up
    d.ellipse([16, 5, 24, 12], fill=CARN, outline=O)
    # body
    d.ellipse([12, 13, 28, 33], fill=O)
    d.ellipse([13, 14, 27, 32], fill=GOLD)
    d.line([20, 17, 20, 32], fill=GOLD_D)
    d.ellipse([15, 11, 25, 18], fill=GOLD_D, outline=O)
    d.point((17, 15), fill=GOLD_L); d.point((15, 22), fill=GOLD_L); d.line([15, 20, 16, 26], fill=GOLD_L)
    for y in (17, 23, 29):  # legs
        d.line([12, y, 8, y + 2], fill=GOLD, width=1); d.line([28, y, 32, y + 2], fill=GOLD, width=1)
    # little wings
    d.polygon([(12, 18), (5, 22), (12, 24)], fill=TURQ, outline=O)
    d.polygon([(28, 18), (35, 22), (28, 24)], fill=TURQ, outline=O)
    save('eg-seal-scarab', im)


def eye():
    im, d = new(40, 40)
    disc(d, 40)
    d.line([9, 15, 31, 13], fill=GOLD, width=2)  # brow
    d.ellipse([9, 16, 31, 26], fill=O)
    d.ellipse([10, 17, 30, 25], fill=(250, 244, 230, 255))
    d.ellipse([16, 17, 24, 25], fill=O)
    d.ellipse([17, 18, 23, 24], fill=LAPIS_D)
    d.point((19, 19), fill=(255, 255, 255, 255))
    d.line([30, 21, 34, 21], fill=GOLD, width=2)  # the tail of the eye
    d.line([17, 26, 15, 32], fill=GOLD, width=2)  # the teardrop line
    d.arc([10, 29, 18, 35], 180, 360, fill=GOLD, width=2)
    d.line([22, 26, 26, 31], fill=GOLD, width=2)
    save('hm-seal-owl', im)


def cat_amulet():
    im, d = new(40, 40)
    disc(d, 40)
    # a sitting cat in profile, black with golden earring and collar
    body = [(15, 33), (14, 24), (16, 17), (15, 10), (17, 12), (19, 9), (20, 14), (23, 16), (25, 24), (27, 33)]
    d.polygon(body, fill=O)
    d.polygon([(16, 32), (15, 24), (17, 18), (16, 12), (18, 13), (19, 11), (20, 15), (22, 17), (24, 24), (26, 32)], fill=(26, 24, 30, 255))
    d.line([27, 33, 31, 29], fill=(26, 24, 30, 255), width=2)  # tail
    d.point((19, 14), fill=(120, 220, 120, 255))  # green eye
    d.line([17, 19, 22, 19], fill=GOLD, width=1)  # collar
    d.point((19, 20), fill=GOLD_L)
    d.point((16, 13), fill=GOLD)  # earring
    save('hm-seal-cat', im)


def ibis():
    im, d = new(40, 40)
    disc(d, 40)
    # an ibis: white body, black head, long curved beak
    d.ellipse([15, 18, 29, 28], fill=O)
    d.ellipse([16, 19, 28, 27], fill=(246, 242, 232, 255))
    d.line([25, 20, 27, 26], fill=(40, 40, 46, 255), width=2)  # black tail feathers
    d.line([17, 21, 16, 13], fill=O, width=3)
    d.line([17, 21, 16, 13], fill=(246, 242, 232, 255), width=1)
    d.ellipse([13, 9, 19, 15], fill=(30, 30, 36, 255), outline=O)
    d.arc([5, 11, 17, 25], 190, 280, fill=O, width=2)  # the beak
    d.line([19, 28, 18, 34], fill=GOLD, width=1); d.line([23, 28, 24, 34], fill=GOLD, width=1)
    d.point((15, 11), fill=GOLD_L)
    save('hm-seal-stag', im)


def sarcophagus():
    im, d = new(36, 80)
    d.rounded_rectangle([2, 4, 33, 79], radius=10, fill=O)
    d.rounded_rectangle([3, 5, 32, 78], radius=9, fill=GOLD)
    d.rounded_rectangle([5, 7, 30, 30], radius=8, fill=LAPIS)  # head cloth
    for y in range(10, 30, 4):
        d.line([5, y, 30, y], fill=GOLD_D)
    d.ellipse([11, 9, 24, 24], fill=O)
    d.ellipse([12, 10, 23, 23], fill=(214, 160, 90, 255))  # face
    d.point((15, 15), fill=O); d.point((20, 15), fill=O)
    d.line([16, 19, 19, 19], fill=(150, 90, 50, 255))
    d.rectangle([16, 23, 19, 28], fill=LAPIS_D)  # beard
    d.rectangle([5, 30, 30, 36], fill=TURQ)  # collar
    d.line([5, 33, 30, 33], fill=CARN)
    d.line([8, 38, 27, 38], fill=GOLD_D)
    d.polygon([(9, 40), (17, 46), (26, 40), (26, 44), (17, 50), (9, 44)], fill=LAPIS)  # crossed arms
    for y in range(54, 76, 5):  # hieroglyph band
        d.rectangle([14, y, 21, y + 3], fill=GOLD_D)
        d.point((16, y + 1), fill=INK); d.point((19, y + 2), fill=INK)
    d.line([4, 8, 4, 76], fill=GOLD_L)
    save('eg-sarcophagus', im)


def bastet():
    im, d = new(28, 52)
    d.rectangle([2, 40, 25, 51], fill=O); d.rectangle([3, 41, 24, 50], fill=SAND)
    d.line([3, 41, 24, 41], fill=SAND_L); d.line([3, 47, 24, 47], fill=SAND_D)
    body = [(8, 41), (8, 26), (10, 19), (9, 9), (11, 11), (13, 7), (14, 13), (17, 15), (19, 26), (21, 41)]
    d.polygon(body, fill=O)
    d.polygon([(9, 40), (9, 26), (11, 20), (10, 11), (12, 12), (13, 9), (14, 14), (16, 16), (18, 26), (20, 40)], fill=(40, 40, 48, 255))
    d.line([10, 22, 10, 38], fill=(70, 70, 82, 255))
    d.point((13, 13), fill=(240, 200, 60, 255))
    d.line([10, 18, 15, 18], fill=GOLD)
    d.point((10, 11), fill=GOLD)
    save('eg-bastet', im)


def canopic():
    im, d = new(58, 30)
    heads = [(214, 160, 90, 255), (200, 180, 140, 255), (120, 150, 110, 255), (60, 60, 66, 255)]
    for i, hc in enumerate(heads):
        x = 2 + i * 14
        d.rounded_rectangle([x, 12, x + 12, 29], radius=4, fill=O)
        d.rounded_rectangle([x + 1, 13, x + 11, 28], radius=3, fill=(236, 226, 200, 255))
        d.line([x + 2, 15, x + 2, 26], fill=(255, 250, 236, 255))
        for y in (18, 22):
            d.line([x + 4, y, x + 8, y], fill=(150, 120, 80, 255))
        d.ellipse([x + 2, 3, x + 10, 13], fill=O)
        d.ellipse([x + 3, 4, x + 9, 12], fill=hc)
        d.point((x + 5, 7), fill=O)
    save('eg-canopic', im)


def obelisk():
    im, d = new(24, 92)
    d.polygon([(6, 12), (12, 2), (18, 12), (18, 84), (6, 84)], fill=O)
    d.polygon([(7, 12), (12, 4), (17, 12), (17, 84), (7, 84)], fill=SAND)
    d.polygon([(8, 11), (12, 5), (16, 11)], fill=GOLD)
    d.line([7, 13, 7, 83], fill=SAND_L)
    d.line([16, 13, 16, 83], fill=SAND_D)
    for y in range(16, 80, 7):
        d.rectangle([10, y, 13, y + 3], fill=SAND_D)
    d.rectangle([2, 84, 21, 91], fill=O); d.rectangle([3, 85, 20, 90], fill=SAND_D)
    save('eg-obelisk', im)


def sphinx():
    im, d = new(72, 46)
    d.rectangle([2, 36, 69, 45], fill=O); d.rectangle([3, 37, 68, 44], fill=SAND_D)
    d.rounded_rectangle([14, 20, 66, 38], radius=6, fill=O)
    d.rounded_rectangle([15, 21, 65, 37], radius=5, fill=SAND)  # body
    d.line([18, 24, 62, 24], fill=SAND_L)
    d.rectangle([2, 32, 24, 38], fill=O); d.rectangle([3, 33, 23, 37], fill=SAND)  # paws
    d.polygon([(8, 4), (24, 4), (27, 24), (5, 24)], fill=O)  # headdress
    d.polygon([(9, 5), (23, 5), (26, 23), (6, 23)], fill=LAPIS)
    for y in range(8, 23, 3):
        d.line([7, y, 25, y], fill=GOLD)
    d.ellipse([11, 7, 21, 20], fill=O); d.ellipse([12, 8, 20, 19], fill=SAND)
    d.point((14, 12), fill=O); d.point((18, 12), fill=O)
    d.line([15, 16, 17, 16], fill=SAND_D)
    save('eg-sphinx', im)


# simple uniliteral signs for the decoder puzzle (16x16 each)
def glyph(d, ox, kind):
    c = INK
    if kind == 'A':  # vulture
        d.polygon([(ox + 3, 13), (ox + 6, 6), (ox + 9, 5), (ox + 12, 7), (ox + 13, 13)], fill=c)
        d.rectangle([ox + 9, 2, ox + 11, 5], fill=c); d.point((ox + 12, 3), fill=c)
    elif kind == 'B':  # foot
        d.rectangle([ox + 6, 2, ox + 8, 11], fill=c); d.rectangle([ox + 3, 11, ox + 13, 13], fill=c)
    elif kind == 'D':  # hand
        d.rectangle([ox + 2, 8, ox + 13, 10], fill=c); d.rectangle([ox + 11, 5, ox + 13, 10], fill=c); d.rectangle([ox + 2, 7, ox + 4, 11], fill=c)
    elif kind == 'E':  # reed leaf
        d.line([ox + 8, 13, ox + 8, 3], fill=c, width=2); d.polygon([(ox + 8, 3), (ox + 12, 6), (ox + 8, 8)], fill=c)
    elif kind == 'K':  # basket
        d.chord([ox + 2, 4, ox + 14, 14], 0, 180, fill=c); d.rectangle([ox + 12, 7, ox + 14, 9], fill=c)
    elif kind == 'L':  # lion
        d.rectangle([ox + 3, 7, ox + 13, 11], fill=c); d.rectangle([ox + 2, 4, ox + 5, 8], fill=c)
        d.rectangle([ox + 3, 11, ox + 4, 13], fill=c); d.rectangle([ox + 11, 11, ox + 12, 13], fill=c); d.line([ox + 13, 7, ox + 15, 4], fill=c)
    elif kind == 'M':  # owl
        d.ellipse([ox + 4, 3, ox + 11, 9], fill=c); d.polygon([(ox + 4, 7), (ox + 12, 7), (ox + 10, 14), (ox + 5, 14)], fill=c)
        d.point((ox + 6, 5), fill=(240, 230, 200, 255)); d.point((ox + 9, 5), fill=(240, 230, 200, 255))
    elif kind == 'N':  # water
        for i in range(6):
            d.line([ox + 1 + i * 2, 7 + (i % 2) * 2, ox + 3 + i * 2, 7 + ((i + 1) % 2) * 2], fill=c, width=1)
    elif kind == 'R':  # mouth
        d.ellipse([ox + 2, 5, ox + 14, 11], fill=c)
    elif kind == 'S':  # folded cloth
        d.rectangle([ox + 6, 2, ox + 9, 13], fill=c); d.ellipse([ox + 5, 1, ox + 10, 5], fill=c)
    elif kind == 'T':  # bread loaf
        d.chord([ox + 3, 6, ox + 13, 16], 180, 360, fill=c)
    elif kind == 'O':  # quail chick
        d.ellipse([ox + 4, 4, ox + 12, 11], fill=c); d.ellipse([ox + 9, 1, ox + 13, 5], fill=c); d.line([ox + 7, 11, ox + 6, 14], fill=c); d.line([ox + 9, 11, ox + 10, 14], fill=c)
    elif kind == 'I':  # two reeds
        d.line([ox + 6, 13, ox + 6, 4], fill=c, width=2); d.line([ox + 10, 13, ox + 10, 4], fill=c, width=2)


GLYPHS = 'ABDEKLMNRSTOI'


def glyph_sheet():
    im, d = new(16 * len(GLYPHS), 16)
    for i, k in enumerate(GLYPHS):
        glyph(d, i * 16, k)
    save('eg-glyphs', im)


def hiero_panel(word='SAMEN'):
    """A sandstone wall panel with a cartouche spelling a word in the decoder glyphs."""
    w = 24 + 16 * len(word)
    im, d = new(w, 40)
    d.rectangle([0, 0, w - 1, 39], fill=O)
    d.rectangle([1, 1, w - 2, 38], fill=SAND)
    d.line([1, 1, w - 2, 1], fill=SAND_L); d.line([1, 37, w - 2, 37], fill=SAND_D)
    d.rounded_rectangle([6, 8, w - 7, 31], radius=10, outline=INK, width=2)  # cartouche
    d.line([w - 7, 12, w - 7, 27], fill=INK, width=2)
    sheet = Image.new('RGBA', (16, 16))
    for i, ch in enumerate(word):
        sd = ImageDraw.Draw(sheet := Image.new('RGBA', (16, 16)))
        glyph(sd, 0, ch)
        im.alpha_composite(sheet, (12 + i * 16, 12))
    save('eg-hiero', im)


def papyrus():
    im, d = new(24, 16)
    d.rectangle([3, 3, 20, 13], fill=O); d.rectangle([4, 4, 19, 12], fill=(236, 214, 160, 255))
    for y in (6, 8, 10):
        d.line([6, y, 17, y], fill=(150, 110, 60, 255))
    d.ellipse([0, 2, 6, 14], fill=O); d.ellipse([1, 3, 5, 13], fill=(214, 184, 120, 255))
    d.ellipse([17, 2, 23, 14], fill=O); d.ellipse([18, 3, 22, 13], fill=(214, 184, 120, 255))
    save('eg-papyrus', im)


def trophy():
    im, d = new(32, 42)
    d.rectangle([5, 30, 26, 41], fill=O); d.rectangle([6, 31, 25, 40], fill=(60, 40, 30, 255))
    d.line([6, 31, 25, 31], fill=(110, 80, 60, 255))
    d.ellipse([8, 8, 24, 30], fill=O); d.ellipse([9, 9, 23, 29], fill=GOLD)
    d.line([16, 12, 16, 29], fill=GOLD_D)
    d.ellipse([11, 5, 21, 13], fill=GOLD_D, outline=O)
    d.line([11, 14, 12, 22], fill=GOLD_L, width=2)
    d.ellipse([13, 0, 19, 6], fill=CARN, outline=O)
    for y in (13, 19, 25):
        d.line([8, y, 4, y + 2], fill=GOLD); d.line([24, y, 28, y + 2], fill=GOLD)
    save('eg-trophy', im)


def emblem():
    """The club emblem: an eye in a triangle."""
    im, d = new(30, 26)
    d.polygon([(15, 1), (29, 25), (1, 25)], fill=O)
    d.polygon([(15, 4), (26, 23), (4, 23)], fill=GOLD)
    d.ellipse([8, 12, 22, 20], fill=O); d.ellipse([9, 13, 21, 19], fill=(250, 244, 230, 255))
    d.ellipse([13, 13, 17, 19], fill=LAPIS_D)
    save('eg-emblem', im)


def torch():
    im, d = new(14, 30)
    d.rectangle([5, 10, 8, 29], fill=O); d.rectangle([6, 11, 7, 28], fill=(110, 70, 40, 255))
    d.polygon([(2, 10), (11, 10), (9, 14), (4, 14)], fill=GOLD_D, outline=O)
    d.ellipse([3, 0, 10, 11], fill=(255, 150, 40, 255)); d.ellipse([5, 3, 9, 10], fill=(255, 230, 120, 255))
    save('eg-torch', im)


scarab(); eye(); cat_amulet(); ibis()
sarcophagus(); bastet(); canopic(); obelisk(); sphinx()
glyph_sheet(); hiero_panel(); papyrus(); trophy(); emblem(); torch()

# preview
names = ['eg-seal-scarab', 'hm-seal-owl', 'hm-seal-cat', 'hm-seal-stag', 'eg-sarcophagus', 'eg-bastet', 'eg-canopic', 'eg-obelisk', 'eg-sphinx', 'eg-glyphs', 'eg-hiero', 'eg-papyrus', 'eg-trophy', 'eg-emblem', 'eg-torch']
ims = [Image.open(f'{OUT}/{n}.png') for n in names]
W = sum(i.width * 3 + 10 for i in ims)
c = Image.new('RGBA', (W, 300), (80, 70, 90, 255))
x = 0
for i in ims:
    c.alpha_composite(i.resize((i.width * 3, i.height * 3), Image.NEAREST), (x, 4))
    x += i.width * 3 + 10
c.convert('RGB').save(os.environ.get('SHEET', '/tmp/egypt.png'))
print('egypt done')
