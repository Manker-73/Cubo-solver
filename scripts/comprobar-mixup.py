# Comprobación en Chromium real del Mixup Cube (Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-mixup.py
# 360, 768 y 1280 px × oscuro / claro (a 360, táctil y CPU ×4):
#   - está en la portada y en el selector, con su nota; tiempo hasta el primer scramble (tablas);
#   - el scramble, en 3D y deformado; «Cargar» y «Colocar piezas», que explica por qué no con el cubo deformado;
#   - girar a mano (animado), pintar tocando el cubo deformado en 3D, el aviso de la vista 2D;
#   - resolver, reproducir en 3D (a mitad de giro y fps) hasta «Resuelto»; un caso del enlace (una arista volteada);
#   - sin errores de consola, sin scroll horizontal, botones de 44 px o más.
# (TEMAS=oscuro o TEMAS=claro: solo ese tema.) Capturas en docs/capturas/mixup-*, resumen en docs/capturas/mixup-resumen.json.
import asyncio, json, os, sys, time
from playwright.async_api import async_playwright
from esperas import HERRAMIENTA_LISTA, asentar, caja_de, fotogramas, ir, solucion

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file:///' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/').lstrip('/')
OUT = os.path.join(RAIZ, 'docs/capturas')
CHROME = os.environ.get('CHROME') or next((c for c in [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(c)), None)
TAMANOS = [
    (360, dict(viewport={'width': 360, 'height': 780}, device_scale_factor=2, is_mobile=True, has_touch=True), 4),
    (768, dict(viewport={'width': 768, 'height': 1024}), 1),
    (1280, dict(viewport={'width': 1280, 'height': 860}), 1),
]
MENSAJE_ERROR = "() => { const e = document.querySelector('#mensajes .mensaje.error'); return e && document.getElementById('mensajes').textContent; }"


async def comprobar(b, ancho, opts, cpu, tema, errores, fallos, resumen):
    clave = f'{ancho}/{tema}'
    ctx = await b.new_context(**opts)
    await ctx.add_init_script("try { localStorage.setItem('cubo-solver:tema', '" + tema + "'); if (!localStorage.getItem('cubo-solver:modo3d')) localStorage.setItem('cubo-solver:modo3d', JSON.stringify({ previa: '2d', edicion: '2d', manual: '3d', solucion: '3d' })); } catch (e) {}")
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errores.append(f'{clave}: {e}'))
    pg.on('console', lambda m: errores.append(f'{clave}: {m.text}') if m.type == 'error' else None)
    if cpu > 1:
        cdp = await ctx.new_cdp_session(pg)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
    tactil = bool(opts.get('has_touch'))

    async def pulsar(sel):
        loc = pg.locator(sel).first
        await loc.scroll_into_view_if_needed()
        await (loc.tap() if tactil else loc.click())

    async def foto(nombre, sel=None):
        f = f'{OUT}/mixup-{nombre}-{ancho}-{tema}.png'
        await (pg.locator(sel).screenshot(path=f) if sel else pg.screenshot(path=f, full_page=True))

    async def medidas(donde):
        if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal ({donde})')
        chicos = await pg.evaluate("""() => [...document.querySelectorAll('#giros-manuales button, #acciones-editor button')].filter((b) => b.offsetParent)
          .map((b) => [b.textContent, b.getBoundingClientRect()]).filter(([, r]) => r.width < 44 || r.height < 44).map(([t]) => t)""")
        if chicos: fallos.append(f'{clave}: botones de menos de 44 px ({donde}): {chicos}')

    datos = {}
    await ir(pg, BASE + '#/')
    chips = await pg.evaluate("""[...document.querySelectorAll('article[data-seccion="others"] ul li')].map((x) => x.textContent)""")
    if chips != ['Clover Cube', 'Clover Cube con jumbling', 'Kilominx', 'Mixup Cube', 'Time Machine', 'Skewb 2x2 (SuperZ)', 'más pronto']: fallos.append(f'{clave}: portada: {chips}')
    if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal (portada)')
    await pg.locator('article[data-seccion="others"]').scroll_into_view_if_needed()
    await asentar(pg)
    await foto('portada', 'article[data-seccion="others"]')
    t0 = time.time()
    await ir(pg, BASE + "#/otros/mixup?caso=E'%2F%20M'%20U2%20M%20E%2F%20M'%20U2%20M")
    await pg.wait_for_function("() => window.cuboSolver && window.cuboSolver.estado().puzzle === 'mixup'")
    await pg.wait_for_function(HERRAMIENTA_LISTA)
    datos['primerScramble_s'] = round(time.time() - t0, 1)
    if not await pg.locator('#nota-puzzle').is_visible(): fallos.append(f'{clave}: sin su nota')
    if await pg.evaluate(MENSAJE_ERROR): fallos.append(f'{clave}: el caso del enlace da error')
    # el caso del enlace (una arista volteada, imposible en un 3x3) se resuelve
    await pulsar('#resolver')
    await solucion(pg)
    datos['arista'] = await pg.evaluate("document.querySelectorAll('#movs li').length")
    if await pg.evaluate(MENSAJE_ERROR) or not datos['arista']: fallos.append(f'{clave}: la arista volteada no se resuelve')
    # el scramble: deformado, en 3D
    if 'deformado' not in await pg.text_content('#tipo-scramble'): fallos.append(f'{clave}: el tipo de scramble no dice que acaba deformado')
    if not await pg.locator('#vista3d-scramble').is_visible() or await pg.locator('#modo-previa').is_visible(): fallos.append(f'{clave}: la imagen del scramble no es la 3D')
    await pg.locator('#vista3d-scramble').scroll_into_view_if_needed()
    await asentar(pg)
    await foto('scramble', '#vista3d-scramble')
    await pulsar('#cargar')
    await pulsar('#colocar-piezas')
    if 'solo vale con forma de cubo' not in await pg.text_content('#mensajes') or await pg.evaluate('!!cuboSolver.colocar()'): fallos.append(f'{clave}: «Colocar piezas» no explica por qué no con el cubo deformado')
    # girar a mano desde el resuelto, animado
    await pulsar('#resetear')
    for capa, giro in [('M', 'M/'), ('U', 'U'), ('E', "E/'"), ('R', 'R')]:
        await pulsar(f'#giros-capas button[data-capa="{capa}"]')
        antes = await pg.evaluate('JSON.stringify(cuboSolver.editor())')
        await pg.evaluate("(g) => [...document.querySelectorAll('#giros-angulos button')].find((b) => b.dataset.giro === g).click()", giro)
        await fotogramas(pg, 4)
        await foto('girando-' + capa, '#vista3d-editor')
        if antes == await pg.evaluate('JSON.stringify(cuboSolver.editor())'): fallos.append(f'{clave}: {giro} no cambia el estado')
        await asentar(pg)
    await foto('a-mano', '#vista3d-editor')
    await pulsar('#giros-capas button[data-capa="M"]')
    await medidas('girar a mano')
    await foto('pagina')
    # pintar en 3D con el cubo deformado: tocar el medio del dibujo cambia un color; «Deshacer» lo devuelve
    antes = await pg.evaluate('JSON.stringify(cuboSolver.editor())')
    pintado = False
    for color in (1, 2, 3):
        await pulsar(f'#paleta button:nth-child({color + 1})')
        await pg.locator('#vista3d-editor').scroll_into_view_if_needed()
        caja = await caja_de(pg, pg.locator('#vista3d-editor canvas'))
        x, y = caja['x'] + caja['width'] * 0.42, caja['y'] + caja['height'] * 0.6
        await (pg.touchscreen.tap(x, y) if tactil else pg.mouse.click(x, y))
        await asentar(pg)
        if antes != await pg.evaluate('JSON.stringify(cuboSolver.editor())'): pintado = True; break
    if not pintado: fallos.append(f'{clave}: tocar el cubo deformado en 3D no lo pinta')
    else:
        await pulsar('#deshacer')
        if antes != await pg.evaluate('JSON.stringify(cuboSolver.editor())'): fallos.append(f'{clave}: «Deshacer» no quita lo pintado')
    await pulsar('#modo-editor button[data-modo="2d"]')
    await asentar(pg)
    if 'no tiene forma de cubo' not in await pg.text_content('#vista-editor'): fallos.append(f'{clave}: la vista 2D no explica que no hay')
    await foto('2d', '#vista-editor')
    await pulsar('#modo-editor button[data-modo="3d"]')
    # el scramble, resuelto y reproducido
    await pulsar('#cargar')
    t0 = time.time()
    await pulsar('#resolver')
    await solucion(pg)
    datos['resolver_s'] = round(time.time() - t0, 2)
    err = await pg.evaluate(MENSAJE_ERROR)
    if err: fallos.append(f'{clave}: {err}'); await ctx.close(); return
    datos['solucion'] = await pg.evaluate("document.querySelectorAll('#movs li').length")
    datos['fases'] = await pg.evaluate("[...document.querySelectorAll('#fases button')].map((b) => b.textContent)")
    await pg.evaluate("cuboSolver.vista3D('editor').reiniciarEstadisticas()")
    await pulsar('#r-play')
    await fotogramas(pg, 8)
    await foto('giro', '#vista3d-editor')
    await fotogramas(pg, 60)
    datos['fps'] = await pg.evaluate("(() => { const s = cuboSolver.vista3D('editor').estadisticas(); return s && { fps: Math.round(s.fps), msMax: Math.round(s.msMax) }; })()")
    await medidas('solución')
    await foto('solucion', '#panel-resolver')
    await pulsar('#r-fin')
    await pg.wait_for_function("/Resuelto/.test(document.getElementById('paso').textContent)")
    if not await pg.evaluate('window.cuboSolver.resuelto()'): fallos.append(f'{clave}: la solución no deja el puzzle resuelto')
    # con forma de cubo: vista 2D y «Colocar piezas»
    await pulsar('#resetear')
    await pulsar('#colocar-piezas')
    if not await pg.evaluate('!!cuboSolver.colocar()'): fallos.append(f'{clave}: «Colocar piezas» no se abre con forma de cubo')
    await asentar(pg)
    await foto('colocar')
    resumen[clave] = datos
    print(clave, json.dumps(datos, ensure_ascii=False), flush=True)
    await ctx.close()


async def main():
    os.makedirs(OUT, exist_ok=True)
    errores, fallos, resumen = [], [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for tema in os.environ.get('TEMAS', 'oscuro,claro').split(','):
            # (los tres tamaños a la vez: cada uno en su contexto)
            await asyncio.gather(*[comprobar(b, a, o, c, tema, errores, fallos, resumen) for a, o, c in TAMANOS])
        await b.close()
    json.dump({'resumen': resumen, 'errores': errores, 'fallos': fallos}, open(f'{OUT}/mixup-resumen.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('errores', errores, '\nfallos', fallos)
    sys.exit(1 if errores or fallos else 0)

asyncio.run(main())
