"""Camadas do hero: recortadas do original (out/hero.jpg) com máscaras do Nano Banana 3; fundo = placa limpa."""
import json, subprocess
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter, ImageStat

H = Image.open('out/hero.jpg').convert('RGB'); W, Ht = H.size
P = Image.open('out/placa.jpg').convert('RGB')
def mask(n):
    return Image.open(f'out/{n}.png').convert('L').point(lambda v: 255 if v > 127 else 0)
m_g = mask('mask-menina').filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.0))
m_b = ImageChops.subtract(mask('mask-blocos'), mask('mask-menina')).filter(ImageFilter.GaussianBlur(1.2))
meta = {}
def save(img, name, q, maxw):
    box = None
    if img.mode == 'RGBA':
        box = img.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox(); img = img.crop(box)
    if img.width > maxw: img = img.resize((maxw, round(img.height * maxw / img.width)), Image.LANCZOS)
    tmp = Path('lab/tmp') / f'{name}.png'; img.save(tmp)
    args = ['cwebp', '-quiet', '-q', str(q), '-m', '6', '-sharp_yuv'] + (['-alpha_q', '92'] if img.mode == 'RGBA' else [])
    subprocess.run(args + [str(tmp), '-o', f'assets/{name}.webp'], check=True)
    meta[name] = {'w': img.width, 'h': img.height, 'kb': round(Path(f'assets/{name}.webp').stat().st_size / 1024)}
    if box: meta[name]['pct'] = {k: round(100 * v, 3) for k, v in zip(('left', 'top', 'width', 'height'),
                                 (box[0] / W, box[1] / Ht, (box[2] - box[0]) / W, (box[3] - box[1]) / Ht))}
save(P, 'hero-sala', 74, 2560)
g = H.convert('RGBA'); g.putalpha(m_g); save(g, 'hero-menina', 84, 1400)
b = H.convert('RGBA'); b.putalpha(m_b)
l = b.copy(); l.paste((0, 0, 0, 0), (W // 2, 0, W, Ht)); save(l, 'hero-blocos-esq', 80, 1200)
r = b.copy(); r.paste((0, 0, 0, 0), (0, 0, W // 2, Ht)); save(r, 'hero-blocos-dir', 80, 1200)
json.dump(meta, open('assets/hero.json', 'w'), indent=1)
for k, v in meta.items(): print(k, v)
st = P.convert('RGBA'); st.alpha_composite(b); st.alpha_composite(g)
st.convert('RGB').resize((1360, 765)).save('lab/stack-check.jpg', quality=85)
