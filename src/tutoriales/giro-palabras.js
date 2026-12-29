// @ts-check
// Un giro de la notación, con palabras (sesión «notación con flechas»): «la cara derecha, un cuarto de vuelta en sentido
// horario». Qué capa es lo dice la letra (cada familia de puzzles nombra las suyas); cuánto y hacia dónde gira, el modelo
// (calcularGiro, diagrama-giro.js), nunca el texto del giro. Es la etiqueta del dibujo y lo que se lee al ampliarlo.

/** @import { DatosGiro } from './diagrama-giro.js' */

/** @type {Record<string, string>} */
const CUBO = { U: 'de arriba', D: 'de abajo', R: 'derecha', L: 'izquierda', F: 'de delante', B: 'de detrás' };
/** @type {Record<string, string>} */
const LADOS = { ...CUBO, R: 'de la derecha', L: 'de la izquierda' };
/** Giros del cubo entero: giran como esta cara. @type {Record<string, string>} */
const COMO = { x: 'R', y: 'U', z: 'F' };
/** Capas centrales (Mixup Cube). @type {Record<string, string>} */
const CENTRALES = { M: 'entre la izquierda y la derecha', E: 'entre la de arriba y la de abajo', S: 'entre la de delante y la de detrás' };
/** @type {Record<string, string>} */
const SKEWB = { R: 'de abajo a la derecha detrás', U: 'de arriba a la izquierda detrás', L: 'de abajo a la izquierda delante', B: 'de abajo a la izquierda detrás' };
/** Una esquina del cubo por sus tres caras (Skewb 2x2): URF, «de arriba a la derecha delante». @param {string} e */
const esquina = (e) => `${CUBO[e.includes('U') ? 'U' : 'D']} a la ${e.includes('R') ? 'derecha' : 'izquierda'} ${e.includes('F') ? 'delante' : 'detrás'}`;
/** @type {Record<string, string>} */
const MEGAMINX = {
  ...CUBO, BR: 'de detrás a la derecha', BL: 'de detrás a la izquierda', DR: 'de abajo a la derecha', DL: 'de abajo a la izquierda',
  DBR: 'de abajo a la derecha detrás', DBL: 'de abajo a la izquierda detrás', B: 'de abajo detrás',
};
/** @type {Record<string, string>} */
const FTO = { U: 'de arriba', F: 'de delante abajo', R: 'derecha', L: 'izquierda', B: 'de detrás arriba', D: 'de detrás abajo', BR: 'de detrás a la derecha', BL: 'de detrás a la izquierda' };
/** Fracciones de vuelta por sus grados. @type {Record<number, string>} */
const FRACCION = {
  30: 'un doceavo de vuelta (30°)', 45: 'un octavo de vuelta (45°)', 60: 'un sexto de vuelta (60°)', 72: 'un quinto de vuelta (72°)', 90: 'un cuarto de vuelta',
  120: 'un tercio de vuelta (120°)', 135: 'tres octavos de vuelta (135°)', 144: 'dos quintos de vuelta (144°)', 150: 'cinco doceavos de vuelta (150°)', 180: 'media vuelta',
};

/** Lo que mueve cada parte del giro, sin el ángulo. @param {string} id puzzle @param {string} giro @param {DatosGiro} datos @returns {string[]} */
function capas(id, giro, datos) {
  const noSe = () => new Error(`${id}: no sé explicar el giro «${giro}» (src/tutoriales/giro-palabras.js)`);
  /** @param {string | undefined} donde @param {string} que */
  const con = (donde, que) => { if (!donde) throw noSe(); return [`${que} ${donde}`]; };
  if (id === 'square1') {
    if (giro === '/') return ['la mitad derecha'];
    return datos.flechas.map((f) => (f.eje[1] > 0 ? 'la capa de arriba' : 'la capa de abajo'));
  }
  const letra = giro.replace(/[2']+$/, '');
  if (id === 'pyraminx') return /[a-z]/.test(letra) ? con(LADOS[letra.toUpperCase()], 'solo la punta') : con(LADOS[letra], 'las dos capas del vértice');
  if (id === 'skewb') return con(SKEWB[letra], 'medio puzzle, alrededor de la esquina');
  if (id === 'skewb-2x2' && letra.length === 3) return con(esquina(letra), 'medio puzzle, alrededor de la esquina');
  if (id === 'megaminx' || id === 'kilominx') return con(MEGAMINX[letra], 'la cara');
  if (id === 'fto') return con(FTO[letra], 'la cara');
  if (id.startsWith('clover')) {
    const [a, b] = letra;
    if (!LADOS[a] || !LADOS[b]) throw noSe();
    return [`la arista entre la cara ${CUBO[a]} y la ${CUBO[b]}`];
  }
  if (id === 'time-machine' && /^[a-z]\d?$/.test(letra)) return con(CUBO[letra[0].toUpperCase()], 'solo el dial de la cara');
  if (COMO[letra]) return ['el cubo entero'];
  if (id === 'puppet-v2' && CENTRALES[letra]) return [`la capa del medio, vista desde ${{ M: 'la izquierda', E: 'abajo', S: 'delante' }[letra]}`];
  if (CENTRALES[letra]) return [`la capa central, ${CENTRALES[letra]}`];
  const ancha = /^(\d?)([URFDLB])w$/.exec(letra);
  if (ancha) return con(LADOS[ancha[2]], `las ${ancha[1] && ancha[1] !== '2' ? { 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis' }[ancha[1]] || ancha[1] : 'dos'} capas`);
  return con(CUBO[letra], 'la cara');
}

/**
 * @param {string} id puzzle @param {string} giro @param {DatosGiro} datos lo que calcula calcularGiro
 * @returns {{ largo: string, corto: string }} largo: con palabras; corto: los grados y el sentido (al pie del dibujo pequeño)
 */
export function giroEnPalabras(id, giro, datos) {
  const quien = capas(id, giro, datos);
  const letra = giro.replace(/[2']+$/, '');
  const partes = datos.flechas.map((f, i) => {
    const grados = Math.round(Math.abs(f.angulo) * 180 / Math.PI);
    // (horario, visto desde fuera de la capa: ángulo negativo alrededor del eje que sale de ella)
    // (en el Puppet Cube V2 una media vuelta puede estar bloqueada hacia un lado: se dice cuál es)
    const sentido = grados === 180 && id !== 'puppet-v2' ? '' : f.angulo < 0 ? 'horario' : 'antihorario';
    const cuanto = FRACCION[grados] || `${grados}°`;
    const entero = COMO[letra] && id !== 'square1';
    return {
      largo: `${quien[i]}, ${cuanto}${entero ? `, como ${COMO[letra]}${giro.slice(1)}` : sentido ? ` en sentido ${sentido}` : ''}`,
      corto: `${datos.flechas.length > 1 ? `${f.eje[1] > 0 ? 'arriba' : 'abajo'} ` : ''}${grados}°${sentido && !entero ? ` ${sentido}` : ''}`,
    };
  });
  const desde = datos.desde ? ` (dibujado desde ${datos.desde})` : '';
  return { largo: partes.map((x) => x.largo).join('; ') + desde, corto: partes.map((x) => x.corto).join(', ') + (datos.desde ? `, visto desde ${datos.desde}` : '') };
}
