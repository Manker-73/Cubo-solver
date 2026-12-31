# Comprobación en Chromium real del Puppet Cube V2 (Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-puppet-v2.py
# 360, 768 y 1280 px × oscuro / claro (a 360, táctil y CPU ×4):
#   - publicado: está en la portada, en el selector y en la lista de Tutoriales; su página no dice que esté en pruebas y enlaza sus consejos;
#   - vista junta y separada, resuelto y mezclado (capturas); al reproducir se junta sola;
#   - girar a mano: un sentido bloqueado dice qué choca y no gira; uno libre, sí;
#   - resolver un scramble y reproducirlo (tiempos y fps): se para con el cubo formado a preguntar si coincide lo de dentro; corregirlo se abre con las esquinas puestas;
#   - «Colocar piezas» con un cubo mezclado, como lo haría una persona: solo las esquinas; en la parada, los colores que se ven; lo demás se pregunta
#     donde asoma, y al final lo resuelve;
#   - sin errores de consola, sin scroll horizontal, botones de 44 px o más.
# (TEMAS=oscuro o TEMAS=claro: solo ese tema; ANCHOS=360: solo ese ancho.) Capturas en docs/capturas/puppet-v2-*, resumen en docs/capturas/puppet-v2-resumen.json.
import asyncio, json, os, subprocess, sys, time
from playwright.async_api import async_playwright
from esperas import HERRAMIENTA_LISTA, SOLUCION_A_LA_VISTA, asentar, esperar, fotogramas, ir, solucion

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
# Un cubo mezclado sin mover la esquina pequeña de su rincón (solo L, D, B y las del medio), y qué hace cada giro
CUBO = json.loads(subprocess.run(['node', '--input-type=module', '-e', """
  import { pathToFileURL } from 'node:url';
  const de = (f) => import(pathToFileURL(process.argv[1] + '/src/' + f).href);
  const p = (await de('puzzles/puppet-v2.js')).default, g = await de('puzzles/puppet-geo.js'), rng = (await de('core/rng.js')).rngConSemilla(4);
  let e = p.estadoResuelto(); const movs = [];
  while (movs.length < 24) {
    const l = p.girosManuales(e).filter((c) => 'LDBMES'.includes(c.nombre) && !(movs.length && movs[movs.length - 1][0] === c.nombre)).flatMap((c) => c.giros).filter((x) => !x.motivo);
    const m = l[Math.floor(rng() * l.length)].mov; movs.push(m); e = p.aplicarMovimiento(e, m);
  }
  const perms = {}; for (const c of 'URFDLBMES') for (const s of ['', "'", '2', "2'"]) perms[c + s] = g.permDe(c + s);
  console.log(JSON.stringify({ caso: movs.join(' '), estado: e, perms }));
""", RAIZ], capture_output=True, text=True, check=True, encoding='utf-8').stdout)


async def comprobar(b, ancho, opts, cpu, tema, errores, fallos, resumen):
    clave = f'{ancho}/{tema}'
    ctx = await b.new_context(**opts)
    await ctx.add_init_script("try { localStorage.setItem('cubo-solver:tema', '" + tema + "'); } catch (e) {}")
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
        f = f'{OUT}/puppet-v2-{nombre}-{ancho}-{tema}.png'
        await (pg.locator(sel).screenshot(path=f) if sel else pg.screenshot(path=f, full_page=not nombre.startswith('colocar')))

    async def medidas(donde, raiz):
        if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal ({donde})')
        chicos = await pg.evaluate("""(raiz) => [...document.querySelectorAll(raiz + ' button, ' + raiz + ' input')].filter((b) => b.offsetParent)
          .map((b) => [b.textContent || b.id || b.type, b.getBoundingClientRect()]).filter(([, r]) => r.width < 44 || r.height < 44).map(([t]) => t)""", raiz)
        if chicos: fallos.append(f'{clave}: botones de menos de 44 px ({donde}): {chicos}')

    async def quieta(cual):
        # la separación de las piezas acaba y se pinta
        await fotogramas(pg, 40)
        return await pg.evaluate("(c) => cuboSolver.vista3D(c).escena.separacion", cual)

    datos = {}
    # publicado
    await ir(pg, BASE + '#/')
    if 'Puppet Cube V2' not in await pg.text_content('#secciones-disponibles article[data-seccion="shapemods"] ul'): fallos.append(f'{clave}: no sale en la portada')
    await ir(pg, BASE + '#/tutoriales')
    await esperar(pg, "document.querySelectorAll('.tarjeta-tutorial').length > 0")
    if not await pg.locator('.tarjeta-tutorial[data-tutorial="puppet-v2"]').count(): fallos.append(f'{clave}: no sale en la lista de Tutoriales')
    t0 = time.time()
    await ir(pg, BASE + '#/shapemods/puppet-v2')
    await pg.wait_for_function("() => window.cuboSolver && window.cuboSolver.estado().puzzle === 'puppet-v2'")
    await pg.wait_for_function(HERRAMIENTA_LISTA)
    datos['primerScramble_s'] = round(time.time() - t0, 1)
    if 'En pruebas' in await pg.text_content('#nota-puzzle'): fallos.append(f'{clave}: todavía dice que está en pruebas')
    if 'Puppet' not in await pg.text_content('#selector .chip[aria-pressed="true"]'): fallos.append(f'{clave}: no sale en el selector')
    if await pg.get_attribute('#enlace-tutorial', 'href') != '#/tutoriales/puppet-v2': fallos.append(f'{clave}: no enlaza sus consejos')
    # el editor, resuelto: junto y separado
    await pg.locator('#vista3d-editor').scroll_into_view_if_needed()
    await asentar(pg)
    await foto('resuelto', '#vista3d-editor')
    await pulsar('#separar-editor button')
    if not await quieta('editor') > 1: fallos.append(f'{clave}: no se separa')
    await foto('resuelto-separado', '#vista3d-editor')
    await pulsar('#separar-editor button')
    if await quieta('editor') != 0: fallos.append(f'{clave}: no se junta')
    # el scramble
    await pg.locator('#vista3d-scramble').scroll_into_view_if_needed()
    await asentar(pg)
    await foto('mezclado', '#vista3d-scramble')
    await pulsar('#separar-previa button')
    await quieta('previa')
    await foto('mezclado-separado', '#vista3d-scramble')
    await pulsar('#s-inicio')
    await pulsar('#s-play')
    await fotogramas(pg, 40)
    if await pg.evaluate("cuboSolver.vista3D('previa').escena.separacion") != 0: fallos.append(f'{clave}: al reproducir sigue separado')
    await pulsar('#s-fin')
    if not await quieta('previa') > 1: fallos.append(f'{clave}: al parar no vuelve a separarse')
    # girar a mano: U y luego R solo en un sentido
    await pulsar('#giros-capas button[data-capa="U"]')
    await pulsar('#giros-angulos button[data-giro="U"]')
    await esperar(pg, "!cuboSolver.vista3D('editor').animando")  # (al acabar el giro se rehacen los botones)
    await asentar(pg)
    await pulsar('#giros-capas button[data-capa="R"]')
    antes = await pg.evaluate('JSON.stringify(cuboSolver.editor())')
    await pulsar('#giros-angulos button[data-giro="R\'"]')
    if 'choca' not in await pg.text_content('#giros-texto'): fallos.append(f'{clave}: el giro bloqueado no dice por qué')
    if antes != await pg.evaluate('JSON.stringify(cuboSolver.editor())'): fallos.append(f'{clave}: el giro bloqueado ha girado')
    await asentar(pg)
    await medidas('girar a mano', '#panel-resolver')
    await foto('a-mano', '#giros-manuales')
    await pulsar('#giros-angulos button[data-giro="R"]')
    if antes == await pg.evaluate('JSON.stringify(cuboSolver.editor())'): fallos.append(f'{clave}: el giro libre no gira')
    # resolver el scramble
    await pulsar('#cargar')
    t0 = time.time()
    await pulsar('#resolver')
    await solucion(pg)
    datos['resolver_s'] = round(time.time() - t0, 2)
    err = await pg.evaluate(MENSAJE_ERROR)
    if err: fallos.append(f'{clave}: {err}'); await ctx.close(); return
    datos['solucion'] = await pg.evaluate("document.querySelectorAll('#movs li').length")
    await pg.evaluate("cuboSolver.vista3D('editor').reiniciarEstadisticas()")
    await pulsar('#r-play')
    await fotogramas(pg, 8)
    await foto('giro', '#vista3d-editor')
    await fotogramas(pg, 100)
    datos['fps'] = await pg.evaluate("(() => { const s = cuboSolver.vista3D('editor').estadisticas(); return s && { fps: Math.round(s.fps), msMax: Math.round(s.msMax) }; })()")
    await asentar(pg)
    await foto('solucion', '#panel-resolver')
    # al reproducir se para sola entre las dos fases
    await esperar(pg, "!!document.querySelector('#parada-si')")
    await asentar(pg)
    if await pg.evaluate("document.getElementById('r-play').textContent") != '▶': fallos.append(f'{clave}: no se para entre las dos fases')
    datos['fase1'] = await pg.evaluate("document.querySelectorAll('#movs li.hecho, #movs li.actual').length")
    e = await pg.evaluate(SOLUCION_A_LA_VISTA)
    if e: fallos.append(f'{clave}: parada: {e}')
    await foto('parada', '#panel-resolver')
    await medidas('parada', '#panel-resolver')
    await pulsar('#parada-no')
    await esperar(pg, '!!cuboSolver.colocar()')
    await fotogramas(pg, 40)
    if await pg.evaluate('cuboSolver.colocar().guiado.analisis().posibles') != 1: fallos.append(f'{clave}: corregir no empieza con lo dibujado')
    await pg.evaluate("(() => { const c = cuboSolver.colocar(); for (const i of [4, 13, 22, 31, 40, 49]) { c.tocar(i); const s = c.seleccion(); if (s && s.tipo === 'pegatina') break; } })()")
    await fotogramas(pg, 40)
    await foto('colocar-corregir')
    await medidas('corregir', '#colocar')
    await pulsar('#colocar-cancelar')
    await pulsar('#parada-si')
    if 'Fase 2 de 2' not in await pg.text_content('#mensajes'): fallos.append(f'{clave}: no dice que empieza la fase 2')
    await asentar(pg)
    await foto('fase2', '#panel-resolver')
    await pulsar('#r-fin')
    if not await pg.evaluate('window.cuboSolver.resuelto()'): fallos.append(f'{clave}: la solución no deja el puzzle resuelto')
    # colocar piezas, con el cubo de CUBO en la mano
    real, toques = list(CUBO['estado']), 0
    await pulsar('#colocar-piezas')
    await esperar(pg, '!!cuboSolver.colocar()')
    await fotogramas(pg, 40)
    await foto('colocar')
    for _ in range(12):
        paso = await pg.evaluate("""(real) => { const c = cuboSolver.colocar(), s = c.seleccion(); if (!s || s.tipo !== 'hueco') return null;
          const t = c.modelo.pegatinasHueco(s.h), suyos = t.map((i) => real[i]).sort().join();
          return { h: s.h, g: c.modelo.grupos.findIndex((g) => g.colores.slice().sort().join() === suyos) }; }""", real)
        if not paso: break
        if not toques: await medidas('colocar', '#colocar')
        await pulsar(f'#colocar-contexto button[data-grupo="{paso["g"]}"]')
        toques += 1
        while await pg.evaluate("([h, real]) => cuboSolver.colocar().modelo.pegatinasHueco(h).some((i) => cuboSolver.colocar().sesion.estado()[i] !== real[i])", [paso['h'], real]):
            await pulsar('#colocar-girar')
            toques += 1
        if toques > 6 and 'esquinas' not in datos:
            await fotogramas(pg, 40)
            await foto('colocar-esquinas')
            datos['esquinas'] = True
        if await pg.locator('#colocar-otra').is_disabled(): break
        await pulsar('#colocar-otra')
        toques += 1
    # con las esquinas basta
    if not await pg.locator('#colocar-mas').count(): fallos.append(f'{clave}: no dice que con las esquinas basta')
    datos['toques'] = toques
    await esperar(pg, "!document.getElementById('colocar-aplicar').disabled")
    await fotogramas(pg, 30)
    await foto('colocar-final')
    e = await pg.evaluate('cuboSolver.colocar().guiado.estado()')
    if any(c >= 0 and c != real[k] for k, c in enumerate(e)): fallos.append(f'{clave}: lo deducido no es lo que hay')
    await pulsar('#colocar-aplicar')
    await pulsar('#resolver')
    await solucion(pg)
    movs = await pg.evaluate("[...document.querySelectorAll('#movs li')].map((x) => x.textContent)")
    if any(m[0] in 'MES' for m in movs): fallos.append(f'{clave}: M, E o S en la fase 1')
    await asentar(pg)
    await foto('fase1', '#panel-resolver')
    for m in movs: real = [real[x] for x in CUBO['perms'][m]]
    await pulsar('#r-fin')
    await asentar(pg)
    await foto('cubo-formado', '#panel-resolver')
    await pulsar('#parada-no')
    await esperar(pg, '!!cuboSolver.colocar()')
    await fotogramas(pg, 40)
    toques = 0
    primero = True
    for _ in range(60):
        i = await pg.evaluate("(() => { const s = cuboSolver.colocar().seleccion(); return s && s.tipo === 'pegatina' ? s.i : null; })()")
        if i is None: break
        if primero:
            primero = False
            await fotogramas(pg, 40)
            await foto('colocar-colores')
            await medidas('colores', '#colocar')
        await pulsar(f'#colocar-contexto button[data-color="{real[i]}"]')
        toques += 1
    datos['colores'] = toques
    await esperar(pg, "!document.getElementById('colocar-aplicar').disabled")
    await fotogramas(pg, 30)
    await foto('colocar-dentro')
    datos['posibles'] = await pg.evaluate('cuboSolver.colocar().guiado.analisis().posibles')
    await pulsar('#colocar-aplicar')
    preguntas = 0
    for _ in range(20):
        await esperar(pg, "!document.getElementById('resolver').disabled && (!document.getElementById('solucion').hidden || document.querySelector('#mensajes .mensaje.error, #mensajes .pregunta'))")
        err = await pg.evaluate(MENSAJE_ERROR)
        if err: fallos.append(f'{clave}: {err}'); break
        if not await pg.locator('#mensajes .pregunta').count(): break
        # la pregunta sale junto al dibujo (y los controles, si hay giros), a la vista
        await asentar(pg)
        e = await pg.evaluate(SOLUCION_A_LA_VISTA)
        if e: fallos.append(f'{clave}: pregunta {preguntas + 1}: {e}')
        movs = await pg.evaluate("document.getElementById('solucion').hidden ? [] : [...document.querySelectorAll('#movs li')].map((x) => x.textContent)")
        for m in movs: real = [real[x] for x in CUBO['perms'][m]]
        if movs: await pulsar('#r-fin')
        if not preguntas:
            await asentar(pg)
            await foto('pregunta', '#panel-resolver')
            await medidas('pregunta', '#panel-resolver')
        # el color de la pegatina marcada
        i = await pg.evaluate("(() => { const v = cuboSolver.vista3D('editor'), r = v.escena.resaltado; return r && v.escena.geometria.pegatinas[r.indices[0]].indice; })()")
        if i is None: fallos.append(f'{clave}: la pegatina por la que se pregunta no está marcada'); break
        preguntas += 1
        await pg.evaluate("document.querySelector('#mensajes .pregunta').dataset.vieja = '1'")
        await pulsar(f'#mensajes .pregunta button[data-color="{real[i]}"]')
        await esperar(pg, "!document.querySelector('#mensajes .pregunta[data-vieja]')")
    datos['preguntas'] = preguntas
    datos['final'] = await pg.evaluate("[...document.querySelectorAll('#movs li')].map((x) => x.textContent)")
    for m in datos['final']: real = [real[x] for x in CUBO['perms'][m]]
    if any(real[k] != real[k // 9 * 9] for k in range(54)): fallos.append(f'{clave}: el cubo de la mano no queda resuelto')
    datos['final'] = len(datos['final'])
    # los consejos
    await ir(pg, BASE + '#/tutoriales/puppet-v2')
    await esperar(pg, "document.querySelectorAll('.algoritmo').length > 3")
    await asentar(pg)
    if await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): fallos.append(f'{clave}: scroll horizontal (consejos)')
    await foto('consejos')
    resumen[clave] = datos
    print(clave, json.dumps(datos, ensure_ascii=False), flush=True)
    await ctx.close()


async def main():
    os.makedirs(OUT, exist_ok=True)
    errores, fallos, resumen = [], [], {}
    anchos = [int(x) for x in os.environ.get('ANCHOS', '360,768,1280').split(',')]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for tema in os.environ.get('TEMAS', 'oscuro,claro').split(','):
            await asyncio.gather(*[comprobar(b, a, o, c, tema, errores, fallos, resumen) for a, o, c in TAMANOS if a in anchos])
        await b.close()
    json.dump({'resumen': resumen, 'errores': errores, 'fallos': fallos}, open(f'{OUT}/puppet-v2-resumen.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('errores', errores, '\nfallos', fallos)
    sys.exit(1 if errores or fallos else 0)

asyncio.run(main())
