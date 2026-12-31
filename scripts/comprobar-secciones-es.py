# Comprobación en Chromium de los botones de las secciones y los nombres en español (sesión «botones de las secciones
# y nombres en español»; opcional: Python + Playwright + Chrome).
#   npm run build && python scripts/comprobar-secciones-es.py [antes|despues]
# A 360, 768 y 1280 px, en tema oscuro y claro, sin red:
#   - portada: captura de las tarjetas de las secciones (docs/capturas/botones-<fase>-<ancho>-<tema>.jpg); con
#     «despues», cada enlace para entrar en una sección es un botón igual que el de WCA Puzzles (mismas clases, mismo
#     alto), ≥ 44 px, con contraste ≥ 4,5:1 y foco visible;
#   - con «despues», cada sección (#/wca, #/bandaged, #/shapemods, #/cuboides, #/otros, #/tutoriales): sin scroll
#     horizontal, sin errores de consola, sin anuncios de lo que viene ni los huecos que dejarían, y sin «vendad» ni los nombres en inglés en el texto visible; y las rutas
#     antiguas (#/cuboids, #/others, #/tutorials, con subrutas y parámetros) acaban en las nuevas, y las del
#     modo Aprender (?aprender=…&etapa=…), en el tutorial de su puzzle.
# Resumen en docs/capturas/secciones-es.json.
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
from esperas import HERRAMIENTA_LISTA, asentar, cumple, esperar, ir

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file://' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/')
if not BASE.startswith('file:///'):
    BASE = BASE.replace('file://', 'file:///')
OUT = os.path.join(RAIZ, 'docs/capturas')
ANCHOS = [360, 768, 1280]
TEMAS = ['oscuro', 'claro']
FASE = sys.argv[1] if len(sys.argv) > 1 else 'despues'
SECCIONES = ['#/wca', '#/bandaged', '#/shapemods', '#/cuboides', '#/otros', '#/siameses', '#/tutoriales', '#/tutoriales/bandaged', '#/tutoriales/cuboids']
ANTIGUAS = [('#/cuboids', '#/cuboides/'), ('#/cuboids/3x3x2', '#/cuboides/3x3x2'), ('#/others/clover', '#/otros/clover'),
            ('#/tutorials', '#/tutoriales'), ('#/tutorials/3x3', '#/tutoriales/3x3'), ("#/cuboids/3x3x2?caso=R2", '#/cuboides/3x3x2')]
# enlaces del modo Aprender (quitado): acaban exactamente en el tutorial de su puzzle o, si no tiene, en el índice
APRENDER = [(f'#/wca/{p}?aprender={m}&etapa=Cruz', f'#/tutoriales/{p}') for p, m in [
    ('2x2', 'ortega'), ('3x3', 'cfop'), ('4x4', 'cfop'), ('5x5', 'principiantes'), ('pyraminx', 'principiantes'), ('skewb', 'principiantes'), ('square1', 'principiantes')]] + [
    ('#/wca/fto?aprender=x', '#/tutoriales/fto'), ('#/wca?aprender=cfop', '#/tutoriales')]
PROHIBIDO = re.compile(r'vendad|\bTutorials\b|\bCuboids\b|\bOthers\b|modo aprender|\bpracticar', re.I)

ANUNCIO = re.compile(r'(?:más|·)\s+pronto\b|próximamente|más en camino', re.I)
# Lo que quedaría de un anuncio quitado: una fila de tarjetas que no llega a los bordes, sitio de más bajo la última, o un chip vacío.
HUECOS = """() => {
  const r = (e) => e.getBoundingClientRect(), malos = [];
  const red = document.querySelector('#portada nav.secciones');
  if (red.offsetParent) {
    const filas = new Map(), g = r(red);
    for (const a of red.querySelectorAll('article')) { const k = Math.round(r(a).top); filas.set(k, [...(filas.get(k) || []), r(a)]); }
    for (const f of filas.values()) {
      f.sort((a, b) => a.left - b.left);
      if (Math.abs(f[0].left - g.left) > 1 || Math.abs(f.at(-1).right - g.right) > 1 || f.some((x, i) => i && x.left - f[i - 1].right > 17)) malos.push('hueco en una fila de tarjetas');
    }
    if (g.bottom - Math.max(...[...filas.values()].flat().map((x) => x.bottom)) > 1) malos.push('hueco bajo las tarjetas');
  }
  for (const e of document.querySelectorAll('#portada nav.secciones li, #selector > *')) if (!e.textContent.trim()) malos.push('chip vacío');
  const s = document.getElementById('selector');
  if (s.offsetParent && s.children.length && Math.abs(r(s).bottom - Math.max(...[...s.children].map((x) => r(x).bottom))) > 1) malos.push('hueco bajo el selector');
  return malos;
}"""

BOTONES = """() => {
  // (los colores de Tailwind v4 vienen en oklch(): se pasan a sRGB pintándolos en un canvas)
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const lum = (c) => { const m = rgb(c).map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
  return [...document.querySelectorAll('#portada a.tarjeta-seccion')].map((a) => {
    const cs = getComputedStyle(a); const r = a.getBoundingClientRect();
    const l1 = lum(cs.color), l2 = lum(cs.backgroundColor);
    return { seccion: a.dataset.seccion, clases: a.className, alto: Math.round(r.height), ancho: Math.round(r.width), fondo: cs.backgroundColor, subrayado: cs.textDecorationLine, contraste: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), texto: a.textContent.trim() };
  });
}"""


async def main():
    os.makedirs(OUT, exist_ok=True)
    resumen = {'fase': FASE, 'botones': [], 'fallos': []}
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
                clave = f'{ancho}-{tema}'
                await ir(pag, BASE + '#/puzzles')
                await pag.wait_for_selector('#portada a.tarjeta-seccion')
                await asentar(pag)
                await pag.locator('#puzzles').screenshot(path=os.path.join(OUT, f'botones-{FASE}-{ancho}-{tema}.jpg'), quality=75)
                b = await pag.evaluate(BOTONES)
                resumen['botones'].append({'clave': clave, 'botones': b})
                if FASE == 'despues':
                    wca = next(x for x in b if x['seccion'] == 'wca')
                    for x in b:
                        if x['clases'] != wca['clases']:
                            resumen['fallos'].append(f'{clave} {x["seccion"]}: otras clases que WCA ({x["clases"]})')
                        if x['alto'] != wca['alto']: resumen['fallos'].append(f'{clave} {x["seccion"]}: alto {x["alto"]} (WCA {wca["alto"]})')
                        if x['alto'] < 44: resumen['fallos'].append(f'{clave} {x["seccion"]}: menos de 44 px')
                        if x['contraste'] < 4.5: resumen['fallos'].append(f'{clave} {x["seccion"]}: contraste {x["contraste"]:.2f}')
                        if 'underline' in x['subrayado']: resumen['fallos'].append(f'{clave} {x["seccion"]}: subrayado')
                        if PROHIBIDO.search(x['texto']): resumen['fallos'].append(f'{clave} {x["seccion"]}: texto {x["texto"]}')
                    await pag.locator('#portada a.tarjeta-seccion').nth(1).focus()
                    foco = await pag.evaluate("() => { const e = document.activeElement; const cs = getComputedStyle(e); return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none'; }")
                    if not foco: resumen['fallos'].append(f'{clave}: el foco del botón no se ve')
                    paginas = ['#/'] + SECCIONES
                    for h in paginas:
                        await ir(pag, BASE + h)
                        await esperar(pag, "() => document.getElementById('herramienta').hidden || (%s)()" % HERRAMIENTA_LISTA); await asentar(pag)
                        r = await pag.evaluate("() => ({ scroll: document.documentElement.scrollWidth > document.documentElement.clientWidth, texto: document.body.innerText, titulo: document.title })")
                        if r['scroll']: resumen['fallos'].append(f'{clave} {h}: scroll horizontal')
                        m = PROHIBIDO.findall(r['texto'] + ' ' + r['titulo'])
                        if m: resumen['fallos'].append(f'{clave} {h}: textos antiguos {sorted(set(m))}')
                        # (31/12/2026) nada anuncia lo que viene, y las tarjetas y el selector no dejan huecos
                        m = ANUNCIO.findall(r['texto'])
                        if m: resumen['fallos'].append(f'{clave} {h}: anuncia lo que viene {sorted(set(m))}')
                        for x in await pag.evaluate(HUECOS): resumen['fallos'].append(f'{clave} {h}: {x}')
                        if h != '#/' and (ancho == 1280 or h in ('#/shapemods', '#/cuboides', '#/otros', '#/tutoriales')):
                            await pag.screenshot(path=os.path.join(OUT, f'secciones-es-{h.strip("#/").replace("/", "-")}-{ancho}-{tema}.jpg'), quality=70)
                    for vieja, nueva in ANTIGUAS:
                        await ir(pag, BASE + '#/')
                        await ir(pag, BASE + vieja)
                        await cumple(pag, "(n) => location.hash.startsWith(n)", nueva.rstrip('/'))
                        h = await pag.evaluate('() => location.hash')
                        if not h.startswith(nueva.rstrip('/')) or re.search(r'#/(cuboids|others|tutorials)\b', h):
                            resumen['fallos'].append(f'{clave} {vieja}: acaba en {h}, no en {nueva}')
                    for vieja, nueva in APRENDER:
                        await ir(pag, BASE + '#/')
                        await ir(pag, BASE + vieja)
                        if not await cumple(pag, '(n) => location.hash === n && !document.getElementById("tutoriales").hidden && document.querySelector("#t-tutoriales")', nueva):
                            resumen['fallos'].append(f'{clave} {vieja}: acaba en {await pag.evaluate("() => location.hash")}, no en {nueva}')
                if errores: resumen['fallos'].append(f'{clave}: errores de consola {errores[:3]}')
                await ctx.close()
        # cada ancho y tema, en su contexto: a la vez
        await asyncio.gather(*(combinacion(a, t) for a in ANCHOS for t in TEMAS))
        await nav.close()
    with open(os.path.join(OUT, f'secciones-es-{FASE}.json'), 'w', encoding='utf-8') as f:
        json.dump(resumen, f, ensure_ascii=False, indent=1)
    print(f'{FASE}: {len(resumen["botones"])} combinaciones; fallos: {len(resumen["fallos"])}')
    for x in resumen['fallos']: print(' -', x)
    sys.exit(1 if resumen['fallos'] else 0)

asyncio.run(main())
