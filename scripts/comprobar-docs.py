# Comprobaciones de la documentación (sesión «dieta de documentación», 20/12/2026). Sin dependencias.
#   python scripts/comprobar-docs.py                 enlaces relativos de todos los .md del repositorio
#   python scripts/comprobar-docs.py --lineas <ref>  además: ninguna línea de ESTADO.md, DECISIONES.md,
#                                                    ni ARQUITECTURA.md de <ref> (un commit) se ha perdido; de CLAUDE.md
#                                                    solo lista las líneas reescritas (procedimientos que pasaron a
#                                                    las skills de .claude/skills/), sin contarlas como fallo
# Las líneas se comparan enteras (sin espacios al final) contra todos los .md actuales del repositorio, contando
# repeticiones; las vacías y los separadores (`---`) no cuentan. Sale con código 1 si algo falla.
import os, re, subprocess, sys
from collections import Counter

sys.stdout.reconfigure(encoding='utf-8')

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FUERA = {'node_modules', '.git', 'dist', '.tmp'}

def mds():
    for base, dirs, ficheros in os.walk(RAIZ):
        dirs[:] = [d for d in dirs if d not in FUERA]
        if os.path.relpath(base, RAIZ).replace('\\', '/').startswith('docs/capturas'):
            continue
        for f in ficheros:
            if f.endswith('.md'):
                yield os.path.join(base, f)

def leer(p):
    with open(p, encoding='utf-8') as fh:
        return fh.read()

fallos = 0

# 1. Enlaces relativos [texto](ruta) e imágenes; se ignoran http(s), mailto y anclas solas.
ENLACE = re.compile(r'!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)')
n_enlaces = 0
for p in mds():
    texto = re.sub(r'```.*?```', '', leer(p), flags=re.S)  # sin bloques de código
    texto = re.sub(r'`[^`\n]*`', '', texto)                 # sin código en línea
    for m in ENLACE.finditer(texto):
        destino = m.group(1)
        if re.match(r'^[a-z]+:', destino) or destino.startswith('#'):
            continue
        n_enlaces += 1
        ruta = destino.split('#')[0]
        objetivo = os.path.normpath(os.path.join(os.path.dirname(p), ruta))
        if not os.path.exists(objetivo):
            fallos += 1
            print(f'ENLACE ROTO: {os.path.relpath(p, RAIZ)} → {destino}')
print(f'enlaces relativos comprobados: {n_enlaces}')

# 2. Líneas de los originales.
if '--lineas' in sys.argv:
    ref = sys.argv[sys.argv.index('--lineas') + 1]
    norm = lambda l: l.rstrip()
    cuenta = lambda l: norm(l) not in ('', '---')
    actual = Counter()
    for p in mds():
        actual.update(norm(l) for l in leer(p).split('\n') if cuenta(l))
    # Las skills (.claude/skills/*/SKILL.md) también son ficheros nuevos.
    for base, _, ficheros in os.walk(os.path.join(RAIZ, '.claude')):
        for f in ficheros:
            if f.endswith('.md'):
                actual.update(norm(l) for l in leer(os.path.join(base, f)).split('\n') if cuenta(l))
    for f in ('ESTADO.md', 'DECISIONES.md', 'ARQUITECTURA.md', 'CLAUDE.md'):
        orig = subprocess.run(['git', '-C', RAIZ, 'show', f'{ref}:{f}'], capture_output=True, check=True).stdout.decode('utf-8')
        lineas = Counter(norm(l) for l in orig.split('\n') if cuenta(l))
        faltan = {l: n - actual[l] for l, n in lineas.items() if actual[l] < n}
        total = sum(lineas.values())
        print(f'{f} ({ref}): {total} líneas, faltan {sum(faltan.values())}')
        for l in faltan:
            print(f'  {"REESCRITA" if f == "CLAUDE.md" else "FALTA"}: {l[:160]}')
        if f != 'CLAUDE.md':
            fallos += len(faltan)

print('documentación: todo bien' if fallos == 0 else f'documentación: {fallos} fallos')
sys.exit(1 if fallos else 0)
