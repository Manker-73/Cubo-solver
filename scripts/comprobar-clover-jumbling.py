# Comprobación en Chromium real del Clover Cube con jumbling (Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-clover-jumbling.py
# 360, 768 y 1280 px × oscuro / claro (a 360, táctil y CPU ×4):
#   - está en la portada (tarjeta de Otros) y en el selector, justo después del Clover Cube; su nota se ve, sin «beta»;
#   - su scramble acaba deformado: imagen en 3D (sin botón 2D), «Cargar» y «Colocar piezas», que explica por qué no;
#   - un caso del enlace, girar a mano (animado) una arista libre y tocar una bloqueada (dice por qué);
#   - 20 giros al azar, resolver, reproducir en 3D (capturas a mitad de giro y fps) y hasta «Resuelto»; vista 2D;
#   - ningún giro del scramble partido en dos líneas;
#   - sin errores de consola, sin scroll horizontal, botones de 44 px o más.
# (TEMAS=oscuro o TEMAS=claro: solo ese tema.) Capturas en docs/capturas/clover-jumbling-*, resumen en docs/capturas/clover-jumbling-resumen.json.
import asyncio, json, os, sys, time
from playwright.async_api import async_playwright
from esperas import HERRAMIENTA_LISTA, asentar, esperar, fotogramas, ir, solucion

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
        f = f'{OUT}/clover-jumbling-{nombre}-{ancho}-{tema}.png'
        await (pg.locator(sel).screenshot(path=f) if sel else pg.screenshot(path=f, full_page=True))

    async def medidas(donde):
        if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal ({donde})')
        chicos = await pg.evaluate("""() => [...document.querySelectorAll('#giros-manuales button, #acciones-editor button')].filter((b) => b.offsetParent)
          .map((b) => [b.textContent, b.getBoundingClientRect()]).filter(([, r]) => r.width < 44 || r.height < 44).map(([t]) => t)""")
        if chicos: fallos.append(f'{clave}: botones de menos de 44 px ({donde}): {chicos}')

    async def giros_partidos():
        # giros del scramble con más de una línea (UL-109.47 partido por el guion se lee UL-)
        return await pg.evaluate("""() => {
          const el = document.getElementById('scramble'), malos = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let n; (n = w.nextNode());) for (const m of n.data.matchAll(/\\S+/g)) {
            const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
            if (new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1) malos.push(m[0]);
          }
          return malos; }""")

    datos = {}
    await ir(pg, BASE + '#/')
    chips = await pg.evaluate("""[...document.querySelectorAll('article[data-seccion="others"] ul li')].map((x) => x.textContent)""")
    if chips != ['Clover Cube', 'Clover Cube con jumbling', 'Kilominx', 'Mixup Cube', 'Time Machine', 'Skewb 2x2 (SuperZ)', 'más pronto']: fallos.append(f'{clave}: portada: {chips}')
    if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal (portada)')
    await pg.locator('article[data-seccion="others"]').scroll_into_view_if_needed()
    await asentar(pg)
    await foto('portada', 'article[data-seccion="others"]')
    t0 = time.time()
    await ir(pg, BASE + '#/otros/clover-jumbling?caso=UF%2B%20BL%2B%20UL')
    await pg.wait_for_function("() => window.cuboSolver && window.cuboSolver.estado().puzzle === 'clover-jumbling'")
    await pg.wait_for_function(HERRAMIENTA_LISTA)
    datos['primerScramble_s'] = round(time.time() - t0, 1)
    if not await pg.locator('#nota-puzzle').is_visible(): fallos.append(f'{clave}: sin su nota')
    if await pg.evaluate(r"/\bbeta\b/i.test(document.body.innerText)"): fallos.append(f'{clave}: todavía dice «beta»')
    sel = await pg.evaluate("[...document.querySelectorAll('#selector .chip')].map((x) => [x.textContent, x.getAttribute('aria-pressed')])")
    if sel != [['Clover Cube', 'false'], ['Clover Cube con jumbling', 'true'], ['Kilominx', 'false'], ['Mixup Cube', 'false']]: fallos.append(f'{clave}: selector: {sel}')
    if await pg.evaluate(MENSAJE_ERROR): fallos.append(f'{clave}: el caso del enlace da error')
    # el scramble: acaba deformado, con la imagen en 3D (también si se había elegido la 2D en otro puzzle)
    if 'deformado' not in await pg.text_content('#tipo-scramble'): fallos.append(f'{clave}: el tipo de scramble no dice que acaba deformado')
    partidos = await giros_partidos()
    if partidos: fallos.append(f'{clave}: giros del scramble partidos en dos líneas: {partidos}')
    if not await pg.locator('#vista3d-scramble').is_visible() or await pg.locator('#vista-scramble').is_visible(): fallos.append(f'{clave}: la imagen del scramble no está en 3D')
    if await pg.locator('#modo-previa').is_visible(): fallos.append(f'{clave}: el scramble ofrece una vista 2D que no existe')
    await pg.locator('#vista3d-scramble').scroll_into_view_if_needed()
    await asentar(pg)
    await foto('scramble', '#vista3d-scramble')
    caso = await pg.evaluate('JSON.stringify(cuboSolver.editor())')
    await pulsar('#cargar')
    if await pg.evaluate('JSON.stringify(cuboSolver.editor())') == caso: fallos.append(f'{clave}: «Cargar» no cambia el editor')
    await pulsar('#colocar-piezas')
    if 'solo vale con forma de cubo' not in await pg.text_content('#mensajes') or await pg.evaluate('!!cuboSolver.colocar()'): fallos.append(f'{clave}: «Colocar piezas» no explica por qué no con el cubo deformado')
    await asentar(pg)
    await foto('cargado')
    # girar a mano: una bloqueada dice por qué; una libre gira animada
    await pulsar('#giros-capas button[data-bloqueada="true"]')
    if 'atraviesa' not in await pg.text_content('#giros-texto'): fallos.append(f'{clave}: la arista bloqueada no dice por qué')
    antes = await pg.evaluate('JSON.stringify(cuboSolver.editor())')
    await pulsar('#giros-capas button[data-bloqueada="false"]')
    await asentar(pg)
    await foto('pagina')
    await medidas('girar a mano')
    await pg.evaluate("document.querySelector('#giros-angulos button').click()")
    await fotogramas(pg, 6)
    await foto('a-mano', '#vista3d-editor')
    if antes == await pg.evaluate('JSON.stringify(cuboSolver.editor())'): fallos.append(f'{clave}: girar a mano no cambia el estado')
    # 20 giros al azar y resolver
    await pulsar('#acciones-editor button')
    await asentar(pg)
    await foto('mezclado', '#vista3d-editor')
    await pulsar('#modo-editor button[data-modo="2d"]')
    await asentar(pg)
    await foto('2d', '#vista-editor')
    await pulsar('#modo-editor button[data-modo="3d"]')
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
    await fotogramas(pg, 150)
    datos['fps'] = await pg.evaluate("(() => { const s = cuboSolver.vista3D('editor').estadisticas(); return s && { fps: Math.round(s.fps), msMax: Math.round(s.msMax) }; })()")
    datos['formaNueva_ms'] = await pg.evaluate("""(() => { const v = cuboSolver.vista3D('editor'), g = v.escena.geometria, c = v.escena.colores; const t = performance.now();
      v.escena.mostrar({ geometria: { ...g }, colores: c }); v.escena.buffers(); return Math.round(performance.now() - t); })()""")
    await medidas('solución')
    await foto('solucion', '#panel-resolver')
    await pulsar('#r-fin')
    await pg.wait_for_function("/Resuelto/.test(document.getElementById('paso').textContent)")
    if not await pg.evaluate('window.cuboSolver.resuelto()'): fallos.append(f'{clave}: la solución no deja el puzzle resuelto')
    # el Clover sin jumbling, al lado: sin nota
    await pulsar('#selector .chip')
    await pg.wait_for_function("() => window.cuboSolver.estado().puzzle === 'clover'")
    if await pg.locator('#nota-puzzle').is_visible(): fallos.append(f'{clave}: el Clover sin jumbling enseña la nota del otro')
    await asentar(pg)
    await foto('otros')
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
    json.dump({'resumen': resumen, 'errores': errores, 'fallos': fallos}, open(f'{OUT}/clover-jumbling-resumen.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('errores', errores, '\nfallos', fallos)
    sys.exit(1 if errores or fallos else 0)

asyncio.run(main())
