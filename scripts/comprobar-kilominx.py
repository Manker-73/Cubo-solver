# Comprobación en Chromium real del Kilominx (sesión «Kilominx»; Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-kilominx.py
# (CHROME=ruta del ejecutable; por defecto el Chrome instalado.)
#
# En escritorio 1280 / móvil 390 (táctil, CPU ×4) × oscuro / claro × 3D / 2D:
#   - portada: la tarjeta «Otros» es un enlace con el Kilominx y «más pronto»; un toque la abre y el selector lleva al Kilominx;
#   - Kilominx: Nuevo scramble, Cargar, Resolver, reproducir (en 3D: capturas a mitad de giro) y hasta «Resuelto»; la solución deja el puzzle resuelto;
#   - pintar: un toque con otro color en una pegatina (2D: en la red; 3D: en el modelo) cambia el estado y el
#     validador lo rechaza con un mensaje;
#   - tiempos (tablas, scramble, solución) y fps de la vista 3D mientras se reproduce (móvil: CPU ×4);
#   - sin errores de consola ni scroll horizontal, tema pedido de verdad.
# «Colocar piezas»: scripts/comprobar-colocar.py (PUZZLES=kilominx). Capturas en docs/capturas/kilominx-*.
import asyncio, json, os, sys, time
from playwright.async_api import async_playwright
from esperas import caja_de, HERRAMIENTA_LISTA, asentar, cumple, esperar, fotogramas, ir, solucion

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file:///' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/').lstrip('/')
OUT = os.path.join(RAIZ, 'docs/capturas')
CHROME = os.environ.get('CHROME') or next((c for c in [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(c)), None)
DISPOSITIVOS = [
    ('escritorio', dict(viewport={'width': 1280, 'height': 860}), 1),
    ('movil', dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True), 4),
]
LISTO = HERRAMIENTA_LISTA


async def pulsar(pg, sel, tactil):
    loc = pg.locator(sel).first
    await loc.scroll_into_view_if_needed()
    if tactil: await loc.tap()
    else: await loc.click()


async def comprobar(b, dispositivo, opts, cpu, tema, modo, errores, fallos, resumen):
    clave = f'{dispositivo}/{tema}/{modo}'
    ctx = await b.new_context(**opts)
    guardado = 'claro' if tema == 'light' else 'oscuro'
    await ctx.add_init_script(f"""try {{ localStorage.setItem('cubo-solver:tema', '{guardado}');
      localStorage.setItem('cubo-solver:modo3d', JSON.stringify({{ previa: '{modo}', edicion: '{modo}', solucion: '{modo}' }})); }} catch (e) {{}}""")
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e, c=clave: errores.append(f'{c}: {e}'))
    pg.on('console', lambda m, c=clave: errores.append(f'{c}: {m.text}') if m.type == 'error' else None)
    if cpu > 1:
        cdp = await ctx.new_cdp_session(pg)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
    tactil = bool(opts.get('has_touch'))
    datos = {}
    await ir(pg, BASE + '#/')
    await pg.wait_for_selector('a.tarjeta-seccion[href="#/otros"]')
    tarjeta = await pg.evaluate("""() => { const a = document.querySelector('a.tarjeta-seccion[href="#/otros"]'); const art = a.closest('article') || a;
      return { texto: art.textContent, tema: document.documentElement.dataset.theme, bloqueadas: [...document.querySelectorAll('.tarjeta-bloqueada .nombre')].map((x) => x.textContent) }; }""")
    if tarjeta['tema'] != tema: fallos.append(f'{clave}: tema {tarjeta["tema"]}')
    if 'Kilominx' not in tarjeta['texto'] or 'más pronto' not in tarjeta['texto']: fallos.append(f'{clave}: tarjeta {tarjeta["texto"]}')
    if 'Otros' in tarjeta['bloqueadas']: fallos.append(f'{clave}: Otros sigue bloqueada')
    if modo == '3d':
        await pg.locator('a.tarjeta-seccion[href="#/otros"]').scroll_into_view_if_needed()
        await pg.screenshot(path=f'{OUT}/kilominx-portada-{dispositivo}-{tema}.jpg', quality=70, type='jpeg')
    t0 = time.time()
    await pulsar(pg, 'a.tarjeta-seccion[href="#/otros"]', tactil)
    await pg.wait_for_function("() => window.cuboSolver && window.cuboSolver.estado().puzzle === 'clover' && location.hash.startsWith('#/otros')")
    t0 = time.time()
    await pulsar(pg, '#selector .chip:has-text("Kilominx")', tactil)
    await pg.wait_for_function("() => window.cuboSolver.estado().puzzle === 'kilominx' && location.hash === '#/otros/kilominx'")
    await pg.wait_for_function(LISTO)
    datos['primerScramble_s'] = round(time.time() - t0, 1)
    t0 = time.time()
    await pulsar(pg, '#nuevo', tactil)
    await pg.wait_for_function(LISTO)
    datos['scramble_s'] = round(time.time() - t0, 2)
    datos['scramble'] = len((await pg.text_content('#scramble')).split())
    await pulsar(pg, '#cargar', tactil)
    t0 = time.time()
    await pulsar(pg, '#resolver', tactil)
    await solucion(pg)
    datos['resolver_s'] = round(time.time() - t0, 2)
    err = await pg.evaluate("() => { const e = document.querySelector('#mensajes .mensaje.error'); return e && document.getElementById('mensajes').textContent; }")
    if err:
        fallos.append(f'{clave}: {err}'); await ctx.close(); return
    datos['solucion'] = await pg.evaluate("document.querySelectorAll('#movs li').length")
    # reproducir: en 3D, capturas a mitad del primer giro y fps
    if modo == '3d':
        await pg.evaluate("cuboSolver.vista3D('editor').reiniciarEstadisticas()")
    await pg.locator('#panel-resolver').scroll_into_view_if_needed()
    await pulsar(pg, '#r-play', tactil)
    if modo == '3d':
        for k in range(4):
            await fotogramas(pg, 4)
            if (dispositivo, tema) in (('escritorio', 'dark'), ('movil', 'light')) or k == 1:
                await pg.locator('#vista3d-editor').screenshot(path=f'{OUT}/kilominx-giro-{dispositivo}-{tema}-{k}.png')
        await fotogramas(pg, 150)
        datos['fps'] = await pg.evaluate("(() => { const s = cuboSolver.vista3D('editor').estadisticas(); return s && { fps: Math.round(s.fps), fpsP5: Math.round(s.fpsP5), msMax: Math.round(s.msMax), fotogramas: s.fotogramas }; })()")
    else:
        await fotogramas(pg, 48)
        await pg.locator('#panel-resolver').screenshot(path=f'{OUT}/kilominx-2d-{dispositivo}-{tema}.jpg', quality=80, type='jpeg')
    await pulsar(pg, '#r-fin', tactil)
    await pg.wait_for_function("/Resuelto/.test(document.getElementById('paso').textContent)")
    if not await pg.evaluate('window.cuboSolver.resuelto()'): fallos.append(f'{clave}: la solución no deja el puzzle resuelto')
    # pintar una pegatina con otro color: cambia el estado y el validador lo rechaza
    await pulsar(pg, '#resetear', tactil)
    await asentar(pg)
    antes = await pg.evaluate('JSON.stringify(cuboSolver.editor())')
    await pulsar(pg, '#paleta button.color >> nth=3', tactil)
    if modo == '3d':
        caja = await caja_de(pg, pg.locator('#vista3d-editor canvas'))
        pos = {'x': caja['width'] * 0.5, 'y': caja['height'] * 0.42}
        if tactil: await pg.locator('#vista3d-editor canvas').tap(position=pos)
        else: await pg.locator('#vista3d-editor canvas').click(position=pos)
    else:
        el = pg.locator('#editor svg polygon.pegatina >> nth=10')
        await el.scroll_into_view_if_needed()
        if tactil: await el.tap()
        else: await el.click()
    await cumple(pg, "(a) => JSON.stringify(cuboSolver.editor()) !== a", antes)
    despues = await pg.evaluate('JSON.stringify(cuboSolver.editor())')
    datos['pintar'] = antes != despues
    if antes == despues: fallos.append(f'{clave}: pintar no cambió el estado')
    else:
        await pulsar(pg, '#resolver', tactil)
        await esperar(pg, "document.querySelector('#mensajes .mensaje.error')")
        msg = await pg.evaluate("document.getElementById('mensajes').textContent")
        datos['mensajePintar'] = msg[:140]
        if 'debería haber 5' not in msg:
            fallos.append(f'{clave}: tras pintar mal no sale el rechazo ({msg[:120]})')
    if modo == '3d' and (dispositivo, tema) == ('escritorio', 'light'):
        await pg.locator('#vista3d-editor').screenshot(path=f'{OUT}/kilominx-pintado-{dispositivo}-{tema}.png')
    if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal')
    resumen[clave] = datos
    print(clave, json.dumps(datos, ensure_ascii=False), flush=True)
    await ctx.close()


async def main():
    os.makedirs(OUT, exist_ok=True)
    errores, fallos, resumen = [], [], {}
    solo = os.environ.get('SOLO')  # una sola combinación, p. ej. SOLO=movil/dark/3d
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for dispositivo, opts, cpu in DISPOSITIVOS:
            for tema in ('dark', 'light'):
                for modo in ('3d', '2d'):
                    if solo and solo != f'{dispositivo}/{tema}/{modo}': continue
                    try:
                        await comprobar(b, dispositivo, opts, cpu, tema, modo, errores, fallos, resumen)
                    except Exception as e:
                        fallos.append(f'{dispositivo}/{tema}/{modo}: excepción {e}')
                        print('EXCEPCIÓN', dispositivo, tema, modo, e, flush=True)
        await b.close()
    with open(os.path.join(OUT, f"kilominx-resumen{'-' + solo.replace('/', '-') if solo else ''}.json"), 'w', encoding='utf-8') as f: json.dump(resumen, f, ensure_ascii=False, indent=1)
    print('errores de consola:', errores or 'ninguno')
    print('fallos:', fallos or 'ninguno')
    sys.exit(1 if errores or fallos else 0)

asyncio.run(main())
