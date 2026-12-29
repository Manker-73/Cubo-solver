# Comprobación en Chromium real de el Skewb 2x2 (SuperZ) (Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-skewb-2x2.py
# 360, 768 y 1280 px × oscuro / claro (a 360, táctil y CPU ×4):
#   - está en la portada y en el selector, con su nota y el enlace a sus consejos; tiempo hasta el primer scramble (tablas);
#   - girar a mano una cara y una esquina (animado); pintar en la red y en una cara ampliada;
#   - un estado imposible dice por qué; «Colocar piezas» se abre y coloca varios triángulos seguidos;
#   - resolver el scramble, reproducir en 3D (a mitad de giro y fps) hasta «Resuelto»;
#   - sin errores de consola, sin scroll horizontal, botones de 44 px o más.
# (TEMAS=oscuro o TEMAS=claro: solo ese tema.) Capturas en docs/capturas/skewb-2x2-*, resumen en docs/capturas/skewb-2x2-resumen.json.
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
        f = f'{OUT}/skewb-2x2-{nombre}-{ancho}-{tema}.png'
        await (pg.locator(sel).screenshot(path=f) if sel else pg.screenshot(path=f, full_page=True))

    async def medidas(donde):
        if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal ({donde})')
        chicos = await pg.evaluate("""() => [...document.querySelectorAll('#giros-manuales button, #acciones-editor button')].filter((b) => b.offsetParent)
          .map((b) => [b.textContent, b.getBoundingClientRect()]).filter(([, r]) => r.width < 44 || r.height < 44).map(([t]) => t)""")
        if chicos: fallos.append(f'{clave}: botones de menos de 44 px ({donde}): {chicos}')

    datos = {}
    await ir(pg, BASE + '#/')
    chips = await pg.evaluate("""[...document.querySelectorAll('article[data-seccion="others"] ul li')].map((x) => x.textContent)""")
    if 'Skewb 2x2 (SuperZ)' not in chips: fallos.append(f'{clave}: portada: {chips}')
    if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal (portada)')
    await pg.locator('article[data-seccion="others"]').scroll_into_view_if_needed()
    await asentar(pg)
    await foto('portada', 'article[data-seccion="others"]')
    t0 = time.time()
    await ir(pg, BASE + '#/otros/skewb-2x2')
    await pg.wait_for_function("() => window.cuboSolver && window.cuboSolver.estado().puzzle === 'skewb-2x2'")
    await pg.wait_for_function(HERRAMIENTA_LISTA)
    datos['primerScramble_s'] = round(time.time() - t0, 1)
    datos['scramble'] = len((await pg.text_content('#scramble')).split())
    if 'Yaroslavskiy' not in await pg.text_content('#nota-puzzle'): fallos.append(f'{clave}: sin su nota')
    if not await pg.locator('a[href="#/tutoriales/skewb-2x2"]').count(): fallos.append(f'{clave}: sin enlace a sus consejos')
    await medidas('herramienta')
    await foto('pagina')
    # girar a mano, animado: dos caras y dos esquinas
    for capa, giro in [('Cara U', 'U'), ('URF', 'URF'), ('Cara R', "R'"), ('ULB', "ULB'")]:
        await pulsar(f'#giros-capas button[data-capa="{capa}"]')
        await medidas(capa)
        antes = await pg.evaluate('JSON.stringify(cuboSolver.editor())')
        await pg.evaluate("(g) => [...document.querySelectorAll('#giros-angulos button')].find((b) => b.dataset.giro === g).click()", giro)
        await fotogramas(pg, 4)
        await foto('girando-' + capa.replace(' ', '-').lower(), '#vista3d-editor')
        if antes == await pg.evaluate('JSON.stringify(cuboSolver.editor())'): fallos.append(f'{clave}: {giro} no cambia el estado')
        await asentar(pg)
    await foto('a-mano', '#vista3d-editor')
    # pintar en 2D: un triángulo en la red y otro en una cara ampliada
    await pulsar('#modo-editor button[data-modo="2d"]')
    await asentar(pg)
    await foto('2d', '#vista-editor')
    lado = await pg.evaluate("Math.min(...[...document.querySelectorAll('#vista-editor polygon[data-i]')].map((x) => Math.min(x.getBoundingClientRect().width, x.getBoundingClientRect().height)))")
    datos['triangulo_px'] = round(lado, 1)
    await pulsar('#resetear')
    await pulsar('#paleta button:nth-child(2)')
    await pulsar('#vista-editor [data-i="24"]')
    await pulsar('#vistas-editor button[data-vista="F"]')
    await asentar(pg)
    await pulsar('#paleta button:nth-child(1)')
    await pulsar('#vista-editor [data-i="33"]')
    e = await pg.evaluate('cuboSolver.editor()')
    if e[24] != 1 or e[33] != 0: fallos.append(f'{clave}: no pinta un triángulo suelto')
    await foto('cara', '#vista-editor')
    await pulsar('#vistas-editor button[data-vista="red"]')
    await pulsar('#resolver')
    await pg.wait_for_function(MENSAJE_ERROR)
    if 'triángulos de centro de color' not in await pg.evaluate(MENSAJE_ERROR): fallos.append(f'{clave}: el estado imposible no dice por qué')
    await foto('imposible', '#mensajes')
    # colocar piezas: un color elegido y varios huecos seguidos
    await pulsar('#colocar-piezas')
    await pg.wait_for_function('!!cuboSolver.colocar()')
    await asentar(pg)
    await foto('colocar')
    puestas = await pg.evaluate("""() => { const c = cuboSolver.colocar(), g = c.modelo.grupos.find((x) => x.piezas.length === 4).id; const n0 = c.sesion.restantes(g);
      const b = () => document.querySelector(`[data-grupo="${g}"]`); b().click(); for (const i of [24, 25, 26]) c.tocar(i); return [n0, c.sesion.restantes(g)]; }""")
    datos['colocar'] = puestas
    if puestas != [4, 1]: fallos.append(f'{clave}: el color elegido no sigue puesto al colocar triángulos seguidos: {puestas}')
    await pulsar('#colocar-cancelar')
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
    json.dump({'resumen': resumen, 'errores': errores, 'fallos': fallos}, open(f'{OUT}/skewb-2x2-resumen.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('errores', errores, '\nfallos', fallos)
    sys.exit(1 if errores or fallos else 0)

asyncio.run(main())
