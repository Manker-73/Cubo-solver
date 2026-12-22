# Capturas antes/después de cada sección (sesión «portada nueva»; opcional: Python + Playwright + Chrome).
#   python scripts/comparar-secciones.py capturar <dir con index.html> <dir de salida>
#   python scripts/comparar-secciones.py comparar <dir de capturas A> <dir de capturas B>
# capturar: para WCA Puzzles (3x3), Bandaged Cubes (3x3), Cuboids (3x3x2) y Shape Mods (Mirror Blocks), en 360, 768 y
#   1280 px, oscuro y claro: una captura de la página entera (para mirarla) y otra SOLO del bloque de la herramienta
#   (#herramienta: título, introducción, selector y paneles), que es lo que no debe cambiar al rediseñar la cabecera y
#   el pie. Para que dos ejecuciones den lo mismo: sin Worker (todo en el hilo principal), crypto.getRandomValues y
#   Math.random con semilla fija (mismos scrambles) y vistas en 2D (WebGL puede variar en el suavizado). Sin red.
# comparar: compara las capturas de la herramienta píxel a píxel (mismo tamaño y mismos píxeles) y dice cuáles cambian.
import asyncio, os, sys
from playwright.async_api import async_playwright
from esperas import asentar, ir

SECCIONES = [('wca', '#/wca/3x3'), ('bandaged', '#/bandaged'), ('cuboids', '#/cuboides/3x3x2'), ('shapemods', '#/shapemods/mirror')]
ANCHOS = [360, 768, 1280]
TEMAS = ['oscuro', 'claro']
CHROME = os.environ.get('CHROME') or next((c for c in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome'] if os.path.exists(c)), None)

INICIO = """(() => {
  try { Object.defineProperty(window, 'Worker', { value: undefined, configurable: true }); } catch (e) {}
  // dos generadores: lo que use uno (el scramble decorativo de la portada usa Math.random) no cambia el otro
  const gen = (s) => () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s; };
  const sigM = gen(777), sigC = gen(12345);
  Math.random = () => sigM() / 4294967296;
  if (window.crypto) crypto.getRandomValues = (a) => { for (let i = 0; i < a.length; i++) a[i] = sigC() % (2 ** (8 * (a.BYTES_PER_ELEMENT || 1))); return a; };
})();"""


async def capturar(dir_html, salida):
    os.makedirs(salida, exist_ok=True)
    url = 'file:///' + os.path.abspath(os.path.join(dir_html, 'index.html')).replace('\\', '/')
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        for tema in TEMAS:
            for ancho in ANCHOS:
                for nombre, hash_ in SECCIONES:
                    ctx = await b.new_context(viewport={'width': ancho, 'height': 900}, device_scale_factor=1)
                    await ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') or r.request.url.startswith('data:') or r.request.url.startswith('blob:') else r.abort())
                    await ctx.add_init_script(INICIO)
                    await ctx.add_init_script("""(t) => { try { localStorage.setItem('cubo-solver:tema', t); localStorage.setItem('cubo-solver:modo3d', JSON.stringify({ previa: '2d', editor: '2d', edicion: '2d', solucion: '2d' })); } catch (e) {} }""".replace('(t) =>', '((t) =>') + f")('{tema}')")
                    pg = await ctx.new_page()
                    errores = []
                    pg.on('pageerror', lambda e: errores.append(str(e)))
                    await ir(pg, url + hash_)
                    await pg.wait_for_function("() => { const s = document.getElementById('scramble'); return s && s.textContent.length > 0 && !s.classList.contains('generando') && !document.getElementById('nuevo').disabled && document.querySelector('#vista-editor svg'); }")
                    await pg.evaluate('document.fonts.ready')
                    await asentar(pg)
                    # tiempos medidos («Tablas de 3x3 generadas en 972 ms»): cambian en cada carga; se ocultan sin
                    # cambiar la maquetación
                    await pg.evaluate("() => { for (const e of document.querySelectorAll('#aviso-tablas')) e.style.visibility = 'hidden'; }")
                    base = f'{salida}/{nombre}-{ancho}-{tema}'
                    await pg.screenshot(path=base + '-pagina.png', full_page=True)
                    # la caja de contenido (sin el padding: desde la sesión «portada nueva» el margen que tenía .app lo
                    # tiene #herramienta, y así se comparan antes y después)
                    caja = await pg.evaluate("""() => { const e = document.getElementById('herramienta'), r = e.getBoundingClientRect(), cs = getComputedStyle(e);
                      const p = (k) => parseFloat(cs[k]) || 0;
                      return { x: r.left + scrollX + p('paddingLeft'), y: r.top + scrollY + p('paddingTop'), width: r.width - p('paddingLeft') - p('paddingRight'), height: r.height - p('paddingTop') - p('paddingBottom') }; }""")
                    await pg.screenshot(path=base + '-herramienta.png', clip=caja, full_page=True)
                    print(base, 'errores:', errores or 'ninguno', flush=True)
                    await ctx.close()
        await b.close()


def comparar(a, b):
    from PIL import Image, ImageChops
    iguales, distintas = 0, []
    for f in sorted(os.listdir(a)):
        if not f.endswith('-herramienta.png'):
            continue
        ia, ib = Image.open(os.path.join(a, f)).convert('RGB'), Image.open(os.path.join(b, f)).convert('RGB')
        if ia.size != ib.size:
            distintas.append(f'{f}: tamaño {ia.size} -> {ib.size}')
            continue
        caja = ImageChops.difference(ia, ib).getbbox()
        if caja:
            n = sum(1 for px in ImageChops.difference(ia, ib).getdata() if px != (0, 0, 0))
            distintas.append(f'{f}: {n} píxeles distintos en {caja}')
        else:
            iguales += 1
    print(f'{iguales} iguales, {len(distintas)} distintas')
    for d in distintas:
        print('  ', d)
    return not distintas


if __name__ == '__main__':
    if sys.argv[1] == 'capturar':
        asyncio.run(capturar(sys.argv[2], sys.argv[3]))
    else:
        sys.exit(0 if comparar(sys.argv[2], sys.argv[3]) else 1)
