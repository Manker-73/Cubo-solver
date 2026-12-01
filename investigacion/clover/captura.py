# Capturas del prototipo de dibujo (Chromium real con Playwright, WebGL por software).
# Uso: node investigacion/clover/escenas.mjs && python investigacion/clover/captura.py
# Deja los PNG en investigacion/clover/capturas/.
import os, pathlib, sys
from playwright.sync_api import sync_playwright

CHROME = os.environ.get('CHROME') or next((c for c in [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(c)), None)
base = pathlib.Path(__file__).parent
out = base / 'capturas'; out.mkdir(exist_ok=True)
escenas = ['resuelto', 'mitad-180', 'jumbling-UFp', 'jumbling-UFp-FR-mitad', 'jumbling-UFp-FR', 'mezcla-jumbling']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 640, 'height': 640})
    errores = []
    pg.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errores.append(str(e)))
    for e in escenas:
        pg.goto((base / 'dibujo' / 'index.html').as_uri() + f'?esc={e}')
        pg.wait_for_function('document.title === "listo"', timeout=60000)
        pg.screenshot(path=str(out / f'{e}.png'))
        print('captura', e)
    b.close()
    if errores:
        print('ERRORES:', errores); sys.exit(1)
