# Comprobación en Chromium real del rediseño (noche 11; opcional: Python + Playwright + Chrome).
#   npm run build && python3 scripts/comprobar-diseno.py
# Escritorio (1280 px) y móvil (390 px, táctil), en tema oscuro y claro, SIN RED (toda petición que no sea
# el propio fichero se bloquea y se cuenta):
#   - portada: tarjetas de las secciones (las bloqueadas no son enlaces ni se abren por URL), botón de tema;
#   - WCA Puzzles: 3x3 con scramble, cargar, resolver y la solución en 3D reproducida hasta el final;
#   - Bandaged Cubes: un ejemplo (1x2x2), scramble, resolver y reproducir;
#   - las tres fuentes incrustadas cargadas (document.fonts), sin peticiones de red;
#   - el tema se cambia con el botón y se conserva al recargar; oscuro por defecto aunque el sistema esté en claro;
#   - objetivos táctiles visibles ≥ 44 px, foco visible con el teclado, sin scroll horizontal ni errores en consola.
#   - portada (sesión «portada nueva»): 360, 768 y 1280 px, oscuro y claro, con y sin «reducir movimiento»: Space
#     Grotesk en los títulos, la animación de entrada (fade-up, sticker-pop) solo sin «reducir movimiento», las
#     anclas de la cabecera (#/puzzles, #/funciones, #/como-funciona) llevan a su parte, foco visible en los enlaces
#     de las tarjetas de color, objetivos ≥ 44 px y sin scroll horizontal.
# Capturas en docs/capturas/diseno-*.jpg y resumen en docs/capturas/diseno.json.
import asyncio, json, os, sys
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file://' + os.path.join(RAIZ, 'dist/index.html')
OUT = os.path.join(RAIZ, 'docs/capturas')
DISPOSITIVOS = [
    ('escritorio', dict(viewport={'width': 1280, 'height': 900})),
    ('movil', dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)),
]

# Objetivos táctiles: botones, enlaces y radios visibles de la página (fuera del texto corrido).
PEQUENOS = """() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'; };
  return [...document.querySelectorAll('button, a[href], select, input, [role=radio], summary')]
    .filter((e) => vis(e) && !e.closest('p') && !e.classList.contains('saltar'))
    .map((e) => { const r = e.getBoundingClientRect(); return { t: (e.id || e.className || e.tagName) + ' ' + (e.textContent || '').trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.w < 44 || x.h < 44);
}"""
FUENTES = """async () => {
  // (se pide cargar cada una; sin red solo pueden venir del HTML; Bricolage ya no está: sesión «herramientas con el estilo nuevo»)
  await Promise.all(['400 16px "Inter"', '500 16px "JetBrains Mono"', '700 16px "Space Grotesk"'].map((f) => document.fonts.load(f).catch(() => null)));
  await document.fonts.ready;
  const ok = (f) => document.fonts.check(f);
  return { inter: ok('400 16px "Inter"') && [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Inter' && f.status === 'loaded'),
           bricolage: [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Bricolage Grotesque'),
           mono: [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'JetBrains Mono' && f.status === 'loaded'),
           space: [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Space Grotesk' && f.status === 'loaded'),
           h1: getComputedStyle(document.querySelector('h1:not([hidden])')).fontFamily };
}"""


# Portada: animaciones, fuentes de los títulos y foco de los enlaces de las tarjetas (sesión «portada nueva»).
PORTADA = """async () => {
  await document.fonts.ready;
  const anim = (sel) => [...document.querySelectorAll(sel)].map((e) => getComputedStyle(e).animationName);
  return {
    titulo: getComputedStyle(document.getElementById('t-portada')).fontFamily,
    h2: getComputedStyle(document.getElementById('t-puzzles')).fontFamily,
    pegatinas: anim('.heroe figure span.aspect-square'),
    entrada: anim('.heroe > div'),
    scramble: document.getElementById('portada-scramble').textContent,
    tarjetas: document.querySelectorAll('#secciones-disponibles article').length,
  };
}"""
FOCO_ENLACES = """async () => {
  const r = [];
  for (const a of document.querySelectorAll('a.tarjeta-seccion')) {
    a.focus();
    const cs = getComputedStyle(a);
    r.push({ s: a.dataset.seccion, outline: cs.outlineStyle, ancho: parseFloat(cs.outlineWidth), color: cs.outlineColor, vis: a.matches(':focus-visible') });
  }
  return r;
}"""


async def comprobar_portada(b, fallos, resumen):
    """La portada en 360, 768 y 1280 px, oscuro y claro, con y sin «reducir movimiento», sin red."""
    for ancho in (360, 768, 1280):
        for tema in ('oscuro', 'claro'):
            for mov in ('no-preference', 'reduce'):
                clave = f'portada-{ancho}-{tema}-{"sin-mov" if mov == "reduce" else "mov"}'
                info = resumen[clave] = {'red': [], 'errores': []}
                ctx = await b.new_context(viewport={'width': ancho, 'height': 860}, reduced_motion=mov, has_touch=ancho < 700, is_mobile=ancho < 700)
                await ctx.route('**/*', lambda r, i=info: (r.continue_() if r.request.url.startswith(('file://', 'data:', 'blob:')) else (i['red'].append(r.request.url), r.abort())))
                await ctx.add_init_script(f"try {{ localStorage.setItem('cubo-solver:tema', '{tema}'); }} catch (e) {{}}")
                pg = await ctx.new_page()
                pg.on('pageerror', lambda e, i=info: i['errores'].append(str(e)))
                pg.on('console', lambda m, i=info: i['errores'].append(m.text) if m.type == 'error' else None)
                await pg.goto(BASE)
                await pg.wait_for_selector('#secciones-disponibles a')
                d = info['portada'] = await pg.evaluate(PORTADA)
                if 'Space Grotesk' not in d['titulo'] or 'Space Grotesk' not in d['h2']:
                    fallos.append(f'{clave}: los títulos no usan Space Grotesk ({d["titulo"]})')
                if not (await pg.evaluate(FUENTES))['space']:
                    fallos.append(f'{clave}: Space Grotesk sin cargar')
                if mov == 'reduce' and any(a != 'none' for a in d['pegatinas'] + d['entrada']):
                    fallos.append(f'{clave}: hay animaciones con «reducir movimiento» ({d["pegatinas"]}, {d["entrada"]})')
                if mov != 'reduce' and (set(d['pegatinas']) != {'sticker-pop'} or d['entrada'] != ['fade-up']):
                    fallos.append(f'{clave}: falta la animación de entrada ({d["pegatinas"]}, {d["entrada"]})')
                if len(d['scramble'].split()) != 20:
                    fallos.append(f'{clave}: scramble del titular raro: {d["scramble"]}')
                await pg.wait_for_timeout(1200 if mov != 'reduce' else 100)  # fin de las animaciones de entrada
                await pg.screenshot(path=f'{OUT}/portada-{ancho}-{tema}-{"sin-mov" if mov == "reduce" else "mov"}.jpg', quality=70, type='jpeg', full_page=True)
                info['scroll'] = await pg.evaluate('document.documentElement.scrollWidth')
                if info['scroll'] > ancho:
                    fallos.append(f'{clave}: scroll horizontal ({info["scroll"]} > {ancho})')
                peq = await pg.evaluate(PEQUENOS)
                if peq:
                    fallos.append(f'{clave}: objetivos táctiles < 44 px: {peq[:6]}')
                # foco visible en los enlaces de las tarjetas (de color: el contorno es el color del texto)
                await pg.keyboard.press('Tab')
                for f in await pg.evaluate(FOCO_ENLACES):
                    if f['outline'] == 'none' or f['ancho'] < 2:
                        fallos.append(f'{clave}: foco sin contorno en {f}')
                # anclas de la cabecera (o del menú del móvil): cada parte arriba, bajo la cabecera fija, con el foco
                for ancla in ('funciones', 'como-funciona', 'puzzles'):
                    await pg.locator(f'header.cabecera a[href="#/{ancla}"]:visible').first.click()
                    await pg.wait_for_function(f"() => document.activeElement && document.activeElement.id === '{ancla}'")
                    await pg.wait_for_timeout(900 if mov != 'reduce' else 100)
                    pos = await pg.evaluate(f"() => ({{ y: document.getElementById('{ancla}').getBoundingClientRect().top, cab: document.querySelector('header.cabecera').getBoundingClientRect().bottom }})")
                    if not (pos['cab'] - 2 <= pos['y'] <= pos['cab'] + 40):
                        fallos.append(f'{clave}: #/{ancla} no queda bajo la cabecera ({pos})')
                if info['red']:
                    fallos.append(f'{clave}: peticiones de red {info["red"][:5]}')
                if info['errores']:
                    fallos.append(f'{clave}: errores en consola {info["errores"][:5]}')
                await ctx.close()


async def esperar_scramble(pg):
    await pg.wait_for_function("() => { const s = document.getElementById('scramble'); return s.textContent.length > 0 && !s.classList.contains('generando') && !document.getElementById('nuevo').disabled; }", timeout=90000)


async def resolver_y_reproducir(pg, nombre, fallos):
    await pg.click('#cargar')
    await pg.click('#resolver')
    await pg.wait_for_function("() => !document.getElementById('solucion').hidden || document.querySelector('#mensajes .mensaje.error')", timeout=90000)
    err = await pg.evaluate("() => { const e = document.querySelector('#mensajes .mensaje.error'); return e && e.textContent; }")
    if err:
        fallos.append(f'{nombre}: {err}')
        return
    for _ in range(4):
        if await pg.text_content('#r-velocidad') == '×8':
            break
        await pg.click('#r-velocidad')
    await pg.click('#r-play')
    await pg.wait_for_function("() => /Resuelto/.test(document.getElementById('paso').textContent)", timeout=120000)
    if not await pg.evaluate('window.cuboSolver.resuelto()'):
        fallos.append(f'{nombre}: la reproducción no deja el puzzle resuelto')


async def etapa(nombre, fallos, pg, coro):
    """Ejecuta una parte de la comprobación; si falla (p. ej. un tiempo agotado), lo apunta con una captura y sigue."""
    try:
        await coro
        return True
    except Exception as e:
        fallos.append(f'{nombre}: {type(e).__name__}: {str(e).splitlines()[0]}')
        try:
            await pg.screenshot(path=f'{OUT}/diseno-fallo-{nombre.replace(" ", "-")}.jpg', quality=60, type='jpeg', full_page=True)
        except Exception:
            pass
        return False


async def main():
    resumen = {}
    fallos = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or next((c for c in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome'] if os.path.exists(c)), '/usr/bin/google-chrome'),
                                    args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        await comprobar_portada(b, fallos, resumen)
        for disp, opts in DISPOSITIVOS:
            for tema in ('oscuro', 'claro'):
                clave = f'{disp}-{tema}'
                info = resumen[clave] = {'red': [], 'errores': [], 'pequenos': {}, 'scroll': {}}
                # el sistema en claro: la app debe abrir en oscuro igualmente (si no hay nada guardado)
                ctx = await b.new_context(color_scheme='light', **opts)
                await ctx.route('**/*', lambda r, i=info: (r.continue_() if r.request.url.startswith('file://') or r.request.url.startswith('data:') or r.request.url.startswith('blob:') else (i['red'].append(r.request.url), r.abort())))
                pg = await ctx.new_page()
                pg.on('pageerror', lambda e, i=info: i['errores'].append(str(e)))
                pg.on('console', lambda m, i=info: i['errores'].append(m.text) if m.type == 'error' else None)

                # ---------- Portada ----------
                await pg.goto(BASE)
                await pg.wait_for_selector('#secciones-disponibles a')
                t0 = await pg.evaluate("document.documentElement.dataset.theme")
                if t0 != 'dark':
                    fallos.append(f'{clave}: no abre en oscuro por defecto ({t0})')
                if tema == 'claro':
                    await pg.click('#tema')
                    await pg.reload()
                    await pg.wait_for_selector('#secciones-disponibles a')
                    if await pg.evaluate("document.documentElement.dataset.theme") != 'light':
                        fallos.append(f'{clave}: el tema claro no se conserva al recargar')
                info['fuentes'] = await pg.evaluate(FUENTES)
                if not (info['fuentes']['inter'] and not info['fuentes']['bricolage'] and info['fuentes']['mono'] and info['fuentes']['space']):
                    fallos.append(f'{clave}: fuentes sin cargar {info["fuentes"]}')
                # bloqueadas: no son enlaces y no navegan
                n_bloq = await pg.evaluate("document.querySelectorAll('.tarjeta-bloqueada a, .tarjeta-bloqueada button').length")
                if n_bloq:
                    fallos.append(f'{clave}: hay enlaces en las secciones bloqueadas')
                # (noche 19: Others ya está disponible; no queda ninguna bloqueada)
                if await pg.locator('.tarjeta-bloqueada').count():
                    await pg.locator('.tarjeta-bloqueada').first.click()
                    await pg.wait_for_timeout(200)
                    if await pg.evaluate("window.cuboSolver.estado().seccion") != 'portada':
                        fallos.append(f'{clave}: un clic en una sección bloqueada navega')
                await pg.goto(BASE + '#/no-existe')
                await pg.wait_for_timeout(300)
                if await pg.evaluate("location.hash") != '#/':
                    fallos.append(f'{clave}: #/no-existe (desconocida) no redirige a la portada')
                # foco visible con el teclado
                await pg.keyboard.press('Tab')
                await pg.keyboard.press('Tab')
                foco = await pg.evaluate("() => { const e = document.activeElement; const cs = getComputedStyle(e); return { el: e.className || e.tagName, outline: cs.outlineStyle + ' ' + cs.outlineWidth }; }")
                info['foco'] = foco
                if foco['outline'].startswith('none'):
                    fallos.append(f'{clave}: foco sin contorno visible ({foco})')
                info['scroll']['portada'] = await pg.evaluate('document.documentElement.scrollWidth')
                info['pequenos']['portada'] = await pg.evaluate(PEQUENOS)
                await pg.screenshot(path=f'{OUT}/diseno-{disp}-{tema}-portada.jpg', quality=70, type='jpeg', full_page=True)

                async def parte_wca():
                    # ---------- WCA Puzzles: 3x3 con la solución en 3D ----------
                    await pg.click('a.tarjeta-seccion[href="#/wca"]')
                    await esperar_scramble(pg)
                    await pg.click('#selector .chip:has-text("3x3")')
                    await esperar_scramble(pg)
                    await pg.evaluate("() => { for (const id of ['modo-previa', 'modo-editor']) { const b = document.querySelector('#' + id + ' button[data-modo=\"3d\"]'); if (b) b.click(); } }")
                    await resolver_y_reproducir(pg, f'{clave} WCA 3x3', fallos)
                    info['wca3d'] = await pg.evaluate("() => ({ webgl: window.cuboSolver.estado().webgl, lienzo: !document.getElementById('vista3d-editor').hidden, hash: location.hash })")
                    if not info['wca3d']['lienzo']:
                        fallos.append(f'{clave}: la solución del 3x3 no se ve en 3D')
                    info['scroll']['wca'] = await pg.evaluate('document.documentElement.scrollWidth')
                    info['pequenos']['wca'] = await pg.evaluate(PEQUENOS)
                    await pg.screenshot(path=f'{OUT}/diseno-{disp}-{tema}-wca.jpg', quality=70, type='jpeg', full_page=True)


                await etapa(f'{clave} WCA', fallos, pg, parte_wca())

                async def parte_bandaged():
                    # ---------- Bandaged Cubes ----------
                    await pg.click('.volver')
                    await pg.wait_for_selector('#portada:not([hidden])')
                    await pg.click('a.tarjeta-seccion[href="#/bandaged"]')
                    await esperar_scramble(pg)
                    # (el desplegable se llena un poco después del scramble: sin esperarlo, el ejemplo no se elegía)
                    await pg.wait_for_selector('#bloq-config option[value="ej:1x2x2"]', state='attached')
                    await pg.select_option('#bloq-config', 'ej:1x2x2')
                    await pg.wait_for_function("() => /geometrías/.test(document.getElementById('bloq-analisis').textContent)", timeout=90000)
                    await esperar_scramble(pg)
                    await resolver_y_reproducir(pg, f'{clave} Bandaged', fallos)
                    info['bandaged'] = await pg.evaluate("() => ({ hash: location.hash, bloqueos: window.cuboSolver.estado().bloqueos })")
                    info['scroll']['bandaged'] = await pg.evaluate('document.documentElement.scrollWidth')
                    info['pequenos']['bandaged'] = await pg.evaluate(PEQUENOS)
                    await pg.screenshot(path=f'{OUT}/diseno-{disp}-{tema}-bandaged.jpg', quality=70, type='jpeg', full_page=True)


                await etapa(f'{clave} Bandaged', fallos, pg, parte_bandaged())

                ancho = opts['viewport']['width']
                for k, v in info['scroll'].items():
                    if v > ancho:
                        fallos.append(f'{clave} {k}: scroll horizontal ({v} > {ancho})')
                for k, v in info['pequenos'].items():
                    if v:
                        fallos.append(f'{clave} {k}: objetivos táctiles < 44 px: {v[:6]}')
                if info['red']:
                    fallos.append(f'{clave}: peticiones de red {info["red"][:5]}')
                if info['errores']:
                    fallos.append(f'{clave}: errores en consola {info["errores"][:5]}')
                await ctx.close()
        await b.close()
    resumen['fallos'] = fallos
    with open(f'{OUT}/diseno.json', 'w') as f:
        json.dump(resumen, f, ensure_ascii=False, indent=1)
    print(json.dumps({k: {kk: vv for kk, vv in v.items() if kk not in ('pequenos',)} for k, v in resumen.items() if k != 'fallos'}, ensure_ascii=False, indent=1))
    print('FALLOS:' if fallos else 'Todo bien.', *fallos, sep='\n  ')
    sys.exit(1 if fallos else 0)

asyncio.run(main())
