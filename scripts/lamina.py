"""Convierte una lámina (dibujo sobre fondo blanco) en WebP con transparencia, para que se vea pintada sobre el papel.

Una lámina:      python3 scripts/lamina.py lamina.png www/img/postura.webp --ancho 900
Hoja de 3 x 2:   python3 scripts/lamina.py hoja.png www/img/cap --hoja 3x2 comprar cuidado afinar cuerdas-aire lectura-1 primeros-dedos
"""
import argparse, pathlib
import numpy as np
from PIL import Image


def transparente(img):
    """Quita el blanco: cada color queda igual sobre blanco y se mezcla con el papel debajo."""
    a = np.asarray(img.convert('RGB'), np.float32) / 255
    a = np.clip(a / 0.985, 0, 1)                      # el casi blanco pasa a blanco
    alfa = 1 - a.min(axis=2, keepdims=True)
    color = np.where(alfa > 0, (a - (1 - alfa)) / np.maximum(alfa, 1e-4), 0)
    return Image.fromarray((np.concatenate([color, alfa], 2) * 255).round().astype('uint8'), 'RGBA')


def recorta(img, margen=0.03):
    tinta = np.asarray(img.convert('RGB')).min(axis=2) < 236
    f = np.where(tinta.sum(1) > 2)[0]; c = np.where(tinta.sum(0) > 2)[0]
    if not len(f) or not len(c): raise SystemExit('celda vacía')
    m = int(max(img.size) * margen)
    return img.crop((max(0, c[0] - m), max(0, f[0] - m), min(img.width, c[-1] + m), min(img.height, f[-1] + m)))


def guarda(img, destino, ancho):
    img = transparente(img)
    img.thumbnail((ancho, ancho), Image.LANCZOS)
    destino.parent.mkdir(parents=True, exist_ok=True)
    img.save(destino, 'WEBP', quality=82, alpha_quality=90, method=6)
    print(destino, img.size, destino.stat().st_size // 1024, 'KB')


p = argparse.ArgumentParser()
p.add_argument('origen'); p.add_argument('destino'); p.add_argument('nombres', nargs='*')
p.add_argument('--hoja'); p.add_argument('--ancho', type=int, default=640); p.add_argument('--completa', action='store_true')
o = p.parse_args()
im = Image.open(o.origen)
if o.hoja:
    cols, filas = map(int, o.hoja.split('x'))
    w, h = im.width / cols, im.height / filas
    for n, nombre in enumerate(o.nombres):
        if nombre == '-': continue
        x, y = n % cols, n // cols
        guarda(recorta(im.crop((round(x * w), round(y * h), round((x + 1) * w), round((y + 1) * h)))), pathlib.Path(o.destino) / f'{nombre}.webp', o.ancho)
else:
    guarda(im if o.completa else recorta(im), pathlib.Path(o.destino), o.ancho)
