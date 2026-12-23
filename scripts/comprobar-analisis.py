# Análisis de una configuración muy difícil en Chromium real (sesión «análisis que no acaba»; opcional:
# Python + Playwright y Chrome).
#   python scripts/comprobar-analisis.py [filtro de configuración]
# Abre el enlace del 5x5 de TheMaoiSha, que antes no acababa de analizarse. En cada configuración
# (escritorio oscuro / claro; móvil oscuro / claro con CPU ×4):
#   - la fase y el progreso se ven, y avanzan; «Cancelar» para el análisis y la app sigue usable
#     (se pide un scramble de otro puzzle); volver a analizar acaba.
#   - mientras analiza se puede editar un bloque.
#   - scramble, cargar y resolver; al recargar, el análisis sale guardado del navegador. Botón ≥ 44 px, sin scroll horizontal, sin errores de consola.
# Los tiempos se imprimen, no se exigen. Capturas en docs/capturas/analisis/ (no se suben a git).
import asyncio, json, os, sys, time
from playwright.async_api import async_playwright
from esperas import caja_de, asentar, esperar, fotogramas, ir, ir_hash, solucion

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file:///' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/').lstrip('/')
OUT = os.path.join(RAIZ, 'docs/capturas/analisis')
CHROME = os.environ.get('CHROME') or next((c for c in [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(c)), None)
ENLACE = '#/bandaged?puzzle=5x5&bloqueos=B.B23.BL-B13.BL3-B31.B32.B33.BL1-D.D21.DL-D11.DL3-D31.D32.D33.DL1-DB.DB1.DB3.DBL.DBR-F.F21.FL-F11.F12.F13.FL3.L13.U31.U32.U33.UF.UF1.UF3.UFL.UL3-F31.FL1-FR1.R31.R32-R13.R23.UR1-U.U21.UL-U11.UL1'
MOVIL = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
CONFIGS = [
    ('escritorio-oscuro', dict(viewport={'width': 1280, 'height': 900}), 'oscuro', 1),
    ('escritorio-claro', dict(viewport={'width': 1280, 'height': 900}), 'claro', 1),
    ('movil-oscuro', MOVIL, 'oscuro', 4),
    ('movil-claro', MOVIL, 'claro', 4),
]
MARCHA = "(() => { const c = document.getElementById('analisis-marcha'); return { visible: !c.hidden, texto: document.getElementById('analisis-fase').textContent, valor: document.getElementById('analisis-progreso').value, boton: document.getElementById('analisis-boton').dataset.accion || '' }; })()"
SCRAMBLE_LISTO = "(() => { const e = document.getElementById('scramble'); return e.textContent.length > 20 && !e.classList.contains('generando') && !/Sin scramble/.test(e.textContent); })()"

# el análisis ya está guardado en el navegador (IndexedDB; ver src/app/analisis-guardado.js)
ANALISIS_EN_DISCO = """() => new Promise((si) => {
  const r = indexedDB.open('cubo-solver-analisis', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('analisis'); };
  r.onerror = () => si(false);
  r.onsuccess = () => { const db = r.result, n = db.transaction('analisis').objectStore('analisis').count();
    n.onsuccess = () => { db.close(); si(n.result > 0); }; n.onerror = () => { db.close(); si(false); }; };
})"""

async def analizar(pg, t0):
    """Sigue el progreso hasta que acaba: [segundos, texto, %] de cada fase nueva."""
    pasos, ultimo, anterior = [], '', -1
    for _ in range(36_000):  # (tope contra un cuelgue: una hora a 60 fotogramas/s; un análisis tarda segundos)
        m = await pg.evaluate(MARCHA)
        if not m['visible']:
            # (acabado; o tan deprisa que no se ha visto ninguna fase)
            if pasos or await pg.evaluate(SCRAMBLE_LISTO): break
        else:
            fase = m['texto'].split(': ', 1)[-1]
            if fase != ultimo: pasos.append([round(time.time() - t0, 1), fase, m['valor']]); ultimo = fase
            assert m['valor'] >= anterior, f'el progreso retrocede: {anterior} -> {m}'
            anterior = m['valor']
        await fotogramas(pg, 6)
    else:
        raise AssertionError(f'el análisis no acaba: {pasos}')
    return pasos, round(time.time() - t0, 1)

async def probar(b, cfg, opts, tema, cpu, errores, res):
    ctx = await b.new_context(**opts)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errores.append(f'{cfg}: {e}'))
    pg.on('console', lambda m: errores.append(f'{cfg}: {m.text}') if m.type == 'error' else None)
    fila = {'config': cfg, 'cpu': cpu}
    # (el freno de la CPU no llega al Worker: el tiempo del análisis con CPU ×4 lo mide medir())
    if cpu > 1:
        cdp = await ctx.new_cdp_session(pg)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
    await ir(pg, URL + ENLACE)
    t0 = time.time()
    await pg.wait_for_function(f'({MARCHA}).visible && ({MARCHA}).valor > 0')
    if (tema == 'claro') != (await pg.evaluate('cuboSolver.estado().tema') == 'claro'): await pg.click('#tema')
    m = await pg.evaluate(MARCHA)
    assert 'paso' in m['texto'] and m['boton'] == 'cancelar', m
    caja = await caja_de(pg, pg.locator('#analisis-boton'))
    assert caja['height'] >= 44 and caja['width'] >= 44, caja
    await pg.locator('#analisis-marcha').scroll_into_view_if_needed()
    await pg.screenshot(path=os.path.join(OUT, f'{cfg}-analizando.png'))
    # cancelar, y la app queda usable
    await pg.click('#analisis-boton')
    await pg.wait_for_function("document.getElementById('analisis-boton').dataset.accion === 'analizar'")
    await asentar(pg)
    await pg.screenshot(path=os.path.join(OUT, f'{cfg}-cancelado.png'))
    t = time.time()
    await ir_hash(pg, '#/wca/3x3')
    await pg.wait_for_function(f"cuboSolver.estado().puzzle === '3x3' && {SCRAMBLE_LISTO}")
    fila['tras cancelar: scramble 3x3 (s)'] = round(time.time() - t, 1)
    # volver al enlace: se analiza de nuevo y acaba
    await ir_hash(pg, ENLACE)
    t0 = time.time()
    await pg.wait_for_function(f'({MARCHA}).visible && ({MARCHA}).boton === "cancelar"')
    await pg.click('#bloq-nuevo')  # editar mientras analiza
    fila['fases'], fila['análisis (s)'] = await analizar(pg, t0)
    await pg.wait_for_function(SCRAMBLE_LISTO)
    fila['scramble a la vista (s)'] = round(time.time() - t0, 1)
    fila['longitud'] = await pg.text_content('#longitud')
    fila['aviso'] = await pg.text_content('#aviso-scramble-texto')
    fila['calidad'] = await pg.text_content('#calidad-practico')
    assert 'no de estado aleatorio' in fila['aviso']
    fila['análisis'] = (await pg.text_content('#bloq-analisis'))[:600]
    await pg.locator('#bloq-analisis').scroll_into_view_if_needed()
    await pg.screenshot(path=os.path.join(OUT, f'{cfg}-analizado.png'))
    # con los bloques a medio editar no se carga ni se resuelve (el estado no se ve); «Terminar y aplicar» sale de la edición
    assert await pg.evaluate("['cargar', 'resolver'].every((i) => document.getElementById(i).disabled)")
    await pg.click('#bloq-aplicar')
    await pg.wait_for_function(f"!document.getElementById('resolver').disabled && {SCRAMBLE_LISTO}")
    await pg.click('#cargar')
    t = time.time()
    await pg.click('#resolver')
    await solucion(pg)
    assert not await pg.query_selector('#mensajes .error'), await pg.text_content('#mensajes')
    fila['resolver (s)'] = round(time.time() - t, 1)
    fila['solución'] = await pg.evaluate("document.querySelectorAll('#solucion .movs li').length")
    ancho = await pg.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    assert ancho <= 0, f'{cfg}: scroll horizontal de {ancho}px'
    await pg.locator('#aviso-scramble').scroll_into_view_if_needed()
    await pg.screenshot(path=os.path.join(OUT, f'{cfg}-resuelto.png'))
    # recargar: el análisis sale guardado del navegador, sin repetirlo (y sirve para otro scramble y resolver)
    await esperar(pg, ANALISIS_EN_DISCO)
    # (la app deja de esperar al disco a los 1,5 s y entonces analiza de nuevo: con la máquina cargada se vuelve a abrir)
    for _ in range(5):
        await pg.reload()
        t = time.time()
        await pg.wait_for_function("/Análisis guardado|Tablas generadas/.test(document.getElementById('bloq-analisis').textContent)")
        if 'Análisis guardado' in await pg.text_content('#bloq-analisis'): break
    else: raise AssertionError(f'{cfg}: al volver a abrir el enlace no sale el análisis guardado')
    await pg.wait_for_function(SCRAMBLE_LISTO)
    fila['reabrir el enlace: análisis y scramble (s)'] = round(time.time() - t, 1)
    fila['guardado'] = await pg.inner_text('#bloq-analisis .tenue')
    await pg.click('#cargar')
    await pg.click('#resolver')
    await solucion(pg)
    assert not await pg.query_selector('#mensajes .error'), await pg.text_content('#mensajes')
    res.append(fila)
    print(json.dumps(fila, ensure_ascii=False, indent=1), flush=True)
    await ctx.close()

async def medir(b, cpu):
    """Tiempo del análisis con la CPU frenada de verdad: sin Worker, todo va en el hilo que se frena."""
    ctx = await b.new_context(**(MOVIL if cpu > 1 else {}))
    pg = await ctx.new_page()
    await pg.add_init_script('delete window.Worker')
    cdp = await ctx.new_cdp_session(pg)
    await cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
    await ir(pg, URL + ENLACE)
    await pg.wait_for_function("/Tablas generadas/.test(document.getElementById('bloq-analisis').textContent)")
    t = await pg.inner_text('#bloq-analisis .tenue')
    print(f'sin Worker, CPU ×{cpu}: {t}', flush=True)
    await ctx.close()

async def main():
    os.makedirs(OUT, exist_ok=True)
    errores, res = [], []
    filtro = sys.argv[1] if len(sys.argv) > 1 else ''
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        for cfg, opts, tema, cpu in CONFIGS:
            if filtro in cfg: await probar(b, cfg, opts, tema, cpu, errores, res)
        if not filtro or filtro == 'medir':
            for cpu in (1, 4): await medir(b, cpu)
        await b.close()
    print('errores de consola:', errores or 'ninguno')
    if errores: sys.exit(1)

asyncio.run(main())
