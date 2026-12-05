import sys, struct, zlib
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
W, H = im.size
CEL, COLS = 4, 370
sx, sy = W / (COLS * CEL), None
px = im.load()
LV = [0, 85, 170, 255]
def nivel(v):
    return min(range(4), key=lambda i: abs(LV[i] - v))
linhas = H // CEL
bits = []
for r in range(linhas):
    for c in range(COLS):
        x = int((c * CEL + CEL / 2) * sx); y = int((r * CEL + CEL / 2) * sx)
        if x >= W or y >= H: continue
        R, G, B = px[x, y]
        for v in (nivel(R), nivel(G), nivel(B)):
            bits += [(v >> 1) & 1, v & 1]
dados = bytearray()
for i in range(0, len(bits) - 7, 8):
    b = 0
    for k in range(8): b = (b << 1) | bits[i + k]
    dados.append(b)
tam, crc = struct.unpack('>II', dados[:8])
zipb = bytes(dados[8:8 + tam])
ok = (zlib.crc32(zipb) & 0xffffffff) == crc
print('tamanho', tam, 'crc esperado', hex(crc), 'crc lido', hex(zlib.crc32(zipb) & 0xffffffff), 'OK' if ok else 'FALHOU')
open(sys.argv[2], 'wb').write(zipb)
