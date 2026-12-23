# La app en los tres sitios donde se usa, en Chromium real (sesión «carga más rápida»; Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-entornos.py            (SOLO=pages/escritorio/dark: una combinación; ENTORNOS=file,pages: solo
#   esos; PUERTO=8791: otro puerto, para lanzar varias partes a la vez)
# Entornos:
#   pages      dist/pages/ (la versión de GitHub Pages en varios ficheros, sesión «carga con caché») servida como
#              Pages (scripts/servidor-pages.mjs: gzip, caché); el Worker se crea con la URL del script
#   file       dist/index.html abierto desde el disco (file://, como con doble clic)
#   sinworker  como pages, pero sin Web Workers (window.Worker no existe): todo en el hilo principal
# En cada uno (escritorio 1280 / móvil 390 táctil × oscuro / claro): portada → un puzzle de cada sección
# (WCA 3x3, Bandaged 3x3, Cuboids 2x2x3 Tower, Shape Mods Mirror Blocks) → Nuevo scramble → Cargar → Resolver →
# reproducir (un paso y ⇥) → «Resuelto» de verdad. Comprueba dónde se calcula (Worker o hilo principal),
# sin errores de consola ni scroll horizontal.
import asyncio, json, os, subprocess, sys, time
from playwright.async_api import async_playwright
from esperas import HERRAMIENTA_LISTA, fotogramas, ir as navegar, ir_hash, solucion

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(RAIZ, 'dist')
CHROME = os.environ.get('CHROME') or next((c for c in [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(c)), None)
DISPOSITIVOS = [
    ('escritorio', dict(viewport={'width': 1280, 'height': 860})),
    ('movil', dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)),
]
RECORRIDO = [('#/wca/3x3', '3x3'), ('#/bandaged', '3x3'), ('#/cuboides/2x2x3', '2x2x3'), ('#/shapemods/mirror', 'mirror')]
LISTO = HERRAMIENTA_LISTA
P_PAGES = int(os.environ.get('PUERTO', 8781))


async def pulsar(pg, sel, tactil):
    loc = pg.locator(sel).first
    await loc.scroll_into_view_if_needed()
    if tactil: await loc.tap()
    else: await loc.click()


async def comprobar(b, entorno, dispositivo, opts, tema, fallos, resumen):
    clave = f'{entorno}/{dispositivo}/{tema}'
    ctx = await b.new_context(**opts)
    guardado = 'claro' if tema == 'light' else 'oscuro'
    init = f"try {{ localStorage.setItem('cubo-solver:tema', '{guardado}'); }} catch (e) {{}}"
    if entorno == 'sinworker': init += " try { delete window.Worker; window.Worker = undefined; } catch (e) {}"
    await ctx.add_init_script(init)
    pg = await ctx.new_page()
    errores = []
    pg.on('pageerror', lambda e: errores.append(str(e)))
    pg.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
    tactil = bool(opts.get('has_touch'))
    base = {'pages': f'http://127.0.0.1:{P_PAGES}/', 'sinworker': f'http://127.0.0.1:{P_PAGES}/',
            'file': 'file:///' + os.path.join(DIST, 'index.html').replace('\\', '/').lstrip('/')}[entorno]
    t0 = time.time()
    await navegar(pg, base + '#/')
    await pg.wait_for_selector('a.tarjeta-seccion')
    info = await pg.evaluate("() => ({ tema: document.documentElement.dataset.theme, modo: (document.getElementById('modo-calculo') || {}).textContent || '' })")
    datos = {'portada_s': round(time.time() - t0, 2)}
    if info['tema'] != tema: fallos.append(f'{clave}: tema {info["tema"]}')
    for hash_, pid in RECORRIDO:
        await ir_hash(pg, hash_)
        await pg.wait_for_function(f"() => window.cuboSolver && window.cuboSolver.estado().puzzle === {json.dumps(pid)}")
        await pg.wait_for_function(LISTO)
        await pulsar(pg, '#nuevo', tactil)
        await pg.wait_for_function(LISTO)
        await pulsar(pg, '#cargar', tactil)
        await pulsar(pg, '#resolver', tactil)
        await solucion(pg)
        err = await pg.evaluate("() => { const e = document.querySelector('#mensajes .mensaje.error'); return e && document.getElementById('mensajes').textContent; }")
        if err: fallos.append(f'{clave} {hash_}: {err}'); continue
        await pulsar(pg, '#r-adelante', tactil)
        await fotogramas(pg, 27)
        await pulsar(pg, '#r-fin', tactil)
        await pg.wait_for_function("/Resuelto/.test(document.getElementById('paso').textContent)")
        if not await pg.evaluate('window.cuboSolver.resuelto()'): fallos.append(f'{clave} {hash_}: no queda resuelto')
        datos[hash_] = await pg.evaluate("document.querySelectorAll('#movs li').length")
    modo = await pg.evaluate("() => (document.getElementById('modo-calculo') || {}).textContent || ''")
    datos['modo'] = 'worker' if 'Web Worker' in modo else ('hilo principal' if 'hilo principal' in modo else modo)
    quiero = 'hilo principal' if entorno == 'sinworker' else 'worker'
    if datos['modo'] != quiero: fallos.append(f'{clave}: calcula en «{modo}» (se esperaba {quiero})')
    if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal')
    if errores: fallos.append(f'{clave}: errores de consola {errores[:3]}')
    resumen[clave] = datos
    print(clave, json.dumps(datos, ensure_ascii=False), flush=True)
    await ctx.close()


async def main():
    solo = os.environ.get('SOLO')
    entornos = (os.environ.get('ENTORNOS') or 'pages,file,sinworker').split(',')
    srv = subprocess.Popen(['node', os.path.join(RAIZ, 'scripts/servidor-pages.mjs'), os.path.join(DIST, 'pages'), str(P_PAGES)], stdout=subprocess.PIPE)
    assert b'sirviendo' in srv.stdout.readline(), f'no arranca el servidor en {P_PAGES} (¿puerto ocupado?)'
    fallos, resumen = [], {}
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            for entorno in entornos:
                for dispositivo, opts in DISPOSITIVOS:
                    for tema in ('dark', 'light'):
                        if solo and solo != f'{entorno}/{dispositivo}/{tema}': continue
                        try:
                            await comprobar(b, entorno, dispositivo, opts, tema, fallos, resumen)
                        except Exception as e:
                            fallos.append(f'{entorno}/{dispositivo}/{tema}: excepción {str(e)[:300]}')
                            print('EXCEPCIÓN', entorno, dispositivo, tema, str(e)[:300], flush=True)
            await b.close()
    finally:
        srv.terminate()
    print('fallos:', fallos or 'ninguno')
    sys.exit(1 if fallos else 0)

asyncio.run(main())
