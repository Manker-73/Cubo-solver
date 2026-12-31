# Comprobación en Chromium real de la sección Tutorials (sesión «Tutorials»; opcional: Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-tutoriales.py
# A 360, 768 y 1280 px, en tema oscuro y claro, sin red:
#   - índice (#/tutoriales): una tarjeta por tutorial, sin puzzles construidos;
#   - cada tutorial y cada página de consejos: algoritmos, dibujos de la notación, sin scroll horizontal, objetivos
#     ≥ 44 px, ningún algoritmo más ancho que su tarjeta y sin errores en consola;
#   - consejos de vendados: todos los «Ver» con sus bloques, capturas de la barra, la pareja y las dos barras, y un
#     ejemplo abierto en Bandaged Cubes (caso cargado, un bloque);
#   - 3x3: «Ver» reproduce el Sune, «Abrir en la herramienta» lo carga, y un enlace antiguo del modo Aprender acaba aquí;
#   - foco visible con el teclado en los enlaces y botones de un tutorial.
# Capturas del tutorial del 3x3 y de los consejos de los vendados en docs/capturas/tutoriales-*.jpg y resumen en
# docs/capturas/tutoriales.json.
import asyncio, json, os, sys
from playwright.async_api import async_playwright
from esperas import asentar, ir

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file://' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/')
if not BASE.startswith('file:///'):
    BASE = BASE.replace('file://', 'file:///')
OUT = os.path.join(RAIZ, 'docs/capturas')
ANCHOS = [360, 768, 1280]
TEMAS = ['oscuro', 'claro']
IDS = ['2x2', '3x3', '4x4', '5x5', '6x6', '7x7', 'pyraminx', 'skewb', 'square1', 'megaminx', 'fto', 'bandaged', 'cuboids', 'shapemods', 'clover', 'time-machine', 'skewb-2x2', 'puppet-v2']
OCULTOS = []  # (en pruebas, con su enlace pero sin tarjeta en la lista: ahora, ninguno)

PAGINA = """() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'; };
  const raiz = document.getElementById('tutoriales');
  const pequenos = [...raiz.querySelectorAll('button, a[href], summary')]
    .filter((e) => vis(e) && !e.closest('p'))
    .map((e) => { const r = e.getBoundingClientRect(); return { t: (e.className.split(' ')[0] || e.tagName) + ' ' + (e.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.w < 44 || x.h < 44);
  const anchos = [...raiz.querySelectorAll('li.algoritmo')].filter(vis).filter((li) => li.scrollWidth > li.clientWidth + 1).map((li) => li.textContent.trim().slice(0, 30));
  return {
    titulo: document.title,
    scroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    tarjetas: raiz.querySelectorAll('.tarjeta-tutorial').length,
    algoritmos: raiz.querySelectorAll('li.algoritmo').length,
    dibujos: raiz.querySelectorAll('.dibujo-giro svg').length,
    pequenos, anchos,
    mono: (() => { const m = raiz.querySelector('li.algoritmo .font-mono, li.algoritmo code'); return m ? getComputedStyle(m).fontFamily : ''; })(),
  };
}"""


async def main():
    os.makedirs(OUT, exist_ok=True)
    resumen = {'paginas': [], 'fallos': []}
    async with async_playwright() as pw:
        chrome = os.environ.get('CHROME') or next((c for c in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome'] if os.path.exists(c)), None)
        nav = await pw.chromium.launch(executable_path=chrome) if chrome else await pw.chromium.launch()
        async def combinacion(ancho, tema):
                movil = ancho < 700
                ctx = await nav.new_context(viewport={'width': ancho, 'height': 900}, is_mobile=movil, has_touch=movil, device_scale_factor=2 if movil else 1)
                await ctx.add_init_script(f"try {{ localStorage.setItem('cubo-solver:tema', '{tema}'); }} catch (e) {{}}")
                await ctx.route(lambda u: not u.startswith('file:'), lambda r: r.abort())
                pag = await ctx.new_page()
                errores = []
                pag.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
                pag.on('pageerror', lambda e: errores.append(str(e)))
                await ir(pag, BASE + '#/tutoriales')
                await pag.wait_for_selector('.tarjeta-tutorial')
                r = await pag.evaluate(PAGINA)
                construidos = await pag.evaluate('() => [...window.cuboSolver.construidos()]')
                clave = f'{ancho}-{tema}'
                if r['tarjetas'] != len(IDS) - len(OCULTOS): resumen['fallos'].append(f'{clave} índice: {r["tarjetas"]} tarjetas')
                if construidos: resumen['fallos'].append(f'{clave} índice: construye {construidos}')
                if r['scroll']: resumen['fallos'].append(f'{clave} índice: scroll horizontal')
                if r['pequenos']: resumen['fallos'].append(f'{clave} índice: pequeños {r["pequenos"]}')
                if ancho == 1280: await pag.screenshot(path=os.path.join(OUT, f'tutoriales-indice-{tema}.jpg'), quality=70, full_page=True)
                for i in IDS:
                    await ir(pag, BASE + '#/tutoriales/' + i)
                    await pag.wait_for_selector('#t-tutoriales')
                    await pag.wait_for_function('() => document.querySelectorAll("#tutoriales li.algoritmo").length > 0')
                    await asentar(pag)
                    r = await pag.evaluate(PAGINA)
                    resumen['paginas'].append({'pagina': i, 'ancho': ancho, 'tema': tema, **{k: r[k] for k in ('algoritmos', 'dibujos', 'scroll')}})
                    if r['scroll']: resumen['fallos'].append(f'{clave} {i}: scroll horizontal')
                    if r['pequenos']: resumen['fallos'].append(f'{clave} {i}: pequeños {r["pequenos"][:4]}')
                    if r['anchos']: resumen['fallos'].append(f'{clave} {i}: algoritmos más anchos que su tarjeta {r["anchos"][:3]}')
                    if 'JetBrains Mono' not in r['mono']: resumen['fallos'].append(f'{clave} {i}: los algoritmos no van en JetBrains Mono ({r["mono"]})')
                    if i in ('3x3', 'fto', 'bandaged'):
                        await pag.screenshot(path=os.path.join(OUT, f'tutoriales-{i}-{ancho}-{tema}.jpg'), quality=70, full_page=ancho != 360)
                        if ancho == 360:
                            await pag.screenshot(path=os.path.join(OUT, f'tutoriales-{i}-{ancho}-{tema}-arriba.jpg'), quality=70)
                # consejos de vendados (sesión «conmutadores de vendados»): todos los «Ver» abiertos, sin scroll ni
                # reproductores más anchos que su tarjeta; capturas de la barra a mitad de «Girar dos esquinas» (de pie
                # tras L', unida) y de un ejemplo abierto en Bandaged Cubes
                await ir(pag, BASE + '#/tutoriales/bandaged')
                await pag.wait_for_function('() => document.querySelectorAll("#tutoriales li.algoritmo").length > 0')
                n = await pag.locator('li.algoritmo').count()
                for k in range(n):
                    await pag.locator('li.algoritmo').nth(k).locator('button.ver').click()
                    await pag.locator('li.algoritmo').nth(k).locator('.reproductor-tutorial svg').wait_for()
                r = await pag.evaluate(PAGINA)
                sin = await pag.evaluate('() => [...document.querySelectorAll("#tutoriales li.algoritmo")].filter((li) => !li.querySelector(".vista-reproductor svg") || !li.querySelector("a.abrir-caso")).length')
                if sin: resumen['fallos'].append(f'{clave} vendados: {sin} ejemplos sin dibujo o sin enlace')
                if r['scroll']: resumen['fallos'].append(f'{clave} vendados con los reproductores: scroll horizontal')
                if r['anchos']: resumen['fallos'].append(f'{clave} vendados con los reproductores: más anchos que su tarjeta {r["anchos"][:3]}')
                if r['pequenos']: resumen['fallos'].append(f'{clave} vendados con los reproductores: pequeños {r["pequenos"][:4]}')
                giro = pag.locator('li.algoritmo', has_text='Girar dos esquinas').first
                await giro.locator('[data-acc="adelante"]').click()
                await giro.locator('.reproductor-tutorial').scroll_into_view_if_needed()
                await pag.screenshot(path=os.path.join(OUT, f'tutoriales-bandaged-barra-{ancho}-{tema}.jpg'), quality=75)
                for nombre in ('Una pareja', 'Dos barras'):
                    li = pag.locator('li.algoritmo', has_text='Tres aristas del medio' if nombre == 'Dos barras' else 'Tres esquinas').last if nombre == 'Dos barras' else pag.locator('li.algoritmo', has_text="L' U R U' L U R' U'").first
                    await li.locator('.reproductor-tutorial').scroll_into_view_if_needed()
                    await pag.screenshot(path=os.path.join(OUT, f'tutoriales-bandaged-{nombre.split()[-1].lower()}-{ancho}-{tema}.jpg'), quality=75)
                await pag.locator('li.algoritmo', has_text='Conjugado: dos esquinas vecinas').first.locator('.abrir-caso').click()
                await pag.wait_for_function("() => !document.getElementById('herramienta').hidden && /tutorial/i.test(document.getElementById('mensajes').textContent)")
                await asentar(pag)
                est = await pag.evaluate('() => ({ ...window.cuboSolver.estado(), resuelto: window.cuboSolver.resuelto(), error: !!document.querySelector(".mensaje.error") })')
                if est['seccion'] != 'bandaged' or est['bloqueos'] != 1 or est['resuelto'] or est['error']: resumen['fallos'].append(f'{clave} vendados: el caso no se abre bien en la herramienta {est}')
                await pag.locator('#editor').scroll_into_view_if_needed()
                await pag.screenshot(path=os.path.join(OUT, f'tutoriales-bandaged-herramienta-{ancho}-{tema}.jpg'), quality=75)
                await pag.go_back()
                await pag.wait_for_function('() => !document.getElementById("tutoriales").hidden && document.querySelectorAll("#tutoriales li.algoritmo").length > 0')
                # 3x3: ver, foco, abrir caso, enlace antiguo del modo Aprender
                await ir(pag, BASE + '#/tutoriales/3x3')
                await pag.wait_for_function('() => document.querySelectorAll("#tutoriales li.algoritmo").length > 0')
                sune = pag.locator('li.algoritmo', has_text='Sune').first
                await sune.locator('button.ver').click()
                await sune.locator('.reproductor-tutorial svg').wait_for()
                await sune.locator('[data-acc="adelante"]').click()
                if ancho == 1280:
                    await sune.scroll_into_view_if_needed()
                    await pag.screenshot(path=os.path.join(OUT, f'tutoriales-3x3-ver-{tema}.jpg'), quality=70)
                await sune.locator('button.ver').focus()
                await pag.keyboard.press('Tab')
                foco = await pag.evaluate("() => { const e = document.activeElement; const cs = getComputedStyle(e); return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none'; }")
                if not foco: resumen['fallos'].append(f'{clave} 3x3: el foco no se ve')
                await sune.locator('.abrir-caso').click()
                await pag.wait_for_function("() => !document.getElementById('herramienta').hidden && /tutorial/i.test(document.getElementById('mensajes').textContent)")
                if await pag.evaluate('() => window.cuboSolver.resuelto()'): resumen['fallos'].append(f'{clave} 3x3: el caso no se carga')
                await pag.go_back()
                await pag.wait_for_function('() => !document.getElementById("tutoriales").hidden && document.querySelectorAll("#tutoriales li.algoritmo").length > 0')
                await ir(pag, BASE + '#/')
                await ir(pag, BASE + '#/wca/3x3?aprender=principiantes&etapa=Segunda%20capa')
                await pag.wait_for_function("() => location.hash === '#/tutoriales/3x3' && !document.getElementById('tutoriales').hidden && document.querySelectorAll('#tutoriales li.algoritmo').length > 0")
                if errores: resumen['fallos'].append(f'{clave}: errores de consola {errores[:3]}')
                await ctx.close()
        # cada ancho y tema, en su contexto: a la vez
        await asyncio.gather(*(combinacion(a, t) for a in ANCHOS for t in TEMAS))
        await nav.close()
    with open(os.path.join(OUT, 'tutoriales.json'), 'w', encoding='utf-8') as f:
        json.dump(resumen, f, ensure_ascii=False, indent=1)
    print(f'{len(resumen["paginas"])} páginas comprobadas; fallos: {len(resumen["fallos"])}')
    for x in resumen['fallos']: print(' -', x)
    sys.exit(1 if resumen['fallos'] else 0)

asyncio.run(main())
