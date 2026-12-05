# Deixa os PNGs de assets/ menores sem mudar nenhum pixel (paleta quando cabe em 256 cores, compressão máxima).
# Uso: python3 tools/otimizar-png.py   (depois atualize os sha12 do spritecook-assets.json, se quiser)
import glob, os, io
from PIL import Image
antes = depois = 0
for f in sorted(glob.glob('assets/*.png')) + sorted(glob.glob('assets/decor/*.png')):
    a = os.path.getsize(f)
    im = Image.open(f); im.load(); rgba = im.convert('RGBA')
    opcoes = []
    cores = rgba.getcolors(256)
    if cores is not None:
        q = rgba.quantize(colors=len(cores), method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        if q.convert('RGBA').tobytes() == rgba.tobytes():
            b = io.BytesIO(); q.save(b, 'PNG', optimize=True); opcoes.append(b.getvalue())
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); opcoes.append(b.getvalue())
    melhor = min(opcoes, key=len)
    if len(melhor) < a:
        chk = Image.open(io.BytesIO(melhor)).convert('RGBA').tobytes()
        assert chk == rgba.tobytes(), f
        open(f, 'wb').write(melhor)
    antes += a; depois += min(a, len(melhor))
print('PNG: %.0f KB -> %.0f KB' % (antes / 1024, depois / 1024))
