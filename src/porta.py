"""Porta da busca em camadas.

Entrada: out/<nome>.jpg (fachada com a porta fechada) e out/v5/<nome>-verde.jpg, a mesma foto
editada pelo Nano Banana 3 com o vão pintado de verde chapado (#00FF00). As duas são alinhadas
pixel a pixel (conferido: deslocamento 0), então o verde vira a máscara exata do vão, colada à
borda interna real do batente.

Saída (assets/):
  <nome>.webp          fachada com o vão transparente
  <nome>-esq.webp      folha esquerda (recorte da foto fechada dentro do vão)
  <nome>-dir.webp      folha direita
  <nome>-sombra.webp   sombra interna do vão (fica entre a foto da busca e as folhas)
e out/<nome>.json com a geometria das folhas em % da fachada, que o CSS usa.

Uso: python src/porta.py fachada 2400   |   python src/porta.py fachada-m 1100
"""
import json, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage

NOME, LARG = sys.argv[1], int(sys.argv[2])
fechada = Image.open(f'out/{NOME}.jpg').convert('RGB')
verde = np.asarray(Image.open(f'out/v5/{NOME}-verde.jpg').convert('RGB')).astype(int)
W, H = fechada.size
R, G, B = verde[..., 0], verde[..., 1], verde[..., 2]

# 1. máscara do vão: verde dominante, a maior região, sem furos, 2 px além do derrame de cor
m = (G > 150) & (G - R > 90) & (G - B > 90)
rot, n = ndimage.label(m)
m = rot == (np.argmax(ndimage.sum(m, rot, range(1, n + 1))) + 1)
m = ndimage.binary_closing(m, iterations=4)
m = ndimage.binary_fill_holes(m)
m = ndimage.binary_dilation(m, iterations=2)
ys, xs = np.where(m)
x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
# borda macia de ~1 px (o vão é desenhado por cima da foto da busca)
alfa = ndimage.gaussian_filter(m.astype(float), 0.7)

# 2. fresta entre as folhas: a coluna mais escura no miolo da porta fechada
f = np.asarray(fechada).astype(int)
cx = (x0 + x1) // 2
faixa = f[int(y0 + (y1 - y0) * .35):int(y0 + (y1 - y0) * .8), cx - 30:cx + 30].sum((0, 2))
fresta = cx - 30 + int(np.argmin(faixa))

# 3. sombra interna: escura junto ao batente, some em direção ao centro do vão
dist = ndimage.distance_transform_edt(m)
esp = (x1 - x0) * 0.09
sombra_a = np.clip(0.62 * np.exp(-dist / esp) + 0.12, 0, 1) * alfa
sombra = np.zeros((H, W, 4), np.uint8)
sombra[..., 0], sombra[..., 1], sombra[..., 2] = 46, 26, 22
sombra[..., 3] = (sombra_a * 255).astype(np.uint8)

def salva(img, nome, largura=None, q='80'):
    if largura: img = img.resize((largura, round(img.height * largura / img.width)), Image.LANCZOS)
    tmp = f'out/v5/_{nome}.png'; img.save(tmp)
    subprocess.run(['cwebp', '-q', q, '-alpha_q', '90', '-m', '6', '-quiet', tmp, '-o', f'assets/{nome}.webp'], check=True)
    return img.size

k = LARG / W
fach = fechada.convert('RGBA'); fach.putalpha(Image.fromarray(((1 - alfa) * 255).astype(np.uint8)))
print('fachada', salva(fach, NOME, LARG, '78'))
som = Image.fromarray(sombra).crop((x0, y0, x1, y1))
print('sombra', salva(som, f'{NOME}-sombra', round(som.width * k)))
folha_a = Image.fromarray((alfa * 255).astype(np.uint8))
for lado, (a, b) in (('esq', (x0, fresta)), ('dir', (fresta, x1))):
    fl = fechada.convert('RGBA').crop((a, y0, b, y1)); fl.putalpha(folha_a.crop((a, y0, b, y1)))
    print(lado, salva(fl, f'{NOME}-{lado}', round(fl.width * min(1, k * 1.4))))   # folhas um pouco mais nítidas: chegam perto da câmera

pct = lambda v, t: round(v / t * 100, 3)
geo = {'vao': {'left': pct(x0, W), 'top': pct(y0, H), 'width': pct(x1 - x0, W), 'height': pct(y1 - y0, H)},
       'esq': {'left': pct(x0, W), 'width': pct(fresta - x0, W)}, 'dir': {'left': pct(fresta, W), 'width': pct(x1 - fresta, W)},
       'centro': {'x': pct((x0 + x1) / 2, W), 'y': pct((y0 + y1) / 2, H)}}
json.dump(geo, open(f'out/{NOME}.json', 'w'), indent=1)
print(json.dumps(geo))
