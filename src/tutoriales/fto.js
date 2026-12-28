// @ts-check
// Tutorial del FTO (sesión «scramble deformado y tutorial del FTO»): aristas, esquinas y triángulos, en ese orden, para
// quien sabe resolver un 3x3. Ninguna etapa estropea las anteriores: los algoritmos de esquinas no mueven aristas y los
// de triángulos solo mueven triángulos. tests/tutorial-fto.test.mjs sigue estas etapas, tal como están escritas, desde
// scrambles al azar hasta el resuelto. Textos propios.

import { FTO } from './algoritmos.js';

/** @import { Tutorial } from '../core/tipos.js' */

/** @type {Tutorial} */
export const TUTORIAL_FTO = {
  id: 'fto',
  nombre: 'FTO',
  tipo: 'basico',
  puzzle: 'fto',
  herramienta: '#/wca/fto',
  resumen: 'Un octaedro que gira por las caras. Se resuelve por tipos de pieza: aristas, esquinas y triángulos, con secuencias cortas que no estropean lo anterior.',
  notacion: {
    texto: [
      'Se sujeta con un vértice hacia ti, no con una cara: así se ven cuatro caras a la vez. U es la de arriba, F la de abajo de las cuatro, y R y L las de los lados.',
      'Detrás quedan las otras cuatro: B toca a U, D toca a F, BR toca a R y BL toca a L. Es la forma de sujetarlo del reglamento de la WCA de 2027, que se mezcla con el blanco arriba y el verde delante (F).',
      'Cada letra gira esa cara un tercio de vuelta (120°) en el sentido de las agujas del reloj, mirándola de frente; con \' al revés. No hay giros dobles: dos giros en un sentido son uno en el otro.',
      'Los diagramas de los algoritmos enseñan las cuatro caras de delante (a la izquierda) y las cuatro de detrás, vistas desde atrás (a la derecha).',
    ],
    giros: ['U', "U'", 'F', "F'", 'R', "R'", 'L', "L'", 'B', 'D', 'BR', 'BL'],
  },
  partes: [{
    titulo: 'Las piezas',
    texto: [
      'Hay 6 esquinas (los vértices, con cuatro colores), 12 aristas (dos colores) y 24 triángulos (un solo color, tres en cada cara). Un giro mueve tres esquinas, tres aristas y nueve triángulos: los tres de su cara y dos de cada una de las tres caras con las que comparte lado.',
      'No hay centros fijos como en el 3x3: el color de cada cara lo decides tú con las primeras piezas. A cambio, todo es más dócil: una arista bien colocada nunca está volteada, y una esquina solo puede estar bien o girada media vuelta.',
      'Las caras forman dos grupos que nunca se mezclan: blanco, verde, gris y naranja por un lado; rojo, morado, azul y amarillo por el otro. Un triángulo blanco puede acabar en la cara verde, gris o naranja, pero jamás en la roja. Dos caras del mismo grupo solo se tocan en un vértice; las que comparten lado son de grupos distintos.',
      'Los colores de este tutorial son los de la app: blanco arriba, verde en F, rojo en R, morado en L, azul en B, gris en BR, naranja en BL y amarillo en D. Si tu FTO tiene otros, fíjate en qué color hay en cada cara resuelta.',
    ],
    etapas: [
      {
        titulo: 'Aristas amarillas',
        texto: [
          'No hay centros que digan cuál es la cara blanca: pon arriba una cara con triángulos blancos, verdes, grises o naranjas. Vale cualquiera de las cuatro, y esa será la blanca. Con una de las otras cuatro, las aristas entrarían volteadas.',
          'Empieza por la cara que no se ve, D (amarilla), con el blanco arriba. Necesita tres aristas: amarillo-verde, amarillo-gris y amarillo-naranja. La cara blanca y las tres que comparten lado con ella (roja, morada y azul) no tocan ninguna de esas tres, así que puedes girarlas sin miedo.',
          'Con el verde delante, busca la arista amarillo-verde y llévala, girando solo esas cuatro caras, a uno de los dos lados de F que tocan a R y a L. Un giro de F la baja a su sitio: F si está a la derecha, F\' si está a la izquierda. Si está abajo pero en el hueco de otra, sácala antes girando la cara de ese hueco.',
          'Gira el puzzle entero, sin mover el blanco de arriba, para tener delante el gris y repite con la amarillo-gris; después el naranja con la amarillo-naranja.',
        ],
      },
      {
        titulo: 'Aristas de los lados',
        texto: [
          'Quedan seis huecos alrededor, entre las caras de los lados. Es como la segunda capa del 3x3, pero mucho más corto: la arista espera arriba, detrás (entre U y B), y baja con tres giros al hueco de la derecha o al de la izquierda de F.',
          'Mira qué dos colores lleva la arista y gira el puzzle entero, con el blanco arriba, hasta tener su hueco delante. Gira U hasta que la arista quede detrás y métela. No hay que pensar en si entra al revés: no puede.',
          'Si no queda arriba ninguna arista de los lados pero falta algún hueco, mete en él cualquiera para sacar la que estorba.',
          'Con los seis huecos hechos, las tres aristas de arriba solo pueden estar en ciclo: un giro de U, o ninguno, y todas las aristas están resueltas.',
        ],
        algoritmos: [
          { nombre: 'Al hueco de la derecha', alg: FTO.aristaDerecha, diagrama: 'aristas', texto: 'Lleva la arista de arriba, detrás, al hueco entre F y R. No toca las amarillas ni los otros huecos. (Aquí solo se dibujan las aristas.)', efecto: { mueveExacto: { aristas: 3, esquinas: 3, 'triángulos': 9 } } },
          { nombre: 'Al hueco de la izquierda', alg: FTO.aristaIzquierda, diagrama: 'aristas', texto: 'El espejo: la misma arista, al hueco entre F y L.', efecto: { mueveExacto: { aristas: 3, esquinas: 3, 'triángulos': 9 } } },
        ],
      },
      {
        titulo: 'Esquinas en su sitio',
        texto: [
          'A partir de aquí las aristas ya no se mueven: U y F solo comparten el vértice de delante, así que girar una, la otra y deshacerlas en el mismo orden solo cambia tres esquinas (y triángulos, que aún no importan).',
          'Una esquina está en su sitio si lleva los cuatro colores de las caras que toca, aunque esté girada. Elige una que no lo esté: la secuencia tiene que llevarla a su sitio, y de tercera usa otra que tampoco esté bien. Así cada vez queda colocada al menos una y no se pierde ninguna; con cuatro veces basta siempre.',
          'Si dos de las tres son vértices opuestos (no comparten ninguna cara), usa «Cruzadas»; si las tres son de una misma cara, usa «De una cara», en el sentido que necesites. Gira el puzzle entero hasta que las tres coincidan con el dibujo.',
        ],
        algoritmos: [
          { nombre: 'Cruzadas', alg: FTO.esquinasCruzadas, diagrama: 'esquinas', texto: 'La de delante baja a la izquierda, esa sube a la derecha y la de arriba a la derecha viene delante. Para el otro sentido, da media vuelta al puzzle con el mismo vértice hacia ti. (Aquí solo se dibujan las esquinas.)', efecto: { mueveExacto: { esquinas: 3, 'triángulos': 6 } } },
          { nombre: 'De una cara', alg: FTO.esquinasDeCara, diagrama: 'esquinas', texto: 'Las tres de la cara R: la de delante baja, la de abajo sube y la de arriba viene delante.', efecto: { mueveExacto: { esquinas: 3, 'triángulos': 6 } } },
          { nombre: 'De una cara, al revés', alg: FTO.esquinasDeCaraReves, diagrama: 'esquinas', texto: 'Las mismas tres en el otro sentido: la de delante sube, la de arriba baja y la de abajo viene delante.', efecto: { mueveExacto: { esquinas: 3, 'triángulos': 6 } } },
        ],
      },
      {
        titulo: 'Girar las esquinas',
        texto: [
          'Las esquinas giradas media vuelta siempre son un número par: dos, cuatro o las seis. Se arreglan de dos en dos, con dos que compartan lado: ponlas una delante y otra arriba a la derecha.',
          'Si solo quedan dos y son vértices opuestos, haz la secuencia con una de ellas y cualquier vecina: ahora las que fallan son la vecina y la opuesta, que sí comparten lado.',
        ],
        algoritmos: [
          { nombre: 'Girar dos esquinas', alg: FTO.girarEsquinas, diagrama: 'esquinas', texto: 'Da media vuelta a la de delante y a la de arriba a la derecha. Son dos ciclos de esquinas seguidos, uno con U y F y otro con L y R.', efecto: { mueveExacto: { esquinas: 2, 'triángulos': 12 } } },
        ],
      },
      {
        titulo: 'Triángulos',
        texto: [
          'Solo faltan los triángulos, y se meten de uno en uno. Elige una cara a la que le falten y ponla arriba (U); delante (F), otra de su mismo grupo que tenga un triángulo de ese color. Siempre se pueden tener así: las dos se tocan en el vértice que miras.',
          'Cada cara tiene un triángulo junto a cada vértice. La secuencia de la izquierda sube el de F de abajo a la izquierda, y saca de U el de arriba a la izquierda. La de la derecha es su espejo: sube el de abajo a la derecha y saca el de arriba a la derecha. El otro triángulo de detrás solo cambia de lado dentro de U.',
          'Prepara la secuencia con un giro de F, si hace falta, para poner abajo el triángulo que quieres subir, y otro de U para que el que sale no sea ya de su color. Haz la secuencia y deshaz esos giros, primero el último: aristas y esquinas vuelven a su sitio.',
          'Cada vez entra un triángulo bueno y no se estropea ninguno. Repite con las cuatro caras de un grupo y luego con las del otro. Es la parte larga, pero siempre es lo mismo; al principio, haz cada secuencia despacio y sin perder de vista el vértice de delante.',
        ],
        algoritmos: [
          { nombre: 'Subir por la izquierda', alg: FTO.trianguloIzquierda, diagrama: 'triángulos', texto: 'Tres triángulos en ciclo y nada más: el de F de abajo a la izquierda sube a U, a la derecha; el de ahí pasa a la izquierda, y el de la izquierda baja a F.', efecto: { mueveExacto: { 'triángulos': 3 } } },
          { nombre: 'Subir por la derecha', alg: FTO.trianguloDerecha, diagrama: 'triángulos', texto: 'El espejo: el de F de abajo a la derecha sube a U, a la izquierda; el de ahí pasa a la derecha, y el de la derecha baja a F.', efecto: { mueveExacto: { 'triángulos': 3 } } },
        ],
      },
    ],
  }],
  fuentes: [
    'Orden de las piezas (aristas, esquinas y centros) y resolución con conmutadores: Jaap Scherphuis, «Face-Turning Octahedron», jaapsch.net.',
    'Método de principiantes en ese orden, con U F U\' F\' para las esquinas y la misma secuencia para girarlas: curso del FTO de StrefaKostek.pl.',
    'Los demás algoritmos se han buscado y comprobado en la app; también, que el método llega siempre al final.',
    'Notación y forma de sujetarlo: Reglamento de la WCA de 2027 (4d6 y 12f).',
    'Para ir más rápido: el método Bencisco, de Ben Streeter, el más conocido; pide más intuición con los triángulos.',
  ],
};
