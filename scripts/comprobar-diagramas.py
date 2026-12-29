# Comprobación en Chromium real de los diagramas de los algoritmos de Tutoriales (sesión «diagramas de los algoritmos»;
# opcional: Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-diagramas.py
# A 360, 768 y 1280 px, en tema oscuro y claro, sin red:
#   - cada tutorial con las tablas abiertas y recorrido de arriba abajo: todos los diagramas dibujados (perezosos: al
#     verse), cuántos por vista, sin scroll horizontal, ninguno más ancho que su tarjeta y sin errores en consola;
#   - un diagrama ampliado al tocarlo (cabe en la tarjeta) y «Girar la vista» en uno cenital;
#   - «Con tu cubo» (la barra UF.UFR): las tarjetas de los algoritmos encontrados con su diagrama;
#   - capturas de un caso de PLL (T-perm), uno de OLL (OLL 21), un conmutador de bandaged y uno de «Con tu cubo»;
#   - Square-1: sus 7 algoritmos con su diagrama propio (capas de arriba y de abajo), uno de cerca y ampliado;
#   - la notación (sesión «notación con flechas»): todos los giros dibujados y con su explicación, y uno ampliado con el
#     teclado y con el puntero, también en apaisado (cabe, ninguna tarjeta se mueve, y al cerrarlo el foco y la posición
#     quedan donde estaban); capturas de la sección (diagramas-notacion-*.png);
#   - tiempo de abrir el Square-1 (el que más giros dibuja) hasta tener los que se ven, y todos con lo plegado abierto;
#   - tiempo de abrir el tutorial del 3x3 (el que más algoritmos tiene) hasta tener dibujados los diagramas visibles, y
#     hasta tener los 98 con las tablas abiertas, en escritorio y en móvil con la CPU ×4 (solo esto:
#     python scripts/comprobar-diagramas.py tiempos; todo menos esto: visual).
# Capturas en docs/capturas/diagramas-*.png (no se suben) y resumen en docs/capturas/diagramas.json.
import asyncio, json, os, sys
from playwright.async_api import async_playwright
from esperas import asentar, caja_de, cumple, ir

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file:///' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/').lstrip('/')
OUT = os.path.join(RAIZ, 'docs/capturas')
ANCHOS = [360, 768, 1280]
TEMAS = ['oscuro', 'claro']
IDS = ['2x2', '3x3', '4x4', '5x5', '6x6', '7x7', 'pyraminx', 'skewb', 'square1', 'megaminx', 'fto', 'bandaged', 'cuboids', 'shapemods', 'clover', 'time-machine', 'skewb-2x2', 'puppet-v2']

ESTADO = """() => {
  const raiz = document.getElementById('tutoriales');
  const ds = [...raiz.querySelectorAll('.diagrama')];
  return {
    algoritmos: raiz.querySelectorAll('li.algoritmo').length,
    giros: raiz.querySelectorAll('.dibujo-giro').length,
    girosMal: [...raiz.querySelectorAll('.tarjeta-giro')].filter((li) => !li.querySelector('.dibujo-giro svg .flecha-giro') || !/^\\S+: .*vuelta.* Pulsa para ampliarlo\\.$/.test(li.querySelector('.dibujo-giro').getAttribute('aria-label')) || !li.querySelector('.giro-corto').textContent || li.scrollWidth > li.clientWidth + 1).map((li) => li.textContent),
    diagramas: ds.length,
    pintados: ds.filter((d) => d.querySelector('svg')).length,
    cenital: raiz.querySelectorAll('.diagrama svg[data-vista="cenital"]').length,
    red: raiz.querySelectorAll('.diagrama svg[data-vista="red"]').length,
    square1: raiz.querySelectorAll('.diagrama svg[data-vista="square1"]').length,
    sinEtiqueta: ds.filter((d) => d.querySelector('svg') && !/Diagrama/.test(d.getAttribute('aria-label') || '')).length,
    scroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    anchos: [...raiz.querySelectorAll('li.algoritmo')].filter((li) => li.scrollWidth > li.clientWidth + 1).map((li) => li.textContent.trim().slice(0, 30)),
  };
}"""

# Baja por la página abriendo las tablas; en cada pantalla espera a que los diagramas que se ven hayan empezado a dibujarse
# (los marca el observador de la app), no un tiempo fijo.
RECORRER = """async () => {
  const vuelta = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const faltan = () => [...document.querySelectorAll('#tutoriales .diagrama:not([data-pintado]), #tutoriales .dibujo-giro:not([data-pintado])')].some((d) => { const r = d.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; });
  document.querySelectorAll('#tutoriales details').forEach((d) => { d.open = true; });
  const alto = () => document.documentElement.scrollHeight;
  for (let y = 0; y < alto(); y += Math.max(200, innerHeight * 0.8)) { scrollTo(0, y); await vuelta(); for (let k = 0; k < 200 && faltan(); k++) await vuelta(); }
  scrollTo(0, 0);
}"""


# Dónde está cada tarjeta en la pantalla (así cuenta también la posición de la página), para comparar antes, durante y después de ampliar.
SITIO = """() => ({ tarjetas: [...document.querySelectorAll('#tutoriales .tarjeta-giro')].map((li) => { const r = li.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }).join(' ') })"""
HOJA = """() => { const h = document.querySelector('.giro-ampliado [role=dialog]'); if (!h) return null;
  const r = h.getBoundingClientRect(), d = h.querySelector('.dibujo-ampliado').getBoundingClientRect(), c = h.querySelector('[data-accion=cerrar]').getBoundingClientRect(), t = h.querySelector('#giro-ampliado-texto').getBoundingClientRect();
  const dentro = (q) => q.left >= r.left - 1 && q.right <= r.right + 1 && q.top >= r.top - 1 && q.bottom <= r.bottom + 1;
  const pisa = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  return { cabe: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && dentro(d) && dentro(c) && dentro(t) && !pisa(c, d) && !pisa(c, t) && !pisa(d, t),
    dibujo: Math.round(d.width), cuadrado: Math.abs(d.width - d.height) < 2, cerrar: Math.round(Math.min(c.width, c.height)), foco: h.contains(document.activeElement), scroll: document.documentElement.scrollWidth > document.documentElement.clientWidth }; }"""


def diferencia(a, b):
    """Lo primero que cambia entre dos SITIO."""
    x = next(((p, q) for p, q in zip(a['tarjetas'].split(), b['tarjetas'].split()) if p != q), None)
    return x


async def ampliar(pag, b, clave, fallos, captura=None):
    """Amplía el dibujo `b` con el teclado y con el puntero, y lo cierra de las cuatro maneras."""
    await b.scroll_into_view_if_needed()
    ancho_chico = (await caja_de(pag, b))['width']
    for abrir, cerrar in (('teclado', 'Escape'), ('teclado', 'Enter'), ('puntero', 'fuera'), ('puntero', 'dibujo')):
        antes = await pag.evaluate(SITIO)
        if abrir == 'teclado':
            await b.evaluate('(b) => b.focus({ preventScroll: true })')
            await pag.keyboard.press('Enter')
        else: await b.click()
        h, durante = await pag.evaluate(HOJA), await pag.evaluate(SITIO)
        if not h or not h['cabe'] or not h['cuadrado'] or h['dibujo'] < 1.4 * ancho_chico or h['cerrar'] < 44 or not h['foco'] or h['scroll']: fallos.append(f'{clave} ampliar un giro ({abrir}): {h}, en pequeño {ancho_chico}')
        if durante != antes: fallos.append(f'{clave} ampliar un giro ({abrir}): algo se mueve: {diferencia(antes, durante)}')
        if not h: return
        if captura: await pag.screenshot(path=captura); captura = None
        # con la rueda no se mueve la página de debajo
        await pag.mouse.move(3, 3); await pag.mouse.wheel(0, 300); await asentar(pag)
        if cerrar in ('Escape', 'Enter'): await pag.keyboard.press(cerrar)
        elif cerrar == 'fuera': await pag.mouse.click(3, 3)
        else: await pag.locator('.dibujo-ampliado').click()
        await asentar(pag)
        if await pag.evaluate(HOJA): fallos.append(f'{clave} ampliar un giro: no se cierra ({cerrar})')
        despues = await pag.evaluate(SITIO)
        if despues != antes: fallos.append(f'{clave} ampliar un giro: al cerrar ({cerrar}) no queda donde estaba: {diferencia(antes, despues)}')
        if not await b.evaluate('(b) => document.activeElement === b'): fallos.append(f'{clave} ampliar un giro: al cerrar ({cerrar}) el foco no vuelve')


async def esperar_pintados(pag):
    """True si todos están dibujados; False si la página ya no hace nada y queda alguno sin dibujar."""
    return await cumple(pag, "() => [...document.querySelectorAll('#tutoriales .diagrama, #tutoriales .dibujo-giro')].every((d) => d.querySelector('svg'))")


async def main():
    solo_tiempos = len(sys.argv) > 1 and sys.argv[1] == 'tiempos'
    sin_tiempos = len(sys.argv) > 1 and sys.argv[1] == 'visual'
    os.makedirs(OUT, exist_ok=True)
    resumen = {'paginas': [], 'tiempos': [], 'fallos': []}
    async with async_playwright() as pw:
        chrome = os.environ.get('CHROME') or next((c for c in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome'] if os.path.exists(c)), None)
        nav = await pw.chromium.launch(executable_path=chrome) if chrome else await pw.chromium.launch()
        async def combinacion(ancho, tema):
                ctx = await nav.new_context(viewport={'width': ancho, 'height': 800 if ancho > 400 else 740})
                await ctx.add_init_script(f"try {{ localStorage.setItem('cubo-solver:tema', '{tema}'); }} catch (e) {{}}")
                await ctx.route(lambda u: not u.startswith('file:'), lambda r: r.abort())
                pag = await ctx.new_page()
                errores = []
                pag.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
                pag.on('pageerror', lambda e: errores.append(str(e)))
                clave = f'{ancho}-{tema}'
                for i in IDS:
                    await ir(pag, BASE + '#/tutoriales/' + i)
                    await pag.wait_for_function('() => document.querySelectorAll("#tutoriales li.algoritmo").length > 0')
                    await pag.evaluate(RECORRER)
                    await esperar_pintados(pag)
                    r = await pag.evaluate(ESTADO)
                    resumen['paginas'].append({'pagina': i, 'ancho': ancho, 'tema': tema, **{k: r[k] for k in ('algoritmos', 'diagramas', 'pintados', 'cenital', 'red', 'square1', 'giros')}})
                    if not r['giros'] or r['girosMal']: resumen['fallos'].append(f'{clave} {i}: notación, {r["giros"]} giros, mal {r["girosMal"][:4]}')
                    sec = pag.locator('section[aria-labelledby="t-notacion"]')
                    await sec.screenshot(path=os.path.join(OUT, f'diagramas-notacion-{i}-{clave}.png'))
                    # ampliar uno con el teclado
                    await ampliar(pag, sec.locator('.dibujo-giro').nth(1), f'{clave} {i}', resumen['fallos'], os.path.join(OUT, f'diagramas-notacion-ampliado-{i}-{clave}.png') if i in ('3x3', 'megaminx') else None)
                    if i in ('3x3', 'megaminx', 'square1'):
                        # apaisado: un móvil tumbado (o la ventana baja)
                        await pag.set_viewport_size({'width': {360: 640, 768: 844}.get(ancho, 1024), 'height': {360: 360, 768: 390}.get(ancho, 480)})
                        await asentar(pag)
                        await ampliar(pag, sec.locator('.dibujo-giro').nth(1), f'{clave} {i} apaisado', resumen['fallos'], os.path.join(OUT, f'diagramas-notacion-ampliado-{i}-apaisado-{clave}.png'))
                        await pag.set_viewport_size({'width': ancho, 'height': 800 if ancho > 400 else 740})
                        await asentar(pag)
                    if r['pintados'] != r['diagramas']: resumen['fallos'].append(f'{clave} {i}: {r["diagramas"] - r["pintados"]} diagramas sin dibujar')
                    if r['diagramas'] != r['algoritmos']: resumen['fallos'].append(f'{clave} {i}: {r["algoritmos"]} algoritmos y {r["diagramas"]} diagramas')
                    if r['sinEtiqueta']: resumen['fallos'].append(f'{clave} {i}: {r["sinEtiqueta"]} diagramas sin descripción')
                    if r['scroll']: resumen['fallos'].append(f'{clave} {i}: scroll horizontal')
                    if r['anchos']: resumen['fallos'].append(f'{clave} {i}: tarjetas más anchas que su sitio {r["anchos"][:3]}')
                    if i == '3x3':
                        # PLL y OLL (las de la etapa, no las de las tablas)
                        for nombre, texto in (('pll', 'T-perm'), ('oll', 'OLL 21')):
                            li = pag.locator('li.algoritmo', has_text=texto).first
                            await li.scroll_into_view_if_needed()
                            await li.screenshot(path=os.path.join(OUT, f'diagramas-{nombre}-{clave}.png'))
                        # ampliar y girar (T-perm)
                        li = pag.locator('li.algoritmo', has_text='T-perm').first
                        await li.locator('.diagrama').click()
                        amp = await li.evaluate("(li) => { const d = li.querySelector('.diagrama'); return { exp: d.getAttribute('aria-expanded'), w: d.getBoundingClientRect().width, li: li.clientWidth } }")
                        if amp['exp'] != 'true' or amp['w'] > amp['li']: resumen['fallos'].append(f'{clave} ampliar: {amp}')
                        antes = await li.locator('.diagrama svg g').first.get_attribute('transform')
                        await li.locator('.girar-diagrama').click()
                        despues = await li.locator('.diagrama svg g').first.get_attribute('transform')
                        if antes == despues: resumen['fallos'].append(f'{clave} girar: no cambia ({antes})')
                        if ancho == 360:
                            await li.scroll_into_view_if_needed()
                            await li.screenshot(path=os.path.join(OUT, f'diagramas-pll-ampliado-girado-{clave}.png'))
                        sc = await pag.evaluate('() => document.documentElement.scrollWidth > document.documentElement.clientWidth')
                        if sc: resumen['fallos'].append(f'{clave} ampliado: scroll horizontal')
                    if i == 'square1':
                        # los 7, con su diagrama propio (capas de arriba y de abajo); uno de cerca y ampliado
                        if r['square1'] != 7 or r['diagramas'] != 7: resumen['fallos'].append(f'{clave} square1: {r["square1"]} de {r["diagramas"]} diagramas propios')
                        li = pag.locator('li.algoritmo', has_text='Esquinas entre capas').first
                        await li.scroll_into_view_if_needed()
                        await li.screenshot(path=os.path.join(OUT, f'diagramas-square1-{clave}.png'))
                        await li.locator('.diagrama').click()
                        amp = await li.evaluate("(li) => { const d = li.querySelector('.diagrama'); return { exp: d.getAttribute('aria-expanded'), w: d.getBoundingClientRect().width, li: li.clientWidth, et: d.getAttribute('aria-label') } }")
                        if amp['exp'] != 'true' or amp['w'] > amp['li'] or 'Cambian de sitio' not in amp['et']: resumen['fallos'].append(f'{clave} square1 ampliar: {amp}')
                        await li.screenshot(path=os.path.join(OUT, f'diagramas-square1-ampliado-{clave}.png'))
                    if i == 'shapemods':
                        # el del Axis (centros que giran sobre sí mismos), de cerca y ampliado
                        li = pag.locator('li.algoritmo', has_text='Girar el centro de arriba').first
                        await li.scroll_into_view_if_needed()
                        await li.locator('.diagrama').click()
                        amp = await li.evaluate("(li) => { const d = li.querySelector('.diagrama'); return { exp: d.getAttribute('aria-expanded'), w: d.getBoundingClientRect().width, li: li.clientWidth, marcas: d.querySelectorAll('svg[data-vista=\"shapemod\"] .marca').length } }")
                        if amp['exp'] != 'true' or amp['w'] > amp['li'] or amp['marcas'] != 1: resumen['fallos'].append(f'{clave} axis ampliar: {amp}')
                        await li.screenshot(path=os.path.join(OUT, f'diagramas-axis-{clave}.png'))
                    if i == 'bandaged':
                        li = pag.locator('li.algoritmo', has_text='Tres aristas (conmutador)').first
                        await li.scroll_into_view_if_needed()
                        await li.screenshot(path=os.path.join(OUT, f'diagramas-bandaged-{clave}.png'))
                # «Con tu cubo»: los algoritmos de la barra UF.UFR
                await ir(pag, BASE + '#/tutoriales/bandaged?bloqueos=UF.UFR')
                await pag.wait_for_selector('#con-tu-cubo .ctc-tipo li.algoritmo')
                await asentar(pag)
                await pag.evaluate(RECORRER)
                await esperar_pintados(pag)
                r = await pag.evaluate("() => { const ds = [...document.querySelectorAll('#con-tu-cubo li.algoritmo .diagrama')]; return { n: document.querySelectorAll('#con-tu-cubo li.algoritmo').length, d: ds.length, p: ds.filter((d) => d.querySelector('svg[data-vista=\"red\"]')).length, scroll: document.documentElement.scrollWidth > document.documentElement.clientWidth } }")
                resumen['paginas'].append({'pagina': 'con-tu-cubo', 'ancho': ancho, 'tema': tema, 'algoritmos': r['n'], 'diagramas': r['d'], 'pintados': r['p']})
                if r['n'] == 0 or r['d'] != r['n'] or r['p'] != r['n']: resumen['fallos'].append(f'{clave} con tu cubo: {r}')
                if r['scroll']: resumen['fallos'].append(f'{clave} con tu cubo: scroll horizontal')
                li = pag.locator('#con-tu-cubo li.algoritmo').first
                await li.scroll_into_view_if_needed()
                await li.screenshot(path=os.path.join(OUT, f'diagramas-con-tu-cubo-{clave}.png'))
                if errores: resumen['fallos'].append(f'{clave}: errores de consola {errores[:3]}')
                await ctx.close()
        # las seis a la vez, cada una en su contexto; los tiempos, después y solos
        if not solo_tiempos: await asyncio.gather(*(combinacion(a, t) for a in ANCHOS for t in TEMAS))
        if not solo_tiempos:
            with open(os.path.join(OUT, 'diagramas.json'), 'w', encoding='utf-8') as f:
                json.dump(resumen, f, ensure_ascii=False, indent=1)
        # tiempos: abrir el 3x3 desde el índice (diagramas visibles) y con las tablas abiertas (los 98)
        for nombre, ancho, cpu in (() if sin_tiempos else (('escritorio', 1280, 1), ('movil-cpu4', 360, 4))):
            ctx = await nav.new_context(viewport={'width': ancho, 'height': 800})
            await ctx.route(lambda u: not u.startswith('file:'), lambda r: r.abort())
            pag = await ctx.new_page()
            if cpu > 1:
                cdp = await ctx.new_cdp_session(pag)
                await cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
            medidas = []
            for vuelta in range(3):
                await ir(pag, BASE + '#/tutoriales')
                await pag.wait_for_selector('.tarjeta-tutorial')
                t = await pag.evaluate("""async () => {
                  const espera = async (cond) => { for (let k = 0; !cond(); k++) { if (k > 5000) throw new Error('no llega: ' + cond); await new Promise((r) => setTimeout(r, 0)); } }; // (tope en vueltas: un cuelgue es un fallo con nombre)
                  const t0 = performance.now();
                  location.hash = '#/tutoriales/3x3';
                  await espera(() => document.querySelectorAll('#tutoriales li.algoritmo').length > 0);
                  const t1 = performance.now();
                  // el primer algoritmo: se baja hasta él y se espera a su diagrama
                  const primero = document.querySelector('#tutoriales .diagrama');
                  primero.scrollIntoView({ block: 'center' });
                  await espera(() => !!primero.querySelector('svg'));
                  const t2 = performance.now();
                  document.querySelectorAll('#tutoriales details').forEach((d) => { d.open = true; });
                  // de pantalla en pantalla, al primero que falte (la página puede crecer mientras se dibuja)
                  for (let falta; (falta = document.querySelector('#tutoriales .diagrama:not([data-pintado])'));) { falta.scrollIntoView(); await espera(() => falta.dataset.pintado); }
                  await espera(() => [...document.querySelectorAll('#tutoriales .diagrama')].every((d) => d.querySelector('svg')));
                  return { pagina: Math.round(t1 - t0), primerDiagrama: Math.round(t2 - t1), todos: Math.round(performance.now() - t1), n: document.querySelectorAll('#tutoriales .diagrama svg').length };
                }""")
                medidas.append(t)
            resumen['tiempos'].append({'caso': nombre, 'cpu': cpu, 'medidas': medidas})
            print(resumen['tiempos'][-1], flush=True)
            for tut in ('square1', '6x6', 'clover'):
                medidas = []
                for vuelta in range(3):
                    await ir(pag, BASE + '#/tutoriales')
                    await pag.wait_for_selector('.tarjeta-tutorial')
                    medidas.append(await pag.evaluate("""async (tut) => {
                      const espera = async (cond) => { for (let k = 0; !cond(); k++) { if (k > 5000) throw new Error('no llega: ' + cond); await new Promise((r) => setTimeout(r, 0)); } }; // (tope en vueltas: un cuelgue es un fallo con nombre)
                      const t0 = performance.now();
                      location.hash = '#/tutoriales/' + tut;
                      await espera(() => document.querySelectorAll('#tutoriales .dibujo-giro').length > 0);
                      const ds = [...document.querySelectorAll('#tutoriales .dibujo-giro')];
                      const visible = (d) => { if (d.closest('details:not([open])')) return false; const r = d.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
                      const t1 = performance.now();
                      document.querySelector('#tutoriales .notacion').scrollIntoView();
                      await espera(() => ds.filter(visible).every((d) => d.querySelector('svg')));
                      const t2 = performance.now();
                      document.querySelectorAll('#tutoriales .mas-giros').forEach((d) => { d.open = true; });
                      for (const d of ds) { d.scrollIntoView(); await espera(() => d.querySelector('svg')); }
                      return { pagina: Math.round(t1 - t0), visibles: Math.round(t2 - t1), todos: Math.round(performance.now() - t1), n: ds.length };
                    }""", tut))
                resumen['tiempos'].append({'caso': f'notación {tut} {nombre}', 'cpu': cpu, 'medidas': medidas})
            await ctx.close()
        await nav.close()
    with open(os.path.join(OUT, 'diagramas-tiempos.json' if solo_tiempos else 'diagramas.json'), 'w', encoding='utf-8') as f:
        json.dump(resumen, f, ensure_ascii=False, indent=1)
    print(f'{len(resumen["paginas"])} páginas comprobadas; fallos: {len(resumen["fallos"])}')
    for x in resumen['tiempos']: print(' tiempo', x)
    for x in resumen['fallos']: print(' -', x)
    sys.exit(1 if resumen['fallos'] else 0)

asyncio.run(main())
