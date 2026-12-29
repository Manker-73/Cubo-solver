# Esperas de los scripts comprobar-*.py (sesión «mantenimiento: pendientes pequeños»): se espera a CONDICIONES, nunca a un
# tiempo fijo. Con la máquina cargada (otra suite a la vez), un «wait_for_timeout(300)» se queda corto y una comprobación
# correcta falla (32 diagramas «sin dibujar a tiempo»).
#   esperar(pg, cond)      hasta que se cumpla (trabajo del Worker o de la app, dure lo que dure)
#   cumple(pg, cond)       True si se cumple; False si la página ya no tiene nada que hacer y sigue sin cumplirse. El plazo
#                          va en vueltas ociosas de la página (fotogramas), no en segundos: si la máquina va lenta, también
#                          ellas. Para lo que hace la página en su hilo; lo que responde el Worker, con esperar().
#   asentar(pg)            hasta que la página se queda quieta: fuentes, animaciones, DOM, desplazamiento y tamaño
#   fotogramas(pg, n)      n fotogramas pintados (para capturas a mitad de una animación)
#   caja_de(pg, loc)       la caja de un elemento, cuando ya se ve
#   solucion(pg)           tras «Resolver», hasta que hay solución o error (si al solver le falta tiempo, se repite)
#   acaba(pg)              tras «Reproducir»: si llega a «Resuelto» o se queda parado
#   velocidad(pg, boton, v)  elige una velocidad ('8', '0,25') en la lista del botón (#r-velocidad o #s-velocidad)
#   ir(pg, url) / ir_hash  navegar y esperar a que la app haya atendido el cambio de ruta: con goto() a otro hash del mismo
#                          documento, lo de la página anterior sigue ahí un momento y una condición puede cumplirse con ello
# TOPE solo evita que un cuelgue de verdad deje el script esperando para siempre; no es un plazo: ninguna espera normal se
# le acerca. Es el de todas las esperas de Playwright (clics, selectores…) de los contextos que se crean tras importar esto.
from playwright.async_api import Browser

TOPE = 600_000
VUELTAS = 200

_new_context = Browser.new_context


async def _contexto_sin_prisa(self, *args, **kwargs):
    ctx = await _new_context(self, *args, **kwargs)
    ctx.set_default_timeout(TOPE)
    ctx.set_default_navigation_timeout(TOPE)
    return ctx

Browser.new_context = _contexto_sin_prisa

# una vuelta ociosa: un fotograma y, después, una tarea (lo que estuviera en cola ya ha pasado)
_VUELTA = "const vuelta = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));"


async def esperar(pg, cond, arg=None):
    await pg.wait_for_function(cond, arg=arg)


async def cumple(pg, cond, arg=None, vueltas=VUELTAS):
    """cond: expresión o función de JavaScript (como en wait_for_function)."""
    return await pg.evaluate("""async ([cond, arg, vueltas]) => { %s
      const x = (0, eval)('(' + cond + ')');
      const vale = async () => !!(typeof x === 'function' ? await x(arg) : (0, eval)('(' + cond + ')'));
      for (let k = 0; k < vueltas; k++) { if (await vale()) return true; await vuelta(); }
      return vale(); }""" % _VUELTA, [cond, arg, vueltas])


async def fotogramas(pg, n):
    await pg.evaluate("async (n) => { %s for (let k = 0; k < n; k++) await vuelta(); }" % _VUELTA, n)


async def asentar(pg, quietas=10):
    """Quieta: `quietas` vueltas seguidas sin cambios (las animaciones sin fin no cuentan)."""
    await pg.evaluate("""async (quietas) => { %s
      await document.fonts.ready;
      let cambios = 0;
      const obs = new MutationObserver(() => { cambios++; });
      obs.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
      const animando = () => document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().endTime !== Infinity);
      const foto = () => [cambios, scrollX, scrollY, document.documentElement.scrollHeight, document.documentElement.scrollWidth].join();
      // (algo que cambie sin parar no deja esperando para siempre: 3000 vueltas)
      for (let k = 0, iguales = 0, antes = foto(); k < 3000 && iguales < quietas; k++) {
        await vuelta();
        const ahora = foto();
        iguales = ahora === antes && !animando() ? iguales + 1 : 0;
        antes = ahora;
      }
      obs.disconnect(); }""" % _VUELTA, quietas)


async def solucion(pg, intentos=20):
    """Tras pulsar «Resolver»: hasta que hay solución o error. El solver de Bandaged Cubes tiene un límite de tiempo de verdad y
    lo dice («No se encontró solución en el tiempo disponible»): con la máquina cargada no es un fallo, y se vuelve a pulsar. Si
    no llega nunca, el error se queda en la página y lo ve quien llama."""
    for k in range(intentos):
        await pg.wait_for_function("!document.getElementById('solucion').hidden || document.querySelector('#mensajes .mensaje.error')")
        sin_tiempo = await pg.evaluate("document.getElementById('solucion').hidden && /en el tiempo disponible/.test(document.getElementById('mensajes').textContent)")
        if not sin_tiempo or k == intentos - 1: return
        await pg.wait_for_function("!document.getElementById('resolver').disabled")
        await pg.evaluate("() => { document.querySelectorAll('#mensajes .mensaje.error').forEach((e) => e.remove()); document.getElementById('resolver').click(); }")


async def acaba(pg, quietas=1500):
    """Tras «Reproducir»: True cuando llega a «Resuelto»; False si el paso deja de avanzar (`quietas` vueltas ociosas seguidas)."""
    return await pg.evaluate("""async (quietas) => { %s
      const paso = () => document.getElementById('paso').textContent;
      for (let antes = paso(), k = 0; k < quietas; k++) {
        if (paso().includes('Resuelto')) return true;
        await vuelta();
        if (paso() !== antes) { antes = paso(); k = 0; }
      }
      return false; }""" % _VUELTA, quietas)


async def velocidad(pg, boton, v):
    await pg.click(boton)
    await pg.locator('.lista-velocidad button').get_by_text(f'×{v}', exact=True).click()


async def caja_de(pg, loc):
    """La caja de un elemento cuando ya se ve y se puede tocar (bounding_box() da None si en ese momento no está pintado). Si no
    llega a verse, dice en qué está la app: con WebGL perdido, por ejemplo, el editor pasa a 2D y no hay lienzo."""
    for _ in range(VUELTAS):
        caja = await loc.bounding_box() if await loc.count() else None
        if caja and caja['width'] > 0 and caja['height'] > 0: return caja
        await fotogramas(pg, 1)
    modos = await pg.evaluate("[...document.querySelectorAll('[data-modo][aria-pressed=\"true\"]')].map((b) => b.parentElement.id + ':' + b.dataset.modo).join(' ')")
    raise AssertionError(f'{loc} no se ve (modos: {modos})')


_MARCAR = "() => { window.__rutaVieja = true; addEventListener('hashchange', () => { setTimeout(() => { window.__rutaVieja = false; }, 0); }, { once: true }); }"


async def ir(pg, url):
    """goto; si solo cambia el hash, hasta que la app lo ha atendido (en un documento nuevo, la marca no está)."""
    await pg.evaluate(_MARCAR)
    await pg.goto(url)
    await pg.wait_for_function('() => !window.__rutaVieja')


async def ir_hash(pg, hash_):
    """Lo mismo cambiando location.hash (sirve en un iframe)."""
    await pg.evaluate("(h) => { if (location.hash === h) return; (%s)(); location.hash = h; }" % _MARCAR, hash_)
    await pg.wait_for_function('() => !window.__rutaVieja')


# La herramienta de la ruta actual, con su puzzle elegido (no el de la ruta anterior) y su scramble a la vista
HERRAMIENTA_LISTA = """() => {
  if (!window.cuboSolver) return false;
  const [, seccion, puzzle] = location.hash.split('?')[0].split('/');
  if (seccion !== 'bandaged' && puzzle && cuboSolver.estado().puzzle !== puzzle) return false;
  const s = document.getElementById('scramble');
  return s.textContent.length > 0 && !s.classList.contains('generando') && !document.getElementById('cargar').disabled;
}"""

# Con solución (o con una pregunta del Puppet Cube V2): qué no se ve a la vez en la ventana, o no está pegado al dibujo ('' si todo va bien)
SOLUCION_A_LA_VISTA = """() => {
  const caja = (id) => document.getElementById(id).getBoundingClientRect(), cab = document.querySelector('header.cabecera');
  const dibujo = caja(document.getElementById('vista3d-editor').hidden ? 'vista-editor' : 'vista3d-editor');
  const barra = document.getElementById('barra-solucion').hidden ? caja('mensajes') : caja('barra-solucion');
  const techo = ['fixed', 'sticky'].includes(getComputedStyle(cab).position) ? cab.getBoundingClientRect().height : 0;
  return [dibujo.top < techo - 1 && `el dibujo empieza en ${dibujo.top} (techo ${techo})`, barra.bottom > innerHeight + 1 && `los controles acaban en ${barra.bottom} de ${innerHeight}`,
    (barra.top < dibujo.bottom || barra.top > dibujo.bottom + 24) && `no están pegados: ${dibujo.bottom} y ${barra.top}`].filter(Boolean).join('; ');
}"""
