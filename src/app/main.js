// Interfaz web: selector de puzzle, scrambles, editor de estado y reproducción de la solución.
// Solo usa la interfaz común de los puzzles (ver ARQUITECTURA.md). Lo pesado
// (tablas, scrambles de estado aleatorio, validación y búsquedas) va a un Web
// Worker a través de motor.js, con el hilo principal como alternativa.

import { REGISTRO, PUZZLES_PRONTO, BANDAGED, cargarPuzzle, existePuzzle, puzzleCargado, puzzlesConstruidos } from '../puzzles/index.js';
import { crearMotor } from './motor.js';
import { crearVista3D, hayWebGL } from './vista3d.js';
import { crearReproductor } from './reproductor.js';
import { puzzleConBloqueos, claveBloqueos } from '../core/bloqueos.js';
import { crearPanelBloqueos, bloqueosDeURL, leerBloqueosGuardados, textoDeBloqueos } from './bloqueos-ui.js';
import { bloquesDesdeFirma } from '../puzzles/nxn-bloqueos.js';
import { SECCIONES, INTRO_SECCION, CATALOGOS, seccion as datosSeccion, leerRuta, hashDe, etiquetaHerramienta, tutorialDe } from './secciones.js';
import * as C from './clases.js';
import { crearTema } from './tema.js';
import { htmlTarjetas, etiquetaHeroe, scrambleDeEjemplo } from './portada.js';
import { abrirColocar, puedeColocar } from './colocar-ui.js';
import { leerAjustes, paletaEfectiva, crearRenombrador, trasladarPaleta } from './colores.js';
import { abrirColores } from './colores-ui.js';

const $ = (id) => document.getElementById(id);

// ---------- Colores personalizados (solo presentación; ver colores.js) ----------
// Para el puzzle actual: la paleta con la que se dibuja y el renombrador de textos. Se recalcula al
// elegir puzzle y al cambiar los colores; mientras no cambia es el mismo objeto (la vista 3D lo usa
// para saber si tiene que cambiar de paleta).
const colores = { id: null, base: null, pal: null, T: (t) => t };
function actualizarColores() {
  const p = st.p;
  if (!p) return;
  const pal = paletaEfectiva(p.paleta, leerAjustes(p.id));
  colores.id = p.id; colores.base = p.paleta; colores.pal = pal;
  colores.T = crearRenombrador(p.paleta, pal);
}
/** Paleta con la que se dibuja el puzzle actual. */
const pal = () => (st.p && colores.id === st.p.id && colores.base === st.p.paleta ? colores.pal : (actualizarColores(), colores.pal || (st.p && st.p.paleta)));
/** Botón «Colores» con una muestra de la paleta actual. */
function pintarBotonColores() {
  const b = $('colores');
  if (!b) return;
  b.hidden = !st.p;
  if (!st.p) return;
  $('colores-muestras').innerHTML = pal().slice(0, 12).map((c) => `<i class="block size-2.5 rounded-[3px] border border-black/35" style="background:${c.hex}"></i>`).join('');
  b.setAttribute('aria-label', `Colores de ${st.p.nombre}`);
}
/** Tras cambiar los colores: todo lo que se dibuja o se nombra con ellos. */
function repintarColores() {
  actualizarColores();
  pintarBotonColores();
  pintarPaleta();
  pintarPrevia();
  pintarEditor();
  pintarLeyenda();
  pintarMetodo();
  pintarExplicacion();
  const nota = $('nota-scramble');
  if (st.p.notaScramble && st.scramble.length) nota.textContent = T(st.p.notaScramble(st.scramble));
}
let panelColores = null;
function abrirPanelColores() {
  if (!st.p || panelColores) return;
  const p = st.p;
  panelColores = abrirColores(document, {
    id: p.id, nombre: p.nombre, paleta: p.paleta,
    alCambiar: () => { if (st.p === p) repintarColores(); },
    alCerrar: () => { panelColores = null; },
  });
}
/** Texto con los nombres de color del usuario. */
const T = (texto) => { pal(); return texto ? colores.T(texto) : texto; };

const st = {
  p: null,
  scramble: [],
  estadoScramble: null,
  /** Scramble con el que se cargó el editor (se manda al validar; el Worker comprueba que coincide). */
  secuenciaEditor: null,
  /** Scramble cargado en el editor y su huella (para saber si se ha tocado; ver seguirScrambleEnEditor). */
  editorCargado: null,
  /** Análisis del vendado actual (del Worker) y clave del puzzle con el scramble mezclado pedido. */
  analisisBloqueos: null,
  /**
   * Longitud del scramble práctico elegida (sesión «longitud del práctico»): '30', '40', '60', '100'
   * o 'mezclado' (como en la URL), o null = la de por defecto (la WCA del tamaño). Se recuerda en el
   * navegador (localStorage) y va en la URL.
   */
  /** Opciones (JSON) con las que se generó el scramble a la vista ('null' = el de siempre). */
  opcionesScrambleMostrado: 'null',
  eleccionScramble: (() => { try { const v = localStorage.getItem('cubo-solver:scramble-practico'); return v && /^(\d+|mezclado)$/.test(v) ? v : null; } catch { return null; } })(),
  editor: null,
  color: 0,       // índice en paleta + herramientas
  ultimoColor: 0, // último color de la paleta elegido (lo usan las herramientas con usaColor)
  vista: null,    // vista del editor (vistasEditor), p. ej. una cara ampliada
  velocidad: 1,   // multiplicador de la reproducción
  seleccion: null, // primer toque de una herramienta de dos toques
  sol: null,       // { movimientos, base, ms }
  paso: 0,
  timer: null,
  ocupado: false,    // id del puzzle que se está resolviendo (o false)
  gen: 0,            // generación de la vista del scramble (cambia al elegir puzzle o pedir otro)
  precargados: new Map(), // puzzle -> scramble listo para mostrar
  enCamino: new Map(),    // puzzle -> petición de scramble en marcha
  visitados: new Set(),   // puzzles que el usuario ha elegido
  sel: 0,            // cambia en cada selección de puzzle
  listos: new Set(), // puzzles con las tablas ya generadas (donde se calcula)
  historial: [],     // estados anteriores del editor (Deshacer)
  // Vista 3D
  // Hay WebGL (si no, todo en 2D). Se comprueba la primera vez que hace falta, no al cargar: crear un
  // contexto WebGL cuesta y la portada no lo necesita (sesión «carga más rápida»). `false` si se pierde.
  webglComprobado: /** @type {boolean | null} */ (null),
  get webgl() { if (this.webglComprobado === null) this.webglComprobado = hayWebGL(document); return this.webglComprobado; },
  set webgl(v) { this.webglComprobado = v; },
  modo: { previa: '3d', edicion: '2d', solucion: '3d' }, // 2D o 3D en cada sitio (se recuerda)
  v3d: { previa: null, editor: null },
  pasoScramble: 0,   // paso del reproductor del scramble (n = scramble aplicado)
  prefijos: [],      // estados del scramble tras 0..n movimientos (orientación real)
  metodos: {},       // modo aprender: método elegido en cada puzzle ('' = solución óptima)
  pendienteRuta: null, // (sesión «Tutorials») ?caso=… o ?aprender=…&etapa=… de la URL, hasta que su puzzle esté elegido
  etapaPendiente: null, // (sesión «Tutorials») etapa del modo aprender en la que empezar la próxima solución
  practicar: null,      // (sesión «Tutorials») puzzle cuyo próximo scramble se carga y se resuelve solo («Practicar»)
  bloqueos: [],      // bloques del puzzle vendado elegido (sección Bandaged Cubes): [[clave de pieza, ...]]
  vendado: '3x3',    // puzzle de Bandaged Cubes (su nombre en la URL: 3x3, 4x4 o 5x5; noche 13)
  bloqueosPor: {},   // bloques aplicados de cada puzzle de Bandaged Cubes (al cambiar de uno a otro)
  seccion: 'portada', // 'portada', 'wca', 'cuboids' o 'bandaged' (ver secciones.js)
};

// ---------- Bloqueos (cubo vendado) ----------
// En la sección Bandaged Cubes, con bloques aplicados, el 3x3 es el mismo puzzle envuelto
// por puzzleConBloqueos: la interfaz lo usa como cualquier otro, y las peticiones al Worker
// llevan los bloques. En WCA Puzzles el 3x3 es siempre el normal.
const vendados = new Map(); // id + clave de los bloques -> puzzle con bloqueos
function puzzleActivo(id) {
  const base = puzzleCargado(id); // del registro o una base del modo vendado (4x4, 5x5); ya construido (seleccionar)
  if (!base || !base.soporteBloqueos || st.seccion !== 'bandaged' || !st.bloqueos.length) return base;
  const k = id + '#' + claveBloqueos(st.bloqueos);
  if (!vendados.has(k)) vendados.set(k, puzzleConBloqueos(base, st.bloqueos));
  return vendados.get(k);
}
/** Clave de un puzzle para las cachés (scrambles, tablas): el id y, si hay, sus bloques. */
const claveP = (p) => (p.claveBloqueos ? p.id + '#' + p.claveBloqueos : p.id);
/** Datos de una petición al motor: con los bloques, si el puzzle los tiene. */
const datosDe = (p, extra = {}) => (p.bloqueos && p.bloqueos.length ? { ...extra, bloqueos: p.bloqueos } : extra);
const baseDe = (p) => (p ? puzzleCargado(p.id) : null);
/** Puzzle de Bandaged Cubes por su nombre en la URL (3x3 si no existe). */
const bandagedDe = (url) => BANDAGED.find((b) => b.url === url) || BANDAGED[0];
/** Cambia el puzzle de Bandaged Cubes (guarda los bloques del que se deja). */
function cambiarVendado(url) {
  if (url === st.vendado) return;
  st.bloqueosPor[st.vendado] = st.bloqueos;
  st.vendado = bandagedDe(url).url;
  st.bloqueos = st.bloqueosPor[st.vendado] || leerBloqueosGuardados(st.vendado);
}
const ms3D = () => 420 / st.velocidad;
const ocupado = () => !!st.ocupado && !!st.p && st.ocupado === claveP(st.p);

// ---------- Vista 3D ----------
function usar3D(cual) {
  if (!st.p || !st.p.vista3D || !st.webgl) return false;
  if (cual === 'previa') return st.modo.previa === '3d';
  return (st.sol ? st.modo.solucion : st.modo.edicion) === '3d';
}
function vista3D(cual) {
  if (!usar3D(cual)) return null;
  if (!st.v3d[cual]) {
    const cont = $(cual === 'previa' ? 'vista3d-scramble' : 'vista3d-editor');
    const v = crearVista3D(cont, {
      paleta: pal(),
      // tocar en 3D pinta; si había una solución, se sigue editando en 3D
      alTocar: cual === 'editor' ? (peg) => { if (peg.indice == null) return; if (st.sol) st.modo.edicion = '3d'; tocarPegatina(peg.indice); } : null,
    });
    if (!v) { st.webgl = false; pintarModos(); return null; }
    v.alPerder = () => { st.webgl = false; st.v3d = { previa: null, editor: null }; pintarModos(); pintarPrevia(); pintarEditor(); };
    v._paleta = pal();
    st.v3d[cual] = v;
  }
  const v = st.v3d[cual];
  if (v._paleta !== pal()) { v.fijarPaleta(pal()); v._paleta = pal(); }
  return v;
}
function guardarModos() { try { localStorage.setItem('cubo-solver:modo3d', JSON.stringify(st.modo)); } catch { /* */ } }
function pintarModos() {
  const tiene = !!st.p && !!st.p.vista3D && st.webgl;
  for (const [id, cual] of [['modo-previa', 'previa'], ['modo-editor', 'editor']]) {
    const g = $(id);
    g.hidden = !tiene;
    const activo = usar3D(cual) ? '3d' : '2d';
    for (const b of g.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.modo === activo));
  }
  $('sin-3d').hidden = !st.p || st.webgl; // (sin puzzle, como en la portada, no hace falta saberlo)
  $('centrar-previa').hidden = !usar3D('previa');
  $('centrar-editor').hidden = !usar3D('editor');
}
function cambiarModo(cual, modo) {
  if (cual === 'previa') { repScr.cancelar(); st.modo.previa = modo; } else {
    repSol.cancelar();
    if (st.sol) st.modo.solucion = modo; else st.modo.edicion = modo;
  }
  guardarModos();
  pintarModos();
  if (cual === 'previa') pintarPrevia(); else { pintarVistas(); pintarEditor(); }
}

// ---------- Reproductores (scramble y solución) ----------
function estadoScrambleEn(k) {
  return k >= st.scramble.length ? st.estadoScramble : st.prefijos[k];
}
const repScr = crearReproductor({
  total: () => st.scramble.length,
  leer: () => st.pasoScramble,
  fijar: (k) => { st.pasoScramble = k; },
  estadoEn: estadoScrambleEn,
  transicion(k) {
    const p = st.p, antes = st.prefijos[k];
    const pasos = [{ antes, partes: p.giro3D(antes, st.scramble[k]) }];
    // Megaminx: al acabar, el puzzle entero gira hasta la orientación de referencia
    if (k + 1 === st.scramble.length && p.reorientar3D) {
      const r = p.reorientar3D(st.prefijos[k + 1]);
      if (r) pasos.push({ antes: st.prefijos[k + 1], partes: r.partes });
    }
    return pasos;
  },
  vista: () => vista3D('previa'),
  puzzle: () => st.p,
  alCambiar: () => pintarPrevia(),
  ms: ms3D,
  pausa: () => 550 / st.velocidad,
  pausa3D: () => 70 / st.velocidad,
});
function estadoSolucionEn(k) {
  const s = st.sol;
  if (!s.estados) s.estados = [s.base];
  while (s.estados.length <= k) s.estados.push(st.p.aplicarMovimiento(s.estados[s.estados.length - 1], s.movimientos[s.estados.length - 1]));
  return s.estados[k];
}
const repSol = crearReproductor({
  total: () => (st.sol ? st.sol.movimientos.length : 0),
  leer: () => st.paso,
  fijar: (k) => { st.paso = k; },
  estadoEn: estadoSolucionEn,
  transicion: (k) => { const antes = estadoSolucionEn(k); return [{ antes, partes: st.p.giro3D(antes, st.sol.movimientos[k]) }]; },
  vista: () => (st.sol ? vista3D('editor') : null),
  puzzle: () => st.p,
  alCambiar: () => pintarEditor(),
  ms: ms3D,
  pausa: () => 550 / st.velocidad,
  pausa3D: () => 70 / st.velocidad,
});

function pintarPrevia() {
  const p = st.p;
  if (!p) return;
  const n = st.scramble.length, k = Math.min(st.pasoScramble, n);
  const estado = estadoScrambleEn(k);
  const v = estado ? vista3D('previa') : null;
  $('vista-scramble').hidden = !!v;
  $('vista3d-scramble').hidden = !v;
  if (!estado) $('vista-scramble').innerHTML = '';
  else if (v) { if (!v.animando) v.mostrar(p.vista3D(estado)); } else $('vista-scramble').innerHTML = p.renderizar(estado, { paleta: pal() });
  $('paso-scramble').textContent = !n ? '' : k >= n ? `Scramble aplicado (${n} mov.)` : k === 0 ? `Resuelto · 0/${n}` : `${k}/${n} · ${st.scramble[k - 1]}`;
  $('s-play').textContent = repScr.reproduciendo ? '❚❚' : '▶';
  $('s-play').setAttribute('aria-label', repScr.reproduciendo ? 'Pausar el scramble' : 'Reproducir el scramble');
  $('s-velocidad').textContent = `×${st.velocidad}`;
  for (const b of ['s-inicio', 's-atras', 's-play', 's-adelante', 's-fin']) $(b).disabled = !n;
  pintarModos();
}

const MAX_HISTORIAL = 200;
/** Guarda el estado del editor antes de cambiarlo (para Deshacer). */
function recordar() {
  st.historial.push(st.p.clonar(estadoMostrado()));
  if (st.historial.length > MAX_HISTORIAL) st.historial.shift();
}
function deshacer() {
  if (!st.historial.length || ocupado()) return;
  quitarSolucion();
  st.seleccion = null;
  st.editor = st.historial.pop();
  limpiarMensajes();
  pintarEditor();
}

const esperarPintado = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

let motor = null;

const panelBloqueos = crearPanelBloqueos({
  $,
  paleta: () => pal(),
  base: () => (st.seccion === 'bandaged' ? baseDe(st.p) : null),
  aplicados: () => st.bloqueos,
  puzzleURL: () => st.vendado,
  consultaPuzzle: () => (st.vendado === '3x3' ? '' : `puzzle=${st.vendado}&`),
  aplicar(def) {
    st.bloqueos = def;
    st.bloqueosPor[st.vendado] = def;
    reemplazarURL(hashVendado());
    seleccionar(st.p.id);
  },
  pintarEditor: () => pintarEditor(),
  quitarSolucion: () => quitarSolucion(),
  mensaje: (t, x) => mensaje(t, x),
  limpiarMensajes: () => limpiarMensajes(),
  vistaEditor: () => vista3D('editor'),
  contenedor2D: 'vista-editor',
  vistaCara: () => st.vista,
  cancelarAnalisis: () => cancelarAnalisis(st.p),
  analizar: () => nuevoScramble(),
});

function puedeResolver(p) {
  return p.capacidades.resolver && p.capacidades.editar;
}

// ---------- Colocar piezas (noche 14) ----------
// Editor en pantalla completa para introducir el estado de un puzzle físico colocando bloques y
// piezas (src/app/colocar-ui.js; la lógica, en src/core/colocar.js). El estado se valida en el
// Worker con el validador de siempre (en los vendados con centros iguales, eligiendo las
// identidades: opción elegirIguales) y, al aplicar, pasa al editor como cualquier otro.
let editorColocar = null;
function pintarBotonColocar() {
  const b = $('colocar-piezas');
  if (!b) return;
  const p = st.p;
  const ok = !!p && puedeResolver(p) && puedeColocar(baseDe(p) || p) && !panelBloqueos.editando();
  b.hidden = !ok;
  b.disabled = !ok || ocupado();
}
function abrirEditorColocar() {
  const p = st.p;
  // shape mods (noche 16): se colocan piezas sobre un puzzle adaptador (estado = marcas) y al aplicar se
  // convierte al estado por piezas del puzzle
  const adaptador = p.colocarPiezas && p.colocarPiezas.adaptador;
  const base = adaptador || baseDe(p) || p;
  if (!puedeColocar(base) || editorColocar) return;
  repSol.cancelar();
  const bloques = p.bloqueos && p.piezasDeBloques ? p.piezasDeBloques().map((b) => ({ nombre: b.piezas.join('+'), pegatinas: b.pegatinas })) : [];
  const rotaciones = bloques.length && base.soporteBloqueos ? base.soporteBloqueos.rotaciones : [];
  const sel = st.sel;
  editorColocar = abrirColocar(document, {
    puzzle: adaptador || p,
    base,
    // colores personalizados: los del puzzle (y, en los shape mods, las marcas con el color del material)
    paleta: adaptador ? trasladarPaleta(adaptador.paleta, p.paleta, pal()) : pal(),
    renombrar: T,
    bloques,
    rotaciones,
    webgl: st.webgl,
    modo: st.modo.edicion,
    alCambiarModo: (m) => { st.modo.edicion = m; guardarModos(); },
    validar: (estado) => motor.pedir('validar', p.id, datosDe(p, { estado, opciones: { elegirIguales: true } }), { prioridad: 'alta' }),
    alAplicar: (estado, v) => {
      editorColocar = null;
      if (st.p !== p || st.sel !== sel) return;
      recordar();
      quitarSolucion();
      st.seleccion = null;
      st.editor = p.clonar(adaptador ? p.colocarPiezas.desdeColocar(estado) : estado);
      st.secuenciaEditor = null;
      st.editorCargado = null;
      limpiarMensajes();
      if (v.resultado === 'sin-comprobar') mensaje('aviso', 'Estado introducido sin comprobar del todo: puedes intentar resolverlo.');
      else mensaje('ok', 'Estado introducido y válido: pulsa «Resolver».');
      pintarEditor();
      $('resolver').focus({ preventScroll: true });
    },
    alCerrar: () => { editorColocar = null; },
  });
}

// ---------- Selector ----------
function pintarSelector() {
  const nav = $('selector');
  nav.innerHTML = '';
  nav.hidden = !CATALOGOS.includes(st.seccion) && st.seccion !== 'bandaged';
  if (nav.hidden) return;
  if (st.seccion === 'bandaged') {
    // Bandaged Cubes (noche 13): 3x3, 4x4 y 5x5
    for (const b of BANDAGED) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = C.CHIP + ' con-solver';
      el.dataset.vendado = b.url;
      el.setAttribute('aria-pressed', String(st.vendado === b.url));
      el.title = `${b.url} bandaged: crea tus bloques, scramble y solución con giros legales`;
      el.innerHTML = `<span class="${C.PUNTO.conSolver}" aria-hidden="true"></span>${b.url}`;
      el.addEventListener('click', () => {
        cambiarVendado(b.url);
        reemplazarURL(hashVendado());
        seleccionar(bandagedDe(st.vendado).id);
      });
      nav.appendChild(el);
    }
    return;
  }
  // secciones de catálogo (WCA Puzzles, Cuboids): los puzzles del registro de su categoría
  const sec = st.seccion;
  for (const p of REGISTRO.filter((x) => x.categoria === sec)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = C.CHIP + (puedeResolver(p) ? ' con-solver' : '');
    b.setAttribute('aria-pressed', String(!!st.p && st.p.id === p.id));
    b.title = puedeResolver(p) ? 'Scramble, validador y solucionador' : 'Scramble (solucionador próximamente)';
    b.innerHTML = `<span class="${puedeResolver(p) ? C.PUNTO.conSolver : C.PUNTO.sinSolver}" aria-hidden="true"></span>${p.nombre}`;
    b.addEventListener('click', () => { reemplazarURL(hashDe({ seccion: sec, puzzle: p.id })); seleccionar(p.id); });
    nav.appendChild(b);
  }
  // puzzles anunciados: chip bloqueado, no es un botón ni se puede elegir
  for (const p of PUZZLES_PRONTO.filter((x) => x.categoria === sec)) {
    const c = document.createElement('span');
    c.className = C.CHIP_PRONTO;
    c.dataset.pronto = p.id;
    c.title = `${p.nombre}: próximamente`;
    c.innerHTML = `${CANDADO}${p.nombre} · pronto`;
    nav.appendChild(c);
  }
}

// Registro perezoso: el puzzle se construye la primera vez que se elige (cargarPuzzle). Si mientras se
// construye se elige otro, esta selección ya no cuenta (turnoSeleccion). Si ya estaba construido, todo
// cambia al momento, sin esperas.
let turnoSeleccion = 0;
async function seleccionar(id) {
  const turno = ++turnoSeleccion;
  // «WCA · 3x3» encima del título (al momento, sin esperar a que el puzzle se construya)
  const entrada = REGISTRO.find((x) => x.id === id);
  $('etiqueta-seccion').textContent = etiquetaHerramienta(st.seccion, st.seccion === 'bandaged' ? st.vendado : entrada && entrada.nombre);
  if (!puzzleCargado(id)) {
    if (!existePuzzle(id)) return;
    // La primera vez se construye aquí y, A LA VEZ, en el Worker: si no tiene bloques, su scramble se pide ya
    // (la misma petición que haría nuevoScramble al acabar de construirlo, que la encontrará en camino; el
    // Worker construye el puzzle al recibirla). Así el primer uso no espera a las dos construcciones una tras
    // otra. (Pedirle además al Worker solo que lo construya lo retrasaba: ver DECISIONES, «carga más rápida».)
    if ((st.seccion !== 'bandaged' || !st.bloqueos.length) && !st.precargados.has(id)) pedirScramble({ id }, 'alta').catch(() => {});
    try {
      await cargarPuzzle(id);
    } catch (err) {
      mensaje('error', `No se pudo cargar el puzzle: ${err.message}`);
      return;
    }
    if (turno !== turnoSeleccion) return;
  }
  const p = puzzleActivo(id);
  if (!p) return;
  if (editorColocar) editorColocar.cerrar();
  if (panelColores) panelColores.cerrar();
  // Otra configuración de bloques: el análisis de la anterior, si sigue en marcha, ya no interesa
  const anterior = st.p;
  if (anterior && anterior.bloqueos && p.bloqueos && claveP(anterior) !== claveP(p) && avisoEnCamino.has(claveP(anterior))) cancelarAnalisis(anterior, { avisar: false });
  // Los dos paneles cambian a la vez y al momento; lo que esté en marcha para el
  // puzzle anterior sigue en el Worker, pero su respuesta ya no se mostrará.
  pararReproduccion();
  repScr.cancelar();
  st.sel++;
  st.p = p;
  st.scramble = [];
  st.estadoScramble = null;
  st.pasoScramble = 0;
  for (const v of Object.values(st.v3d)) if (v) { v.vistaInicial(); v.resaltar(null); }
  st.color = 0;
  st.ultimoColor = 0;
  st.vista = p.vistasEditor ? p.vistasEditor[0].id : null;
  if (p.herramientaInicial && p.herramientas) {
    const k = p.herramientas.findIndex((h) => h.id === p.herramientaInicial);
    if (k >= 0) st.color = p.paleta.length + k;
  }
  st.seleccion = null;
  st.editor = p.estadoResuelto();
  st.sol = null;
  st.historial = [];
  if (CATALOGOS.includes(st.seccion)) try { localStorage.setItem(clavePuzzleGuardado(st.seccion), id); } catch { /* sin almacenamiento */ }
  pintarSelector();
  actualizarColores();
  pintarBotonColores();
  const activo = puedeResolver(p);
  $('editor').classList.toggle('desactivado', !activo);
  $('proximamente').hidden = activo;
  $('desc-solver').textContent = activo ? T(p.descripcion || '') : '';
  // la pista de la vista 3D del editor: en el 4x4 y el 5x5 vendados no se pinta
  const pista = document.querySelector('#vista3d-editor .pista-3d');
  if (pista) pista.textContent = p.avisoPintar ? 'Arrastra para girarlo' : 'Arrastra para girarlo · toca para pintar';
  $('tipo-scramble').textContent = p.tipoScramble || '';
  for (const b of ['resetear', 'cargar', 'resolver']) $(b).disabled = !activo;
  $('nuevo').disabled = false;
  pintarLeyenda();
  pintarMetodo();
  pintarPaleta();
  pintarAccionesEditor();
  pintarVistas();
  limpiarMensajes();
  panelBloqueos.alSeleccionar();
  pintarEditor();
  pintarEnlaceTutorial();
  aplicarPendienteRuta();
  $('aviso-tablas').hidden = true;
  const r = nuevoScramble();
  pedirTablas(p);
  await r;
}
/** Las tablas de p en camino; un fallo se dice (que se haya cancelado no es un fallo). */
function pedirTablas(p) {
  asegurarTablas().catch((err) => {
    if (err.cancelado || st.p !== p) return;
    if (p.bloqueos) { cancelados.add(claveP(p)); panelBloqueos.fijarMarcha({ cancelado: true }); }
    mensaje('error', `No se pudieron generar las tablas: ${err.message}`);
  });
}

// ---------- Tablas (en el Worker o en el hilo principal) ----------
function textoSegundos(ms) { return (ms / 1000).toFixed(1).replace('.', ',') + ' s'; }

const tablasEnCamino = new Map(); // puzzle -> promesa de 'inicializar' (una sola petición por puzzle)
const avisoEnCamino = new Map(); // puzzle -> promesa de asegurarTablas (un solo aviso con su reloj)
const inicioTablas = new Map();  // puzzle -> instante en que se empezaron a generar sus tablas
// Análisis de los vendados (sesión «análisis que no acaba»): fases, con su parte aproximada del total
const FASES_ANALISIS = {
  geometrias: { n: 1, desde: 0, hasta: 0.1, texto: 'buscando las formas a las que se puede llegar' },
  grupo: { n: 2, desde: 0.1, hasta: 0.5, texto: 'calculando cómo se pueden recolocar las piezas' },
  tablas: { n: 3, desde: 0.5, hasta: 0.55, texto: 'generando tablas de búsqueda' },
  permutaciones: { n: 4, desde: 0.55, hasta: 0.85, texto: 'buscando secuencias cortas para cada pieza' },
  mezcla: { n: 5, desde: 0.85, hasta: 1, texto: 'probando cuánto cuesta mezclarlo' },
};
const cancelados = new Set(); // vendados cuyo análisis ha cancelado el usuario
const progresos = new Map(); // clave del vendado -> { texto, fraccion }
function alProgresoAnalisis(peticion, { fase, fraccion }) {
  if (peticion.op === 'algoritmos' && oyenteAlgoritmos) oyenteAlgoritmos(fase, fraccion);
  if (fase === 'resolver' && oyenteResolver) { oyenteResolver(fraccion); return; }
  const f = FASES_ANALISIS[fase];
  if (!f || !peticion.bloqueos) return;
  progresos.set(`${peticion.puzzle}#${claveBloqueos(peticion.bloqueos)}`, { texto: `paso ${f.n} de 5, ${f.texto}`, fraccion: f.desde + (f.hasta - f.desde) * Math.max(0, Math.min(1, fraccion)) });
}
let oyenteResolver = null; // (sesión «Siamese Cubes») progreso de la búsqueda de la solución en marcha
/**
 * Para la búsqueda de la solución de p (mata el Worker que la hace; sus tablas se pierden y se vuelven a generar
 * cuando hagan falta). La promesa de 'resolver' se rechaza con `cancelado` y `op` = 'resolver'.
 */
function cancelarResolver(p) {
  let marcadas = 0;
  const r = motor.cancelar((m) => m.op === 'resolver' && m.puzzle === p.id && !m.bloqueos && ++marcadas > 0);
  if (r.perdidas.length) for (const l of [...st.listos]) if (l.includes('#') ? r.perdidas.includes('vendado') : r.perdidas.includes('principal')) st.listos.delete(l);
  return r;
}
/** Para de verdad el análisis de p (mata su Worker) y deja la app lista para otra cosa. */
function cancelarAnalisis(p, { avisar = true } = {}) {
  if (!p || !p.bloqueos) return;
  const k = claveP(p);
  const r = motor.cancelar((m) => !!m.bloqueos && `${m.puzzle}#${claveBloqueos(m.bloqueos)}` === k);
  // con el Worker se van las tablas que tuviera (las de los otros vendados; si era el principal, todas)
  if (r.perdidas.length) for (const l of [...st.listos]) if (l.includes('#') || r.perdidas.includes('principal')) st.listos.delete(l);
  progresos.delete(k);
  if (!avisar || st.p !== p) return;
  cancelados.add(k);
  panelBloqueos.fijarMarcha({ cancelado: true });
  const aviso = $('aviso-tablas');
  aviso.hidden = false;
  aviso.classList.remove('cargando');
  aviso.textContent = 'Análisis cancelado. Pulsa «Nuevo scramble» para volver a analizar la configuración.';
}
function asegurarTablas() {
  const p = st.p;
  const k = claveP(p);
  if (!p.capacidades.resolver || st.listos.has(k)) return Promise.resolve();
  if (!avisoEnCamino.has(k)) avisoEnCamino.set(k, generarTablas(p).finally(() => avisoEnCamino.delete(k)));
  return avisoEnCamino.get(k);
}
async function generarTablas(p) {
  const aviso = $('aviso-tablas');
  aviso.hidden = false;
  aviso.classList.add('cargando');
  const base = p.avisoInicializacion || 'Generando tablas de búsqueda…';
  const dondeTxt = () => (motor.modo() === 'worker' ? ' (en segundo plano)' : '');
  const t0 = performance.now();
  const k = claveP(p);
  inicioTablas.set(k, t0);
  aviso.textContent = base + dondeTxt();
  // el aviso es de este puzzle: si se cambia de puzzle, deja de actualizarse (y vuelve al volver)
  const reloj = setInterval(() => {
    if (st.p !== p) return;
    aviso.hidden = false;
    aviso.classList.add('cargando');
    const t = textoSegundos(performance.now() - t0);
    const pr = p.bloqueos ? progresos.get(k) : null;
    aviso.textContent = pr ? `Analizando los bloques${dondeTxt()}: ${pr.texto}… ${t}` : `${base}${dondeTxt()} ${t}`;
    if (p.bloqueos && p.bloqueos.length) panelBloqueos.fijarMarcha({ texto: `Analizando (${Math.floor((performance.now() - t0) / 1000)} s): ${pr ? pr.texto : 'empezando'}…`, fraccion: pr ? pr.fraccion : 0, cancelable: motor.modo() === 'worker' });
  }, 100);
  try {
    if (!tablasEnCamino.has(k)) tablasEnCamino.set(k, motor.pedir('inicializar', p.id, datosDe(p)).finally(() => tablasEnCamino.delete(k)));
    const r = await tablasEnCamino.get(k);
    const ms = r.yaEstaba ? Math.round(performance.now() - t0) : r.ms;
    st.listos.add(k);
    if (st.p === p && p.bloqueos) {
      panelBloqueos.fijarAnalisis({ ...r.analisis, msTablas: r.analisis && r.analisis.msTablas != null ? r.analisis.msTablas : ms });
      st.analisisBloqueos = r.analisis ? { clave: k, ...r.analisis } : null;
      pintarAvisoScramble();
      // la URL lleva la longitud solo si esta configuración usa el práctico
      if (st.seccion === 'bandaged') reemplazarURL(hashVendado());
      // si se eligió otra longitud que la de por defecto, el scramble a la vista (de las precargas) no vale
      if (st.p === p && st.scramble.length && JSON.stringify(opcionesScramble(p)) !== st.opcionesScrambleMostrado) nuevoScramble();
    }
    if (st.p === p) aviso.textContent = `Tablas de ${p.nombre} generadas en ${ms} ms ${motor.modo() === 'worker' ? 'en un Web Worker (la página no se bloquea)' : 'en el hilo principal'}.`;
  } finally {
    clearInterval(reloj);
    progresos.delete(k);
    if (st.p === p) aviso.classList.remove('cargando');
  }
}

// ---------- Scramble ----------
// Scrambles precargados: uno listo por puzzle (st.precargados). Al mostrar uno se pide
// el siguiente de ese puzzle (prioridad media) y, con el Worker de fondo libre, se
// precargan los demás (prioridad baja), empezando por los más rápidos de generar.
// Cada petición lleva un id; st.gen cambia con cada selección o "Nuevo scramble", y
// una respuesta de otra generación no se muestra (se guarda como precargada).
const esMovil = () => !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
const COSTE_PESADO = 500; // ms: en el móvil, no se precargan los que tardan más hasta que se elige el puzzle

/** Tiempo de generación (ms, en el Worker) de cada scramble recibido. */
const msGeneracion = new WeakMap();

function pedirScramble(p, prioridad) {
  const k = claveP(p);
  let prom = st.enCamino.get(k);
  if (prom) {
    if (prioridad !== 'baja') motor.subirPrioridad(prom.idPeticion, prioridad);
    return prom;
  }
  const peticion = motor.pedir('scramble', p.id, datosDe(p), { prioridad });
  prom = peticion.then((r) => {
    st.enCamino.delete(k);
    msGeneracion.set(r.movimientos, r.ms); // (para las mediciones en Chromium: cuánto tardó el Worker)
    // nadie la espera (precarga) o la esperaba una generación ya pasada: se guarda
    if (!prom.reclamada && !st.precargados.has(k)) st.precargados.set(k, r.movimientos);
    return r.movimientos;
  }, (err) => { st.enCamino.delete(k); throw err; });
  prom.idPeticion = peticion.id;
  prom.reclamada = false;
  st.enCamino.set(k, prom);
  return prom;
}

/** Después de mostrar un scramble de p: el siguiente de p y, en segundo plano, los demás. */
function rellenarPrecargas(p) {
  if (!st.precargados.has(claveP(p))) pedirScramble(p, 'media').catch(() => {});
  st.visitados.add(p.id);
  // las de los demás puzzles, cuando ya se sabe si hay Worker (sin él, solo las baratas)
  motor.listo.then(() => precargarOtros(p));
}
function precargarOtros(p) {
  const local = motor.modo() !== 'worker';
  const candidatos = REGISTRO
    .filter((q) => q.id !== p.id && !st.precargados.has(claveP(q)) && !st.enCamino.has(claveP(q)))
    // sin Worker, solo los que no necesitan tablas (no bloquear la página);
    // en el móvil, los pesados solo cuando el usuario ya ha elegido ese puzzle
    .filter((q) => (local ? (q.costeScramble || 0) <= 20 : !(esMovil() && (q.costeScramble || 0) > COSTE_PESADO && !st.visitados.has(q.id))))
    .sort((a, b) => (a.costeScramble || 0) - (b.costeScramble || 0));
  for (const q of candidatos) pedirScramble(q, 'baja').catch(() => {});
}

function mostrarGenerando(p) {
  repScr.cancelar();
  st.scramble = [];
  st.prefijos = [p.estadoResuelto()];
  st.pasoScramble = 0;
  st.estadoScramble = st.prefijos[0];
  $('panel-scramble').dataset.puzzle = p.id; // de qué puzzle es lo que se ve (lo comprueban los tests)
  const el = $('scramble');
  el.textContent = 'Generando scramble…';
  el.classList.add('generando');
  el.classList.remove('largo');
  $('longitud').textContent = '';
  $('copiar').disabled = true;
  $('cargar').disabled = true;
  $('nota-scramble').hidden = true;
  pintarPrevia();
}

function mostrarScramble(p, movimientos) {
  repScr.cancelar();
  st.scramble = movimientos;
  st.prefijos = [p.estadoResuelto()];
  for (const m of st.scramble) st.prefijos.push(p.aplicarMovimiento(st.prefijos[st.prefijos.length - 1], m));
  st.pasoScramble = st.scramble.length;
  st.estadoScramble = st.prefijos[st.scramble.length];
  // puzzles cuyos scrambles giran el puzzle entero (Megaminx): se muestra (y se
  // carga en el editor) en la orientación de referencia
  if (p.estadoVistaScramble) st.estadoScramble = p.estadoVistaScramble(st.estadoScramble);
  $('panel-scramble').dataset.puzzle = p.id;
  const texto = p.formatear(st.scramble);
  const el = $('scramble');
  el.textContent = !st.scramble.length && p.bloqueos ? 'Con estos bloques no hay ningún movimiento posible (mira «Tus bloques»).' : texto;
  el.classList.remove('generando');
  el.classList.toggle('largo', texto.length > 140);
  $('longitud').textContent = p.describirLongitud ? p.describirLongitud(st.scramble) : `${st.scramble.length} movimientos`;
  $('copiar').disabled = false;
  $('cargar').disabled = !puedeResolver(p);
  pintarPrevia();
  const nota = $('nota-scramble');
  nota.textContent = p.notaScramble ? T(p.notaScramble(st.scramble)) : '';
  nota.hidden = !p.notaScramble;
  pintarAvisoScramble();
  seguirScrambleEnEditor(p);
  practicarSiToca(p);
}

/** ¿Se ha pedido el scramble de estado mezclado (y esta configuración tiene los dos modos)? */
/** Análisis del vendado p (si ya ha llegado y es de esta configuración). */
const analisisDe = (p) => (p && p.bloqueos && st.analisisBloqueos && st.analisisBloqueos.clave === claveP(p) ? st.analisisBloqueos : null);
/**
 * Opciones del scramble según la elección (null = el de siempre, de las precargas). Una longitud que
 * esta configuración no ofrece (p. ej. 60 en un 4x4) cuenta como la de por defecto.
 * @returns {{ modo: 'mezclado' } | { giros: number } | null}
 */
function opcionesScramble(p) {
  const a = analisisDe(p);
  if (!a || !a.scramblePractico || !st.eleccionScramble) return null;
  if (st.eleccionScramble === 'mezclado') return a.sinMezclado ? null : { modo: 'mezclado' };
  const n = Number(st.eleccionScramble);
  if (n === a.girosPractico || !(a.longitudesPractico || []).includes(n)) return null;
  return { giros: n };
}
/** Elección efectiva: 'mezclado' o la longitud (número). */
function eleccionEfectiva(p) {
  const a = analisisDe(p);
  const o = opcionesScramble(p);
  if (!o) return a ? a.girosPractico : null;
  return 'modo' in o ? 'mezclado' : o.giros;
}
const mezcladoPedido = (p) => eleccionEfectiva(p) === 'mezclado';
/** Cambia la elección (y la guarda en el navegador si se pide). */
function fijarEleccionScramble(valor, { guardar = true } = {}) {
  st.eleccionScramble = valor;
  if (guardar) { try { localStorage.setItem('cubo-solver:scramble-practico', valor); } catch { /* */ } }
}

/**
 * Aviso del scramble práctico (bloque 3 de la sesión «509 giros…»): en las configuraciones donde
 * mezclar necesita más de 10.000 pasos, el scramble por defecto son 100 giros al azar; se dice, y un
 * botón pide el de estado mezclado (diciendo antes cuánto mide) o vuelve al práctico.
 */
function pintarAvisoScramble() {
  const caja = $('aviso-scramble');
  const p = st.p;
  const a = analisisDe(p);
  if (!a || !a.scramblePractico || !st.scramble.length) { caja.hidden = true; return; }
  caja.hidden = false;
  const fmt = (n) => Number(n).toLocaleString('es-ES');
  const actual = eleccionEfectiva(p);
  // longitud anunciada del mezclado: la media medida con 200 (tabla de calidad) o, si no está, la
  // estimación del análisis (media de 3, que puede quedarse corta: 687 frente a 922 en el 5x5)
  const cm = a.calidadPractico && a.calidadPractico.mezclado;
  const lonMezclado = cm && cm.longitudMedia ? cm.longitudMedia : a.longitudMezclado;
  const mezclado = actual === 'mezclado';
  $('aviso-scramble-texto').textContent = mezclado
    ? `Scramble de estado mezclado: la inversa de una solución comprobada de un estado bien mezclado (${fmt(a.pasosMezcla)} pasos de un paseo al azar). Es largo: unos ${fmt(lonMezclado)} giros.`
    : `Configuración muy restringida: scramble práctico ${a.practicoDirigido ? 'que lleva los bloques hacia una forma al azar' : 'de giros al azar'}, no de estado aleatorio. Mezclar de verdad necesita unos ${fmt(a.pasosMezcla)} pasos de un paseo al azar${a.sinMezclado ? ', y en esta configuración no se ha encontrado cómo escribir ese estado con un scramble' : ''}.`;
  // selector: 30 · WCA (por defecto) · 100 · Mezclado
  const sel = $('longitud-practico');
  sel.innerHTML = '';
  const opciones = [...(a.longitudesPractico || [a.girosPractico]).map((n) => ({ valor: String(n), n })), ...(a.sinMezclado ? [] : [{ valor: 'mezclado', n: 'mezclado' }])];
  for (const o of opciones) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = C.OPCION_LONGITUD;
    b.dataset.valor = o.valor;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(o.n === actual));
    b.textContent = o.n === 'mezclado' ? `Mezclado (unos ${fmt(lonMezclado)})` : o.n === a.girosPractico ? `${o.n} (WCA)` : String(o.n);
    b.title = o.n === 'mezclado' ? 'Inversa de una solución comprobada de un estado bien mezclado' : a.practicoDirigido ? `${o.n} giros legales hacia una forma al azar` : `${o.n} giros legales al azar`;
    b.addEventListener('click', () => {
      if (o.n === actual) return;
      fijarEleccionScramble(o.valor);
      reemplazarURL(hashVendado());
      nuevoScramble();
    });
    sel.appendChild(b);
  }
  const c = a.calidadPractico && a.calidadPractico[String(actual)];
  const calidad = $('calidad-practico');
  calidad.hidden = !c;
  if (c && c.estimada) calidad.textContent = `Mezcla de la forma: ${c.mezcla} % (estimada: esta configuración tiene demasiadas formas para contarlas)`;
  else if (c) calidad.textContent = `Mezcla de la forma: ${c.mezcla} % (distancia media de la forma al resuelto ${fmt(c.distanciaMedia)}, frente a ${fmt(c.distanciaExacta)} en un estado al azar)`;
}

/** Huella de un estado para compararlos (arrays, typed arrays u objetos). */
const huellaEstado = (e) => JSON.stringify(ArrayBuffer.isView(e) || Array.isArray(e) ? Array.from(/** @type {ArrayLike<unknown>} */ (e)) : e);

/**
 * Sesión «509 giros» (26/11/2026). Antes, con un scramble cargado en el editor, «Nuevo scramble» no
 * tocaba el editor y «Resolver» volvía a resolver el estado del scramble ANTERIOR (cuatro scrambles
 * distintos daban la misma solución de 509 giros). Ahora, si el editor tiene un scramble cargado sin
 * tocar, pasa al nuevo (y se quita la solución vieja); si el usuario lo ha editado, se le deja y se
 * le avisa de que no es el scramble actual.
 */
function seguirScrambleEnEditor(p) {
  const c = st.editorCargado;
  if (!c || c.clave !== claveP(p) || !st.estadoScramble || ocupado()) return;
  if (c.scramble === st.scramble) return;
  const actual = st.sol ? st.sol.base : st.editor;
  if (actual && huellaEstado(actual) === c.huella) {
    quitarSolucion();
    st.seleccion = null;
    cargarScrambleEnEditor(p);
    limpiarMensajes();
    pintarEditor();
  } else {
    limpiarMensajes();
    mensaje('aviso', 'El editor tiene un estado que has cambiado, no el scramble nuevo: pulsa «Cargar scramble actual» si quieres resolver el scramble.');
    st.editorCargado = null;
  }
}

/** Pone el scramble actual en el editor y anota de dónde sale. */
function cargarScrambleEnEditor(p) {
  st.editor = st.estadoScramble ? p.clonar(st.estadoScramble) : p.estadoResuelto();
  // de dónde sale el estado (para el validador de los vendados: alcanzable por construcción)
  st.secuenciaEditor = st.estadoScramble && p.bloqueos ? st.scramble.slice() : null;
  st.editorCargado = st.estadoScramble ? { clave: claveP(p), scramble: st.scramble, huella: huellaEstado(st.editor) } : null;
}

function scrambleFallido(err) {
  const el = $('scramble');
  el.classList.remove('generando');
  if (err.cancelado) { el.textContent = 'Sin scramble: se canceló el análisis de los bloques.'; return; }
  mensaje('error', `No se pudo generar el scramble: ${err.message}`);
}

async function nuevoScramble() {
  const p = st.p;
  const gen = ++st.gen;
  // tras cancelar el análisis, pedir un scramble lo vuelve a empezar (con su progreso a la vista)
  if (cancelados.delete(claveP(p))) pedirTablas(p);
  // Scramble de estado mezclado pedido a mano (vendados con mezcla extrema: bloque 3 de la sesión
  // «509 giros…»): no sale de las precargas (que son prácticas), se pide aparte
  const opcionesPedidas = opcionesScramble(p);
  if (opcionesPedidas) {
    mostrarGenerando(p);
    let r;
    try { r = await motor.pedir('scramble', p.id, datosDe(p, { opciones: opcionesPedidas }), { prioridad: 'alta' }); } catch (err) {
      if (gen === st.gen) scrambleFallido(err);
      return;
    }
    msGeneracion.set(r.movimientos, r.ms);
    if (gen === st.gen && st.p === p) { mostrarScramble(p, r.movimientos); st.opcionesScrambleMostrado = JSON.stringify(opcionesPedidas); }
    return;
  }
  const listo = st.precargados.get(claveP(p));
  st.opcionesScrambleMostrado = 'null';
  if (listo) {
    st.precargados.delete(claveP(p));
    mostrarScramble(p, listo);
    rellenarPrecargas(p);
    return;
  }
  mostrarGenerando(p);
  let movs;
  const prom = pedirScramble(p, 'alta');
  prom.reclamada = true;
  try {
    movs = await prom;
  } catch (err) {
    if (gen === st.gen) scrambleFallido(err);
    return;
  }
  if (gen !== st.gen || st.p !== p) {
    // respuesta obsoleta (se cambió de puzzle o se pidió otro): no se muestra
    if (!st.precargados.has(claveP(p))) st.precargados.set(claveP(p), movs);
    return;
  }
  mostrarScramble(p, movs);
  rellenarPrecargas(p);
}

// ---------- Editor ----------
function entradaPaleta(i) {
  const p = st.p;
  if (i < p.paleta.length) return { tipo: 'color', ...pal()[i] };
  const h = (p.herramientas || [])[i - p.paleta.length];
  return h ? { tipo: 'herramienta', ...h } : null;
}

function pintarPaleta() {
  const cont = $('paleta');
  cont.innerHTML = '';
  const p = st.p;
  if (p.avisoPintar) {
    // 4x4 y 5x5 vendados: sin paleta (pintar está desactivado; ver nxn-identidad.js)
    const t = document.createElement('p');
    t.className = C.AVISO + ' aviso-pintar';
    t.textContent = p.avisoPintar;
    cont.appendChild(t);
    return;
  }
  const n = p.paleta.length + (p.herramientas ? p.herramientas.length : 0);
  for (let i = 0; i < n; i++) {
    const ent = entradaPaleta(i);
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(i === st.color));
    b.setAttribute('aria-label', ent.nombre);
    b.title = ent.nombre;
    if (ent.tipo === 'color') {
      b.className = C.COLOR;
      b.style.background = ent.hex;
    } else {
      b.className = C.HERRAMIENTA;
      b.dataset.herramienta = ent.id;
      b.innerHTML = `<span aria-hidden="true">${ent.icono || ''}</span>${ent.nombre}`;
      if (ent.titulo) b.title = ent.titulo;
      if (ent.usaColor) {
        const m = document.createElement('i');
        m.className = C.MUESTRA_HERRAMIENTA;
        m.style.background = pal()[st.ultimoColor].hex;
        m.setAttribute('aria-hidden', 'true');
        b.appendChild(m);
      }
    }
    b.addEventListener('click', () => {
      st.color = i;
      if (i < p.paleta.length) st.ultimoColor = i;
      pintarPaleta();
      if (st.seleccion !== null) { st.seleccion = null; pintarEditor(); }
    });
    cont.appendChild(b);
  }
}

function pintarAccionesEditor() {
  const cont = $('acciones-editor');
  cont.innerHTML = '';
  const acciones = st.p.accionesEditor || [];
  cont.hidden = acciones.length === 0 || !puedeResolver(st.p);
  for (const a of acciones) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = C.BOTON_PEQUENO;
    b.dataset.accion = a.id;
    b.textContent = a.etiqueta;
    if (a.titulo) b.title = a.titulo;
    b.addEventListener('click', () => {
      recordar();
      if (st.sol) { st.editor = estadoMostrado(); quitarSolucion(); }
      try {
        st.editor = st.p.aplicarAccion(st.editor, a.id, { color: st.ultimoColor });
        limpiarMensajes();
      } catch (err) {
        limpiarMensajes();
        mensaje('error', err.message);
      }
      st.seleccion = null;
      pintarEditor();
    });
    cont.appendChild(b);
  }
}

function pintarVistas() {
  const cont = $('vistas-editor');
  cont.innerHTML = '';
  const vistas = st.p.vistasEditor || [];
  cont.hidden = vistas.length === 0 || !puedeResolver(st.p) || usar3D('editor');
  if (cont.hidden) return;
  const et = document.createElement('span');
  et.className = C.ETIQUETA + ' mr-0.5';
  et.textContent = 'Ver';
  cont.appendChild(et);
  for (const v of vistas) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = C.CHIP_PEQUENO;
    b.dataset.vista = v.id;
    b.textContent = v.nombre;
    b.title = v.id === vistas[0].id ? 'Ver todas las caras' : `Ampliar la cara ${v.nombre}`;
    b.setAttribute('aria-pressed', String(st.vista === v.id));
    b.addEventListener('click', () => { st.vista = v.id; st.seleccion = null; pintarVistas(); pintarEditor(); });
    cont.appendChild(b);
  }
}

function estadoMostrado() {
  if (!st.sol) return st.editor;
  return st.p.aplicarSecuencia(st.sol.base, st.sol.movimientos.slice(0, st.paso));
}

function pintarEditor() {
  const p = st.p;
  pintarBotonColocar();
  if (panelBloqueos.editando()) {
    // editando los bloques: el editor enseña el cubo resuelto con los bloques del borrador
    $('panel-resolver').dataset.puzzle = p.id;
    const v = vista3D('editor');
    $('vista-editor').hidden = !!v;
    $('vista3d-editor').hidden = !v;
    panelBloqueos.dibujar();
    pintarModos();
    $('deshacer').disabled = true;
    pintarSolucion();
    return;
  }
  const editable = puedeResolver(p);
  const mostrado = estadoMostrado();
  $('panel-resolver').dataset.puzzle = p.id;
  const editables = editable ? new Set(p.pegatinasEditables(mostrado)) : null;
  const v = vista3D('editor');
  $('vista-editor').hidden = !!v;
  $('vista3d-editor').hidden = !v;
  if (v) {
    if (!v.animando) {
      const vista = p.vista3D(mostrado);
      v.mostrar(vista);
      v.etiquetas(!!st.sol);
      // primer toque de una herramienta de dos toques: resaltar esa pieza
      if (st.seleccion != null) {
        const sel = vista.geometria.pegatinas.find((q) => q.indice === st.seleccion);
        v.resaltar(sel ? vista.geometria.pegatinas.map((q, k) => (q.pieza === sel.pieza ? k : -1)).filter((k) => k >= 0) : null);
      } else if (v.escena.resaltado && (v._resalteEditor || v._resalteAprender)) v.resaltar(null);
      v._resalteEditor = st.seleccion != null;
      v._resalteAprender = false;
      // modo aprender: las piezas en las que se trabaja en este paso
      const peg = st.seleccion == null ? pegatinasResaltadas() : null;
      if (peg) {
        const set = new Set(peg);
        v.resaltar(vista.geometria.pegatinas.map((q, k) => (set.has(q.indice) ? k : -1)).filter((k) => k >= 0), 'brillo');
        v._resalteAprender = true;
      }
    }
  } else {
    $('vista-editor').innerHTML = p.renderizar(mostrado, { editable, editables, seleccion: st.seleccion, vista: st.vista, etiquetas: !!st.sol, paleta: pal() });
    const peg = pegatinasResaltadas();
    if (peg) {
      const svg = $('vista-editor').querySelector('svg');
      if (svg) svg.classList.add('con-resalte');
      for (const i of peg) { const el = $('vista-editor').querySelector(`[data-i="${i}"]`); if (el) el.classList.add('resaltada'); }
    }
  }
  pintarModos();
  $('deshacer').disabled = !editable || st.historial.length === 0;
  pintarSolucion();
}

function alPulsarPegatina(ev) {
  const t = ev.target.closest('.pegatina');
  // 4x4 y 5x5 vendados: sus pegatinas no se pueden pintar; al tocarlas se dice por qué
  if (!t && st.p && st.p.avisoPintar && !panelBloqueos.editando() && ev.target.closest('[data-i]')) { mensaje('info', st.p.avisoPintar); return; }
  if (!t) return;
  tocarPegatina(parseInt(t.getAttribute('data-i'), 10));
}

function tocarPegatina(i) {
  if (panelBloqueos.editando()) { panelBloqueos.tocar(i); return; }
  // 4x4 y 5x5 vendados: no se puede pintar (no se sabe qué centro es cuál): se dice por qué
  if (st.p.avisoPintar) { mensaje('info', st.p.avisoPintar); return; }
  if (!puedeResolver(st.p) || ocupado()) return;
  const mostradoAntes = estadoMostrado();
  if (!new Set(st.p.pegatinasEditables(mostradoAntes)).has(i)) return;
  if (st.sol) repSol.cancelar();
  const antes = st.p.clonar(estadoMostrado());
  if (st.sol) { st.editor = estadoMostrado(); quitarSolucion(); }
  limpiarMensajes();
  const ent = entradaPaleta(st.color);
  if (ent && ent.tipo === 'herramienta') {
    const inmediato = (ent.inmediatos || []).includes(i) || (st.p.indicesInmediatos || []).includes(i);
    if (inmediato) { st.editor = st.p.pintar(st.editor, i, null); st.seleccion = null; } else if ((ent.toques || 1) === 1) {
      try { st.editor = st.p.usarHerramienta(st.editor, ent.id, [i], { color: st.ultimoColor }); } catch (err) { mensaje('error', err.message); }
    } else if (st.seleccion === null) {
      st.seleccion = i;
    } else {
      const primero = st.seleccion;
      st.seleccion = null;
      if (primero !== i) {
        try { st.editor = st.p.usarHerramienta(st.editor, ent.id, [primero, i], { color: st.ultimoColor }); } catch (err) { mensaje('error', err.message); }
      }
    }
  } else {
    st.editor = st.p.pintar(st.editor, i, st.color);
  }
  if (JSON.stringify(antes) !== JSON.stringify(st.editor)) {
    st.historial.push(antes);
    if (st.historial.length > MAX_HISTORIAL) st.historial.shift();
  }
  pintarEditor();
}

// ---------- Modo aprender: selector de método ----------
/** Método humano elegido en el puzzle actual ('' = solución óptima por ordenador). */
function metodoActual(p = st.p) {
  const m = st.metodos[p.id] || '';
  return p.metodosAprender && p.metodosAprender.some((x) => x.id === m) ? m : '';
}
function pintarMetodo() {
  const p = st.p;
  const caja = $('metodo');
  caja.hidden = !p.metodosAprender || !puedeResolver(p);
  if (caja.hidden) return;
  const sel = $('sel-metodo');
  sel.innerHTML = '';
  const opciones = [{ id: '', texto: 'Solución óptima (por ordenador)' }].concat(p.metodosAprender.map((m) => ({ id: m.id, texto: `Aprender (método ${m.nombre})` })));
  for (const o of opciones) {
    const op = document.createElement('option');
    op.value = o.id;
    op.textContent = T(o.texto);
    sel.appendChild(op);
  }
  sel.value = metodoActual(p);
  const m = p.metodosAprender.find((x) => x.id === sel.value);
  $('desc-solver').textContent = T(m ? m.descripcion : (p.descripcion || ''));
}
function cambiarMetodo() {
  st.metodos[st.p.id] = $('sel-metodo').value;
  try { localStorage.setItem('cubo-solver:metodos', JSON.stringify(st.metodos)); } catch { /* sin almacenamiento */ }
  if (st.sol) { st.editor = st.sol.base; quitarSolucion(); }
  pintarMetodo();
  limpiarMensajes();
  pintarEditor();
}

/** Bloque del modo aprender en el que está el paso k (el siguiente movimiento), o null. */
function bloqueDelPaso(k) {
  const s = st.sol;
  if (!s || !s.etapas || k >= s.movimientos.length) return null;
  for (const et of s.etapas) for (const b of et.bloques) if (k >= b.inicio && k < b.fin) return { etapa: et, bloque: b };
  return null;
}
/** Pegatinas (índices del estado) de las piezas del bloque actual en el paso actual. */
function pegatinasResaltadas() {
  const x = bloqueDelPaso(st.paso);
  if (!x || !x.bloque.piezas.length) return null;
  const p = st.p;
  // se siguen las pegatinas desde el inicio del bloque: un "estado" con el índice de cada pegatina
  let id = p.estadoResuelto().map((_, i) => i);
  for (let i = x.bloque.inicio; i < st.paso; i++) id = p.aplicarMovimiento(id, st.sol.movimientos[i]);
  const quiero = new Set(x.bloque.piezas);
  const r = [];
  id.forEach((orig, j) => { if (quiero.has(orig)) r.push(j); });
  return r;
}

function pintarExplicacion() {
  const caja = $('explicacion');
  const s = st.sol;
  if (!s || !s.etapas) { caja.hidden = true; caja.innerHTML = ''; return; }
  caja.hidden = false;
  const n = s.movimientos.length;
  const x = bloqueDelPaso(st.paso);
  // etapa a mostrar: la del siguiente movimiento (o la última al terminar)
  const et = x ? x.etapa : s.etapas[s.etapas.length - 1];
  const ie = s.etapas.indexOf(et);
  caja.innerHTML = '';
  const h = document.createElement('h3');
  h.className = 'm-0 font-display text-lg font-bold tracking-tight';
  h.textContent = T(st.paso >= n ? `¡Resuelto! Última etapa: ${et.nombre}` : `Etapa ${ie + 1}/${s.etapas.length} · ${et.nombre}`);
  const obj = document.createElement('p');
  obj.className = 'objetivo m-0 text-tenue';
  obj.textContent = T(et.objetivo);
  const ol = document.createElement('ol');
  ol.className = 'm-0 flex max-h-65 list-none flex-col gap-1 overflow-y-auto p-0';
  for (const b of et.bloques) {
    const li = document.createElement('li');
    li.className = x && x.bloque === b ? C.PASO_APRENDER.actual : st.paso >= b.fin ? C.PASO_APRENDER.hecho : C.PASO_APRENDER.normal;
    const t = document.createElement('span');
    t.textContent = T(b.texto);
    li.appendChild(t);
    if (b.algoritmo) {
      const a = document.createElement('span');
      a.className = C.ALG;
      a.textContent = b.algoritmo;
      li.appendChild(a);
    }
    const c = document.createElement('code');
    c.className = 'mt-0.5 block font-mono text-sm font-medium break-words';
    c.textContent = s.movimientos.slice(b.inicio, b.fin).join(' ');
    li.appendChild(c);
    li.title = 'Ir al final de este paso';
    li.addEventListener('click', () => { repSol.parar(); repSol.irA(b.fin); });
    ol.appendChild(li);
  }
  caja.append(h, obj, ol);
  const act = ol.querySelector('li.actual');
  if (act && ol.scrollHeight > ol.clientHeight) ol.scrollTop = Math.max(0, act.offsetTop - ol.offsetTop - 40);
}

// ---------- Leyenda de la notación ----------
function pintarLeyenda() {
  const caja = $('leyenda');
  const p = st.p;
  if (!p.leyendaNotacion || !puedeResolver(p)) { caja.hidden = true; caja.innerHTML = ''; return; }
  const l = p.leyendaNotacion({ paleta: pal() });
  caja.hidden = false;
  caja.open = !!(window.matchMedia && window.matchMedia('(min-width: 700px)').matches);
  caja.innerHTML = `<summary class="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold text-tinta">Notación: qué cara es cada letra</summary><div class="mt-1.5 flex flex-col gap-1.5"><div class="vista leyenda-red flex items-center justify-center rounded-xl bg-lienzo p-2.5">${l.svg}</div><p class="m-0 leading-snug">${T(l.texto)}</p></div>`;
}

// ---------- Mensajes ----------
function limpiarMensajes() { $('mensajes').innerHTML = ''; }
function mensaje(tipo, texto) {
  const d = document.createElement('div');
  d.className = C.MENSAJE[tipo] || C.MENSAJE.info;
  d.textContent = T(texto);
  $('mensajes').appendChild(d);
  return d;
}

// ---------- Resolver ----------
async function resolver() {
  const p = st.p;
  // Un clic nunca se pierde en silencio: si aún no hay puzzle (no debería pasar: el
  // inicial se elige al arrancar y los botones empiezan desactivados) o ya se está
  // resolviendo, se dice.
  if (!p) { mensaje('info', 'Cargando la aplicación… vuelve a pulsar en un momento.'); return; }
  if (ocupado()) { mensaje('info', 'Ya se está calculando la solución: aparecerá aquí al terminar.'); return; }
  if (!puedeResolver(p)) { mensaje('error', 'Este puzzle aún no tiene solucionador.'); return; }
  const sel = st.sel; // si se cambia de puzzle (aunque se vuelva a este), la respuesta no se muestra
  const vigente = () => st.p === p && st.sel === sel;
  st.ocupado = claveP(p);
  $('resolver').disabled = true;
  let reloj = null;
  try {
    if (st.sol) { st.editor = st.sol.base; quitarSolucion(); }
    st.seleccion = null;
    limpiarMensajes();
    if (!st.listos.has(claveP(p))) {
      // tablas en camino (o por pedir): el clic queda en espera, con el tiempo a la vista
      const pedidas = asegurarTablas();
      const t0 = inicioTablas.get(claveP(p)) ?? performance.now();
      const m = mensaje('info', `Generando tablas… ${textoSegundos(performance.now() - t0)} · la solución aparecerá al terminar.`);
      reloj = setInterval(() => { m.textContent = `Generando tablas… ${textoSegundos(performance.now() - t0)} · la solución aparecerá al terminar.`; }, 100);
      await pedidas;
      clearInterval(reloj);
      reloj = null;
      if (!vigente()) return;
      limpiarMensajes();
    }
    // Un scramble de la app cargado sin tocar es alcanzable por construcción: se manda con su
    // secuencia (el Worker comprueba que el estado es exactamente el que da; si se ha editado, no
    // lo es y se valida como siempre). Sesión «validador con muchas geometrías».
    const secuencia = p.bloqueos && st.secuenciaEditor ? st.secuenciaEditor : null;
    const v = await motor.pedir('validar', p.id, datosDe(p, secuencia ? { estado: st.editor, opciones: { secuencia } } : { estado: st.editor }));
    if (!vigente()) return;
    // Tres resultados: válido e imposible (demostrados) y sin comprobar, que es un aviso (nunca un
    // error) y deja intentar resolver
    const resultado = v.resultado || (v.valido ? 'valido' : 'imposible');
    if (resultado === 'imposible') {
      mensaje('error', 'Este estado no es posible:');
      v.errores.forEach((e) => mensaje('error', e));
      return;
    }
    if (resultado === 'sin-comprobar') (v.avisos || []).forEach((e) => mensaje('aviso', e));
    const metodo = metodoActual(p);
    if (metodo) { await resolverAprendiendo(p, metodo, vigente); return; }
    const mBusca = mensaje('info', 'Buscando solución…');
    let cancelada = false; // «Cancelar» pulsado antes de que la petición llegue al Worker
    // (sesión «Siamese Cubes») con progresoResolver: el avance de la búsqueda y «Cancelar» (para el Worker)
    if (p.progresoResolver && motor.modo() === 'worker') {
      const cancelar = document.createElement('button');
      cancelar.type = 'button';
      cancelar.className = `${C.BOTON_PEQUENO} cancelar-resolver ml-3`;
      cancelar.textContent = 'Cancelar';
      cancelar.addEventListener('click', () => { cancelada = true; cancelar.disabled = true; cancelarResolver(p); });
      const texto = document.createElement('span');
      texto.textContent = 'Buscando solución…';
      mBusca.textContent = '';
      mBusca.append(texto, cancelar);
      oyenteResolver = (f) => { texto.textContent = `Buscando solución… ${Math.round(Math.max(0, Math.min(1, f)) * 100)} %`; };
    }
    await esperarPintado();
    if (cancelada) throw Object.assign(new Error('cancelado'), { cancelado: true, op: 'resolver' });
    const r = await motor.pedir('resolver', p.id, datosDe(p, p.bloqueos ? { estado: st.editor, opciones: { estrategia: panelBloqueos.estrategia(), ...(secuencia ? { secuencia } : {}) } } : { estado: st.editor }));
    if (!vigente()) return;
    limpiarMensajes();
    if (!r.ok) {
      (r.errores.length ? r.errores : ['No se pudo resolver.']).forEach((e) => mensaje('error', e));
      return;
    }
    if (r.movimientos.length === 0) {
      mensaje('ok', 'El puzzle ya está resuelto.');
      return;
    }
    st.sol = { movimientos: r.movimientos, base: p.clonar(st.editor), ms: r.ms, fases: r.fases || null, vendado: p.bloqueos ? { estrategia: r.estrategia, detalle: r.detalle, sinBloqueos: r.sinBloqueos } : null };
    st.paso = 0;
    pintarVistas();
    mensaje('ok', 'Estado válido. Sigue la solución paso a paso con los controles.');
  } catch (err) {
    if (!vigente()) return;
    limpiarMensajes();
    if (err.cancelado && err.op === 'resolver') { mensaje('info', 'Búsqueda cancelada: no hay solución.'); return; }
    if (err.cancelado) { mensaje('info', 'Se canceló el análisis: no hay solución.'); return; }
    mensaje('error', `Error al resolver: ${err.message}`);
  } finally {
    oyenteResolver = null;
    if (reloj) clearInterval(reloj);
    if (st.ocupado === claveP(p)) st.ocupado = false;
    if (vigente()) {
      $('resolver').disabled = !puedeResolver(st.p);
      pintarEditor();
    }
  }
}

/** Modo aprender: solución por el método humano (y la óptima, para comparar la longitud). */
async function resolverAprendiendo(p, metodo, vigente) {
  const nombre = p.metodosAprender.find((m) => m.id === metodo).nombre;
  mensaje('info', `Preparando la solución paso a paso (método ${nombre})…`);
  await esperarPintado();
  const base = p.clonar(st.editor);
  const r = await motor.pedir('aprender', p.id, datosDe(p, { estado: base, opciones: { metodo } }));
  if (!vigente()) return;
  let optima = null;
  try {
    const o = await motor.pedir('resolver', p.id, datosDe(p, { estado: base }));
    if (o.ok) optima = o.movimientos.length;
  } catch { /* la comparación es opcional */ }
  if (!vigente()) return;
  limpiarMensajes();
  if (!r.ok) { (r.errores && r.errores.length ? r.errores : ['No se pudo resolver.']).forEach((e) => mensaje('error', e)); return; }
  if (r.movimientos.length === 0) { mensaje('ok', 'El puzzle ya está resuelto.'); return; }
  st.sol = { movimientos: r.movimientos, base, ms: r.ms, fases: r.fases || null, etapas: r.etapas, giros: r.giros, metodo: nombre, optima };
  st.paso = 0;
  pintarVistas();
  mensaje('ok', `Estado válido. Solución por el método ${nombre}, etapa a etapa: avanza con los controles y lee qué consigue cada paso.`);
  // «Practicar» desde un tutorial (sesión «Tutorials»): la solución empieza en esa etapa
  if (st.etapaPendiente && st.etapaPendiente.puzzle === p.id) {
    const nombreEtapa = st.etapaPendiente.etapa;
    st.etapaPendiente = null;
    const et = (r.etapas || []).find((x) => x.nombre === nombreEtapa);
    if (et) { repSol.irA(et.inicio); mensaje('info', `Practicar «${nombreEtapa}»: la solución está al principio de esa etapa (las anteriores ya están hechas). Avanza paso a paso.`); }
    else mensaje('info', `En este scramble no hace falta la etapa «${nombreEtapa}»: prueba con otro.`);
  }
}

function quitarSolucion() {
  repSol.cancelar();
  const habia = !!st.sol;
  st.sol = null;
  st.paso = 0;
  if (habia) pintarVistas();
}

const NOMBRE_FASE = { paridad: 'Paridad', centros: 'Centros', aristas: 'Aristas', '3x3': '3x3', geometria: 'Geometría', permutacion: 'Permutación' };
const nombreFase = (f) => NOMBRE_FASE[f] || f;

/** Fase del paso k (el movimiento k-1 acaba de hacerse; en el paso 0, la primera). */
function faseDelPaso(k) {
  const fases = st.sol && st.sol.fases;
  if (!fases || !fases.length) return null;
  const m = Math.max(0, k - 1);
  return fases.find((f) => m >= f.inicio && m < f.fin) || fases[fases.length - 1];
}

function pintarSolucion() {
  const caja = $('solucion');
  if (!st.sol) { caja.hidden = true; pintarExplicacion(); return; }
  caja.hidden = false;
  const n = st.sol.movimientos.length;
  const largo = st.p.describirLongitud ? st.p.describirLongitud(st.sol.movimientos) : `${n} movimiento${n === 1 ? '' : 's'}`;
  if (st.sol.etapas) {
    const rot = n - st.sol.giros;
    $('sol-resumen').textContent = `Método ${st.sol.metodo}: ${st.sol.giros} giros${rot ? ` (+ ${rot} ${rot === 1 ? 'giro' : 'giros'} del cubo entero)` : ''}`
      + (st.sol.optima != null ? ` · solución óptima: ${st.sol.optima} giros` : '');
  } else if (st.sol.vendado) $('sol-resumen').textContent = resumenVendado(largo);
  else $('sol-resumen').textContent = `${largo} · ${Math.max(1, Math.round(st.sol.ms))} ms`;
  // Fases: un botón por tramo que lleva al final de ese tramo
  const barra = $('fases');
  const fases = st.sol.fases || [];
  barra.hidden = fases.length === 0;
  barra.innerHTML = '';
  const actual = faseDelPaso(st.paso);
  fases.forEach((f) => {
    const b = document.createElement('button');
    b.type = 'button';
    const clave = (f.grupo || f.nombre).replace(/[^a-z0-9]/gi, '');
    b.dataset.fase = f.nombre;
    b.dataset.fin = String(f.fin);
    const hecha = st.paso >= f.fin;
    const esActual = f === actual && st.paso > 0 && !hecha;
    // clases enteras (clases.js): la del tono de la fase o la de la actual; f-<clave>, actual y hecha, como ganchos
    b.className = `${esActual ? C.FASE.actual : C.FASE[C.tonoFase(clave)]} f-${clave}${esActual ? ' actual' : ''}${hecha ? ' hecha opacity-60' : ''}`;
    b.innerHTML = `<span>${nombreFase(f.nombre)}</span><small class="${C.FASE_NUMERO}">${f.fin - f.inicio}</small>`;
    b.title = `Ir al final de la fase "${nombreFase(f.nombre)}" (movimientos ${f.inicio + 1}–${f.fin})`;
    b.addEventListener('click', () => repSol.irA(f.fin));
    barra.appendChild(b);
  });
  const ol = $('movs');
  ol.innerHTML = '';
  let faseI = 0;
  st.sol.movimientos.forEach((m, i) => {
    const li = document.createElement('li');
    li.textContent = m;
    while (fases[faseI] && i >= fases[faseI].fin) faseI++;
    // clases enteras (clases.js): fondo según el tono de su fase (o el del actual) y los añadidos; f-<clave>, hecho y
    // actual, como ganchos
    const clave = fases[faseI] ? (fases[faseI].grupo || fases[faseI].nombre).replace(/[^a-z0-9]/gi, '') : '';
    const esActual = i === st.paso - 1;
    const cls = [esActual ? C.MOV.actual : C.MOV[C.tonoFase(clave)]];
    if (clave) {
      cls.push('f-' + clave);
      if (i === fases[faseI].inicio && i > 0) cls.push('inicio-fase', C.MOV_INICIO_FASE);
    }
    if (/^[xyz]/.test(m)) cls.push('rotacion', C.MOV_ROTACION);
    if (i < st.paso - 1) cls.push('hecho', C.MOV_HECHO);
    if (esActual) cls.push('actual');
    li.className = cls.join(' ');
    li.addEventListener('click', () => repSol.irA(i + 1));
    ol.appendChild(li);
  });
  // que el movimiento actual se vea dentro de la lista (si tiene scroll)
  const li = ol.querySelector('li.actual');
  if (li && ol.scrollHeight > ol.clientHeight && li.offsetTop !== undefined) {
    const top = li.offsetTop; // .movs tiene position: relative
    if (top < ol.scrollTop || top > ol.scrollTop + ol.clientHeight - li.offsetHeight) ol.scrollTop = Math.max(0, top - ol.clientHeight / 2);
  }
  const txtFase = actual && st.paso > 0 && st.paso < n ? ` · ${nombreFase(actual.nombre)}` : '';
  $('paso').textContent = st.paso === 0 ? `Inicio · ${n} pasos` : st.paso === n ? `Resuelto (${n}/${n})` : `Paso ${st.paso}/${n}${txtFase}`;
  $('r-play').textContent = repSol.reproduciendo ? '❚❚' : '▶';
  $('r-play').setAttribute('aria-label', repSol.reproduciendo ? 'Pausar' : 'Reproducir');
  $('r-velocidad').textContent = `×${st.velocidad}`;
  pintarExplicacion();
}

/** Resumen de una solución del cubo vendado: estrategia, fases y comparación sin bloqueos. */
function resumenVendado(largo) {
  const v = st.sol.vendado, d = v.detalle || {};
  let t = `${largo} · ${Math.max(1, Math.round(st.sol.ms))} ms`;
  if (v.estrategia === 'A') t += ` · estrategia A (búsqueda directa: ${d.A ? d.A.metodo + (d.A.optima ? ', óptima' : '') : ''})`;
  else if (v.estrategia === 'B' && !d.B.fase2) t += ` · estrategia B (solo geometría: ${d.B.fase1})`;
  else if (v.estrategia === 'B') t += ` · estrategia B (geometría ${d.B.fase1} + permutación ${d.B.fase2})`;
  const otra = v.estrategia === 'A' ? d.B : d.A;
  if (otra) t += ` · la otra: ${otra.longitud}`;
  if (v.sinBloqueos) t += ` · sin bloqueos: ${v.sinBloqueos.longitud}${v.sinBloqueos.optima ? ' (óptima)' : ' (Kociemba)'}`;
  return t;
}

function pararReproduccion() {
  repSol.cancelar();
}

async function copiar(texto, boton) {
  const original = boton.textContent;
  try {
    await navigator.clipboard.writeText(texto);
    boton.textContent = 'Copiado';
  } catch {
    const sel = window.getSelection();
    const r = document.createRange();
    r.selectNodeContents(boton === $('copiar') ? $('scramble') : $('movs'));
    sel.removeAllRanges(); sel.addRange(r);
    boton.textContent = 'Seleccionado';
  }
  setTimeout(() => { boton.textContent = original; }, 1400);
}

// ---------- Secciones y navegación ----------
const CANDADO = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const tema = crearTema({ boton: () => $('tema'), texto: () => $('tema-texto') });

/** Vuelve arriba de la página (sin window.scrollTo, que jsdom no tiene). */
function subirArriba() { const r = document.scrollingElement || document.documentElement; r.scrollTop = 0; }

/**
 * Anclas de la portada: --alto-cabecera es la altura real de la cabecera fija (en el móvil, con el menú de debajo, que
 * puede ocupar una o dos filas), y las partes de la portada la usan de scroll-margin-top (scroll-mt-(--alto-cabecera)
 * en plantilla.html). Se mide antes de cada salto y cada vez que la cabecera cambia de tamaño, sin cifras fijas.
 */
function medirCabecera() {
  const cab = document.querySelector('header.cabecera');
  if (!cab) return;
  const alto = Math.ceil(cab.getBoundingClientRect().height);
  document.documentElement.style.setProperty('--alto-cabecera', `${alto}px`);
}
function vigilarCabecera() {
  medirCabecera();
  const cab = document.querySelector('header.cabecera');
  if (cab && typeof ResizeObserver === 'function') new ResizeObserver(medirCabecera).observe(cab);
}

/** Cambia la URL sin añadir una entrada al historial ni disparar hashchange. */
// ---------- Tutorials (sesión «Tutorials») ----------
// El contenido (src/tutoriales/) es otro script, que solo se descarga y se ejecuta al entrar en la sección: en un solo
// HTML (artifact, file://) va como texto en #codigo-tutoriales; en Pages, en su fichero (data-src). Expone
// globalThis.cuboTutoriales = { mostrar(contenedor, id, api) }.
/** @type {Promise<any> | null} */
let promesaTutoriales = null;
function cargarTutoriales() {
  const g = /** @type {any} */ (globalThis);
  if (g.cuboTutoriales) return Promise.resolve(g.cuboTutoriales);
  if (promesaTutoriales) return promesaTutoriales;
  // el script de la app va antes que el de los tutoriales en el HTML: al abrir #/tutoriales directamente, la ruta se
  // aplica cuando ese elemento aún no se ha leído
  const html = document.readyState === 'loading' ? new Promise((r) => document.addEventListener('DOMContentLoaded', r, { once: true })) : Promise.resolve();
  promesaTutoriales = html.then(() => new Promise((ok, mal) => {
    const fuente = document.getElementById('codigo-tutoriales');
    if (!fuente) { mal(new Error('falta el código de los tutoriales')); return; }
    const s = document.createElement('script');
    const listo = () => (g.cuboTutoriales ? ok(g.cuboTutoriales) : mal(new Error('el código de los tutoriales no se ha ejecutado')));
    if (fuente.dataset.src) {
      s.src = fuente.dataset.src;
      s.onload = listo;
      s.onerror = () => mal(new Error('no se pudo descargar el código de los tutoriales'));
      document.head.appendChild(s);
    } else {
      s.textContent = fuente.textContent;
      document.head.appendChild(s);
      listo();
    }
  }));
  promesaTutoriales.catch(() => { promesaTutoriales = null; });
  return promesaTutoriales;
}
let turnoTutoriales = 0;
// «Con tu cubo» en los consejos de los bandaged (sesión «conmutadores y conjugados para tu 3x3 bandaged»): el buscador
// de algoritmos va al Worker de los vendados (op 'algoritmos', con sus avisos de progreso) y se puede cancelar.
/** @type {((fase: string, fraccion: number) => void) | null} */
let oyenteAlgoritmos = null;
let algoritmosEnMarcha = 0;
/** Cancela la búsqueda de algoritmos en marcha (mata el Worker de los vendados: sus tablas se rehacen al pedirlas). */
function cancelarAlgoritmos() {
  oyenteAlgoritmos = null;
  const r = motor.cancelar((m) => m.op === 'algoritmos' || m.op === 'conjugado');
  if (r.perdidas.length) for (const l of [...st.listos]) if (l.includes('#') || r.perdidas.includes('principal')) st.listos.delete(l);
  return r.canceladas;
}
const apiBandaged = {
  /** @param {string[][]} bloques @param {(fase: string, fraccion: number) => void} [alProgreso] */
  algoritmos(bloques, alProgreso) {
    oyenteAlgoritmos = alProgreso || null;
    algoritmosEnMarcha++;
    const pr = motor.pedir('algoritmos', '3x3', { bloqueos: bloques });
    pr.finally(() => { algoritmosEnMarcha--; if (oyenteAlgoritmos === alProgreso) oyenteAlgoritmos = null; }).catch(() => {});
    return pr;
  },
  /** @param {string[][]} bloques @param {object} pedido */
  conjugado: (bloques, pedido) => motor.pedir('conjugado', '3x3', { bloqueos: bloques, opciones: pedido }),
  cancelar: cancelarAlgoritmos,
  /** Los bloques del 3x3 de Bandaged Cubes (los aplicados o, si no se ha abierto, los últimos guardados). */
  bloquesDelCubo: () => (st.vendado === '3x3' ? st.bloqueos : st.bloqueosPor['3x3'] || leerBloqueosGuardados('3x3')),
  /** Los ejemplos de Bandaged Cubes del 3x3, con los bloques (las firmas, traducidas). */
  async ejemplos() {
    const p = await cargarPuzzle('3x3');
    return (p.ejemplosBloqueos || []).map((e) => ({ id: e.id, nombre: e.nombre, bloques: e.firma ? bloquesDesdeFirma(e.firma) : e.bloques }));
  },
};
/** #/tutoriales (id null) o #/tutoriales/<id>. @param {string | null} id @param {boolean} navegacion @param {string} [consulta] */
async function mostrarTutoriales(id, navegacion, consulta = '') {
  const turno = ++turnoTutoriales;
  const caja = $('tutoriales');
  document.title = 'Tutoriales · Cubo-solver';
  if (!caja.firstChild) caja.innerHTML = '<p class="m-0 text-tenue">Cargando los tutoriales…</p>';
  let T;
  try { T = await cargarTutoriales(); } catch (err) {
    if (turno === turnoTutoriales) caja.innerHTML = `<p class="m-0 text-tenue">No se pudieron cargar los tutoriales: ${String(err.message).replace(/[<>&]/g, '')}</p>`;
    return;
  }
  if (turno !== turnoTutoriales || st.seccion !== 'tutorials') return;
  const dentro = document.createElement('div');
  const titulo = T.mostrar(dentro, id, { cargarPuzzle, conBloqueos: (p, bloques) => puzzleConBloqueos(p, bloques), bandaged: apiBandaged, consulta, paleta: (p) => paletaEfectiva(p.paleta, leerAjustes(p.id)) });
  if (titulo === null) { reemplazarURL('#/tutoriales'); mostrarTutoriales(null, navegacion); return; }
  caja.replaceChildren(dentro);
  document.title = `${titulo} · Cubo-solver`;
  if (navegacion) {
    subirArriba();
    const h = document.getElementById('t-tutoriales');
    if (h) h.focus({ preventScroll: true });
  }
}
/** Enlace discreto de la herramienta a su tutorial o a sus consejos. */
function pintarEnlaceTutorial() {
  pintarEnlaceAlgoritmos();
  const a = $('enlace-tutorial');
  const id = tutorialDe(st.seccion, st.p && (st.seccion === 'bandaged' ? st.vendado : st.p.id));
  a.hidden = !id;
  if (!id) return;
  const consejos = ['bandaged', 'cuboids', 'shapemods', 'clover'].includes(id);
  a.setAttribute('href', `#/tutoriales/${id}`);
  a.textContent = consejos ? 'Consejos para resolverlo →' : `Tutorial del ${st.p ? st.p.nombre : id} →`;
}
/** Bandaged Cubes, 3x3 con bloques: enlace a «Con tu cubo» (los algoritmos para esos bloques) en los consejos. */
function pintarEnlaceAlgoritmos() {
  const a = $('enlace-algoritmos');
  const con = st.seccion === 'bandaged' && st.vendado === '3x3' && st.bloqueos.length > 0;
  a.hidden = !con;
  if (con) a.setAttribute('href', `#/tutoriales/bandaged?bloqueos=${encodeURIComponent(claveBloqueos(st.bloqueos))}`);
}
/** Lee ?caso=… o ?aprender=…&etapa=… de la URL de una herramienta. @param {string} consulta @param {string} id */
function leerPendienteRuta(consulta, id) {
  if (!consulta) return;
  const q = new URLSearchParams(consulta);
  const caso = q.get('caso'), metodo = q.get('aprender'), etapa = q.get('etapa');
  if (caso || metodo) st.pendienteRuta = { puzzle: id, caso, metodo, etapa };
}
/** «Practicar» de un tutorial: el scramble actual al editor y Resolver con el método elegido (una vez). */
function practicarSiToca(p) {
  if (st.practicar !== p.id || st.p !== p || !puedeResolver(p)) return;
  st.practicar = null;
  quitarSolucion();
  st.seleccion = null;
  cargarScrambleEnEditor(p);
  limpiarMensajes();
  pintarEditor();
  resolver();
}
/** Aplica lo pendiente de la URL al puzzle ya elegido (si es el suyo). */
function aplicarPendienteRuta() {
  const pr = st.pendienteRuta;
  const p = st.p;
  if (!pr || !p || p.id !== pr.puzzle) return;
  st.pendienteRuta = null;
  limpiarMensajes();
  if (pr.metodo && p.metodosAprender && p.metodosAprender.some((m) => m.id === pr.metodo)) {
    st.metodos[p.id] = pr.metodo;
    try { localStorage.setItem('cubo-solver:metodos', JSON.stringify(st.metodos)); } catch { /* sin almacenamiento */ }
    if (st.sol) quitarSolucion();
    pintarMetodo();
    st.etapaPendiente = pr.etapa ? { puzzle: p.id, etapa: pr.etapa } : null;
    // con el scramble listo, se carga y se resuelve solo (practicarSiToca)
    st.practicar = p.id;
    if (st.scramble.length && st.estadoScramble && !$('scramble').classList.contains('generando')) practicarSiToca(p);
  }
  if (pr.caso) {
    try {
      st.editor = p.aplicarSecuencia(p.estadoResuelto(), p.parsear(pr.caso));
      st.editorCargado = null;
      st.secuenciaEditor = null;
      if (st.sol) quitarSolucion();
      pintarEditor();
      mensaje('info', 'Caso del tutorial cargado en el editor: pulsa «Resolver» para ver una solución (o elige un método del modo aprender).');
    } catch { mensaje('error', 'El caso del enlace no es válido para este puzzle.'); }
  }
}

function reemplazarURL(hash) {
  const base = location.href.split('#')[0].split('?')[0];
  try { history.replaceState(history.state, '', base + hash); } catch { /* p. ej. about:blank */ }
}
/** Hash de Bandaged Cubes con los bloques aplicados (para que recargar o compartir la URL los conserve). */
const hashVendado = () => hashDe({ seccion: 'bandaged', consulta: [st.vendado === '3x3' ? '' : `puzzle=${st.vendado}`, st.bloqueos.length ? 'bloqueos=' + encodeURIComponent(textoDeBloqueos(st.bloqueos)) : '', parametroScramble()].filter(Boolean).join('&') });
/**
 * `scramble=<30|40|60|100|mezclado>` en la URL: solo si se ha elegido una longitud y la configuración
 * actual usa el scramble práctico (o aún no se sabe porque el análisis no ha llegado). Las demás
 * configuraciones no lo llevan.
 */
function parametroScramble() {
  if (!st.eleccionScramble) return '';
  const a = st.p && st.p.bloqueos ? analisisDe(st.p) : null;
  if (a && !a.scramblePractico) return '';
  return 'scramble=' + st.eleccionScramble;
}

/**
 * Portada (sesión «portada nueva»): una tarjeta por sección de SECCIONES con sus puzzles del registro (las
 * disponibles con su enlace; las bloqueadas, sin), la etiqueta del titular y un scramble de 3x3 generado al cargar.
 * Nada de esto construye un puzzle (el registro es perezoso) ni crea un contexto WebGL.
 */
function pintarPortada() {
  const { disponibles, bloqueadas } = htmlTarjetas({ secciones: SECCIONES, registro: REGISTRO, pronto: PUZZLES_PRONTO, bandaged: BANDAGED, hashDe });
  $('secciones-disponibles').innerHTML = disponibles;
  $('secciones-bloqueadas').innerHTML = bloqueadas;
  $('portada-etiqueta').textContent = etiquetaHeroe(SECCIONES);
  // Math.random y no rngSeguro: es decorativo, y así no gasta números de crypto.getRandomValues, que dan los
  // scrambles de verdad (con la semilla de los tests y de scripts/comparar-secciones.py, saldrían otros)
  $('portada-scramble').textContent = scrambleDeEjemplo(Math.random);
}

/** Clave del último puzzle elegido en una sección de catálogo (la de WCA Puzzles, la de siempre). @param {string} seccion */
const clavePuzzleGuardado = (seccion) => (seccion === 'wca' ? 'cubo-solver:puzzle' : `cubo-solver:puzzle:${seccion}`);

/** Puzzle de una sección de catálogo que se abre sin uno en la URL: el último elegido (o el primero; en WCA, el 3x3). @param {string} seccion */
function puzzleInicial(seccion) {
  const lista = REGISTRO.filter((p) => p.categoria === seccion);
  const porDefecto = seccion === 'wca' ? '3x3' : lista[0].id;
  let id = porDefecto;
  try { id = localStorage.getItem(clavePuzzleGuardado(seccion)) || id; } catch { /* sin almacenamiento */ }
  return lista.some((p) => p.id === id) ? id : porDefecto;
}

/**
 * Orden de los paneles según la sección. Se mueven los nodos (no CSS order) para que el orden del DOM,
 * el del tabulador y el de los lectores de pantalla sean el visual:
 *   WCA Puzzles: [Scramble, Resolver] (en .paneles-par, display: contents) y Tus bloques (oculto), como siempre;
 *   Bandaged Cubes: [Tus bloques, Resolver] (en .paneles-par: lado a lado en escritorio) y Scramble.
 * Solo maquetación: los paneles conservan sus nodos, escuchadores y lienzos (mover un canvas no pierde WebGL).
 * @param {string} seccion
 */
function ordenarPaneles(seccion) {
  const par = $('paneles-par');
  const [a, b, c] = seccion === 'bandaged'
    ? ['panel-bloqueos', 'panel-resolver', 'panel-scramble']
    : ['panel-scramble', 'panel-resolver', 'panel-bloqueos'];
  const sig = par.nextElementSibling;
  if ([...par.children].map((e) => e.id).join() === `${a},${b}` && sig && sig.id === c) return;
  const foco = document.activeElement;
  par.append($(a), $(b));
  $('paneles').append($(c));
  if (foco instanceof HTMLElement && foco !== document.activeElement && foco.isConnected) foco.focus({ preventScroll: true });
}

/** Escritorio, Bandaged Cubes: el Resolver solo se queda fijo al bajar (sticky, CSS) si cabe entero en la ventana. */
function vigilarResolverFijo() {
  const panel = $('panel-resolver');
  const mirar = () => panel.classList.toggle('cabe', panel.offsetHeight + 32 <= window.innerHeight);
  window.addEventListener('resize', mirar);
  // El ResizeObserver lo mide al observarlo y cada vez que cambia de tamaño, después de maquetar (sin forzar
  // una maquetación al arrancar; sesión «carga más rápida»). Sin él, se mide ya.
  if (typeof ResizeObserver === 'function') new ResizeObserver(mirar).observe(panel);
  else mirar();
}

/**
 * Lee la URL y muestra la sección. Enlaces antiguos (#bloqueos=…, ?firma=…) abren Bandaged
 * Cubes con esa configuración; una sección bloqueada o desconocida vuelve a la portada.
 * navegacion: el usuario ha cambiado el hash (enlace, atrás/adelante): el foco va al título.
 */
function aplicarRuta({ navegacion = false } = {}) {
  const r = leerRuta(location.hash, location.search);
  if (r.redirigir) reemplazarURL('#/');
  // una ruta de antes (#/cuboids…, #/others…, #/tutorials…): la nueva, con su subruta y sus parámetros
  if (r.rutaAntigua) reemplazarURL(hashDe(r));
  const herramienta = CATALOGOS.includes(r.seccion) || r.seccion === 'bandaged';
  const tutoriales = r.seccion === 'tutorials';
  $('portada').hidden = herramienta || tutoriales;
  $('herramienta').hidden = !herramienta;
  $('tutoriales').hidden = !tutoriales;
  $('app').dataset.seccion = r.seccion;
  $('herramienta').dataset.seccion = herramienta ? r.seccion : '';
  if (herramienta) ordenarPaneles(r.seccion);
  // una búsqueda de algoritmos de «Con tu cubo» que siga en marcha ya no la ve nadie: se para (si la página nueva es la
  // misma, empieza otra)
  if (algoritmosEnMarcha) cancelarAlgoritmos();
  if (!herramienta) {
    if (editorColocar) editorColocar.cerrar();
  if (panelColores) panelColores.cerrar();
    // fuera de las herramientas: nada se anima en segundo plano
    repSol.cancelar();
    repScr.cancelar();
    st.seccion = tutoriales ? 'tutorials' : 'portada';
    if (tutoriales) { mostrarTutoriales(r.puzzle || null, navegacion, r.consulta || ''); return; }
    document.title = 'Cubo-solver · scrambles, validador y solucionador de puzzles';
    if (r.ancla) {
      // #/puzzles, #/funciones, #/como-funciona: esa parte arriba (bajo la cabecera fija: scroll-margin = --alto-cabecera) y el foco en
      // ella; con desplazamiento suave salvo que el sistema pida reducir el movimiento
      const el = $(r.ancla);
      medirCabecera();
      const suave = navegacion && typeof matchMedia === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: suave ? 'smooth' : 'auto' });
      el.focus({ preventScroll: true });
      // Entrando con la URL ya con el ancla, las fuentes aún se están cargando: al llegar, los textos de arriba cambian
      // de alto (a 768 px el titular crece 44 px) y la parte quedaba más abajo. Se vuelve a colocar si nadie ha movido
      // la página entretanto.
      const fuentes = document.fonts;
      if (fuentes && fuentes.status !== 'loaded' && el.scrollIntoView) {
        const raiz = document.scrollingElement || document.documentElement;
        const y = raiz.scrollTop;
        const ruta = location.hash;
        fuentes.ready.then(() => {
          if (location.hash !== ruta || Math.abs(raiz.scrollTop - y) > 1) return;
          medirCabecera();
          el.scrollIntoView({ block: 'start', behavior: 'auto' });
        });
      }
    } else if (navegacion) { subirArriba(); }
    return;
  }
  const entra = st.seccion !== r.seccion;
  st.seccion = r.seccion;
  const datos = datosSeccion(r.seccion);
  $('t-seccion').textContent = datos.nombre;
  $('etiqueta-seccion').textContent = etiquetaHerramienta(r.seccion);
  $('intro-seccion').textContent = INTRO_SECCION[r.seccion] || '';
  document.title = `${datos.nombre} · Cubo-solver`;
  if (CATALOGOS.includes(r.seccion)) {
    const valido = r.puzzle && REGISTRO.some((p) => p.id === r.puzzle && p.categoria === r.seccion);
    const id = valido ? r.puzzle : (st.p && !entra ? st.p.id : puzzleInicial(r.seccion));
    // ?caso=… / ?aprender=…&etapa=… (enlaces de los tutoriales): se aplican cuando el puzzle esté elegido
    leerPendienteRuta(r.consulta || '', id);
    reemplazarURL(hashDe({ seccion: r.seccion, puzzle: id }));
    if (entra || !st.p || st.p.id !== id) seleccionar(id);
    else aplicarPendienteRuta();
  } else {
    // Bandaged Cubes: el puzzle de la URL (sin él, el 3x3: los enlaces de antes) y la configuración
    // de la URL (enlace compartido) o la última aplicada de ese puzzle
    cambiarVendado(r.puzzle && BANDAGED.some((b) => b.url === r.puzzle) ? r.puzzle : '3x3');
    if (r.consulta) {
      // (las firmas del Bandaged Cube Explorer son solo del 3x3)
      const deURL = bloqueosDeURL({ hash: '#' + r.consulta, search: '' }, st.vendado);
      if (deURL) { st.bloqueos = deURL; st.bloqueosPor[st.vendado] = deURL; }
      // longitud del scramble práctico pedida en la URL (sesión «longitud del práctico»)
      const sc = new URLSearchParams(r.consulta).get('scramble');
      if (sc && /^(\d+|mezclado)$/.test(sc)) fijarEleccionScramble(sc, { guardar: true });
    }
    const id = bandagedDe(st.vendado).id;
    // ?caso=… (los ejemplos de los consejos de los vendados): al editor, cuando estén elegidos esos bloques
    leerPendienteRuta(r.consulta || '', id);
    reemplazarURL(hashVendado());
    const clave = (p) => (p && p.claveBloqueos) || '';
    const quiero = st.bloqueos.length ? claveBloqueos(st.bloqueos) : '';
    if (entra || !st.p || st.p.id !== id || clave(st.p) !== quiero) seleccionar(id);
    else aplicarPendienteRuta();
  }
  if (navegacion && entra) {
    subirArriba();
    $('t-seccion').focus({ preventScroll: true });
  }
}

// ---------- Arranque ----------
/**
 * Arranca la interfaz (lo llama entrada.js).
 * @param {{ codigoWorker?: string | null, scriptWorker?: string | null }} [opciones] código del Worker (el del propio
 *   script incrustado) o la URL del script (si va en un fichero aparte); sin ninguno, todo en el hilo principal
 */
export function iniciar({ codigoWorker = null, scriptWorker = null } = {}) {
  motor = crearMotor({
    codigoWorker,
    scriptWorker,
    alProgreso: alProgresoAnalisis,
    alCambiarModo: (modo, motivo) => {
      const el = $('modo-calculo');
      if (!el) return;
      el.textContent = modo === 'worker'
        ? 'Cálculos en un Web Worker: la página no se bloquea.'
        : `Cálculos en el hilo principal${motivo ? ` (${motivo})` : ''}.`;
      el.dataset.modo = modo;
      // si el Worker falló, las tablas que tuviera se han perdido
      if (modo === 'local') st.listos.clear();
    },
  });
  $('nuevo').addEventListener('click', nuevoScramble);
  $('vista-editor').addEventListener('click', alPulsarPegatina);
  $('deshacer').addEventListener('click', deshacer);
  document.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && ev.key.toLowerCase() === 'z' && !/input|textarea/i.test(ev.target.tagName)) { ev.preventDefault(); deshacer(); }
  });
  $('resetear').addEventListener('click', () => { recordar(); quitarSolucion(); st.seleccion = null; st.editor = st.p.estadoResuelto(); limpiarMensajes(); pintarEditor(); });
  $('cargar').addEventListener('click', () => {
    recordar();
    quitarSolucion();
    st.seleccion = null;
    cargarScrambleEnEditor(st.p);
    limpiarMensajes();
    pintarEditor();
  });
  $('resolver').addEventListener('click', resolver);
  $('colocar-piezas').addEventListener('click', abrirEditorColocar);
  $('colores').addEventListener('click', abrirPanelColores);

  $('sel-metodo').addEventListener('change', cambiarMetodo);
  try { st.metodos = JSON.parse(localStorage.getItem('cubo-solver:metodos') || '{}') || {}; } catch { /* */ }
  $('r-inicio').addEventListener('click', () => repSol.irA(0));
  $('r-atras').addEventListener('click', () => { repSol.parar(); repSol.atras(); });
  $('r-adelante').addEventListener('click', () => { repSol.parar(); repSol.adelante(); });
  $('r-fin').addEventListener('click', () => repSol.irA(Infinity));
  $('r-play').addEventListener('click', () => { if (st.sol) repSol.alternar(); });
  const cambiarVelocidad = () => {
    st.velocidad = st.velocidad >= 8 ? 1 : st.velocidad * 2;
    pintarSolucion();
    pintarPrevia();
  };
  $('r-velocidad').addEventListener('click', cambiarVelocidad);
  $('s-velocidad').addEventListener('click', cambiarVelocidad);
  $('s-inicio').addEventListener('click', () => repScr.irA(0));
  $('s-atras').addEventListener('click', () => { repScr.parar(); repScr.atras(); });
  $('s-adelante').addEventListener('click', () => { repScr.parar(); repScr.adelante(); });
  $('s-fin').addEventListener('click', () => repScr.irA(Infinity));
  $('s-play').addEventListener('click', () => repScr.alternar());
  for (const [id, cual] of [['modo-previa', 'previa'], ['modo-editor', 'editor']]) {
    $(id).addEventListener('click', (ev) => { const b = ev.target.closest('button[data-modo]'); if (b) cambiarModo(cual, b.dataset.modo); });
  }
  $('centrar-previa').addEventListener('click', () => st.v3d.previa && st.v3d.previa.vistaInicial());
  $('centrar-editor').addEventListener('click', () => st.v3d.editor && st.v3d.editor.vistaInicial());
  try { Object.assign(st.modo, JSON.parse(localStorage.getItem('cubo-solver:modo3d') || '{}')); } catch { /* */ }
  // Para el modo aprender (y para depurar): vistas 3D y resaltado de piezas
  window.cuboSolver = {
    vista3D: (cual) => st.v3d[cual] || null,
    // colores personalizados: la paleta con la que se dibuja el puzzle actual y el panel abierto
    paleta: () => (st.p ? pal() : null),
    panelColores: () => panelColores,
    resaltarPiezas: (cual, piezas, modo) => { const v = st.v3d[cual]; if (v) v.resaltarPiezas(piezas, modo); },
    estado: () => ({ msScramble: st.scramble ? msGeneracion.get(st.scramble) ?? null : null, seccion: st.seccion, tema: tema.actual(), puzzle: st.p && st.p.id, bloqueos: st.p && st.p.bloqueos ? st.p.bloqueos.length : 0, paso: st.paso, pasoScramble: st.pasoScramble, modo: { ...st.modo }, webgl: st.webgl }),
    editor: () => st.p.clonar(estadoMostrado()),
    // estado del editor tal como lo da «Colocar piezas» (shape mods: marcas, con el Ghost alineado; noche 16)
    estadoColocar: () => {
      const p = st.p, e = p.clonar(estadoMostrado());
      if (!p.shapeMod) return e;
      const m = p.shapeMod.aMarcas(e);
      if (p.shapeMod.posForma >= 0) m[p.shapeMod.posForma] = -1;
      return m;
    },
    resuelto: () => st.p.estaResuelto(estadoMostrado()),
    // puzzles construidos en la página (registro perezoso: en la portada, ninguno) y en cada Worker
    construidos: () => puzzlesConstruidos(),
    construidosWorkers: () => motor.construidosWorkers(),
    // (para las comprobaciones en Chromium: muestra un scramble concreto como si lo hubiera generado
    // la app; sesión «validador con muchas geometrías», el scramble del fallo)
    mostrarScramble: (movs) => mostrarScramble(st.p, movs),
    // editor «Colocar piezas» abierto (o null): sus acciones, las mismas que los botones (noche 14)
    colocar: () => editorColocar,
  };
  $('copiar').addEventListener('click', (e) => copiar(st.p.formatear(st.scramble), e.currentTarget));
  $('copiar-sol').addEventListener('click', (e) => st.sol && copiar(st.p.formatear(st.sol.movimientos), e.currentTarget));
  // Bloques del vendado: los de un enlace (los lee la ruta) o los últimos aplicados en este navegador
  st.bloqueos = leerBloqueosGuardados('3x3');
  panelBloqueos.iniciar();
  tema.iniciar();
  pintarPortada();
  // Navegación por hash: la portada, WCA Puzzles (#/wca/<id>) y Bandaged Cubes (#/bandaged).
  // El puzzle de una sección con herramienta se elige al momento al entrar (antes se esperaba
  // al ping de los Workers y un clic en "Resolver" en ese tiempo se perdía).
  window.addEventListener('hashchange', () => aplicarRuta({ navegacion: true }));
  // Un enlace a la ruta en la que ya se está (p. ej. «Puzzles» de la cabecera estando en #/puzzles tras bajar) no
  // dispara hashchange: se vuelve a aplicar para que lleve a esa parte.
  document.addEventListener('click', (ev) => {
    const a = ev.target instanceof Element ? ev.target.closest('a[href^="#/"]') : null;
    if (a && a.getAttribute('href') === location.hash && !ev.defaultPrevented) { ev.preventDefault(); aplicarRuta({ navegacion: true }); }
  });
  vigilarResolverFijo();
  vigilarCabecera();
  aplicarRuta();
}
