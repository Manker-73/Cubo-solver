# Comprobación en Chromium real de las anclas de la portada (sesión «anclas y diagramas del Square-1»; opcional:
# Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-anclas.py            (debe pasar)
#   python scripts/comprobar-anclas.py sabotaje                     (quita el scroll-margin: debe FALLAR)
# A 360, 768 y 1280 px, en tema oscuro y claro, sin red, para #/puzzles, #/funciones y #/como-funciona:
#   - entrando con la URL que ya trae el ancla (recarga incluida);
#   - con cada enlace visible de la página a esa ancla (los de la cabecera y su menú del móvil, y los de la portada);
#   - la parte queda justo debajo de la cabecera fija (su borde de arriba entre el de abajo de la cabecera y 8 px más)
#     y su título se ve entero; la cabecera sigue fija (sticky, arriba del todo) y la herramienta (#/wca) no cambia.
# Capturas en docs/capturas/anclas-*.png (no se suben) y resumen en docs/capturas/anclas.json.
import asyncio, json, os, sys
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file:///' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/').lstrip('/')
OUT = os.path.join(RAIZ, 'docs/capturas')
ANCHOS = [360, 768, 1280]
TEMAS = ['oscuro', 'claro']
ANCLAS = ['puzzles', 'funciones', 'como-funciona']
SABOTAJE = len(sys.argv) > 1 and sys.argv[1] == 'sabotaje'

POSICION = """(id) => {
  const cab = document.querySelector('header.cabecera');
  const s = document.getElementById(id);
  const t = s.querySelector('h2');
  return { cab: cab.getBoundingClientRect().bottom, cabTop: cab.getBoundingClientRect().top, pos: getComputedStyle(cab).position,
           y: s.getBoundingClientRect().top, titulo: t ? t.getBoundingClientRect().top : null, scroll: scrollY,
           foco: document.activeElement && document.activeElement.id, margen: getComputedStyle(s).scrollMarginTop };
}"""
QUIETO = """async () => { let y = -1; while (y !== scrollY) { y = scrollY; await new Promise((r) => setTimeout(r, 150)); } }"""


def mal(p):
    """None si la parte queda bien bajo la cabecera; si no, el motivo."""
    if p['pos'] != 'sticky' or abs(p['cabTop']) > 0.5:
        return f'la cabecera ya no está fija arriba ({p["pos"]}, top {p["cabTop"]})'
    if not (p['cab'] - 1 <= p['y'] <= p['cab'] + 8):
        return f'la parte empieza en y = {p["y"]:.0f} y la cabecera acaba en {p["cab"]:.0f}'
    if p['titulo'] is not None and p['titulo'] < p['cab']:
        return 'el título queda tapado por la cabecera'
    return None


async def main():
    os.makedirs(OUT, exist_ok=True)
    resumen = {'casos': [], 'fallos': []}
    fallos = resumen['fallos']
    async with async_playwright() as pw:
        chrome = os.environ.get('CHROME') or next((c for c in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome'] if os.path.exists(c)), None)
        nav = await pw.chromium.launch(executable_path=chrome) if chrome else await pw.chromium.launch()
        for ancho in ANCHOS:
            for tema in TEMAS:
                movil = ancho < 700
                ctx = await nav.new_context(viewport={'width': ancho, 'height': 740 if movil else 860}, is_mobile=movil, has_touch=movil)
                errores, red = [], []
                await ctx.route('**/*', lambda r: (r.continue_() if r.request.url.startswith(('file:', 'data:', 'blob:')) else (red.append(r.request.url), r.abort())))
                await ctx.add_init_script(f"try {{ localStorage.setItem('cubo-solver:tema', '{tema}'); }} catch (e) {{}}")
                if SABOTAJE:
                    await ctx.add_init_script("document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#puzzles, #funciones, #como-funciona { scroll-margin-top: 0 !important; }'; document.head.append(s); });")
                pag = await ctx.new_page()
                pag.on('pageerror', lambda e: errores.append(str(e)))
                pag.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
                clave = f'{ancho}-{tema}'
                # 1) entrando con la URL que ya trae el ancla
                for ancla in ANCLAS:
                    await pag.goto(f'{BASE}#/{ancla}')
                    await pag.wait_for_function(f"() => document.activeElement && document.activeElement.id === '{ancla}'")
                    await pag.evaluate(QUIETO)
                    p = await pag.evaluate(POSICION, ancla)
                    resumen['casos'].append({'caso': f'{clave} URL #/{ancla}', **p})
                    m = mal(p)
                    if m: fallos.append(f'{clave} URL #/{ancla}: {m}')
                    if ancla == 'funciones' and tema == 'oscuro':
                        await pag.screenshot(path=f'{OUT}/anclas-{ancho}-url-funciones.png')
                # 2) cada enlace visible de la página a cada ancla, desde arriba y desde otra ancla
                await pag.goto(f'{BASE}#/')
                await pag.wait_for_selector('#secciones-disponibles a')
                for ancla in ANCLAS:
                    enlaces = pag.locator(f'a[href="#/{ancla}"]:visible')
                    n = await enlaces.count()
                    if n == 0: fallos.append(f'{clave}: ningún enlace visible a #/{ancla}')
                    for i in range(n):
                        await pag.evaluate('() => scrollTo(0, document.documentElement.scrollHeight)' if i % 2 else '() => scrollTo(0, 0)')
                        await enlaces.nth(i).scroll_into_view_if_needed()
                        await enlaces.nth(i).click()
                        await pag.wait_for_function(f"() => document.activeElement && document.activeElement.id === '{ancla}'")
                        await pag.evaluate(QUIETO)
                        p = await pag.evaluate(POSICION, ancla)
                        resumen['casos'].append({'caso': f'{clave} enlace {i} #/{ancla}', **p})
                        m = mal(p)
                        if m: fallos.append(f'{clave} enlace {i} a #/{ancla}: {m}')
                    if ancla == 'como-funciona' and tema == 'claro':
                        await pag.screenshot(path=f'{OUT}/anclas-{ancho}-enlace-como.png')
                # 3) la herramienta sigue igual: cabecera no fija y la página arriba
                await pag.goto(f'{BASE}#/wca')
                await pag.wait_for_selector('#herramienta:not([hidden])')
                h = await pag.evaluate("() => ({ pos: getComputedStyle(document.querySelector('header.cabecera')).position, scroll: scrollY, ancho: document.documentElement.scrollWidth })")
                if h['pos'] == 'sticky' or h['scroll'] != 0: fallos.append(f'{clave} #/wca: cabecera o scroll cambiados ({h})')
                if h['ancho'] > ancho: fallos.append(f'{clave} #/wca: scroll horizontal')
                if errores: fallos.append(f'{clave}: errores en consola {errores[:3]}')
                if red: fallos.append(f'{clave}: peticiones de red {red[:3]}')
                await ctx.close()
        await nav.close()
    with open(f'{OUT}/anclas.json', 'w', encoding='utf-8') as f:
        json.dump(resumen, f, ensure_ascii=False, indent=1)
    print(f'{len(resumen["casos"])} casos', '(SABOTAJE)' if SABOTAJE else '')
    print('FALLOS:' if fallos else 'Todo bien.', *fallos[:30], sep='\n  ')
    sys.exit(1 if fallos else 0)

asyncio.run(main())
