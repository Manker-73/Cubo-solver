# Comprobación en Chromium real de los controles de la solución y la lista de velocidades (Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-controles.py
# 360×640 (táctil), 768 y 1280 px × oscuro / claro × seis puzzles, varias páginas a la vez (~1 min):
#   - sin solución, la barra no ocupa nada; al resolver, dibujo y barra se ven enteros a la vez, pegados, en 3D y en 2D;
#   - al reproducir, nada cambia de sitio; el giro grande es el de la lista;
#   - si el usuario mueve la página mientras se busca, no se le mueve (7x7);
#   - la lista de velocidades cabe en la ventana y no tapa los controles; el botón no cambia de tamaño con «×0,25»;
#   - al cambiar la velocidad a mitad de un giro, el giro sigue desde donde está; el reproductor de los tutoriales, con su lista;
#   - sin errores de consola ni scroll horizontal; botones de 44 px o más.
# (PUZZLES=3x3,puppet-v2 / ANCHOS=360: solo esos.) Capturas en docs/capturas/controles-*.
import asyncio, os, sys
from playwright.async_api import async_playwright
from esperas import HERRAMIENTA_LISTA, SOLUCION_A_LA_VISTA, asentar, esperar, fotogramas, ir, solucion, velocidad

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file:///' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/').lstrip('/')
OUT = os.path.join(RAIZ, 'docs/capturas')
CHROME = os.environ.get('CHROME') or next((c for c in [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(c)), None)
TAMANOS = {
    360: dict(viewport={'width': 360, 'height': 640}, device_scale_factor=2, is_mobile=True, has_touch=True),
    768: dict(viewport={'width': 768, 'height': 1024}),
    1280: dict(viewport={'width': 1280, 'height': 800}),
}
RUTAS = {'3x3': 'wca/3x3', '7x7': 'wca/7x7', 'megaminx': 'wca/megaminx', 'square1': 'wca/square1', 'time-machine': 'otros/time-machine', 'puppet-v2': 'shapemods/puppet-v2'}
A_LA_VEZ = 8

# La lista abierta: dentro de la ventana y sin tapar ningún control de su barra
LISTA = """(marco) => {
  const l = document.querySelector('.lista-velocidad'); if (!l) return 'no se abre';
  const r = l.getBoundingClientRect(), malos = [];
  if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) malos.push(`se sale: ${[r.left, r.top, r.right, r.bottom]}`);
  for (const b of document.querySelectorAll(marco + ' > button')) { const c = b.getBoundingClientRect(); if (c.bottom > r.top && c.top < r.bottom && c.right > r.left && c.left < r.right) malos.push('tapa ' + (b.id || b.textContent)); }
  for (const b of l.children) { const c = b.getBoundingClientRect(); if (c.width < 44 || c.height < 44 || b.scrollWidth > b.clientWidth) malos.push('pequeño: ' + b.textContent); }
  return malos.join('; '); }"""
MEDIDA_BOTON = "(s) => { const b = document.querySelector(s), r = b.getBoundingClientRect(); return [r.width, r.height, b.scrollWidth > b.clientWidth].join(); }"
# Reproduce 60 fotogramas y dice las posiciones distintas del dibujo, los controles, el paso y la lista
QUIETO = """async () => {
  const vistas = new Set(), si = document.getElementById('parada-si');
  if (si) si.click();
  document.getElementById('r-play').click();
  for (let k = 0; k < 60; k++) {
    await new Promise(requestAnimationFrame);
    // (Puppet Cube V2) entre las dos fases se para sola y pregunta: lo que hay bajo el mensaje baja, y ya no se está reproduciendo
    if (document.querySelector('#mensajes .parada')) return [...vistas];
    vistas.add(['vista3d-editor', 'vista-editor', 'giro-actual', 'r-play', 'r-velocidad', 'paso', 'mensajes', 'resolver', 'movs'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [r.top, id === 'r-play' ? r.left : 0].join(':'); }).join(' '));
  }
  document.getElementById('r-play').click();
  return [...vistas]; }"""
# A mitad de un giro a ×0,25 se elige ×0,5: el ángulo sigue desde donde estaba (en cada fotograma, como mucho lo que da el tiempo pasado)
SIN_SALTOS = """async () => {
  const v = cuboSolver.vista3D('editor'), cuadro = () => new Promise(requestAnimationFrame);
  const angulo = () => { const r = v.escena.rotacionesActuales()[0]; return r ? Math.abs(r.angulo) : 0; };
  document.getElementById('r-adelante').click();
  let t = await cuadro(), a = angulo(), mal = '', cambiado = 0;
  for (let k = 0; k < 4000; k++) {
    if (!cambiado && a > 0.3) { cambiado = 1; document.getElementById('r-velocidad').click(); [...document.querySelectorAll('.lista-velocidad button')].find((b) => b.textContent === '×0,5').click(); }
    const t2 = await cuadro();
    if (!v.animando) break;
    const b = angulo(), tope = 2 * Math.PI * (t2 - t) / 840 + 0.02;
    if (b < a - 1e-6 || b - a > tope) mal = `de ${a} a ${b} en ${t2 - t} ms`;
    t = t2; a = b;
  }
  return mal || (cambiado ? '' : 'no se llegó a cambiar'); }"""


async def comprobar(b, ancho, tema, puzzle, errores, fallos):
    clave = f'{puzzle}/{ancho}/{tema}'
    ctx = await b.new_context(**TAMANOS[ancho])
    await ctx.add_init_script("try { localStorage.setItem('cubo-solver:tema', '" + tema + "'); } catch (e) {}")
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errores.append(f'{clave}: {e}'))
    pg.on('console', lambda m: errores.append(f'{clave}: {m.text}') if m.type == 'error' else None)
    def mal(si, texto):
        if si: fallos.append(f'{clave}: {texto}')
    async def foto(nombre): await pg.screenshot(path=f'{OUT}/controles-{nombre}-{puzzle}-{ancho}-{tema}.png')
    await ir(pg, BASE + '#/' + RUTAS[puzzle])
    await esperar(pg, HERRAMIENTA_LISTA)
    await asentar(pg)
    mal(await pg.evaluate("document.getElementById('barra-solucion').offsetHeight") != 0, 'la barra ocupa sitio sin solución')
    if puzzle == '3x3':
        # la lista del scramble
        antes = await pg.evaluate(MEDIDA_BOTON, '#s-velocidad')
        await pg.click('#s-velocidad')
        mal(e := await pg.evaluate(LISTA, '#rep-scramble'), f'lista del scramble: {e}')
        await foto('lista-scramble')
        await pg.keyboard.press('Escape')
        await velocidad(pg, '#s-velocidad', '0,25')
        mal((d := await pg.evaluate(MEDIDA_BOTON, '#s-velocidad')) != antes, f'el botón cambia: {antes} → {d}')
        await velocidad(pg, '#s-velocidad', 1)
    await pg.click('#cargar')
    await pg.click('#resolver')
    await solucion(pg)
    await asentar(pg)
    err = await pg.evaluate("() => { const e = document.querySelector('#mensajes .mensaje.error'); return e && e.textContent; }")
    if err: mal(True, err); await ctx.close(); return
    mal(e := await pg.evaluate(SOLUCION_A_LA_VISTA), f'al resolver: {e}')
    mal(await pg.evaluate("document.getElementById('mensajes').getBoundingClientRect().bottom > innerHeight"), 'el mensaje no se ve')
    mal(await pg.evaluate("new Set([...document.querySelectorAll('#rep-solucion > button')].map((b) => b.getBoundingClientRect().top)).size") != 1, 'los controles no caben en una fila')
    # a medias, y reproduciendo
    await pg.evaluate("() => { const l = document.querySelectorAll('#movs li'); l[Math.floor(l.length / 2)].click(); }")
    await asentar(pg)
    mal(await pg.evaluate("document.getElementById('giro-actual').textContent !== document.querySelector('#movs li.actual').nextElementSibling.textContent"), 'el giro grande no es el que toca')
    await foto('a-medias')
    await velocidad(pg, '#r-velocidad', 4)
    quieto = await pg.evaluate(QUIETO)
    mal(len(quieto) != 1, f'al reproducir se mueve: {quieto[:3]}')
    await esperar(pg, "!cuboSolver.vista3D('editor').animando")
    mal(e := await pg.evaluate(SOLUCION_A_LA_VISTA), f'reproduciendo: {e}')
    # la lista
    await pg.click('#r-velocidad')
    mal(e := await pg.evaluate(LISTA, '#rep-solucion'), f'lista: {e}')
    await foto('lista')
    await pg.keyboard.press('Escape')
    if puzzle == '3x3':
        await pg.evaluate("document.querySelectorAll('#movs li')[0].click()")
        await velocidad(pg, '#r-velocidad', '0,25')
        mal(e := await pg.evaluate(SIN_SALTOS), f'el giro salta al cambiar la velocidad: {e}')
    # en 2D
    await pg.locator('#modo-editor [data-modo="2d"]').click()
    await pg.evaluate("document.getElementById('vista-editor').scrollIntoView({ block: 'start' })")
    await asentar(pg)
    mal(e := await pg.evaluate(SOLUCION_A_LA_VISTA), f'en 2D: {e}')
    await foto('2d')
    await velocidad(pg, '#r-velocidad', 8)
    quieto = await pg.evaluate(QUIETO)
    mal(len(quieto) != 1, f'en 2D, al reproducir se mueve: {quieto[:3]}')
    mal(await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'), 'scroll horizontal')
    if puzzle == '7x7':
        # el usuario mueve la página mientras se busca
        await pg.click('#resolver')
        await pg.mouse.move(ancho / 2, 10)
        await pg.mouse.wheel(0, -150)
        await asentar(pg)
        mal(not await pg.evaluate("document.getElementById('solucion').hidden"), 'la solución llegó antes de mover la página')
        y = await pg.evaluate("document.getElementById('modo-editor').getBoundingClientRect().top")
        await solucion(pg)
        await asentar(pg)
        d = await pg.evaluate("document.getElementById('modo-editor').getBoundingClientRect().top")
        mal(abs(d - y) > 2, f'se mueve la página que el usuario había movido: {y} → {d}')
    if puzzle == '3x3':
        # los tutoriales: su reproductor, con la misma lista
        await ir(pg, BASE + '#/tutoriales/3x3')
        await esperar(pg, "document.querySelectorAll('li.algoritmo button.ver').length > 0")
        await pg.locator('li.algoritmo button.ver').first.click()
        await esperar(pg, "!!document.querySelector('.reproductor-tutorial:not([hidden]) .velocidad')")
        await pg.locator('.reproductor-tutorial:not([hidden]) .velocidad').click()
        await asentar(pg)
        mal(e := await pg.evaluate(LISTA, '.reproductor-tutorial:not([hidden]) .controles'), f'lista de los tutoriales: {e}')
        await foto('lista-tutorial')
        await pg.locator('.lista-velocidad button').get_by_text('×8', exact=True).click()
        await pg.click('.reproductor-tutorial:not([hidden]) [data-acc="play"]')
        await esperar(pg, "document.querySelector('.reproductor-tutorial:not([hidden]) .paso').textContent.includes('hecho')")
        mal(await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'), 'scroll horizontal en el tutorial')
    await ctx.close()


async def main():
    os.makedirs(OUT, exist_ok=True)
    errores, fallos = [], []
    puzzles = [p for p in os.environ.get('PUZZLES', ','.join(RUTAS)).split(',') if p]
    anchos = [int(a) for a in os.environ.get('ANCHOS', '360,768,1280').split(',')]
    cupo = asyncio.Semaphore(A_LA_VEZ)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=CHROME, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] if os.environ.get('SIN_GPU') else [])

        async def una(*a):
            async with cupo:
                try: await comprobar(b, *a, errores, fallos)
                except Exception as e: fallos.append(f'{a}: {type(e).__name__}: {e}')
        await asyncio.gather(*(una(ancho, tema, p) for p in puzzles for ancho in anchos for tema in ('oscuro', 'claro')))
        await b.close()
    for x in errores: print('ERROR', x)
    for x in fallos: print('FALLO', x)
    print(f'{len(puzzles)} puzzles × {len(anchos)} anchos × 2 temas: {len(errores)} errores de consola, {len(fallos)} fallos')
    sys.exit(1 if errores or fallos else 0)

asyncio.run(main())
