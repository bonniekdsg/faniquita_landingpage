import sys, glob, re
from PIL import Image, ImageDraw
pre, out, cols = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 3
fs = sorted(glob.glob(pre + '-*.jpg'), key=lambda f: float(re.search(r'-([\d_]+)\.jpg$', f).group(1).replace('_', '.')))
ims = [Image.open(f) for f in fs]; tw = 640; th = round(ims[0].height * tw / ims[0].width)
rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * (tw + 8), rows * (th + 8)), 'black')
for k, (im, f) in enumerate(zip(ims, fs)):
    x, y = (k % cols) * (tw + 8), (k // cols) * (th + 8)
    S.paste(im.resize((tw, th)), (x, y)); ImageDraw.Draw(S).text((x + 6, y + 6), re.search(r'-([\d_]+)\.jpg$', f).group(1), fill='red')
S.save(out, quality=80); print(S.size)
