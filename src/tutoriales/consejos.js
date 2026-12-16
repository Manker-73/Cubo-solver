// @ts-check
// Consejos de resolución (sesión «Tutorials») para los puzzles sin método propio en la app: vendados, cuboides, shape
// mods y el Clover Cube. No son guías paso a paso: en qué se diferencian de un cubo normal, por dónde empezar, qué
// buscar, qué herramientas usar (con un ejemplo en la notación de ese puzzle, comprobado en tests/tutoriales.test.mjs)
// y los errores típicos. Textos propios.

/** @import { Tutorial } from '../core/tipos.js' */

/** Bloque de ejemplo de los vendados: un 2x2x2 pegado en la esquina de arriba a la derecha delante. */
const BLOQUE_2x2x2 = [['UFR', 'UF', 'UR', 'FR', 'U', 'F', 'R']];

/** @type {Tutorial} */
export const CONSEJOS_VENDADOS = {
  id: 'bandaged',
  nombre: 'Cubos vendados',
  tipo: 'consejos',
  puzzle: '3x3',
  herramienta: '#/bandaged',
  resumen: 'Piezas pegadas entre sí: hay giros que no se pueden hacer y dependen de dónde estén los bloques. Primero la forma, después los colores.',
  partes: [{
    titulo: 'Consejos',
    etapas: [
      {
        titulo: 'En qué se diferencia',
        texto: [
          'Un giro solo se puede hacer si ningún bloque cruza el corte de esa capa. Como los bloques se mueven con el puzzle, los giros que puedes hacer cambian según dónde estén: un mismo algoritmo puede funcionar en un sitio y bloquearse en otro.',
          'Por dentro sigue siendo un 3x3 (o un 4x4, un 5x5): las piezas son las mismas y las reglas de paridad también. Lo que cambia es el camino.',
        ],
      },
      {
        titulo: 'Por dónde empezar',
        texto: [
          'Primero la forma: devuelve los bloques a su sitio, aunque los colores estén mal. Con los bloques colocados suele haber más giros libres, y desde ahí se arregla el resto.',
          'Mira qué caras se pueden girar en el resuelto: esas son tus herramientas. Con el bloque 2x2x2 del ejemplo solo giran las caras de abajo, izquierda y detrás, y todo lo demás se hace con ellas.',
        ],
      },
      {
        titulo: 'Qué buscar',
        texto: [
          'Algoritmos hechos solo con giros libres: no tocan los bloques y se pueden repetir sin miedo. Busca también parejas de giros que, combinados, muevan pocas piezas.',
          'Si una pieza está en una zona a la que no llegan los giros libres, primero llévala a una que sí (y apunta cómo, para deshacerlo).',
        ],
      },
      {
        titulo: 'Herramientas',
        texto: [
          'Un conmutador (A B A\' B\') mueve pocas piezas: las que tocan a la vez A y B. Con el bloque 2x2x2, L D L\' D\' cambia tres aristas y cuatro esquinas.',
          'Un conjugado (S X S\') usa un giro de preparación S para llevar las piezas a donde actúa X y después lo deshace: B L D L\' D\' B\' hace lo mismo que el conmutador, pero en otras piezas.',
        ],
        algoritmos: [
          { nombre: 'Conmutador', alg: "L D L' D'", texto: 'Con el bloque 2x2x2: cambia cuatro esquinas y tres aristas, y todos sus giros se pueden hacer con el bloque en su sitio.', efecto: { bloques: BLOQUE_2x2x2, cambia: { esquinas: 4, aristas: 3 } }, inicio: 'resuelto' },
          { nombre: 'Conjugado', alg: "B L D L' D' B'", texto: 'El mismo conmutador preparado con B: actúa sobre otras piezas, y el bloque sigue sin moverse.', efecto: { bloques: BLOQUE_2x2x2, cambia: { esquinas: 4, aristas: 3 } }, inicio: 'resuelto' },
        ],
      },
      {
        titulo: 'Paridades',
        texto: [
          'Las de siempre: en un 3x3 vendado no puedes dejar dos aristas cambiadas solas, ni una esquina girada sola. Si te pasa, hay un error antes (o el estado no es alcanzable: la herramienta lo comprueba).',
          'En el 4x4 y el 5x5 vendados aparecen las paridades de esos cubos, y con bloques los algoritmos de siempre pueden no estar permitidos: la herramienta te dice si un estado se puede resolver.',
        ],
      },
      {
        titulo: 'Errores típicos',
        texto: [
          'Aprender un algoritmo de memoria sin mirar dónde están los bloques: a mitad se bloquea y hay que deshacerlo.',
          'Empezar por los colores: con la forma mal, casi todo está bloqueado.',
          'Prueba tus propios bloques en la herramienta: dibújalos, mézclalos y mira la solución con giros legales.',
        ],
      },
    ],
  }],
  fuentes: ['Conmutadores y conjugados: técnicas generales de la teoría de grupos aplicada a los puzzles.', 'Bandaged Cube Explorer (Andreas Nortmann), de donde vienen las firmas de los cubos vendados de la herramienta.'],
};

/** @type {Tutorial} */
export const CONSEJOS_CUBOIDES = {
  id: 'cuboids',
  nombre: 'Cuboides',
  tipo: 'consejos',
  puzzle: '3x3x2',
  herramienta: '#/cuboids',
  resumen: 'Prismas cuyas caras no cuadradas solo giran media vuelta: menos movimientos, sin piezas volteadas, y casi todo se reduce a colocar.',
  notacion: {
    texto: [
      'Como en el cubo: U, D, R, L, F y B. Las caras cuadradas giran cuartos de vuelta (U, U\', U2); las que no lo son, solo media vuelta (R2, F2…). En el Floppy (3x3x1), cada letra ya es la media vuelta.',
      'En los dibujos, el Domino (3x3x2).',
    ],
    giros: ['U', 'R2', 'F2', 'D'],
  },
  partes: [{
    titulo: 'Consejos',
    etapas: [
      {
        titulo: 'En qué se diferencia',
        texto: [
          'Una media vuelta no cambia la orientación de las piezas, así que en el Domino y en la Tower no hay aristas volteadas ni esquinas giradas: solo hay que colocarlas.',
          'Hay muy pocos estados comparados con un 3x3 (el Floppy, apenas unos cientos), y la herramienta da siempre la solución más corta.',
        ],
      },
      {
        titulo: 'Por dónde empezar',
        texto: [
          'En el Domino y la Tower, primero separa los colores: cada pieza a la capa de su color (arriba o abajo). Después coloca cada capa.',
          'En el Floppy, empieza por las aristas (las de en medio de cada lado) y termina con las esquinas.',
        ],
      },
      {
        titulo: 'Qué buscar',
        texto: [
          'Las piezas que comparten dos medias vueltas: alternar dos caras vecinas las mueve en ciclos cortos. Busca algoritmos que solo cambien dos o tres piezas y úsalos al final.',
        ],
      },
      {
        titulo: 'Herramientas',
        texto: [
          'Alternar dos medias vueltas es el conmutador de los cuboides: en el Floppy, R F R F mueve tres esquinas en ciclo, y repetir F R tres veces voltea dos aristas sin tocar nada más.',
          'En el Domino, (R2 U2) tres veces intercambia dos aristas de la capa de arriba; en la Tower, intercambia dos piezas de la capa del medio.',
        ],
        algoritmos: [
          { nombre: 'Tres esquinas (Floppy)', alg: 'R F R F', texto: 'Tres esquinas del Floppy en ciclo.', efecto: { cambia: { esquinas: 3 } }, puzzle: '3x3x1', inicio: 'resuelto' },
          { nombre: 'Voltear dos aristas (Floppy)', alg: 'F R F R F R', texto: 'Voltea dos aristas del Floppy sin moverlas de sitio.', efecto: { cambia: { aristas: 2 }, soloGiran: true }, puzzle: '3x3x1', inicio: 'resuelto' },
          { nombre: 'Dos aristas (Domino)', alg: 'R2 U2 R2 U2 R2 U2', texto: 'Intercambia dos aristas de arriba del Domino; nada más cambia.', efecto: { cambia: { aristas: 2 }, respeta: ['D'] }, inicio: 'resuelto' },
          { nombre: 'Dos piezas del medio (Tower)', alg: 'R2 U2 R2 U2 R2 U2', texto: 'En la Tower (2x2x3), intercambia dos piezas de la capa del medio.', efecto: { cambia: { aristas: 2 }, respeta: ['U', 'D'] }, puzzle: '2x2x3', inicio: 'resuelto' },
        ],
      },
      {
        titulo: 'Paridades',
        texto: [
          'En el Domino y la Tower, un cuarto de vuelta de U o D mueve las piezas de esa capa en un ciclo de cuatro, así que pueden quedar dos piezas cambiadas solas, algo imposible en un 3x3. No es un error: se arregla con algoritmos como los de arriba.',
          'El Super Floppy cambia de forma con sus giros de 90°: primero devuélvelo a la forma de cuadrado, como el Square-1.',
        ],
      },
      {
        titulo: 'Errores típicos',
        texto: [
          'Girar un cuarto de vuelta una cara rectangular: no se puede (el puzzle se bloquea o se deforma).',
          'Buscar orientaciones donde no las hay: en el Domino y la Tower todo es colocar.',
        ],
      },
    ],
  }],
  fuentes: ['Algoritmos de alternar dos medias vueltas, comprobados sobre el modelo de cada cuboide de la app.'],
};

/** @type {Tutorial} */
export const CONSEJOS_SHAPEMODS = {
  id: 'shapemods',
  nombre: 'Shape mods',
  tipo: 'consejos',
  puzzle: 'axis',
  herramienta: '#/shapemods',
  resumen: 'Un 3x3 por dentro con otra forma por fuera: los algoritmos del 3x3 sirven, pero hay que reconocer las piezas por su forma y vigilar los centros.',
  notacion: {
    texto: ['La del 3x3: U, D, R, L, F y B, con \' y 2. En los dibujos, el Axis Cube.'],
    giros: ['R', 'U', 'F'],
  },
  partes: [{
    titulo: 'Consejos',
    etapas: [
      {
        titulo: 'En qué se diferencia',
        texto: [
          'El mecanismo es el de un 3x3, así que todo lo del 3x3 vale. Lo que cambia es cómo se ven las piezas: en el Mirror Blocks y el Ghost Cube (de un color) solo se distinguen por su forma; en Fisher, Windmill y Axis, la forma de las caras deja de ser un cuadrado y las piezas no están donde esperas.',
          'Algunos centros dejan ver su orientación (como en un «supercubo»): un cubo puede tener todas las piezas bien y un centro girado.',
        ],
      },
      {
        titulo: 'Por dónde empezar',
        texto: [
          'Identifica los centros: son las piezas que no cambian de sitio. En el Fisher y el Windmill, algunos centros no parecen centros por la forma del cubo.',
          'Después, resuelve como un 3x3 por capas, buscando cada pieza por su forma y sus colores, no por dónde está.',
        ],
      },
      {
        titulo: 'Qué buscar',
        texto: [
          'Que la forma encaje con sus vecinas: en el Mirror Blocks, cada capa tiene un grosor distinto y una pieza bien colocada deja las caras planas.',
          'Al final, mira los centros que tienen orientación: si alguno está girado media vuelta, usa el algoritmo de centros.',
        ],
      },
      {
        titulo: 'Herramientas',
        texto: [
          'Los algoritmos del 3x3 hacen lo mismo en un shape mod. Para los centros, un algoritmo de supercubo: gira el centro de arriba media vuelta y lo deja todo lo demás igual.',
        ],
        algoritmos: [
          { nombre: 'Girar el centro de arriba', alg: "U R L U2 R' L' U R L U2 R' L'", texto: 'Gira media vuelta el centro de arriba del Axis Cube; nada más cambia (dos veces seguidas, todo vuelve a su sitio).', efecto: { centros: { veces: 2 } }, inicio: 'resuelto' },
        ],
      },
      {
        titulo: 'Paridades',
        texto: [
          'No hay paridades nuevas: si quedan dos aristas cambiadas solas, es que dos piezas que parecían iguales no lo eran (en los de un color pasa a menudo). Si un centro queda girado un cuarto de vuelta, hay algo mal en otro sitio: el giro de centros es de media vuelta.',
        ],
      },
      {
        titulo: 'Errores típicos',
        texto: [
          'Confiar en los colores en un shape mod de un color: lo que manda es la forma.',
          'Olvidar los centros hasta el final y tener que deshacer la última capa para girarlos.',
        ],
      },
    ],
  }],
  fuentes: ['Algoritmo de centros de supercubo (U R L U2 R\' L\', dos veces) de uso común, comprobado en el Axis Cube de la app.'],
};

/** @type {Tutorial} */
export const CONSEJOS_CLOVER = {
  id: 'clover',
  nombre: 'Clover Cube',
  tipo: 'consejos',
  puzzle: 'clover',
  herramienta: '#/others/clover',
  resumen: 'Gira por las aristas, media vuelta cada vez, con cortes curvos: pétalos que solo van a seis sitios y hojas que solo se voltean.',
  notacion: {
    texto: [
      'Cada giro es una media vuelta alrededor de una arista, nombrada por sus dos caras: UF, UR, DB… (sin \' ni 2: media vuelta es igual en los dos sentidos).',
    ],
    giros: ['UF', 'UR', 'DB'],
  },
  partes: [{
    titulo: 'Consejos',
    etapas: [
      {
        titulo: 'En qué se diferencia',
        texto: [
          'Tiene dos tipos de piezas: 24 pétalos, en cuatro grupos de seis que nunca se mezclan, y 12 hojas en las aristas, que no cambian de sitio: solo se voltean.',
          'Cada giro es su propio contrario (dos medias vueltas lo dejan igual), así que deshacer es repetir al revés.',
        ],
      },
      {
        titulo: 'Por dónde empezar',
        texto: [
          'Por los pétalos, grupo a grupo: un pétalo solo puede ir a seis sitios, así que basta con buscarlo entre ellos. Las hojas, al final.',
        ],
      },
      {
        titulo: 'Qué buscar',
        texto: [
          'Dos giros vecinos (que comparten una cara) alternados mueven muy pocas piezas: es el conmutador del Clover. Un giro de preparación antes y su repetición después lo llevan a otras piezas.',
        ],
      },
      {
        titulo: 'Herramientas',
        texto: [
          'UF UR UF UR es un conmutador (cada giro es su contrario): mueve tres pétalos en ciclo y no toca ninguna hoja. Con UB antes y después (un conjugado), mueve otros tres.',
        ],
        algoritmos: [
          { nombre: 'Tres pétalos', alg: 'UF UR UF UR', texto: 'Tres pétalos en ciclo; las hojas no cambian. Tres veces seguidas, todo vuelve.', efecto: { cambia: { pétalos: 3 }, orden: 3 }, inicio: 'resuelto' },
          { nombre: 'Tres pétalos (conjugado)', alg: 'UB UF UR UF UR UB', texto: 'El mismo conmutador preparado con UB: otros tres pétalos.', efecto: { cambia: { pétalos: 3 } }, inicio: 'resuelto' },
        ],
      },
      {
        titulo: 'Paridades',
        texto: [
          'Las hojas no se pueden voltear como quieras: en cada grupo de pétalos, la paridad de su colocación es la de las hojas volteadas que lo tocan. Por eso no puede quedar una hoja volteada sola con todo lo demás bien: si te pasa, hay un error en otro sitio.',
        ],
      },
      {
        titulo: 'Errores típicos',
        texto: [
          'Buscar un pétalo fuera de su grupo: no puede estar ahí.',
          'Intentar giros a medias (jumbling): la app modela el Clover sin ellos, solo con medias vueltas completas.',
        ],
      },
    ],
  }],
  fuentes: ['Grupo del Clover sin jumbling (6!⁴·2⁸), calculado en la app con Schreier–Sims (noche 19).'],
};

export const CONSEJOS = [CONSEJOS_VENDADOS, CONSEJOS_CUBOIDES, CONSEJOS_SHAPEMODS, CONSEJOS_CLOVER];
