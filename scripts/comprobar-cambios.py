# Comprobación en Chromium real del cambio de puzzle (opcional; Python + Playwright + Chrome).
#   python3 scripts/comprobar-cambios.py
# Escritorio y móvil: cambia de puzzle muchas veces seguidas (cada ~120 ms) y comprueba,
# justo después de cada clic y mientras llegan las respuestas, que el panel del scramble
# y el de resolver son del mismo puzzle y que la etiqueta del tipo de scramble es la suya.
# Mide cuánto tarda en verse el scramble (0 ms si estaba precargado) y guarda capturas
# en docs/capturas/cambios-*.jpg.
#   python3 scripts/comprobar-cambios.py editor      solo la segunda parte (sin argumento, las dos):
# - en 360, 768 y 1280 px × oscuro / claro, lo pintado sigue ahí al ir al tutorial y volver, al cambiar de puzzle y volver y
#   al pulsar el chip del mismo puzzle; «Cancelar» (3x3x5) lo dice y deja resolver otra vez; sin errores de consola ni
#   scroll horizontal;
# - al dejar el 7x7 mientras se resuelve, cuánto espera la solución del 2x2: por http (dist/pages) la búsqueda se corta con
#   la señal, y al volver el 7x7 no regenera sus tablas; por file:// el navegador no deja verla y espera a que acabe.
import asyncio, functools, http.server, json, os, sys, tempfile, threading, time
from playwright.async_api import async_playwright
from esperas import HERRAMIENTA_LISTA, asentar, esperar, fotogramas, ir, ir_hash, solucion

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Noche 11: la app abre en la portada; las herramientas están en #/wca (WCA Puzzles).
BASE = 'file:///' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/').lstrip('/')
URL = BASE + '#/wca'
TMP = tempfile.gettempdir()
OUT = os.path.join(RAIZ, 'docs/capturas')
SECUENCIA = ['Pyraminx', '7x7', 'Skewb', 'Megaminx', 'Square-1', '3x3', '6x6', '2x2', '4x4', '5x5']
ESTADO = {'2x2', '3x3', 'Pyraminx', 'Skewb', 'Square-1'}
CONFIGS = [
    ('escritorio', dict(viewport={'width': 1280, 'height': 900}, color_scheme='light')),
    ('movil', dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme='dark')),
]
COMPROBAR = """() => {
  const chip = document.querySelector('#selector .chip[aria-pressed="true"]').textContent;
  return { chip, scr: document.getElementById('panel-scramble').dataset.puzzle, res: document.getElementById('panel-resolver').dataset.puzzle,
    tipo: document.getElementById('tipo-scramble').textContent, generando: document.getElementById('scramble').classList.contains('generando') };
}"""
ID = {'2x2': '2x2', '3x3': '3x3', '4x4': '4x4', '5x5': '5x5', '6x6': '6x6', '7x7': '7x7', 'Pyraminx': 'pyraminx', 'Skewb': 'skewb', 'Square-1': 'square1', 'Megaminx': 'megaminx'}

def revisar(d, fallos, donde):
    esperado = ID[d['chip']]
    if d['scr'] != esperado or d['res'] != esperado:
        fallos.append(f"{donde}: chip {d['chip']}, scramble {d['scr']}, resolver {d['res']}")
    tipo_ok = d['tipo'] == 'estado aleatorio' if d['chip'] in ESTADO else d['tipo'].startswith('movimientos aleatorios')
    if not tipo_ok:
        fallos.append(f"{donde}: etiqueta '{d['tipo']}' en {d['chip']}")

ARGS_CHROME = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
EDITOR = "() => JSON.stringify(cuboSolver.editor())"
ANCHOS = [
    ('360', dict(viewport={'width': 360, 'height': 780}, device_scale_factor=2, is_mobile=True, has_touch=True)),
    ('768', dict(viewport={'width': 768, 'height': 1024})),
    ('1280', dict(viewport={'width': 1280, 'height': 860})),
]


async def editor_y_cancelar(b, errores, fallos):
    for ancho, opts in ANCHOS:
        for tema in ['dark', 'light']:
            donde = f'{ancho} {tema}'
            ctx = await b.new_context(**opts)
            await ctx.add_init_script(f"localStorage.setItem('cubo-solver:tema', '{'oscuro' if tema == 'dark' else 'claro'}'); localStorage.setItem('cubo-solver:modo3d', JSON.stringify({{ previa: '2d', edicion: '2d', solucion: '2d' }}))")
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e, d=donde: errores.append(f'{d}: {e}'))
            pg.on('console', lambda m, d=donde: errores.append(f'{d}: {m.text}') if m.type == 'error' else None)
            async def ancha(que):
                if await pg.evaluate("document.documentElement.scrollWidth > innerWidth"): fallos.append(f'{donde}: scroll horizontal ({que})')
            async def igual(que):
                if await pg.evaluate(EDITOR) != pintado: fallos.append(f'{donde}: lo pintado se ha perdido ({que})')
                if await pg.locator('#deshacer').is_disabled(): fallos.append(f'{donde}: no se puede deshacer ({que})')
            await ir(pg, URL + '/3x3')
            await pg.wait_for_function(HERRAMIENTA_LISTA)
            await pg.locator('#paleta .color').nth(1).click()
            await pg.locator('#vista-editor .pegatina').first.click()
            pintado = await pg.evaluate(EDITOR)
            if await pg.evaluate("cuboSolver.resuelto()"): fallos.append(f'{donde}: no se ha pintado')
            await ir_hash(pg, '#/tutoriales/3x3')
            await ir_hash(pg, '#/wca/3x3')
            await pg.wait_for_function(HERRAMIENTA_LISTA)
            await igual('tutorial')
            await pg.locator('#selector .chip', has_text='Skewb').first.click()
            await pg.wait_for_function("cuboSolver.estado().puzzle === 'skewb'")
            await pg.locator('#selector .chip', has_text='3x3').first.click()
            await pg.wait_for_function("cuboSolver.estado().puzzle === '3x3'")
            await igual('otro puzzle')
            await pg.locator('#selector .chip', has_text='3x3').first.click()
            await fotogramas(pg, 3)
            await igual('el mismo chip')
            await ancha('3x3')
            await asentar(pg)
            await pg.screenshot(path=f'{OUT}/editor-{ancho}-{tema}.jpg', quality=70, type='jpeg')
            # «Cancelar», pulsado en cuanto aparece
            await ir_hash(pg, '#/cuboides/3x3x5')
            await pg.wait_for_function(HERRAMIENTA_LISTA)
            await pg.click('#cargar')
            await pg.evaluate("""() => { const o = new MutationObserver(() => { const c = document.querySelector('.cancelar-resolver'); if (c) { o.disconnect(); c.click(); } });
              o.observe(document.getElementById('mensajes'), { childList: true, subtree: true }); }""")
            await pg.click('#resolver')
            await pg.wait_for_function("/Búsqueda cancelada: no hay solución/.test(document.getElementById('mensajes').textContent)")
            await ancha('cancelada')
            await asentar(pg)
            await pg.screenshot(path=f'{OUT}/cancelar-{ancho}-{tema}.jpg', quality=70, type='jpeg')
            await pg.click('#resolver')
            await solucion(pg)
            if await pg.locator('#solucion').is_hidden(): fallos.append(f'{donde}: tras cancelar no se resuelve')
            await ctx.close()
            print('editor y cancelar', donde, flush=True)


class Callado(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


async def dejar_resolviendo(b, errores, fallos):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Callado, directory=os.path.join(RAIZ, 'dist/pages')))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    datos = {}
    for modo, base in [('http', f'http://127.0.0.1:{srv.server_port}/index.html'), ('file', BASE)]:
        ctx = await b.new_context(viewport={'width': 1280, 'height': 860})
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e, d=modo: errores.append(f'{d}: {e}'))
        # (el favicon que pide el navegador no está en dist/pages)
        pg.on('console', lambda m, d=modo: errores.append(f'{d}: {m.text}') if m.type == 'error' and 'favicon' not in str(m.location) else None)
        await ir(pg, base + '#/wca/2x2')
        await esperar(pg, "/generadas/.test(document.getElementById('aviso-tablas').textContent)")
        await pg.locator('#selector .chip', has_text='7x7').first.click()
        await esperar(pg, "cuboSolver.estado().puzzle === '7x7' && /generadas/.test(document.getElementById('aviso-tablas').textContent)")
        medidas = []
        for _ in range(3):
            await pg.click('#cargar')
            medidas.append(await pg.evaluate("""async () => {
              const $ = (id) => document.getElementById(id), chip = (n) => [...document.querySelectorAll('#selector .chip')].find((c) => c.textContent === n);
              const hasta = async (f) => { while (!f()) await new Promise((r) => setTimeout(r, 5)); };
              $('resolver').click();
              await hasta(() => /Buscando/.test($('mensajes').textContent));
              const t = performance.now();
              await hasta(() => performance.now() - t > 100); // (que el Worker esté ya buscando)
              const t0 = performance.now();
              chip('2x2').click();
              await hasta(() => cuboSolver.estado().puzzle === '2x2' && !$('cargar').disabled && !$('scramble').classList.contains('generando'));
              $('cargar').click(); $('resolver').click();
              await hasta(() => !$('solucion').hidden);
              const ms = Math.round(performance.now() - t0);
              chip('7x7').click();
              await hasta(() => cuboSolver.estado().puzzle === '7x7' && !$('scramble').classList.contains('generando') && !$('cargar').disabled);
              return ms; }"""))
        await pg.click('#cargar')
        await pg.click('#resolver')
        await solucion(pg)
        await pg.click('#r-fin')
        if not await pg.evaluate("cuboSolver.resuelto()"): fallos.append(f'{modo}: el 7x7 no queda resuelto tras dejarlo a medias')
        datos[modo] = medidas
        print(f'dejar el 7x7 resolviéndose, solución del 2x2 ({modo}):', medidas, 'ms', flush=True)
        await ctx.close()
    srv.shutdown()
    return datos


async def segunda_parte():
    os.makedirs(OUT, exist_ok=True)
    errores, fallos = [], []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=ARGS_CHROME)
        esperas = await dejar_resolviendo(b, errores, fallos)
        await editor_y_cancelar(b, errores, fallos)
        await b.close()
    with open(os.path.join(OUT, 'cambios-editor.json'), 'w', encoding='utf-8') as f:
        json.dump({'ms_2x2_tras_dejar_7x7': esperas, 'fallos': fallos, 'errores': errores}, f, indent=1, ensure_ascii=False)
    print('fallos:', fallos, 'errores de consola:', errores)
    assert not fallos and not errores


async def main():
    os.makedirs(OUT, exist_ok=True)
    resumen, errores = {}, []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'),
                                    args=ARGS_CHROME)
        for cfg, opts in CONFIGS:
            ctx = await b.new_context(**opts)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e, c=cfg: errores.append(f'{c}: {e}'))
            pg.on('console', lambda m, c=cfg: errores.append(f'{c}: {m.text}') if m.type == 'error' else None)
            await ir(pg, URL)
            await esperar(pg, "() => window.cuboSolver && !!cuboSolver.estado().puzzle")
            fallos, capturas, esperas = [], [], []
            for vuelta in range(3):
                for k, nombre in enumerate(SECUENCIA):
                    t0 = time.time()
                    await pg.locator('#selector .chip', has_text=nombre).first.click()
                    d = await pg.evaluate(COMPROBAR)
                    revisar(d, fallos, f'vuelta {vuelta + 1}, tras pulsar {nombre}')
                    if vuelta == 0 and k < 4:
                        f = f'{TMP}/cambio-{cfg}-{k}.png'
                        await pg.screenshot(path=f)
                        capturas.append((f, nombre, d['generando']))
                    # unas cuantas comprobaciones más mientras llegan respuestas
                    for _ in range(3):
                        await fotogramas(pg, 2)
                        revisar(await pg.evaluate(COMPROBAR), fallos, f'vuelta {vuelta + 1}, {nombre} (+ms)')
                    if vuelta == 2:
                        # última vuelta: ¿estaba el scramble al momento (precargado)? y cuánto tardó si no
                        if d['generando']:
                            await pg.wait_for_function("!document.getElementById('scramble').classList.contains('generando')")
                            esperas.append((nombre, 'generando', round((time.time() - t0) * 1000)))
                        else:
                            esperas.append((nombre, 'al momento'))
            await asentar(pg)
            await pg.screenshot(path=f'{TMP}/cambio-{cfg}-final.png')
            capturas.append((f'{TMP}/cambio-{cfg}-final.png', 'final', False))
            resumen[cfg] = {'fallos': fallos[:10], 'n_fallos': len(fallos), 'vuelta3_scramble_al_pulsar': esperas}
            print(cfg, json.dumps(resumen[cfg], ensure_ascii=False), flush=True)
            # hoja de capturas
            from PIL import Image, ImageDraw
            ims = [Image.open(f).convert('RGB') for f, _, _ in capturas]
            h = 900 if cfg == 'escritorio' else 1100
            ims = [i.resize((int(i.width * h / i.height), h)) for i in ims]
            W = sum(i.width for i in ims) + 10 * len(ims)
            hoja = Image.new('RGB', (W, h + 40), 'white')
            dr = ImageDraw.Draw(hoja)
            x = 0
            for (f, nombre, gen), im in zip(capturas, ims):
                hoja.paste(im, (x, 40))
                dr.text((x + 6, 10), f"{'justo tras pulsar ' + nombre if nombre != 'final' else 'al final'}{' (generando)' if gen else ''}", fill='black')
                x += im.width + 10
            hoja = hoja.resize((W // 2, (h + 40) // 2))
            hoja.save(f'{OUT}/cambios-{cfg}.jpg', quality=80)
            await ctx.close()
        await b.close()
    with open(os.path.join(OUT, 'cambios.json'), 'w') as f:
        json.dump({'resumen': resumen, 'errores': errores}, f, indent=1, ensure_ascii=False)
    print('errores de consola:', errores)
    assert not errores
    assert all(r['n_fallos'] == 0 for r in resumen.values())

if 'editor' not in sys.argv[1:]: asyncio.run(main())
asyncio.run(segunda_parte())
