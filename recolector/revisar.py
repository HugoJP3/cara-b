#!/usr/bin/env python3
"""Aduana de Cara B: de lo que ha leído el recolector solo pasa lo que es un dato.
Uso: revisar.py <datos leídos> <datos publicados>. Lo que no cuadre se queda fuera y sigue publicado lo anterior."""
import json, pathlib, re, shutil, sys

de, a = map(pathlib.Path, sys.argv[1:3])
JSON = 'estado fichas lugares noticias planes practicas radios reparadas'.split()
FIRMAS = dict(png=b'\x89PNG', jpg=b'\xff\xd8\xff', ico=b'\x00\x00\x01\x00', gif=b'GIF8', webp=b'RIFF')

def mirar(o, hondo=0):
    """Solo textos, números y listas; ningún enlace que no sea https y ninguna etiqueta que ejecute algo."""
    if hondo > 12: raise ValueError('demasiado anidado')
    if isinstance(o, dict):
        for k, v in o.items():
            if k in ('u', 'i') and isinstance(v, str) and v and not re.match(r'https://[^\s"\'<>]+$', v): raise ValueError(f'enlace raro: {v[:60]!r}')
            mirar(v, hondo + 1)
    elif isinstance(o, list):
        for v in o: mirar(v, hondo + 1)
    elif isinstance(o, str) and re.search(r'<\s*(script|iframe|object|embed|svg|img)\b|javascript:', o, re.I): raise ValueError(f'texto raro: {o[:60]!r}')

def pasa(f, tope):
    if f.is_symlink() or not f.is_file(): raise ValueError('no es un archivo normal')
    if not 0 < f.stat().st_size <= tope: raise ValueError(f'tamaño raro: {f.stat().st_size}')

fuera = 0; a.mkdir(exist_ok=True); (a / 'iconos').mkdir(exist_ok=True)
for n in JSON:
    f = de / (n + '.json')
    if not f.exists(): continue
    try:
        pasa(f, 5_000_000); o = json.loads(f.read_text('utf8'))
        if not isinstance(o, dict): raise ValueError('no tiene la forma esperada')
        if n in ('noticias', 'planes', 'practicas'): mirar(o)
        shutil.copyfile(f, a / f.name)
    except Exception as e: fuera += 1; print(f'{f.name}: no pasa ({e}); se queda el anterior')
for f in sorted((de / 'iconos').glob('*')) if (de / 'iconos').is_dir() else []:
    try:
        m = re.fullmatch(r'[a-z0-9-]{1,90}\.(png|jpg|ico|gif|webp)', f.name)
        if not m: raise ValueError('nombre raro')
        pasa(f, 300_000)
        if not f.read_bytes().startswith(FIRMAS[m[1]]): raise ValueError('no es la imagen que dice')
        shutil.copyfile(f, a / 'iconos' / f.name)
    except Exception as e: fuera += 1; print(f'{f.name}: no pasa ({e})')
print('Revisado:', 'todo en orden' if not fuera else f'{fuera} archivo(s) se han quedado fuera')
