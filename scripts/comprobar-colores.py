# Colores personalizados en Chromium real (sesión «colores personalizados"; opcional: Python + Playwright y Chrome).
#   python scripts/comprobar-colores.py
# Para cada configuración (escritorio / móvil 390 px, tema oscuro / claro):
#   - Square-1: «Colores» → negro en lugar de blanco; la vista 2D y la 3D (paleta de la escena) lo usan; el
#     scramble no cambia; tras recargar se conserva; «Restablecer colores estándar» vuelve al blanco.
#   - 3x3: nombres propios en los mensajes (negro en vez de blanco) y aviso al elegir un color igual a otro.
#   - Mirror Blocks: otro color de material (dorado) en 2D y 3D.
#   - Objetivos táctiles del panel ≥ 44 px, sin scroll horizontal, sin errores de consola.
# Capturas en docs/capturas/colores/ (no se suben a git).
import asyncio, json, os, sys
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/')
if not URL.startswith('file:///'):
    URL = URL.replace('file://', 'file:///')
OUT = os.path.join(RAIZ, 'docs/capturas/colores')
CHROME = os.environ.get('CHROME') or next((c for c in [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(c)), None)
CONFIGS = [
    ('escritorio-oscuro', dict(viewport={'width': 1280, 'height': 900}), 'oscuro'),
    ('escritorio-claro', dict(viewport={'width': 1280, 'height': 900}), 'claro'),
    ('movil-oscuro', dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True), 'oscuro'),
    ('movil-claro', dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True), 'claro'),
]
NEGRO = '#1c1c1e'
DORADO = '#d4af37'

async def listo(pg):
    await pg.wait_for_function("!document.getElementById('nuevo').disabled", timeout=90000)
    await pg.wait_for_timeout(300)

async def poner_tema(pg, tema):
    actual = await pg.evaluate('cuboSolver.estado().tema')
    if (tema == 'claro') != (actual == 'claro'):
        await pg.click('#tema')

async def tamanos_tactiles(pg):
    # botones y campos del panel: alto y ancho ≥ 44 px
    return await pg.evaluate("""() => [...document.querySelectorAll('#hoja-colores button:not([hidden]), #hoja-colores input[type=text], #hoja-colores label.color-otro')]
      .filter((e) => e.offsetParent !== null)
      .map((e) => { const r = e.getBoundingClientRect(); return { cl: e.className, w: Math.round(r.width), h: Math.round(r.height) }; })
      .filter((r) => r.w < 44 || r.h < 44)""")

async def sin_scroll(pg, cfg):
    ancho = await pg.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    assert ancho <= 0, f'{cfg}: scroll horizontal de {ancho}px'

async def probar(b, cfg, opts, tema, errores, res):
    ctx = await b.new_context(**opts)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errores.append(f'{cfg}: {e}'))
    pg.on('console', lambda m: errores.append(f'{cfg}: {m.text}') if m.type == 'error' else None)
    fila = {'config': cfg}

    # ---- Square-1: negro en lugar de blanco ----
    await pg.goto(URL + '#/wca/square1')
    await listo(pg)
    await poner_tema(pg, tema)
    scramble = await pg.text_content('#scramble')
    await pg.click('#colores')
    await pg.wait_for_selector('#hoja-colores')
    peque = await tamanos_tactiles(pg)
    await pg.click('#hoja-colores li[data-i="0"] .color-muestra')
    peque += await tamanos_tactiles(pg)
    fila['tactiles_pequenos'] = peque
    await pg.screenshot(path=f'{OUT}/{cfg}-square1-panel.png')
    await pg.click(f'#hoja-colores li[data-i="0"] .color-sugerido[data-hex="{NEGRO}"]')
    nombre = await pg.input_value('#hoja-colores li[data-i="0"] .color-nombre')
    fila['nombre_auto'] = nombre
    await sin_scroll(pg, cfg)
    await pg.click('#hoja-colores .hoja-pie .principal')
    await pg.wait_for_selector('#hoja-colores', state='detached')
    pal = await pg.evaluate('cuboSolver.paleta()')
    fila['sq1_paleta0'] = pal[0]['hex']
    fila['sq1_scramble_igual'] = (await pg.text_content('#scramble')) == scramble
    # 3D (vista previa) y 2D (editor en 2D)
    v3d = await pg.evaluate("(() => { const v = cuboSolver.vista3D('previa'); return !!v; })()")
    fila['sq1_3d'] = v3d
    await pg.click('#modo-editor button[data-modo="2d"]')
    svg = await pg.inner_html('#vista-editor')
    fila['sq1_2d_negro'] = NEGRO in svg and '#f4f4f4' not in svg
    await pg.screenshot(path=f'{OUT}/{cfg}-square1-negro.png', full_page=False)
    await pg.locator('#panel-resolver').screenshot(path=f'{OUT}/{cfg}-square1-editor-2d.png')
    await pg.locator('#panel-scramble').screenshot(path=f'{OUT}/{cfg}-square1-scramble-3d.png')
    # recargar: se conserva
    await pg.reload()
    await listo(pg)
    pal = await pg.evaluate('cuboSolver.paleta()')
    fila['sq1_tras_recargar'] = pal[0]['hex'] == NEGRO and pal[0]['nombre'] == 'negro'

    # ---- 3x3: nombres en los mensajes y aviso de colores iguales ----
    await pg.goto(URL + '#/wca/3x3')
    await listo(pg)
    await pg.click('#colores')
    await pg.click('#hoja-colores li[data-i="0"] .color-muestra')
    await pg.click(f'#hoja-colores li[data-i="0"] .color-sugerido[data-hex="{NEGRO}"]')
    # azul (5) = rojo (1): aviso al elegir
    await pg.click('#hoja-colores li[data-i="5"] .color-muestra')
    await pg.click('#hoja-colores li[data-i="5"] .color-sugerido[data-hex="#d62828"]')
    aviso = await pg.text_content('#hoja-colores li[data-i="5"] .color-aviso') or ''
    fila['aviso_igual'] = 'mismo color' in aviso
    await pg.screenshot(path=f'{OUT}/{cfg}-3x3-aviso.png')
    # deshacer el azul (vuelve a azul): el aviso desaparece
    await pg.click('#hoja-colores li[data-i="5"] .color-sugerido[data-hex="#1d5ad8"]')
    fila['aviso_quitado'] = await pg.locator('#hoja-colores .color-aviso').count() == 0
    await pg.click('#hoja-colores .hoja-pie .principal')
    # una pegatina blanca pintada de rojo: el validador dice qué color falta, con su nombre
    await pg.click('#modo-editor button[data-modo="2d"]')
    await pg.click('#resetear')
    await pg.locator('#paleta .color').nth(1).click()
    await pg.click('#vista-editor [data-i="0"]')
    await pg.click('#resolver')
    await pg.wait_for_selector('#mensajes .mensaje.error', timeout=60000)
    txt = await pg.text_content('#mensajes') or ''
    fila['mensajes_negro'] = ('negr' in txt) and ('blanc' not in txt.lower())
    await pg.locator('#panel-resolver').screenshot(path=f'{OUT}/{cfg}-3x3-mensajes.png')
    await pg.click('#resetear')
    # restablecer
    await pg.click('#colores')
    await pg.click('#hoja-colores [data-accion="restablecer"]')
    await pg.click('#hoja-colores .hoja-pie .principal')
    pal = await pg.evaluate('cuboSolver.paleta()')
    fila['restablecido'] = pal[0]['hex'] == '#f4f4f4' and pal[0]['nombre'] == 'blanco'

    # ---- Mirror Blocks: color del material ----
    await pg.goto(URL + '#/shapemods/mirror')
    await listo(pg)
    await pg.click('#colores')
    await pg.click('#hoja-colores li[data-i="0"] .color-muestra')
    await pg.click(f'#hoja-colores li[data-i="0"] .color-sugerido[data-hex="{DORADO}"]')
    await pg.click('#hoja-colores .hoja-pie .principal')
    pal = await pg.evaluate('cuboSolver.paleta()')
    fila['mirror_material'] = pal[0]['hex']
    await pg.click('#modo-editor button[data-modo="2d"]')
    svg = await pg.inner_html('#vista-editor')
    fila['mirror_2d_distinto'] = 'c9ced6' not in svg.lower() and '<polygon' in svg
    await sin_scroll(pg, cfg)

    # ---- Fisher Cube (sesión «shape mods con colores», shape mod con colores): negro en lugar de blanco, en 2D, 3D y «Colocar piezas» ----
    await pg.goto(URL + '#/shapemods/fisher')
    await listo(pg)
    svg_antes = await pg.inner_html('#vista-editor')
    await pg.click('#colocar-piezas')
    await pg.wait_for_selector('#colocar')
    mini_antes = await pg.inner_html('#colocar-bandeja')
    await pg.click('#colocar-cancelar')
    await pg.wait_for_function("!document.getElementById('colocar')", timeout=10000)
    await pg.click('#colores')
    await pg.click('#hoja-colores li[data-i="0"] .color-muestra')
    await pg.click(f'#hoja-colores li[data-i="0"] .color-sugerido[data-hex="{NEGRO}"]')
    await pg.click('#hoja-colores .hoja-pie .principal')
    pal = await pg.evaluate('cuboSolver.paleta()')
    fila['fisher_blanco_a_negro'] = pal[0]['hex'] == NEGRO
    svg = await pg.inner_html('#vista-editor')
    fila['fisher_2d_distinto'] = svg != svg_antes and '<polygon' in svg
    await pg.click('#colocar-piezas')
    await pg.wait_for_selector('#colocar')
    mini = await pg.inner_html('#colocar-bandeja')
    fila['fisher_bandeja_cambia'] = mini != mini_antes and '<polygon' in mini
    await pg.screenshot(path=f'{OUT}/{cfg}-fisher-colocar-negro.png', full_page=False)
    await pg.click('#colocar-cancelar')
    await pg.wait_for_function("!document.getElementById('colocar')", timeout=10000)
    await pg.locator('#panel-resolver').screenshot(path=f'{OUT}/{cfg}-fisher-negro.png')
    await pg.screenshot(path=f'{OUT}/{cfg}-mirror-dorado.png', full_page=False)
    await pg.locator('#panel-scramble').screenshot(path=f'{OUT}/{cfg}-mirror-3d.png')
    await pg.locator('#panel-resolver').screenshot(path=f'{OUT}/{cfg}-mirror-2d.png')
    await sin_scroll(pg, cfg)
    res.append(fila)
    print(json.dumps(fila, ensure_ascii=False), flush=True)
    await ctx.close()

async def main():
    os.makedirs(OUT, exist_ok=True)
    res, errores = [], []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for cfg, opts, tema in CONFIGS:
            await probar(b, cfg, opts, tema, errores, res)
        await b.close()
    with open(os.path.join(OUT, 'resultados.json'), 'w', encoding='utf-8') as f:
        json.dump({'filas': res, 'errores': errores}, f, indent=1, ensure_ascii=False)
    print('errores de consola:', errores)
    fallos = [(r['config'], k) for r in res for k, v in r.items() if v is False or (k == 'tactiles_pequenos' and v)]
    for r in res:
        if r['sq1_paleta0'] != NEGRO: fallos.append((r['config'], 'sq1_paleta0'))
        if r['mirror_material'] != DORADO: fallos.append((r['config'], 'mirror_material'))
        if r['nombre_auto'] != 'negro': fallos.append((r['config'], 'nombre_auto'))
    print('fallos:', fallos)
    assert not errores and not fallos

asyncio.run(main())
