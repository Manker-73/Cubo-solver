// @ts-check
// Clases de Tailwind de los componentes compartidos de las herramientas (sesión «herramientas con el estilo nuevo»):
// botones, chips, mensajes, fases y movimientos de la solución… Con el estilo de la portada
// (src/app/tailwind.css): colores con significado (bg-superficie, text-tenue, border-linea…: cada tema elige los
// suyos, así que no hace falta dark:), Space Grotesk en los títulos y JetBrains Mono en la notación y los chips.
//
// Las clases van SIEMPRE enteras (Tailwind las busca en este fichero: @source de tailwind.css) y lo que depende del
// estado se elige con un mapa de cadenas completas, nunca juntando trozos. La plantilla (plantilla.html) copia las
// mismas cadenas en sus botones (tests/diseno.test.mjs comprueba que coinciden).
// Cada cadena empieza por la clase «gancho» de siempre (boton, chip, mensaje…), que no tiene estilos: la usan el
// código, los tests y los scripts de Chromium para encontrar los elementos.

/** Botón secundario (con borde, como «Cómo funciona» de la portada). */
export const BOTON = 'boton inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-borde bg-transparent px-4 text-sm font-medium text-tinta transition-colors enabled:hover:bg-realce disabled:cursor-not-allowed disabled:border-dashed disabled:text-tenue';
/** Botón principal (azul, como «Elegir puzzle»): Scramble, Resolver, Aplicar… */
export const BOTON_PRINCIPAL = 'boton principal inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-acento bg-acento px-5 text-sm font-medium text-acento-tinta transition-colors enabled:hover:border-acento-hover enabled:hover:bg-acento-hover disabled:cursor-not-allowed disabled:border-dashed disabled:border-borde disabled:bg-transparent disabled:text-tenue';
/** Botón secundario más estrecho (acciones del editor, guardar y compartir bloques…). */
export const BOTON_PEQUENO = 'boton pequeno inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-borde bg-transparent px-3 text-sm font-medium text-tinta transition-colors enabled:hover:bg-realce disabled:cursor-not-allowed disabled:border-dashed disabled:text-tenue';
/** Botón cuadrado con un icono (reproductores, cerrar). */
export const BOTON_ICONO = 'boton icono inline-flex size-11 items-center justify-center rounded-xl border border-borde bg-transparent text-lg leading-none text-tinta transition-colors enabled:hover:bg-realce disabled:cursor-not-allowed disabled:border-dashed disabled:text-tenue';
/** El botón de reproducir de la solución: cuadrado y azul. */
export const BOTON_ICONO_PRINCIPAL = 'boton icono principal inline-flex size-11 items-center justify-center rounded-xl border border-acento bg-acento text-lg leading-none text-acento-tinta transition-colors enabled:hover:border-acento-hover enabled:hover:bg-acento-hover';
/** Velocidad de reproducción (×0,25, ×1…): cuadrado, en mono y con la letra justa para que quepa la más larga. */
export const BOTON_VELOCIDAD = 'boton icono velocidad inline-flex size-11 items-center justify-center rounded-xl border border-borde bg-transparent font-mono text-xs font-medium text-tinta transition-colors enabled:hover:bg-realce';
/** La lista de velocidades, debajo de la barra de los controles (o encima: data-encima), y cada una; la actual, en azul. */
export const LISTA_VELOCIDAD = 'lista-velocidad absolute top-full left-0 z-20 mt-1.5 grid w-full max-w-74 grid-cols-4 gap-1 rounded-xl border border-borde bg-superficie p-1.5 shadow-lg data-[encima=true]:top-auto data-[encima=true]:bottom-full data-[encima=true]:mt-0 data-[encima=true]:mb-1.5';
export const OPCION_VELOCIDAD = 'inline-flex min-h-11 items-center justify-center rounded-lg font-mono text-sm font-medium text-tinta transition-colors hover:bg-realce aria-checked:bg-acento aria-checked:text-acento-tinta';
/** Botón de texto (Copiar, Editar, Borrar…): solo el texto en el color de acento. */
export const BOTON_TEXTO = 'boton-texto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2 text-sm font-medium text-acento-texto enabled:hover:underline disabled:cursor-not-allowed disabled:text-tenue';

/** Chip de un puzzle en el selector (como los chips de las tarjetas de la portada: mono). */
export const CHIP = 'chip inline-flex min-h-11 items-center gap-2 rounded-lg border border-linea bg-superficie px-3 font-mono text-sm font-medium text-tinta transition-colors hover:border-borde aria-pressed:border-acento aria-pressed:bg-acento aria-pressed:text-acento-tinta';
/** El punto de un chip: verde si el puzzle tiene solucionador. */
export const PUNTO = {
  conSolver: 'punto size-1.5 rounded-full bg-ok in-aria-pressed:bg-acento-tinta',
  sinSolver: 'punto size-1.5 rounded-full bg-tenue opacity-50 in-aria-pressed:bg-acento-tinta',
};
/** Chip de un puzzle anunciado (no se puede elegir), como «más pronto» en las tarjetas. */
export const CHIP_PRONTO = 'chip-pronto inline-flex min-h-11 items-center gap-2 rounded-lg border border-dashed border-borde px-3 font-mono text-sm font-medium text-tenue';
/** Chip pequeño (las caras que se pueden ampliar en el editor). */
export const CHIP_PEQUENO = 'chip pequeno inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-linea bg-superficie px-3 font-mono text-sm font-medium text-tinta transition-colors hover:border-borde aria-pressed:border-acento aria-pressed:bg-acento aria-pressed:text-acento-tinta';
/** Una capa de «Girar a mano» (Clover con jumbling); la bloqueada, con borde discontinuo. */
export const CAPA_MANUAL = 'capa-manual inline-flex min-h-11 items-center justify-center rounded-lg border border-borde bg-superficie px-2 font-mono text-sm font-medium text-tinta transition-colors enabled:hover:bg-realce disabled:cursor-not-allowed data-[bloqueada=true]:border-dashed data-[bloqueada=true]:text-tenue data-[bloqueada=true]:line-through aria-pressed:border-acento aria-pressed:bg-acento-suave';
/** (Puppet Cube V2) Un giro bloqueado solo en ese sentido: apagado, pero se puede tocar para saber por qué. */
export const GIRO_BLOQUEADO = 'boton pequeno bloqueado inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-dashed border-borde bg-transparent px-3 text-sm font-medium text-tenue line-through';
/** Opción de la longitud del scramble práctico de los vendados (radio). */
export const OPCION_LONGITUD = 'opcion-longitud inline-flex min-h-11 items-center rounded-lg border border-borde bg-superficie px-3 font-mono text-sm font-medium text-tinta tabular-nums transition-colors hover:bg-realce aria-checked:border-acento aria-checked:bg-acento aria-checked:text-acento-tinta';

/** Campos de texto y desplegables. */
export const CAMPO = 'min-h-11 max-w-full min-w-0 rounded-xl border border-borde bg-fondo px-3 text-sm text-tinta';
/** Panel de una herramienta (Scramble, Resolver, Tus bloques): como las tarjetas de la portada. */
export const PANEL = 'panel flex min-w-0 flex-col gap-4 rounded-3xl border border-linea bg-superficie p-5 sm:p-6';
/** Título de un panel. */
export const TITULO_PANEL = 'font-display text-2xl leading-tight font-bold tracking-tight';
/** Interruptor 2D / 3D (cada botón). */
export const CONMUTADOR_BOTON = 'min-h-11 min-w-13 rounded-lg px-3 font-mono text-sm font-medium text-tenue transition-colors hover:text-tinta aria-pressed:bg-acento aria-pressed:text-acento-tinta';

/** Etiqueta en mono junto a un título (tipo de scramble, «Ver», resumen de los bloques). */
export const ETIQUETA = 'etiqueta font-mono text-xs font-medium text-acento-texto';

/** Mensajes del validador y de la app, por tipo. */
export const MENSAJE = {
  error: 'mensaje error rounded-xl border-l-4 border-error bg-error-suave px-3 py-2 text-sm text-tinta',
  ok: 'mensaje ok rounded-xl border-l-4 border-ok bg-ok-suave px-3 py-2 text-sm text-tinta',
  info: 'mensaje info rounded-xl border-l-4 border-acento bg-acento-suave px-3 py-2 text-sm text-tinta',
  // «no se ha podido comprobar»: un aviso, no un error (deja intentar resolver)
  aviso: 'mensaje aviso rounded-xl border-l-4 border-aviso bg-acento-suave px-3 py-2 text-sm text-tinta',
};

// ---------- Solución: fases y movimientos ----------
/** Tono de cada fase (por su grupo o nombre, sin signos: f-<clave>): el color de su borde y de sus movimientos. */
const TONO_FASE = /** @type {Record<string, 'tenue' | 'acento' | 'ok' | 'aviso' | 'error'>} */ ({
  paridad: 'error', centros: 'acento', aristas: 'ok', '3x3': 'tenue', base: 'tenue', anillo: 'acento', f2l: 'ok', ultima: 'error',
  geometria: 'aviso', permutacion: 'acento',
  cuboa: 'acento', cubob: 'ok', // (Siamese Cubes) la solución de cada cubo
});
/** @param {string} clave @returns {'tenue' | 'acento' | 'ok' | 'aviso' | 'error' | ''} */
export const tonoFase = (clave) => TONO_FASE[clave] || '';

const FASE_BASE = 'fase inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-l-4 px-2.5 text-xs font-semibold transition-colors';
/** Botón de una fase, por tono y estado (actual: la del paso que se ve; hecha: ya pasada). */
export const FASE = {
  tenue: `${FASE_BASE} border-linea border-l-tenue bg-superficie text-tinta hover:bg-realce`,
  acento: `${FASE_BASE} border-linea border-l-acento bg-superficie text-tinta hover:bg-realce`,
  ok: `${FASE_BASE} border-linea border-l-ok bg-superficie text-tinta hover:bg-realce`,
  aviso: `${FASE_BASE} border-linea border-l-aviso bg-superficie text-tinta hover:bg-realce`,
  error: `${FASE_BASE} border-linea border-l-error bg-superficie text-tinta hover:bg-realce`,
  '': `${FASE_BASE} border-linea bg-superficie text-tinta hover:bg-realce`,
  actual: `${FASE_BASE} border-acento bg-acento text-acento-tinta`,
};
/** El número de movimientos de una fase (dentro del botón). */
export const FASE_NUMERO = 'font-mono text-xs font-medium opacity-80';

const MOV_BASE = 'min-w-9 cursor-pointer rounded-md px-2 py-0.5 text-center font-mono text-sm font-medium';
/** Un movimiento de la lista de la solución: fondo según el tono de su fase; el actual, en azul. */
export const MOV = {
  tenue: `${MOV_BASE} bg-fondo`,
  acento: `${MOV_BASE} bg-acento-suave`,
  ok: `${MOV_BASE} bg-ok-suave`,
  aviso: `${MOV_BASE} bg-fondo shadow-[inset_0_-2px_0_var(--color-aviso)]`,
  error: `${MOV_BASE} bg-error-suave`,
  '': `${MOV_BASE} bg-fondo`,
  actual: `${MOV_BASE} bg-acento text-acento-tinta`,
};
/** Añadidos de un movimiento (se suman como clases separadas: cada una entera). */
export const MOV_HECHO = 'text-tenue';
export const MOV_INICIO_FASE = 'ml-1 shadow-[-3px_0_0_var(--color-tinta)]';
export const MOV_ROTACION = 'italic';

// ---------- Editor ----------
/** Un color de la paleta para pintar (radio). */
export const COLOR = 'color size-11 cursor-pointer rounded-xl border-2 border-linea shadow-[inset_0_0_0_2px_var(--color-superficie)] transition-transform aria-checked:-translate-y-0.5 aria-checked:border-tinta';
/** Una herramienta de la paleta (radio): borrar, girar una pieza… */
export const HERRAMIENTA = 'herramienta inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-linea bg-superficie px-3 text-sm font-semibold text-tinta transition-transform aria-checked:-translate-y-0.5 aria-checked:border-acento aria-checked:bg-acento-suave';
/** La muestra del color dentro de una herramienta que pinta. */
export const MUESTRA_HERRAMIENTA = 'muestra inline-block size-3.5 rounded border border-linea';
/** Aviso de texto pequeño (pintar desactivado, notas). */
export const AVISO = 'aviso m-0 text-sm text-tenue tabular-nums';

// ---------- Tus bloques (Bandaged Cubes) ----------
/** Un bloque de la lista; el que se está editando, resaltado. */
export const BLOQUE = {
  normal: 'bloq-grupo flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border border-linea py-1 pr-1.5 pl-3',
  actual: 'bloq-grupo actual flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border border-acento bg-acento-suave py-1 pr-1.5 pl-3',
};
export const BLOQUE_MUESTRA = 'muestra size-4 flex-none rounded';
export const BLOQUE_PIEZAS = 'piezas flex-[1_1_160px] font-mono text-sm wrap-anywhere';
