# Tiempo del análisis de varias configuraciones vendadas en Chromium real, con la CPU normal y ×4 más lenta
# (sesión «análisis que no acaba»; opcional: Python + Playwright y Chrome).
#   python scripts/medir-analisis.py [otro index.html] [--sin-dificil]
# Sin Worker: el freno de la CPU (Emulation.setCPUThrottlingRate) solo llega al hilo de la página. Con otro
# index.html se compara un build anterior (--sin-dificil: los de antes de esa sesión no acaban con el difícil).
import asyncio, os, re, sys
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
URL = 'file:///' + os.path.abspath(args[0] if args else os.path.join(RAIZ, 'dist/index.html')).replace('\\', '/').lstrip('/')
CHROME = os.environ.get('CHROME') or next((c for c in [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(c)), None)
BARRAS_2X4X4 = 'B11.UB2-B12.UB1-B21.DB2-B22.DB1-BL1.DBL-BL2.UBL-BR1.DBR-BR2.UBR-DF1.F21-DF2.F22-DFL.FL1-DFR.FR1-DL1.L21-DL2.L22-DR1.R22-DR2.R21-F11.UF1-F12.UF2-FL2.UFL-FR2.UFR-L11.UL1-L12.UL2-R11.UR2-R12.UR1'
CONFIGS = [
    ('3x3, una pareja', 'bloqueos=UFR.UF'),
    ('3x3, Bandaged Cube de Meffert', 'firma=1680008C2FB461'),
    ('4x4, una pareja', 'puzzle=4x4&bloqueos=UF2.UFR'),
    ('5x5, varios bloques', 'puzzle=5x5&bloqueos=UFR.UF3-DBL.DB1.DB.DB3.DBR-F12.UF'),
    ('4x4, simulación del 2x4x4', 'puzzle=4x4&bloqueos=' + BARRAS_2X4X4),
    ('5x5, 16 barras', 'puzzle=5x5&bloqueos=B.B12.B32.DB-B11.B21.B31.DB3-B13.B23.B33.DB1-BL.BL1.BL3.DBL-BR.BR1.BR3.DBR-DF.F.F12.F32-DF1.F11.F21.F31-DF3.F13.F23.F33-DFL.FL.FL1.FL3-DFR.FR.FR1.FR3-DL.L.L12.L32-DL1.L11.L21.L31-DL3.L13.L23.L33-DR.R.R12.R32-DR1.R13.R23.R33-DR3.R11.R21.R31'),
    ('5x5 de TheMaoiSha', 'puzzle=5x5&bloqueos=B.B23.BL-B13.BL3-B31.B32.B33.BL1-D.D21.DL-D11.DL3-D31.D32.D33.DL1-DB.DB1.DB3.DBL.DBR-F.F21.FL-F11.F12.F13.FL3.L13.U31.U32.U33.UF.UF1.UF3.UFL.UL3-F31.FL1-FR1.R31.R32-R13.R23.UR1-U.U21.UL-U11.UL1'),
]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        for nombre, consulta in CONFIGS[:-1] if '--sin-dificil' in sys.argv else CONFIGS:
            fila = []
            for cpu in (1, 4):
                ctx = await b.new_context()
                pg = await ctx.new_page()
                await pg.add_init_script('delete window.Worker')
                await (await ctx.new_cdp_session(pg)).send('Emulation.setCPUThrottlingRate', {'rate': cpu})
                await pg.goto(URL + '#/bandaged?' + consulta)
                await pg.wait_for_function("/Tablas generadas/.test(document.getElementById('bloq-analisis').textContent)", timeout=600000)
                t = await pg.evaluate("[...document.querySelectorAll('#bloq-analisis .tenue')].map((e) => e.textContent).join(' ')")
                fila.append(f"×{cpu}: {int(re.search(r'en ([0-9.]+) ms', t).group(1).replace('.', '')) / 1000:.1f} s")
                await ctx.close()
            print(nombre, '|', ' | '.join(fila), flush=True)
        await b.close()

asyncio.run(main())
