// Motor de cálculo de la interfaz: envía las tareas pesadas a Web Workers creados
// desde un blob. Si no hay Worker (o no arranca, o falla), todo sigue funcionando en
// el hilo principal con el mismo servicio.
//
// Workers con el mismo código:
//   - "principal": lo que pide el usuario y necesita las tablas del solver
//     (inicializar, validar, resolver). Nunca recibe trabajo de fondo.
//   - "fondo": los scrambles. Los que pide el usuario (prioridad alta) van primero; los
//     precargados (prioridad baja) solo se envían cuando este Worker está libre y no
//     espera nada más. Si el de fondo está ocupado con una precarga y el principal está
//     libre, un scramble pedido por el usuario va al principal: nunca espera a una precarga.
//   - "vendado" (sesión «análisis que no acaba»): todo lo de los cubos vendados. Se crea la primera
//     vez que hace falta. Su análisis puede tardar, y así ni bloquea a los demás puzzles ni, al
//     cancelarlo (se mata el Worker: el cálculo es síncrono y no hay otra forma de pararlo de
//     verdad), se pierden las tablas de los otros.
// Cada Worker hace una tarea cada vez (la cola está aquí, no en el Worker), así una
// petición del usuario solo puede esperar a la tarea que ya está en marcha.
// Cada petición lleva un identificador (`id`) que se devuelve con la respuesta.

import { atender } from './servicio.js';

const PING_MS = 4000;
const PRIORIDAD = { alta: 0, media: 1, baja: 2 };

/**
 * crearMotor({ codigoWorker, scriptWorker, alCambiarModo, alProgreso, dosWorkers })
 *   scriptWorker: URL del script de la app cuando va en un fichero aparte (build de Pages): el Worker se crea con ella
 *   (sin blob; el navegador reutiliza el código ya descargado y compilado)
 *   alProgreso(peticion, { fase, fraccion }): avisos del análisis de un vendado
 * Devuelve { pedir(op, puzzle, datos, { prioridad }) -> Promise, modo(), listo, ocupado(), estadisticas() }.
 * La promesa de pedir lleva `.id` (identificador de la petición).
 */
export function crearMotor({ codigoWorker = null, scriptWorker = null, alCambiarModo = () => {}, alProgreso = () => {}, dosWorkers = true } = {}) {
  let modo = 'local';
  let siguienteId = 1;
  const trabajadores = []; // { nombre, w, tarea, vivo }
  const cola = [];         // { id, msg, prioridad, destino, resolver, rechazar, orden }
  let orden = 0;
  let localOcupado = false;
  let urlWorker = null;      // para crear el de los vendados (o rehacer uno cancelado)
  let vendadoFallido = false; // falló al arrancar o en marcha: sus tareas van al principal
  // Señal para cortar una búsqueda sin matar el Worker (INT-4): una URL de blob por cada 'resolver', que el Worker
  // consulta de vez en cuando y que se revoca al abandonarla (worker.js, src/core/cancelacion.js)
  const conSenal = typeof Blob !== 'undefined' && typeof URL !== 'undefined' && !!URL.createObjectURL && !!URL.revokeObjectURL;
  const nuevaUrl = () => URL.createObjectURL(new Blob(['1'], { type: 'text/plain' }));
  let testigo = null;
  const revocar = (tarea) => { if (tarea.senal) { URL.revokeObjectURL(tarea.senal.viva); tarea.senal = null; } };
  const registro = { enviadas: [] }; // para los tests: { id, op, puzzle, prioridad, a }

  const local = async (msg) => {
    // dejar que la página se pinte antes de bloquear el hilo
    await new Promise((r) => setTimeout(r, 30));
    return atender(msg);
  };

  function crearTrabajador(nombre, url) {
    const t = { nombre, w: new Worker(url), tarea: null, vivo: true };
    t.w.onmessage = (ev) => {
      const { id, ok, resultado, error, progreso } = ev.data || {};
      const tarea = t.tarea;
      if (!tarea || tarea.id !== id || !t.vivo) return;
      if (progreso) { if (!tarea.abandonada) alProgreso(tarea.msg, progreso); return; } // (abandonada: la página ya espera otra)
      t.tarea = null;
      revocar(tarea);
      if (ok) tarea.resolver(resultado); else tarea.rechazar(new Error(error));
      despachar();
    };
    t.w.onerror = (ev) => {
      if (ev && ev.preventDefault) ev.preventDefault();
      caido(t, 'el Worker ha fallado');
    };
    return t;
  }

  function caido(t, motivo) {
    if (!t.vivo) return;
    t.vivo = false;
    if (t.nombre === 'vendado') vendadoFallido = true;
    try { t.w.terminate(); } catch { /* nada */ }
    const pendiente = t.tarea;
    t.tarea = null;
    if (pendiente) revocar(pendiente);
    if (pendiente && !pendiente.abandonada) cola.unshift(pendiente); // se rehace en otro sitio
    if (!trabajadores.some((x) => x.vivo)) {
      modo = 'local';
      alCambiarModo(modo, motivo);
    }
    despachar();
  }

  const vivo = (nombre) => trabajadores.find((t) => t.vivo && t.nombre === nombre);
  const libre = (t) => t && !t.tarea;
  /** El Worker de los vendados (se crea al pedirlo), o null si no puede ser. */
  function deVendados() {
    const t = vivo('vendado');
    if (t || vendadoFallido || !urlWorker) return t || null;
    try { const nuevo = crearTrabajador('vendado', urlWorker); trabajadores.push(nuevo); return nuevo; } catch { vendadoFallido = true; return null; }
  }
  /**
   * Cancela las peticiones que cumplen el filtro: las que esperan se quitan y, si una está en marcha en
   * un Worker, se mata y se deja libre (el de los vendados se vuelve a crear cuando haga falta; otro, al
   * momento). Sus promesas se rechazan con un error con `cancelado: true`. En el hilo principal, lo que
   * está en marcha no se puede parar. Devuelve cuántas se han cancelado y si se han perdido las tablas.
   */
  function cancelar(filtro) {
    const fuera = cola.filter((x) => filtro(x.msg));
    for (const x of fuera) cola.splice(cola.indexOf(x), 1);
    const perdidas = [];
    for (const t of trabajadores.slice()) {
      if (!t.vivo || !t.tarea || !filtro(t.tarea.msg)) continue;
      revocar(t.tarea);
      fuera.push(t.tarea);
      t.tarea = null; t.vivo = false;
      try { t.w.terminate(); } catch { /* nada */ }
      trabajadores.splice(trabajadores.indexOf(t), 1);
      perdidas.push(t.nombre);
      if (t.nombre !== 'vendado') { try { trabajadores.push(crearTrabajador(t.nombre, urlWorker)); } catch { /* sin él */ } }
    }
    for (const x of fuera) x.rechazar(errorCancelado(x));
    if (perdidas.length && !trabajadores.some((x) => x.vivo)) { modo = 'local'; alCambiarModo(modo, 'no se pudo volver a crear el Worker'); }
    despachar();
    return { canceladas: fuera.length, perdidas };
  }

  function errorCancelado(tarea) {
    const e = new Error('Cancelado.');
    e.cancelado = true;
    e.op = tarea.msg && tarea.msg.op;
    return e;
  }
  /**
   * Las peticiones que cumplen el filtro ya no interesan, pero sin matar ningún Worker ni perder sus tablas: las que
   * esperan se quitan de la cola, y a la que está en marcha se le da la señal de cortar (si el Worker no la ve, por
   * file://, acaba cuando acabe). Sus promesas se rechazan al momento, como en `cancelar`. Devuelve cuántas eran.
   */
  function abandonar(filtro) {
    const fuera = cola.filter((x) => filtro(x.msg));
    for (const x of fuera) cola.splice(cola.indexOf(x), 1);
    for (const t of trabajadores) {
      if (!t.vivo || !t.tarea || t.tarea.abandonada || !filtro(t.tarea.msg)) continue;
      t.tarea.abandonada = true; // el Worker sigue ocupado hasta que responda
      revocar(t.tarea);
      fuera.push(t.tarea);
    }
    for (const x of fuera) x.rechazar(errorCancelado(x));
    return fuera.length;
  }

  let listo = Promise.resolve();
  if ((scriptWorker && typeof Worker !== 'undefined') || (codigoWorker && typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL)) {
    try {
      const url = urlWorker = scriptWorker || URL.createObjectURL(new Blob([/** @type {string} */ (codigoWorker)], { type: 'text/javascript' }));
      trabajadores.push(crearTrabajador('principal', url));
      modo = 'worker';
      if (dosWorkers) {
        try { trabajadores.push(crearTrabajador('fondo', url)); } catch { /* con uno basta */ }
      }
      // Comprobar que arrancan de verdad (algunas páginas bloquean los workers de blob)
      listo = Promise.all(trabajadores.map((t) => new Promise((resolve) => {
        const temporizador = setTimeout(() => { caido(t, 'el Worker no responde'); resolve(); }, PING_MS);
        encolar({ op: 'ping' }, 'alta', t.nombre).then(() => { clearTimeout(temporizador); resolve(); }, () => { clearTimeout(temporizador); resolve(); });
      }))).then(() => {});
    } catch (err) {
      for (const t of trabajadores) { try { t.w.terminate(); } catch { /* */ } }
      trabajadores.length = 0;
      urlWorker = null;
      modo = 'local';
    }
  }
  alCambiarModo(modo, trabajadores.length ? null : 'Worker no disponible');

  function despachar() {
    cola.sort((a, b) => PRIORIDAD[a.prioridad] - PRIORIDAD[b.prioridad] || a.orden - b.orden);
    if (!trabajadores.some((t) => t.vivo)) { despacharLocal(); return; }
    const principal = vivo('principal');
    const fondo = vivo('fondo');
    for (let i = 0; i < cola.length; i++) {
      const tarea = cola[i];
      let t = null;
      if (tarea.destino === 'principal' || tarea.destino === 'fondo') {
        // ping a un Worker concreto (o, si ya no está, a cualquiera)
        t = vivo(tarea.destino) || principal || fondo;
        if (!libre(t)) continue;
      } else if (tarea.msg.op === 'scramble' && !tarea.msg.bloqueos) {
        // (los de un cubo vendado necesitan sus tablas: van con lo demás, a su Worker)
        if (tarea.prioridad === 'baja') {
          // precarga: solo en el Worker de fondo libre y sin nada más urgente esperando
          // (si no hay Worker de fondo, en el principal libre y sin nada esperando)
          const destino = fondo || principal;
          const urgentes = cola.some((x) => x !== tarea && x.prioridad !== 'baja');
          if (urgentes || !libre(destino)) continue;
          t = destino;
        } else {
          t = libre(fondo) ? fondo : libre(principal) && !cola.some((x, j) => j < i && x.msg.op !== 'scramble') ? principal : null;
          if (!t) continue;
        }
      } else {
        t = (tarea.msg.bloqueos && deVendados()) || principal || fondo;
        if (!libre(t)) continue;
      }
      cola.splice(i, 1);
      i--;
      t.tarea = tarea;
      registro.enviadas.push({ id: tarea.id, op: tarea.msg.op, puzzle: tarea.msg.puzzle, prioridad: tarea.prioridad, a: t.nombre });
      try {
        if (conSenal && tarea.msg.op === 'resolver') tarea.senal = { viva: nuevaUrl(), testigo: (testigo ??= nuevaUrl()) };
        t.w.postMessage({ id: tarea.id, ...tarea.msg, ...(tarea.senal ? { senal: tarea.senal } : {}) });
      } catch {
        caido(t, 'no se pudo enviar al Worker');
        return;
      }
    }
  }

  function despacharLocal() {
    if (localOcupado || !cola.length) return;
    // en el hilo principal: de una en una, lo urgente primero
    const tarea = cola.shift();
    localOcupado = true;
    registro.enviadas.push({ id: tarea.id, op: tarea.msg.op, puzzle: tarea.msg.puzzle, prioridad: tarea.prioridad, a: 'local' });
    local(tarea.msg).then(tarea.resolver, tarea.rechazar).finally(() => { localOcupado = false; despachar(); });
  }

  function encolar(msg, prioridad = 'alta', destino = null) {
    const id = siguienteId++;
    let resolver, rechazar;
    const p = new Promise((res, rej) => { resolver = res; rechazar = rej; });
    p.id = id;
    cola.push({ id, msg, prioridad, destino, resolver, rechazar, orden: orden++ });
    despachar();
    return p;
  }

  return {
    pedir: (op, puzzle, datos = {}, { prioridad = 'alta' } = {}) => encolar({ op, puzzle, ...datos }, prioridad),
    modo: () => modo,
    listo,
    cancelar,
    abandonar,
    /** Sube la prioridad de una petición que aún espera (p. ej. una precarga que ahora pide el usuario). */
    subirPrioridad(id, prioridad) {
      const t = cola.find((x) => x.id === id);
      if (t && PRIORIDAD[prioridad] < PRIORIDAD[t.prioridad]) { t.prioridad = prioridad; despachar(); }
    },
    /** true si hay algo en marcha o esperando con prioridad alta o media. */
    ocupado: () => cola.some((x) => x.prioridad !== 'baja') || trabajadores.some((t) => t.vivo && t.tarea && !t.tarea.abandonada && t.tarea.prioridad !== 'baja') || localOcupado,
    /** Peticiones enviadas (para los tests). */
    registro,
    workers: () => trabajadores.filter((t) => t.vivo).map((t) => t.nombre),
    /**
     * Ids de los puzzles construidos en cada Worker vivo, { principal: [...], fondo: [...] } (registro
     * perezoso; para los tests y el diagnóstico). Sin Workers, {}.
     */
    construidosWorkers: async () => Object.fromEntries(await Promise.all(trabajadores.filter((t) => t.vivo)
      .map(async (t) => [t.nombre, await encolar({ op: 'construidos' }, 'alta', t.nombre)]))),
  };
}
