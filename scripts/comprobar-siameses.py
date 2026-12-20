# Comprobación en Chromium real de Siamese Cubes (sesión «Siamese Cubes»; Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-siameses.py
# (CHROME=ruta del ejecutable; por defecto el Chrome instalado.)
#
# En 360 (táctil, CPU ×4), 768 y 1280 px × oscuro / claro:
#   - portada: la tarjeta «Siamese Cubes» (turquesa, con el Siamese 3 y el Siamese 6) abre #/siameses;
#   - Siamese 3 en 3D y Siamese 6 en 2D: Nuevo scramble, Cargar, Resolver (con su progreso), reproducir hasta
#     «Resuelto» (la solución deja el puzzle resuelto), la línea de ayuda de la notación y pintar una pegatina con otro
#     color (el validador lo rechaza);
#   - «Cancelar» mientras se busca la solución (escritorio): para la búsqueda y la app sigue funcionando;
#   - tiempos (tablas, scramble, solución) y fps de la vista 3D;
#   - sin errores de consola ni scroll horizontal, tema pedido de verdad.
# Capturas y resumen en docs/capturas/siameses-* (no se suben).
import asyncio, json, os, re, sys, time, traceback
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file:///' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/').lstrip('/')
OUT = os.path.join(RAIZ, 'docs/capturas')
CHROME = os.environ.get('CHROME') or next((c for c in [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(c)), None)
DISPOSITIVOS = [
    ('360', dict(viewport={'width': 360, 'height': 780}, device_scale_factor=2, is_mobile=True, has_touch=True), 4),
    ('768', dict(viewport={'width': 768, 'height': 1024}), 1),
    ('1280', dict(viewport={'width': 1280, 'height': 860}), 1),
]
LISTO = "() => window.cuboSolver && document.getElementById('scramble').textContent.length > 0 && !document.getElementById('scramble').classList.contains('generando') && !document.getElementById('cargar').disabled"
TARJETA = 'a.tarjeta-seccion[href="#/siameses"]'


async def pulsar(pg, sel, tactil):
    loc = pg.locator(sel).first
    await loc.scroll_into_view_if_needed()
    if tactil: await loc.tap()
    else: await loc.click()


async def puzzle(pg, clave, dispositivo, tema, id_, modo, tactil, fallos, datos):
    # (el modo 3D/2D se lee al cargar: se guarda y se recarga la página ya en el puzzle)
    await pg.evaluate(f"localStorage.setItem('cubo-solver:modo3d', JSON.stringify({{ previa: '{modo}', edicion: '{modo}', solucion: '{modo}' }})); location.hash = '#/siameses/{id_}'")
    await pg.reload()
    await pg.wait_for_function(f"() => window.cuboSolver && window.cuboSolver.estado().puzzle === '{id_}'", timeout=60000)
    t0 = time.time()
    await pg.wait_for_function(LISTO, timeout=240000)
    d = {'primerScramble_s': round(time.time() - t0, 1)}
    t0 = time.time()
    await pulsar(pg, '#nuevo', tactil)
    await pg.wait_for_function(LISTO, timeout=240000)
    d['scramble_s'] = round(time.time() - t0, 2)
    d['scramble'] = len((await pg.text_content('#scramble')).split())
    texto = await pg.evaluate("document.body.innerText")
    m = re.search(r'Tablas de (?:' + id_.replace('siamese', 'Siamese ') + r') generadas en (\d+) ms', texto)
    if m: d['tablas_ms'] = int(m.group(1))
    if 'llevan una b delante' not in texto: fallos.append(f'{clave} {id_}: no se ve la ayuda de la notación')
    await pg.screenshot(path=f'{OUT}/siameses-{id_}-{dispositivo}-{tema}.jpg', quality=70, type='jpeg', full_page=False)
    await pulsar(pg, '#cargar', tactil)
    t0 = time.time()
    await pulsar(pg, '#resolver', tactil)
    await pg.wait_for_function("!document.getElementById('solucion').hidden || document.querySelector('#mensajes .mensaje.error')", timeout=240000)
    d['resolver_s'] = round(time.time() - t0, 2)
    err = await pg.evaluate("() => { const e = document.querySelector('#mensajes .mensaje.error'); return e && document.getElementById('mensajes').textContent; }")
    if err:
        fallos.append(f'{clave} {id_}: {err}'); return
    d['solucion'] = await pg.evaluate("document.querySelectorAll('#movs li').length")
    d['fases'] = await pg.evaluate("[...document.querySelectorAll('#fases button, .fase')].map((b) => b.dataset.fase).filter(Boolean)")
    if modo == '3d':
        await pg.evaluate("cuboSolver.vista3D('editor').reiniciarEstadisticas()")
    await pg.locator('#panel-resolver').scroll_into_view_if_needed()
    await pulsar(pg, '#r-play', tactil)
    await pg.wait_for_timeout(1500)
    if modo == '3d':
        await pg.locator('#vista3d-editor').screenshot(path=f'{OUT}/siameses-giro-{id_}-{dispositivo}-{tema}.png')
        d['fps'] = await pg.evaluate("(() => { const s = cuboSolver.vista3D('editor').estadisticas(); return s && { fps: Math.round(s.fps), fpsP5: Math.round(s.fpsP5) }; })()")
    else:
        await pg.locator('#panel-resolver').screenshot(path=f'{OUT}/siameses-2d-{id_}-{dispositivo}-{tema}.jpg', quality=80, type='jpeg')
    await pulsar(pg, '#r-fin', tactil)
    await pg.wait_for_function("/Resuelto/.test(document.getElementById('paso').textContent)", timeout=60000)
    if not await pg.evaluate('window.cuboSolver.resuelto()'): fallos.append(f'{clave} {id_}: la solución no deja el puzzle resuelto')
    # pintar una pegatina con otro color: cambia el estado y el validador lo rechaza
    await pulsar(pg, '#resetear', tactil)
    await pg.wait_for_timeout(200)
    antes = await pg.evaluate('JSON.stringify(cuboSolver.editor())')
    await pulsar(pg, '#paleta button.color >> nth=3', tactil)
    if modo == '3d':
        caja = await pg.locator('#vista3d-editor canvas').bounding_box()
        pos = {'x': caja['width'] * 0.45, 'y': caja['height'] * 0.55}
        if tactil: await pg.locator('#vista3d-editor canvas').tap(position=pos)
        else: await pg.locator('#vista3d-editor canvas').click(position=pos)
    else:
        el = pg.locator('#editor svg .pegatina >> nth=4')
        await el.scroll_into_view_if_needed()
        if tactil: await el.tap()
        else: await el.click()
    await pg.wait_for_timeout(400)
    despues = await pg.evaluate('JSON.stringify(cuboSolver.editor())')
    d['pintar'] = antes != despues
    if antes == despues: fallos.append(f'{clave} {id_}: pintar no cambió el estado')
    else:
        await pulsar(pg, '#resolver', tactil)
        await pg.wait_for_timeout(800)
        msg = await pg.evaluate("document.getElementById('mensajes').textContent")
        d['mensajePintar'] = msg[:140]
        if 'pegatinas de color' not in msg: fallos.append(f'{clave} {id_}: tras pintar mal no sale el rechazo ({msg[:120]})')
    if modo == '2d':
        await pg.locator('#editor').screenshot(path=f'{OUT}/siameses-editor-{id_}-{dispositivo}-{tema}.jpg', quality=80, type='jpeg')
    datos[id_] = d


async def cancelar(pg, clave, fallos, datos):
    # un estado al azar del Siamese 3 (su búsqueda dura lo bastante) y «Cancelar» al empezar
    await pg.evaluate("location.hash = '#/siameses/siamese3'")
    await pg.wait_for_function(LISTO, timeout=240000)
    await pg.click('#cargar')
    await pg.click('#resolver')
    # (se pulsa en cuanto aparece, desde la página: en escritorio la búsqueda dura ~1 s y Playwright, que espera a que
    # el botón esté «estable», llegaba a veces tarde)
    await pg.wait_for_function("() => { const b = document.querySelector('#mensajes button.cancelar-resolver'); if (b) b.click(); return !!b; }", polling=10, timeout=60000)
    await pg.wait_for_function("/cancelada/.test(document.getElementById('mensajes').textContent)", timeout=30000)
    # la app sigue: vuelve a resolver
    await pg.click('#resolver')
    await pg.wait_for_function("!document.getElementById('solucion').hidden || document.querySelector('#mensajes .mensaje.error')", timeout=240000)
    ok = await pg.evaluate("!document.getElementById('solucion').hidden")
    datos['cancelar'] = ok
    if not ok: fallos.append(f'{clave}: tras cancelar no se pudo resolver')


async def comprobar(b, dispositivo, opts, cpu, tema, errores, fallos, resumen):
    clave = f'{dispositivo}/{tema}'
    ctx = await b.new_context(**opts)
    guardado = 'claro' if tema == 'light' else 'oscuro'
    await ctx.add_init_script(f"try {{ localStorage.setItem('cubo-solver:tema', '{guardado}'); }} catch (e) {{}}")
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e, c=clave: errores.append(f'{c}: {e}'))
    pg.on('console', lambda m, c=clave: errores.append(f'{c}: {m.text}') if m.type == 'error' else None)
    if cpu > 1:
        cdp = await ctx.new_cdp_session(pg)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
    tactil = bool(opts.get('has_touch'))
    datos = {}
    await pg.goto(BASE + '#/')
    await pg.wait_for_selector(TARJETA)
    t = await pg.evaluate(f"""() => {{ const a = document.querySelector('{TARJETA}'); const art = a.closest('article');
      return {{ texto: art.textContent, fondo: getComputedStyle(art).backgroundColor, tema: document.documentElement.dataset.theme,
        scroll: document.documentElement.scrollWidth > window.innerWidth + 1 }}; }}""")
    if t['tema'] != tema: fallos.append(f'{clave}: tema {t["tema"]}')
    if 'Siamese 3' not in t['texto'] or 'Siamese 6' not in t['texto']: fallos.append(f'{clave}: tarjeta {t["texto"][:120]}')
    if t['scroll']: fallos.append(f'{clave}: scroll horizontal en la portada')
    datos['fondoTarjeta'] = t['fondo']
    await pg.locator(TARJETA).scroll_into_view_if_needed()
    await pg.screenshot(path=f'{OUT}/siameses-portada-{dispositivo}-{tema}.jpg', quality=70, type='jpeg')
    await pulsar(pg, TARJETA, tactil)
    await pg.wait_for_function("() => window.cuboSolver && location.hash.startsWith('#/siameses')", timeout=60000)
    await puzzle(pg, clave, dispositivo, tema, 'siamese3', '3d', tactil, fallos, datos)
    if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal (Siamese 3)')
    await puzzle(pg, clave, dispositivo, tema, 'siamese6', '2d', tactil, fallos, datos)
    if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal (Siamese 6)')
    if dispositivo == '1280':
        await cancelar(pg, clave, fallos, datos)
    resumen[clave] = datos
    print(clave, json.dumps(datos, ensure_ascii=False), flush=True)
    await ctx.close()


async def main():
    os.makedirs(OUT, exist_ok=True)
    errores, fallos, resumen = [], [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for dispositivo, opts, cpu in DISPOSITIVOS:
            for tema in ('dark', 'light'):
                try:
                    await comprobar(b, dispositivo, opts, cpu, tema, errores, fallos, resumen)
                except Exception as e:
                    fallos.append(f'{dispositivo}/{tema}: excepción {e}')
                    print('EXCEPCIÓN', dispositivo, tema, e, flush=True); traceback.print_exc()
        await b.close()
    with open(os.path.join(OUT, 'siameses-resumen.json'), 'w', encoding='utf-8') as f: json.dump(resumen, f, ensure_ascii=False, indent=1)
    print('errores de consola:', errores or 'ninguno')
    print('fallos:', fallos or 'ninguno')
    sys.exit(1 if errores or fallos else 0)

asyncio.run(main())
