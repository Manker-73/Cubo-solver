# Comprobación en Chromium real de «Con tu cubo» (sesión «conmutadores y conjugados para tu 3x3 bandaged»; opcional:
# Python + Playwright + Chrome).
#   node scripts/construir.mjs && python scripts/comprobar-con-tu-cubo.py
# A 360, 768 y 1280 px, en tema oscuro y claro, sin red y con el Worker:
#   - Bandaged Cubes con una barra por enlace (?bloqueos=…): el enlace «Conmutadores y conjugados para tus bloques» lleva
#     a «Con tu cubo» con esos bloques; giros del resuelto, algoritmos por tipo y el 3-ciclo de esquinas imposible;
#   - «Ver en el puzzle» (reproductor con los bloques) y «Probar en la herramienta» (Bandaged Cubes con el caso);
#   - un conjugado para una pieza;
#   - «Cancelar» a media búsqueda y «Buscar algoritmos» otra vez;
#   - por firma (Meffert, ?firma=…) también llega;
#   - el 5x5 de TheMaoiSha se abre desde los ejemplos (14 bloques y el crédito con el enlace a su vídeo);
#   - sin scroll horizontal, objetivos ≥ 44 px y sin errores en consola.
# Capturas en docs/capturas/con-tu-cubo-*.jpg y resumen en docs/capturas/con-tu-cubo.json (no se suben).
import asyncio, json, os, time
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file:///' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/').lstrip('/')
OUT = os.path.join(RAIZ, 'docs/capturas')
ANCHOS = [360, 768, 1280]
TEMAS = ['oscuro', 'claro']
BARRA = 'DBL.DFL.DL'

MEDIR = """() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'; };
  const raiz = document.getElementById('con-tu-cubo') || document.body;
  const pequenos = [...raiz.querySelectorAll('button, a[href], select')]
    .filter((e) => vis(e) && !e.closest('p'))
    .map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.w < 44 || x.h < 44);
  const anchos = [...raiz.querySelectorAll('li.algoritmo')].filter(vis).filter((li) => li.scrollWidth > li.clientWidth + 1).map((li) => li.textContent.trim().slice(0, 30));
  return {
    scroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    pequenos, anchos,
    tipos: [...raiz.querySelectorAll('.ctc-tipo')].map((s) => [s.dataset.tipo, s.dataset.estado, s.querySelectorAll('li.algoritmo').length]),
    giros: [...raiz.querySelectorAll('.ctc-giro')].map((g) => g.dataset.cara + (g.dataset.libre === '1' ? '+' : '-')).join(' '),
    texto: (raiz.querySelector('.ctc-texto') || {}).textContent || '',
  };
}"""


async def main():
    os.makedirs(OUT, exist_ok=True)
    resumen = {'combinaciones': [], 'fallos': [], 'tiempos': {}}
    fallos = resumen['fallos']
    async with async_playwright() as pw:
        chrome = os.environ.get('CHROME') or next((c for c in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome'] if os.path.exists(c)), None)
        nav = await pw.chromium.launch(executable_path=chrome) if chrome else await pw.chromium.launch()
        for ancho in ANCHOS:
            for tema in TEMAS:
                clave = f'{ancho}-{tema}'
                movil = ancho < 700
                ctx = await nav.new_context(viewport={'width': ancho, 'height': 900}, is_mobile=movil, has_touch=movil, device_scale_factor=2 if movil else 1)
                await ctx.add_init_script(f"try {{ localStorage.setItem('cubo-solver:tema', '{tema}'); }} catch (e) {{}}")
                await ctx.route(lambda u: not u.startswith('file:'), lambda r: r.abort())
                pag = await ctx.new_page()
                errores = []
                pag.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
                pag.on('pageerror', lambda e: errores.append(str(e)))
                # 1. Bandaged Cubes con la barra (enlace) -> «Con tu cubo»
                await pag.goto(BASE + '#/bandaged?bloqueos=' + BARRA)
                await pag.wait_for_selector('#enlace-algoritmos:not([hidden])', timeout=60000)
                href = await pag.get_attribute('#enlace-algoritmos', 'href')
                if 'bloqueos=' not in href: fallos.append(f'{clave}: enlace sin bloques ({href})')
                await pag.click('#enlace-algoritmos')
                t0 = time.time()
                await pag.wait_for_selector('#con-tu-cubo .ctc-tipo', timeout=120000)
                resumen['tiempos'].setdefault('barra', []).append(round(time.time() - t0, 2))
                r = await pag.evaluate(MEDIR)
                tipos = {t[0]: t for t in r['tipos']}
                if len(r['tipos']) != 6: fallos.append(f'{clave}: {len(r["tipos"])} tipos')
                if tipos.get('esquinas3', [0, ''])[1] != 'imposible': fallos.append(f'{clave}: esquinas3 {tipos.get("esquinas3")}')
                if tipos.get('aristas3', [0, '', 0])[2] < 1: fallos.append(f'{clave}: sin 3-ciclos de aristas')
                if r['giros'] != 'U+ R+ F- D+ L+ B-': fallos.append(f'{clave}: giros {r["giros"]}')
                if r['scroll']: fallos.append(f'{clave}: scroll horizontal')
                if r['pequenos']: fallos.append(f'{clave}: pequeños {r["pequenos"][:4]}')
                if r['anchos']: fallos.append(f'{clave}: algoritmos más anchos que su tarjeta {r["anchos"][:3]}')
                sel = await pag.eval_on_selector('#ctc-config', 'e => e.value')
                if sel != 'url': fallos.append(f'{clave}: configuración elegida {sel}')
                await pag.screenshot(path=os.path.join(OUT, f'con-tu-cubo-{clave}.jpg'), quality=70, full_page=True)
                # 2. «Ver en el puzzle» del primer algoritmo: reproductor con bloques y pasos
                primero = pag.locator('.ctc-tipo[data-tipo="aristas3"] li.algoritmo').first
                await primero.locator('button.ver').click()
                await primero.locator('.vista-reproductor svg').wait_for(timeout=30000)
                n = int(await primero.evaluate("li => li.querySelectorAll('.movs [data-i]').length"))
                for _ in range(n): await primero.locator('[data-acc="adelante"]').click()
                paso = await primero.locator('.paso').text_content()
                if 'hecho' not in paso: fallos.append(f'{clave}: el reproductor no llega al final ({paso})')
                if ancho == 1280: await primero.screenshot(path=os.path.join(OUT, f'con-tu-cubo-ver-{tema}.jpg'), quality=70)
                # 3. conjugado para una pieza
                pieza = pag.locator('.ctc-tipo[data-tipo="aristas3"] .ctc-pieza')
                await pieza.locator('select').select_option('UF')
                await pieza.locator('button').click()
                await pieza.locator('.ctc-conjugado li.algoritmo').wait_for(timeout=60000)
                txt = await pieza.locator('.ctc-conjugado li.algoritmo h4').text_content()
                if 'UF' not in txt: fallos.append(f'{clave}: el conjugado no mueve UF ({txt})')
                # 4. «Probar en la herramienta»: Bandaged Cubes con la barra y el caso en el editor
                probar = await primero.locator('a.probar').get_attribute('href')
                await primero.locator('a.probar').click()
                await pag.wait_for_function("() => location.hash.startsWith('#/bandaged') && document.getElementById('bloq-resumen').textContent.includes('1 bloque')", timeout=60000)
                await pag.wait_for_timeout(300)
                if 'caso=' not in probar: fallos.append(f'{clave}: «Probar» sin caso ({probar})')
                # 5. Cancelar a media búsqueda (otra configuración: la pareja) y volver a buscar
                await pag.goto(BASE + '#/tutoriales/bandaged?bloqueos=UF.UFR')
                await pag.wait_for_selector('#con-tu-cubo .ctc-cancelar:not([hidden])', timeout=60000)
                await pag.click('#con-tu-cubo .ctc-cancelar')
                texto = await pag.locator('#con-tu-cubo .ctc-texto').text_content()
                if 'cancelada' not in texto: fallos.append(f'{clave}: cancelar dice «{texto}»')
                await pag.click('#con-tu-cubo .ctc-buscar')
                t0 = time.time()
                await pag.wait_for_selector('#con-tu-cubo .ctc-tipo', timeout=120000)
                resumen['tiempos'].setdefault('pareja', []).append(round(time.time() - t0, 2))
                r = await pag.evaluate(MEDIR)
                if not any(t[0] == 'esquinas3' and t[2] > 0 for t in r['tipos']): fallos.append(f'{clave}: pareja sin 3-ciclos de esquinas tras cancelar')
                # 6. por firma (Meffert): Bandaged Cubes -> enlace -> «Con tu cubo»
                await pag.goto(BASE + '#/bandaged?firma=1680008C2FB461')
                await pag.wait_for_selector('#enlace-algoritmos:not([hidden])', timeout=60000)
                await pag.click('#enlace-algoritmos')
                t0 = time.time()
                await pag.wait_for_selector('#con-tu-cubo .ctc-tipo', timeout=120000)
                resumen['tiempos'].setdefault('meffert', []).append(round(time.time() - t0, 2))
                r = await pag.evaluate(MEDIR)
                if len(r['tipos']) != 6: fallos.append(f'{clave}: Meffert {len(r["tipos"])} tipos')
                if r['giros'] != 'U+ R- F+ D- L- B-': fallos.append(f'{clave}: Meffert giros {r["giros"]}')
                # 7. el 5x5 de TheMaoiSha desde los ejemplos
                await pag.goto(BASE + '#/bandaged?puzzle=5x5')
                await pag.wait_for_selector('#bloq-config option[value="ej:maoisha"]', state='attached', timeout=60000)
                await pag.select_option('#bloq-config', 'ej:maoisha')
                await pag.wait_for_function("() => document.getElementById('bloq-resumen').textContent === '14 bloques'", timeout=60000)
                await pag.wait_for_selector('#bloq-credito:not([hidden])')
                cred = await pag.locator('#bloq-credito').text_content()
                enlace = await pag.get_attribute('#bloq-credito a', 'href')
                if 'TheMaoiSha' not in cred or enlace != 'https://youtu.be/p8F3ApBOzqE': fallos.append(f'{clave}: crédito «{cred}» {enlace}')
                if not await pag.locator('#enlace-algoritmos').is_hidden(): fallos.append(f'{clave}: el enlace de algoritmos se ve en el 5x5')
                hash5 = await pag.evaluate('() => location.hash')
                if ancho == 1280: await pag.locator('#panel-bloqueos').screenshot(path=os.path.join(OUT, f'con-tu-cubo-maoisha-{tema}.jpg'), quality=70)
                r = await pag.evaluate(MEDIR)
                if r['scroll']: fallos.append(f'{clave}: scroll en el 5x5')
                if errores: fallos.append(f'{clave}: errores de consola {errores[:3]}')
                resumen['combinaciones'].append({'clave': clave, 'hash5x5': hash5})
                await ctx.close()
        await nav.close()
    with open(os.path.join(OUT, 'con-tu-cubo.json'), 'w', encoding='utf-8') as f:
        json.dump(resumen, f, ensure_ascii=False, indent=1)
    print(json.dumps(resumen['tiempos']))
    print('fallos:', len(fallos))
    for x in fallos: print(' -', x)
    return 1 if fallos else 0

if __name__ == '__main__':
    raise SystemExit(asyncio.run(main()))
