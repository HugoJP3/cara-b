#!/usr/bin/env python3
"""Abre Cara B en este ordenador, sin GitHub ni servidores ajenos. Solo escucha en local."""
import functools, http.server, json, pathlib, subprocess, sys, threading, time, webbrowser
AQUI = pathlib.Path(__file__).resolve().parent; PUERTO = 8765

class Web(http.server.SimpleHTTPRequestHandler):
    # Fijado aquí: en algunos Windows el registro dice que un .js es texto y el navegador lo rechaza.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8'}
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()

def toca():
    try:
        e = json.loads((AQUI / 'datos/estado.json').read_text('utf8')); hace = time.time() - time.mktime(time.strptime(e['act'], '%Y-%m-%dT%H:%M'))
        return hace > (1200 if e.get('faltan') else 6 * 3600)
    except Exception: return True

def lector():
    while True:
        if toca(): subprocess.run([sys.executable, str(AQUI / 'recolector/recoger.py')], cwd=AQUI)
        time.sleep(300)

if __name__ == '__main__':
    url = f'http://localhost:{PUERTO}/'
    try: s = http.server.ThreadingHTTPServer(('127.0.0.1', PUERTO), functools.partial(Web, directory=str(AQUI)))
    except OSError: webbrowser.open(url); sys.exit('Ya estaba abierta.')
    threading.Thread(target=lector, daemon=True).start()
    print(f'Cara B en {url}\nLa página se actualiza sola: primero la prensa, luego las prácticas y al final los planes.\nCierra esta ventana para apagarla.')
    threading.Timer(.8, webbrowser.open, [url]).start()
    try: s.serve_forever()
    except KeyboardInterrupt: pass
