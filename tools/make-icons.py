from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
CROP = {
    'made-up-facts': (122, 92, 110), 'draw-and-pass': (124, 206, 150), 'crazy-court': (122, 90, 116), 'noise-mimic': (116, 100, 130),
    'look-busy': (140, 178, 128), 'lift-panic': (124, 122, 132), 'one-more-step': (84, 132, 120), 'who-buys-tea': (120, 160, 116), 'snap-bell': (120, 172, 120),
    'undercover': (120, 148, 112), 'draw-and-guess': (112, 126, 150), 'number-bomb': (130, 104, 136), 'truth-or-dare': (122, 196, 170), 'mind-meld': (128, 122, 170), 'werewolf': (122, 190, 190),
    'black-ledger': (120, 142, 128), 'big-two': (128, 128, 136), 'cellar-list': (130, 168, 130), 'deal-rush': (122, 196, 168), 'fine-tuning': (122, 188, 128),
    'lanterns-out': (94, 150, 128), 'know-it-all': (120, 128, 170), 'landlords': (120, 66, 124), 'loaded-favours': (118, 134, 178), 'mahjong': (120, 190, 190),
    'mean-meme-card-club': (130, 96, 116), 'meowltdown': (122, 98, 128), 'one-left': (130, 116, 150), 'red-eye': (128, 72, 140),
    'tunnel-traitors': (122, 146, 136), 'velvet-case': (108, 96, 132), 'wild-heart': (122, 134, 150),
}
DARK, CORAL, CREAM = (6, 26, 20), (240, 105, 78), (246, 233, 200)


def door(size, scale):
    s = size * 4
    im = Image.new('RGB', (s, s), DARK)
    d = ImageDraw.Draw(im)
    for i in range(-4, 5):
        x = s / 2 + i * s * .19
        d.polygon([(s / 2, s * .6), (x - s * .035, -s * .1), (x + s * .035, -s * .1)], fill=(16, 60, 45) if i % 2 else (11, 44, 34))
    u = s * scale / 40
    ox, oy = s / 2 - 20 * u, s / 2 - 19.5 * u
    def arch(x0, x1, top, bottom, fill):
        r = (x1 - x0) / 2
        d.ellipse([ox + x0 * u, oy + top * u, ox + x1 * u, oy + (top + 2 * r) * u], fill=fill)
        d.rectangle([ox + x0 * u, oy + (top + r) * u, ox + x1 * u, oy + bottom * u], fill=fill)
    arch(6, 34, 3, 36, CORAL)
    arch(15, 25, 12, 36, CREAM)
    return im.resize((size, size), Image.LANCZOS)


def art(game, size, zoom=1.0):
    im = Image.open(ROOT / game / 'art' / 'hero.webp').convert('RGB')
    k = im.width / 240
    x, y, s = (v * k for v in CROP[game])
    s = min(s * zoom, im.width)
    x = min(max(x, s / 2), im.width - s / 2)
    y = min(max(y, s / 2), im.height - s / 2)
    im = im.crop([round(v) for v in (x - s / 2, y - s / 2, x + s / 2, y + s / 2)]).resize((size, size), Image.LANCZOS)
    return ImageEnhance.Contrast(im).enhance(1.06)


def rounded(im):
    m = Image.new('L', (im.width * 4,) * 2, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, im.width * 4 - 1, im.width * 4 - 1], im.width * 4 * .16, fill=255)
    im = im.convert('RGBA')
    im.putalpha(m.resize(im.size, Image.LANCZOS))
    return im


for game in ['hub', *CROP]:
    out = ROOT / 'hub' if game == 'hub' else ROOT / game / 'icons'
    make = (lambda n, z=1.0: door(n, .74 / z)) if game == 'hub' else (lambda n, z=1.0, g=game: art(g, n, z))
    for n in (64, 192, 512):
        rounded(make(n)).save(out / (f'favicon-{n}.png' if n == 64 else f'icon-{n}.png'))
    make(512, 1.2).save(out / 'icon-maskable-512.png')
    make(180).save(out / 'apple-touch-icon.png')
