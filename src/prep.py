"""Fotos das seções em WebP no tamanho de uso."""
import subprocess, sys
from pathlib import Path
from PIL import Image
jobs = {'acolhida': 1100, 'pintura': 900, 'horta': 900, 'movimento': 900, 'sensorial': 900, 'passeio': 900, 'festa': 900, 'bale': 900,
        'lanche': 1200, 'soneca': 1400, 'busca': 2400}
for n, w in jobs.items():
    im = Image.open(f'out/{n}.jpg').convert('RGB'); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    t = Path('lab/tmp') / f'{n}.png'; im.save(t)
    subprocess.run(['cwebp', '-quiet', '-q', '78', '-m', '6', '-sharp_yuv', str(t), '-o', f'assets/{n}.webp'], check=True)
    print(n, im.size, round(Path(f'assets/{n}.webp').stat().st_size / 1024), 'KB')
# busca no celular: versão vertical própria (Nano Banana 3, mesma cena recomposta em 9:16)
im = Image.open('out/busca-m.jpg').convert('RGB').resize((900, 1600), Image.LANCZOS)
t = Path('lab/tmp/busca-m.png'); im.save(t)
subprocess.run(['cwebp', '-quiet', '-q', '76', '-m', '6', '-sharp_yuv', str(t), '-o', 'assets/busca-m.webp'], check=True)
print('busca-m', im.size, round(Path('assets/busca-m.webp').stat().st_size / 1024), 'KB')
