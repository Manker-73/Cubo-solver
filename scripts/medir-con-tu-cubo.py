# Tiempo de «Con tu cubo» (análisis de la configuración + buscador de algoritmos) en Chromium, a CPU ×1 y ×4 (sesión
# «conmutadores y conjugados para tu 3x3 bandaged»). Sin Worker: el freno de la CPU (Emulation.setCPUThrottlingRate)
# solo llega al hilo de la página. Mediana de 3.
#   npm run build && python scripts/medir-con-tu-cubo.py
import asyncio, os, statistics, time
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'file:///' + os.path.join(RAIZ, 'dist/index.html').replace('\\', '/').lstrip('/')
CONFIGS = [
    ('una pareja', 'bloqueos=UF.UFR'),
    ('una barra 3x1x1', 'bloqueos=DBL.DFL.DL'),
    ('un bloque 2x2x2', 'bloqueos=F.FR.R.U.UF.UFR.UR'),
    ('dos barras', 'bloqueos=DB.DBL.DBR-UF.UFL.UFR'),
    ('varios bloques', 'bloqueos=DB.DBL.DBR-FL.L-UF.UFR'),
    ('1x2x3', 'bloqueos=U.UF.UFL.UFR.UL.UR'),
    ('Meffert', 'firma=1680008C2FB461'),
    ('CAB 5-5', 'firma=22006F100000C6'),
]


async def main():
    async with async_playwright() as pw:
        chrome = os.environ.get('CHROME') or next((c for c in [r'C:\Program Files\Google\Chrome\Application\chrome.exe'] if os.path.exists(c)), None)
        nav = await pw.chromium.launch(executable_path=chrome) if chrome else await pw.chromium.launch()
        print('| Configuración | ×1 | ×4 |\n|---|---|---|')
        for nombre, q in CONFIGS:
            fila = []
            for cpu in (1, 4):
                ts = []
                for _ in range(3):
                    ctx = await nav.new_context(viewport={'width': 1280, 'height': 900})
                    await ctx.route(lambda u: not u.startswith('file:'), lambda r: r.abort())
                    pg = await ctx.new_page()
                    await pg.add_init_script('delete window.Worker')
                    await pg.goto(BASE + '#/')
                    await pg.wait_for_timeout(500)
                    await (await ctx.new_cdp_session(pg)).send('Emulation.setCPUThrottlingRate', {'rate': cpu})
                    if q.startswith('firma'):
                        await pg.evaluate(f"location.hash = '#/bandaged?{q}'")
                        await pg.wait_for_selector('#enlace-algoritmos:not([hidden])', timeout=300000)
                        href = await pg.get_attribute('#enlace-algoritmos', 'href')
                    else:
                        href = '#/tutoriales/bandaged?' + q
                    t0 = time.time()
                    await pg.evaluate(f"location.hash = '{href}'")
                    await pg.wait_for_selector('#con-tu-cubo .ctc-tipo', timeout=600000)
                    ts.append(time.time() - t0)
                    await ctx.close()
                fila.append(statistics.median(ts))
            print(f'| {nombre} | {fila[0]:.1f} s | {fila[1]:.1f} s |', flush=True)
        await nav.close()

asyncio.run(main())
