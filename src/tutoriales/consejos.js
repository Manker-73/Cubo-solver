// @ts-check
// Consejos de resolución (sesión «Tutorials») para los puzzles sin método propio en la app: vendados, cuboides, shape
// mods y el Clover Cube. No son guías paso a paso: en qué se diferencian de un cubo normal, por dónde empezar, qué
// buscar, qué herramientas usar (con un ejemplo en la notación de ese puzzle, comprobado en tests/tutoriales.test.mjs)
// y los errores típicos. Textos propios.

/** @import { Tutorial } from '../core/tipos.js' */

/** Bloque de ejemplo de los vendados: un 2x2x2 pegado en la esquina de arriba a la derecha delante. */
const BLOQUE_2x2x2 = [['UFR', 'UF', 'UR', 'FR', 'U', 'F', 'R']];
/** La barra (3x1x1: esquina, arista y esquina) en su sitio cómodo: abajo a la izquierda, como en la guía de Jaap. */
export const BARRA = [['DFL', 'DL', 'DBL']];
/** Otros vendados sencillos (los mismos que los ejemplos de Bandaged Cubes). */
export const PAREJA = [['UFR', 'UF']];
export const BLOQUE_1x2x2 = [['UFR', 'UF', 'UR', 'U']];
export const DOS_BARRAS = [['UFL', 'UF', 'UFR'], ['DBL', 'DB', 'DBR']];

/** @type {Tutorial} */
export const CONSEJOS_VENDADOS = {
  id: 'bandaged',
  nombre: 'Cubos bandaged',
  tipo: 'consejos',
  puzzle: '3x3',
  herramienta: '#/bandaged',
  resumen: 'Piezas pegadas entre sí: hay giros que no se pueden hacer y dependen de dónde estén los bloques. Primero la forma, después los colores. Con ejemplos para una barra 3x1x1 y otros bandaged sencillos, y conmutadores y conjugados buscados para tus bloques.',
  conTuCubo: true,
  notacion: {
    texto: [
      'La del 3x3: U arriba, D abajo, R derecha, L izquierda, F delante y B detrás. La letra sola es un cuarto de vuelta en sentido horario, mirando esa cara de frente; con apóstrofo (R\'), al revés; con un 2 (R2), media vuelta.',
      'En los dibujos, un 3x3 sin bloques: con los tuyos, algunos giros no se podrán hacer.',
    ],
    giros: ['R', "R'", 'R2', 'U', "U'", 'U2', 'L', 'F', 'D', 'B'],
    otros: [{ titulo: 'Los demás giros de los algoritmos', plegado: true, giros: ["L'", 'L2', "F'", 'F2', "D'", 'D2', "B'", 'B2'] }],
  },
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
          'Las de siempre: en un 3x3 bandaged no puedes dejar dos aristas cambiadas solas, ni una esquina girada sola. Si te pasa, hay un error antes (o el estado no es alcanzable: la herramienta lo comprueba).',
          'En el 4x4 y el 5x5 bandaged aparecen las paridades de esos cubos, y con bloques los algoritmos de siempre pueden no estar permitidos: la herramienta te dice si un estado se puede resolver.',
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
  }, {
    titulo: 'Un 3x3 con una barra (3x1x1)',
    texto: [
      'Tres piezas pegadas en fila (esquina, arista y esquina) a lo largo de una arista del cubo. No tiene un nombre comercial propio: Jaap Scherphuis lo llama «bandaged cube» con una pieza de 1x1x3, y en las listas de cubos bandaged de la comunidad aparece como «1x1x3 Block».',
      'No es el «Siamese Cubes» de Tony Fischer, que son dos cubos unidos por una arista que comparten tres piezas (según Jaap, Ideal lo vendió en 1983 como «Rubik\'s Mate»). Pero cada una de sus dos mitades es exactamente este puzzle: lo de aquí sirve para las dos.',
    ],
    etapas: [
      {
        titulo: 'Qué giros bloquea',
        texto: [
          'Un giro se bloquea si su capa corta la barra. Si la barra está en la arista entre dos caras, las caras de sus dos extremos no pueden girar; las dos caras que la contienen sí giran, pero se la llevan con ellas; y las dos caras opuestas a esas giran libres, sin tocarla.',
          'Con la barra abajo a la izquierda (en DL, entre la cara de abajo y la izquierda): F y B están bloqueados; D y L giran llevándose la barra; U y R giran sin tocarla.',
        ],
      },
      {
        titulo: 'Ponla en un sitio cómodo',
        texto: [
          'Antes de nada, lleva la barra abajo a la izquierda, a DL, como en la guía de Jaap. Desde cualquier arista se llega girando las caras que la contienen. Ahí U y R quedan libres: todo lo que hagas solo con U y R deja la barra quieta.',
          'La barra puede estar en su sitio pero al revés (con sus dos esquinas cambiadas). Arréglalo al principio con el algoritmo de abajo: en total la barra tiene 24 posiciones, y ninguna está a más de 3 giros de la suya.',
        ],
        algoritmos: [
          { nombre: 'Dar la vuelta a la barra', alg: "L' F' D'", texto: 'Desde la barra al revés en su sitio, la deja bien. Desordena otras piezas: hazlo antes de resolver nada.', efecto: { bloques: BARRA, bloqueAlReves: true } },
        ],
      },
      {
        titulo: 'Estrategia',
        texto: [
          'Primero la barra (en DL y del derecho). Después, alrededor de ella, las capas de abajo y de la izquierda: la barra ya es casi una fila de cada una. Usa U y R para traer las piezas, y D o L solo si luego devuelves la barra a su sitio.',
          'Al final quedan las capas de arriba y de la derecha, que se mueven con U y R sin tocar la barra. Lo que no salga solo con U y R (esquinas giradas, piezas lejos), con los conmutadores de abajo.',
          'Ojo con las esquinas: con la barra quieta, las seis esquinas sueltas solo se pueden colocar de 120 maneras (en un 3x3, de 720). No existe ningún algoritmo que mueva solo tres esquinas: lo mínimo es cambiar dos parejas. Colócalas pronto y deja las aristas para el final.',
        ],
      },
      {
        titulo: 'Conmutadores y conjugados',
        texto: [
          'Un conmutador hecho solo con U y R nunca toca la barra. Si necesitas otra cara, saca la barra y devuélvela dentro de la primera parte (A): al deshacer A, la barra vuelve sola.',
          'Un conjugado (S, el algoritmo y S al revés) lleva otras piezas a donde actúa el algoritmo. Si S no rompe la barra, deshacerlo tampoco.',
        ],
        algoritmos: [
          { nombre: 'Tres aristas (conmutador)', alg: "R U R' U2 R2 U2 R U' R' U' R2 U", texto: "A = R U R' U' y B = U' R2 U, escritos seguidos y simplificados. Mueve en ciclo la arista de arriba detrás y las dos de la derecha de la capa del medio. Solo usa U y R.", efecto: { bloques: BARRA, cambia: { aristas: 3 }, piezas: ['UB', 'RF', 'RB'], orden: 3 } },
          { nombre: 'Dos parejas de esquinas', alg: "R U R' U' R U R' U' R U R' U'", texto: "El conmutador R U R' U' tres veces: las aristas vuelven a su sitio y quedan cambiadas dos parejas de esquinas (las dos de arriba detrás, y la de arriba delante a la derecha con la de debajo de ella).", efecto: { bloques: BARRA, cambia: { esquinas: 4 }, piezas: ['UBL', 'UBR', 'UFR', 'DFR'], orden: 2 } },
          { nombre: 'Girar dos esquinas', alg: "L' F D2 F' L U2 L' F D2 F' L U2", texto: "A = L' F D2 F' L y B = U2. En A, L' pone la barra de pie en la cara de delante, F se la lleva, y al final todo vuelve: la barra acaba en su sitio. Gira dos esquinas de arriba en diagonal, una en cada sentido, sin moverlas.", efecto: { bloques: BARRA, cambia: { esquinas: 2 }, soloGiran: true, piezas: ['UBL', 'UFR'], orden: 3 } },
          { nombre: 'Conjugado: dos esquinas vecinas', alg: "R' L' F D2 F' L U2 L' F D2 F' L U2 R", texto: "S = R' lleva la esquina de arriba detrás a la derecha a donde gira el conmutador anterior, y R la devuelve. Ahora giran las dos esquinas de arriba detrás, no las de la diagonal.", efecto: { bloques: BARRA, cambia: { esquinas: 2 }, soloGiran: true, piezas: ['UBL', 'UBR'], orden: 3 } },
          { nombre: 'Tres aristas de arriba', alg: "R U' R U R U R U' R' U' R2", texto: 'No es un conmutador, pero solo usa U y R: la permutación de tres aristas de la última capa del 3x3 vale tal cual.', efecto: { bloques: BARRA, cambia: { aristas: 3 }, piezas: ['UL', 'UR', 'UF'], capa: 'U', orden: 3 } },
        ],
      },
      {
        titulo: 'Si la barra estorba',
        texto: [
          'Si lo que necesitas usa una cara bloqueada, o una que se lleva la barra a mitad del algoritmo, mueve la barra con un giro, haz el algoritmo y deshaz ese giro: es un conjugado.',
          "Por ejemplo, el de las dos parejas de esquinas en espejo (L' U' L U tres veces) no se puede hacer con la barra abajo a la izquierda: L' la pone de pie y entonces U está bloqueado. Con D2 antes, la barra pasa a la derecha, L queda libre, y D2 al final la devuelve.",
          'Si la barra está en su sitio pero al revés, no sigas con otra cosa: dale la vuelta primero.',
        ],
        algoritmos: [
          { nombre: 'Apartar la barra con D2', alg: "D2 L' U' L U L' U' L U L' U' L U D2", texto: 'D2 lleva la barra abajo a la derecha; en medio, el conmutador con L cambia dos parejas de esquinas; D2 la devuelve.', efecto: { bloques: BARRA, cambia: { esquinas: 4 }, piezas: ['UBL', 'UBR', 'UFL', 'DBR'], orden: 2 } },
        ],
      },
    ],
  }, {
    titulo: 'Otros bandaged sencillos',
    texto: ['La misma idea con otros bloques pequeños: mira qué caras quedan libres y aparta el bloque con un giro cuando estorbe. Son los ejemplos de la herramienta.'],
    etapas: [
      {
        titulo: 'Una pareja (1x1x2)',
        texto: [
          'Una esquina y una arista pegadas, arriba delante a la derecha. Solo bloquea R, cuya capa corta la pareja; U y F se la llevan, y las demás giran libres.',
          'Casi todo lo del 3x3 vale: si un algoritmo necesita R, gira antes U para apartar la pareja y deshazlo después.',
        ],
        algoritmos: [
          { nombre: 'Tres esquinas', alg: "L' U R U' L U R' U'", texto: 'Un conmutador clásico: cada U aparta la pareja justo antes de girar R, y la U siguiente la vuelve a poner. Tres esquinas de arriba en ciclo.', efecto: { bloques: PAREJA, cambia: { esquinas: 3 }, piezas: ['UBL', 'UBR', 'UFL'], orden: 3 } },
          { nombre: 'Tres aristas del medio', alg: 'U2 F2 U2 L2 U2 F2 U2 L2', texto: 'Solo medias vueltas y nada de R: tres aristas de la capa del medio en ciclo.', efecto: { bloques: PAREJA, cambia: { aristas: 3 }, piezas: ['FR', 'FL', 'BL'], orden: 3 } },
        ],
      },
      {
        titulo: 'Un bloque 1x2x2',
        texto: [
          'Cuatro piezas de arriba pegadas: la esquina de delante a la derecha, sus dos aristas y el centro. Bloquea R y F. Con U el bloque gira entero, y las otras tres caras giran libres.',
          'Como el bloque está en la capa de arriba, un giro de U lo aparta de R (o de F): así se usan esas caras.',
        ],
        algoritmos: [
          { nombre: 'Tres esquinas de arriba', alg: "U R U' L' U R' U' L", texto: 'Empieza con U para dejar R libre. Tres esquinas de arriba en ciclo, y el bloque vuelve a su sitio.', efecto: { bloques: BLOQUE_1x2x2, cambia: { esquinas: 3 }, piezas: ['UBL', 'UBR', 'UFL'], orden: 3 } },
        ],
      },
      {
        titulo: 'Dos barras (3x1x1)',
        texto: [
          'Una barra arriba delante y otra abajo detrás. R y L cortan las dos, así que están bloqueados; U y F se llevan la de arriba, y D y B la de abajo.',
          "Para usar R hay que mover las dos barras: U aparta la de arriba, y D' mete la de abajo entera en la capa R, que ya no la parte: R2 se la lleva consigo.",
        ],
        algoritmos: [
          { nombre: 'Tres aristas del medio', alg: "U D' R2 U' D F2 D' U R2 D U' F2", texto: "A = U D' R2 U' D y B = F2. Al acabar A, la barra de abajo está en otro sitio (arriba detrás): vuelve al suyo cuando se deshace A, en la segunda mitad. Tres aristas de la capa del medio en ciclo.", efecto: { bloques: DOS_BARRAS, cambia: { aristas: 3 }, piezas: ['FR', 'BR', 'FL'], orden: 3 } },
        ],
      },
    ],
  }],
  fuentes: ['Conmutadores y conjugados: técnicas generales de la teoría de grupos aplicada a los puzzles.', 'Bandaged Cube Explorer (Andreas Nortmann), de donde vienen las firmas de los cubos bandaged de la herramienta.', 'Jaap Scherphuis, «Bandaged Rubik\'s Cube / Siamese Cubes» (jaapsch.net/puzzles/siamese.htm): el cubo con una pieza de 1x1x3, la barra abajo a la izquierda y el Siamese Cubes de Tony Fischer.', 'Las 120 colocaciones de las esquinas con la barra, las 24 posiciones de la barra y todos los ejemplos: calculados y comprobados en la app (Schreier–Sims y el modelo de los bandaged).', '«Con tu cubo»: los algoritmos se buscan en tu navegador para tus bloques (conmutadores [A, B], conjugados [S: X] y, si no hay ninguno corto, el grupo de las secuencias que conservan la forma dice si existen).'],
};

/** @type {Tutorial} */
export const CONSEJOS_CUBOIDES = {
  id: 'cuboids',
  nombre: 'Cuboides',
  tipo: 'consejos',
  puzzle: '3x3x2',
  herramienta: '#/cuboides',
  resumen: 'Prismas cuyas caras no cuadradas solo giran media vuelta: menos movimientos, sin piezas volteadas, y casi todo se reduce a colocar.',
  notacion: {
    texto: [
      'Como en el cubo: U, D, R, L, F y B. Las caras cuadradas giran cuartos de vuelta (U, U\', U2); las que no lo son, solo media vuelta (R2, F2…). En el Floppy (3x3x1), cada letra ya es la media vuelta.',
      'En los primeros dibujos, el Domino (3x3x2).',
    ],
    giros: ['U', "U'", 'U2', 'D', 'R2', 'L2', 'F2', 'B2'],
    otros: [
      { titulo: 'En el Floppy (3x3x1)', puzzle: '3x3x1', giros: ['R', 'L', 'F', 'B'] },
      { titulo: 'En la Tower (2x2x3)', puzzle: '2x2x3', giros: ['U', "U'", 'U2', 'R2', 'F2'] },
    ],
  },
  partes: [{
    titulo: 'Consejos',
    etapas: [
      {
        titulo: 'En qué se diferencia',
        texto: [
          'Una media vuelta no cambia la orientación de las piezas, así que en el Domino y en la Tower no hay aristas volteadas ni esquinas giradas: solo hay que colocarlas.',
          'Los pequeños tienen muy pocos estados comparados con un 3x3 (el Floppy, apenas unos cientos), y la herramienta da siempre la solución más corta (en el 3x3x4 y el 3x3x5, mucho más grandes, una corta pero no siempre la mínima).',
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
          'El Super Floppy cambia de forma con sus giros de 90°: primero devuélvelo a la forma de cuadrado, como el Square-1. Un lado que se queda sin esquinas no gira; en el Super Floppy V2 giran siempre los cuatro.',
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
    giros: ['R', "R'", 'U', "U'", 'U2', 'F', 'L', 'D', 'B'],
    otros: [{ titulo: 'Los demás giros de los algoritmos', plegado: true, giros: ["F'", "L'", "D'", "B'"] }],
  },
  partes: [{
    titulo: 'Consejos',
    etapas: [
      {
        titulo: 'En qué se diferencia',
        texto: [
          'El mecanismo es el de un 3x3, así que todo lo del 3x3 vale. Lo que cambia es cómo se ven las piezas: en el Mirror Blocks (de un color) solo se distinguen por su forma; en Fisher, Windmill y Axis, la forma de las caras deja de ser un cuadrado y las piezas no están donde esperas. El Mastermorphix es un 3x3 con forma de tetraedro y cuatro colores; el Pyramorphix, un 2x2 con esa misma forma. El Puppet Cube V2 tiene sus propios consejos, porque sus bloques chocan.',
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
          'Al final, mira los centros que tienen orientación: si queda alguno girado con todo lo demás bien, usa los algoritmos de centros.',
        ],
      },
      {
        titulo: 'Herramientas',
        texto: [
          'Los algoritmos del 3x3 hacen lo mismo en un shape mod. Para los centros, algoritmos de supercubo: uno gira media vuelta el centro de arriba y el otro, un cuarto de vuelta dos centros a la vez; todo lo demás se queda igual. En el Fisher y el Windmill, el giro de los centros de arriba y abajo no se ve: para girar otro, ponlo arriba girando el cubo entero.',
        ],
        algoritmos: [
          { nombre: 'Girar el centro de arriba', alg: "U R L U2 R' L' U R L U2 R' L'", texto: 'Gira media vuelta el centro de arriba del Axis Cube; nada más cambia (dos veces seguidas, todo vuelve a su sitio).', efecto: { centros: { veces: 2 } }, inicio: 'resuelto' },
          { nombre: 'Girar dos centros un cuarto de vuelta', alg: "R L' F B' U D' R D U' B F' L R' U'", texto: 'Gira un cuarto de vuelta el centro de arriba y el de la derecha, cada uno en un sentido; nada más cambia (cuatro veces seguidas, todo vuelve a su sitio).', efecto: { centros: { veces: 4 } }, inicio: 'resuelto' },
        ],
      },
      {
        titulo: 'Paridades',
        texto: [
          'No hay paridades nuevas: si quedan dos aristas cambiadas solas, es que dos piezas que parecían iguales no lo eran (en los de un color pasa a menudo). Los centros girados un cuarto de vuelta no son un error: van de dos en dos (la suma de los giros de los seis siempre es un número par de cuartos), aunque en el Fisher y el Windmill puede verse uno solo, porque los de arriba y abajo no enseñan su giro.',
          'Los tetraedros sí tienen sorpresas, porque hay cosas que no se ven: el giro de las piezas del centro de cada cara y, en el Mastermorphix, cuál es cuál de las tres aristas de un mismo color. Por eso puede quedar una sola punta girada o, en el Mastermorphix, dos aristas de distinto color cambiadas solas; en el Pyramorphix, también dos piezas cualesquiera cambiadas.',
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
  herramienta: '#/otros/clover',
  resumen: 'Gira por las aristas, media vuelta cada vez, con cortes curvos: pétalos que solo van a seis sitios y hojas que solo se voltean.',
  notacion: {
    texto: [
      'Cada giro es una media vuelta alrededor de una arista, nombrada por sus dos caras: UF, UR, DB… (sin \' ni 2: media vuelta es igual en los dos sentidos).',
    ],
    giros: ['UF', 'UR', 'UB', 'UL', 'FR', 'DF', 'DB'],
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
          'Mezclar con giros a medias (jumbling) y buscarlo en «Clover Cube», que solo hace medias vueltas completas: para eso está «Clover Cube con jumbling», también en Otros.',
        ],
      },
    ],
  }],
  fuentes: ['Grupo del Clover sin jumbling (6!⁴·2⁸), calculado en la app con Schreier–Sims (noche 19).'],
};

/** @type {Tutorial} */
export const CONSEJOS_TIME_MACHINE = {
  id: 'time-machine',
  nombre: 'Time Machine',
  tipo: 'consejos',
  puzzle: 'time-machine',
  herramienta: '#/otros/time-machine',
  resumen: 'Un 2x2 con un dial de 12 sectores en cada cara: primero las esquinas, como en un 2x2, y después los colores de los diales, sin mover ya ninguna esquina.',
  notacion: {
    texto: [
      'En mayúscula, las capas, como en un 2x2 (el dial de la cara va con ella). En minúscula, solo el dial de esa cara, sin mover las esquinas.',
      'El número de un dial dice cuántos sectores gira, de 30° cada uno; sin número es uno. El apóstrofo, en sentido antihorario mirando esa cara de frente: f es el dial de delante 30° en sentido horario; f3\', 90° en sentido antihorario; f6, media vuelta.',
    ],
    giros: ['U', 'R', 'F', 'D', 'L', 'B', 'u', 'r', 'f', 'd', 'l', 'b'],
    otros: [{ titulo: 'Los demás giros de los algoritmos', plegado: true, giros: ["U'", 'U2', "r'", "f'", 'f3'] }],
  },
  partes: [{
    titulo: 'Consejos',
    etapas: [
      {
        titulo: 'En qué se diferencia de un 2x2',
        texto: [
          'Cada capa que giras se lleva su dial entero y, además, pasa medio dial (6 sectores) de cada una de las cuatro caras de alrededor a la siguiente. Así se mezclan los colores de los diales.',
          'Los 12 sectores de un color son iguales: da igual cuál va en cada sitio, solo cuenta que el dial quede de un color.',
          'Los cortes de los sectores siempre coinciden con los de las capas si los diales giran de 30° en 30°, así que ningún giro se bloquea.',
        ],
      },
      {
        titulo: 'El orden recomendado',
        texto: [
          'Primero las esquinas, con el método que ya uses para el 2x2 y sin mirar los diales. Después, los diales.',
          'Así cada color de dial ya tiene su cara: la de sus esquinas. Girar un dial no mueve las esquinas, y una capa que se gira y se deshace, tampoco.',
          'Completa los diales de uno en uno; mientras quedan varios por hacer, intercambia muchos sectores a la vez. Cuando cinco están completos, el sexto también lo está.',
        ],
      },
      {
        titulo: 'Pasar sectores de un dial a otro',
        texto: [
          'Gira una capa, gira un dial de alrededor y deshaz la capa. Al girar la capa, el medio dial de cada cara pasa a la siguiente; al girar entonces un dial, unos sectores salen de ese medio y entran otros en su lugar, y al deshacer cada medio vuelve a su cara con los que le han tocado.',
          'Los sectores que se cambian son los que están al lado del corte entre las dos capas. Para elegir cuáles, coloca antes cada dial con sus propios giros.',
          'Junta varios sectores seguidos del color que buscas antes de pasarlos: con f3 en lugar de f pasan tres de una vez.',
        ],
        algoritmos: [
          { nombre: 'Un sector', alg: "U f U'", texto: 'Cambia un sector del dial de delante por uno del dial derecho. Los demás de esos dos medios diales se corren un sitio.', efecto: { cambia: { sectores: 2 }, sinCambiar: ['esquinas'] }, inicio: 'resuelto' },
          { nombre: 'Tres sectores seguidos', alg: "U f3 U'", texto: 'Lo mismo con tres sectores seguidos de cada dial.', efecto: { cambia: { sectores: 6 }, sinCambiar: ['esquinas'] }, inicio: 'resuelto' },
          { nombre: 'Entre dos diales opuestos', alg: 'U2 f U2', texto: 'Con media vuelta de la capa, el cambio es entre el dial de delante y el de detrás.', efecto: { cambia: { sectores: 2 }, sinCambiar: ['esquinas'] }, inicio: 'resuelto' },
        ],
      },
      {
        titulo: 'Los últimos sectores',
        texto: [
          'Con dos diales casi acabados ya no conviene que se corran los demás sectores. Este conmutador solo toca cuatro: cambia uno del dial de delante por uno del derecho y, dentro del dial derecho, dos vecinos entre sí. Si esos dos vecinos son del mismo color, no se nota.',
          'Los dos sectores que se cambian están en el mismo sitio de cada dial: a la izquierda, justo debajo del corte horizontal. Los dos vecinos están a la derecha del dial derecho, justo encima de ese corte. Lleva ahí los que quieras girando los diales y, al acabar, deshaz esos giros.',
        ],
        algoritmos: [
          { nombre: 'Cambiar dos sectores', alg: "U f U' r U f' U' r'", texto: 'Un sector del dial de delante por uno del derecho; todo lo demás se queda como estaba. Dos veces seguidas, todo vuelve.', efecto: { cambia: { sectores: 2 }, sinCambiar: ['esquinas'], orden: 2 }, inicio: 'resuelto' },
        ],
      },
      {
        titulo: 'Paridades',
        texto: [
          'No hay. Las esquinas son las de un 2x2 y los sectores de un color son iguales entre sí: cualquier reparto de los sectores se puede resolver, y pueden quedar solo dos por cambiar. Eso sí, una esquina girada sola es imposible, como en el 2x2.',
        ],
      },
      {
        titulo: 'Errores típicos',
        texto: [
          'Girar una capa con un dial a medias entre dos sectores: el dial frena la capa. Ajústalo antes al múltiplo de 30° más cercano.',
          'Resolver los diales antes que las esquinas: cada giro de capa para las esquinas los vuelve a mezclar.',
          'Olvidar deshacer la capa después de girar el dial: las esquinas se descolocan.',
        ],
      },
    ],
  }],
  fuentes: [
    'Diseño: Li Chung Man (SmaZ); fabricada en serie por LeFun. Ficha del puzzle en el museo de TwistyPuzzles.com.',
    'Notación de los diales: la de la comunidad japonesa (wikiwiki.jp/rubik, «Time Machine»).',
    'Conmutador buscado y comprobado con el modelo de la app; sin paridades, comprobado con Schreier–Sims.',
  ],
};

/** @type {Tutorial} */
export const CONSEJOS_SKEWB_2X2 = {
  id: 'skewb-2x2',
  nombre: 'Skewb 2x2',
  tipo: 'consejos',
  puzzle: 'skewb-2x2',
  herramienta: '#/otros/skewb-2x2',
  resumen: 'Gira como un 2x2 y como un Skewb: primero las esquinas, como en un 2x2, y después los triángulos de centro de tres en tres, sin mover ya ninguna esquina.',
  notacion: {
    texto: [
      'Con una letra, las caras, como en un 2x2: U, R, F, D, L y B; con \' al revés y con 2, media vuelta.',
      'Con tres letras, los giros de Skewb: el nombre de una esquina son las tres caras que se juntan en ella. URF gira medio cubo alrededor de la esquina de arriba a la derecha delante, un tercio de vuelta en sentido horario mirándola de frente; URF\', al revés.',
      'No es la notación del Skewb de la WCA: allí R, U, L y B son esquinas y aquí son caras.',
    ],
    giros: ['U', "U'", 'U2', 'R', 'F', 'D', 'L', 'B', 'URF', "URF'", 'UFL', 'UBR', 'DFR', 'ULB', 'DLF', 'DRB', 'DBL'],
    otros: [{ titulo: 'Los demás giros de los algoritmos', plegado: true, giros: ["R'", 'R2', "F'", "UBR'", "DFR'"] }],
  },
  partes: [{
    titulo: 'Consejos',
    etapas: [
      {
        titulo: 'En qué se diferencia de un 2x2 y de un Skewb',
        texto: [
          'Cada cara tiene cuatro triángulos en las esquinas, que son de las ocho esquinas, y otros cuatro que forman un rombo: los centros. En un Skewb ese rombo es una sola pieza; aquí son cuatro triángulos sueltos, y los cuatro de un color son iguales.',
          'Un giro de cara mueve cada esquina con los tres triángulos que tiene al lado. Un giro de esquina mueve rombos enteros y separa algunos triángulos de su esquina: es lo que mezcla los centros.',
          'Las esquinas pueden ir a cualquier sitio. En un Skewb hay dos grupos de cuatro que nunca se mezclan; aquí los giros de cara los juntan.',
          'Todos los cortes pasan por el centro del cubo, así que ningún giro se bloquea.',
        ],
      },
      {
        titulo: 'El orden recomendado',
        texto: [
          'Primero las ocho esquinas, con el método que ya uses para el 2x2 y sin mirar los triángulos. Después, los triángulos, con ciclos de tres que dejan las esquinas como estaban.',
          'Así cada triángulo ya sabe a qué cara va: la de sus esquinas. Al revés no conviene, porque resolver las esquinas vuelve a mover los centros.',
        ],
      },
      {
        titulo: 'Una esquina girada',
        texto: [
          'Al resolver las esquinas como un 2x2 puede quedar una sola girada, algo imposible en un 2x2. No falta ninguna pieza ni está mal montado: los giros de Skewb cambian el giro total de las esquinas.',
          'Se arregla con un giro de Skewb alrededor de esa misma esquina, en el sentido que la deje bien. Otras tres esquinas cambian de sitio, pero lo que queda ya es un 2x2 normal: resuelve las esquinas otra vez.',
        ],
      },
      {
        titulo: 'Los triángulos de centro',
        texto: [
          'Con las esquinas bien, usa el ciclo de tres. Lleva antes a sus tres sitios los triángulos que quieras mover, con los giros que hagan falta, haz el ciclo y deshaz esos giros en orden contrario.',
          'Elige siempre un ciclo que deje bien al menos uno de los tres; cuando se pueda, dos o los tres.',
          'Si solo quedan dos triángulos cambiados entre sí, sirve el mismo ciclo: usa como tercero otro triángulo que sea del mismo color que uno de los dos. Como son iguales, no se nota que se ha movido.',
        ],
        algoritmos: [
          { nombre: 'Tres centros', alg: "U F' DFR' U UBR F' U UBR U' DFR'", texto: 'Delante, abajo a la derecha → arriba, delante a la derecha → derecha, abajo delante → vuelta al primero. Nada más cambia.', efecto: { cambia: { centros: 3 }, sinCambiar: ['esquinas'], orden: 3 }, inicio: 'resuelto' },
          { nombre: 'Tres centros, al revés', alg: "DFR U UBR' U' F UBR' U' DFR F U'", texto: 'El mismo ciclo en sentido contrario.', efecto: { cambia: { centros: 3 }, sinCambiar: ['esquinas'], orden: 3 }, inicio: 'resuelto' },
          { nombre: 'Dos parejas', alg: "F' U2 F DFR U R2 U' DFR'", texto: 'Cambia el de arriba (delante a la derecha) por el de la derecha (arriba detrás), y el de delante (arriba a la izquierda) por el de detrás que está abajo, en el lado derecho del cubo.', efecto: { cambia: { centros: 4 }, sinCambiar: ['esquinas'], orden: 2 }, inicio: 'resuelto' },
        ],
      },
      {
        titulo: 'Errores típicos',
        texto: [
          'Empezar un giro sin acabar el anterior: los siete cortes tienen que estar alineados. Si se atasca, ajusta la última cara o esquina antes de forzar.',
          'Leer una letra suelta como en el Skewb de la WCA: aquí es siempre una cara.',
          'Creer que está mal montado por una esquina girada: aquí es posible.',
        ],
      },
    ],
  }],
  fuentes: [
    'Nombre y versiones: museo de TwistyPuzzles.com (la ficha del «Skewb + 2x2x2»), su foro y Rob\'s Puzzle Page. En serie, LimCube.',
    'Notación de las esquinas: de esta web; no se ha encontrado una de la comunidad.',
    'Ciclo de tres centros buscado con el modelo de la app: no hay ninguno de menos de 10 giros que mueva solo tres.',
  ],
};

/** @type {Tutorial} */
export const CONSEJOS_PUPPET_V2 = {
  id: 'puppet-v2',
  nombre: 'Puppet Cube V2',
  tipo: 'consejos',
  puzzle: 'puppet-v2',
  herramienta: '#/shapemods/puppet-v2',
  resumen: 'Un 3x3 con siete esquinas agrandadas que chocan entre ellas: primero las esquinas, como en un 2x2, hasta recuperar el cubo; después, aristas y centros, casi todo con las capas del medio.',
  notacion: {
    texto: [
      'La del 3x3 de dentro, con la esquina pequeña arriba, delante y a la derecha: U, D, R, L, F y B, y las capas del medio, M (gira como L), E (como D) y S (como F).',
      'El sentido importa. U2 es media vuelta en sentido horario y U2\', en sentido antihorario: acaban igual, pero muchas veces solo se puede una.',
    ],
    giros: ['U', "U'", 'U2', "U2'", 'R', 'F', 'D', 'L', 'B', 'M', "M'", 'M2', 'E', 'S'],
    otros: [{ titulo: 'Los demás giros de los algoritmos', plegado: true, giros: ["R'", "R2'", "F'", 'F2', "F2'"] }],
  },
  partes: [{
    titulo: 'Consejos',
    etapas: [
      {
        titulo: 'Por qué se bloquea',
        texto: [
          'Dentro hay un 3x3 normal. Siete de sus esquinas llevan un bloque pegado que sobresale: tres de 2x2, tres en L y uno que ocupa un rincón entero. La octava es la pequeña.',
          'Los bloques de una capa y los de la contraria se encuentran a la altura de la capa del medio, por fuera del 3x3. Al girar una capa, sus bloques recorren un arco: si en medio hay un bloque de la otra, chocan. Por eso puede faltar sitio hacia un lado y sobrar hacia el otro.',
          'Las capas del medio (M, E y S) no llevan ninguna esquina: giran siempre, en cualquier posición.',
        ],
      },
      {
        titulo: 'Cómo ver qué lado está libre',
        texto: [
          'Mira la capa que quieres girar de frente y busca los huecos en el borde de la capa del medio. El bloque puede avanzar hasta el primer bloque de la otra capa; si justo a su lado ya hay uno, hacia ahí no gira.',
          'Prueba sin fuerza. Si nota un tope, no es que esté duro: es que va hacia el otro lado.',
          'Girar una capa o girar la contraria cambia la forma igual. Si R solo puede ir en sentido horario, L también.',
          'El giro que deshace el último siempre está libre. En «Girar a mano», los sentidos que chocan salen tachados; al tocarlos se dice con qué bloque.',
        ],
      },
      {
        titulo: 'Sujeta la capa del medio',
        texto: [
          'Al girar una cara, las esquinas agrandadas rozan la capa del medio de al lado y a veces se la llevan. Sujétala con los dedos mientras giras.',
          'Al revés no pasa: M, E y S giran sin mover ninguna esquina.',
        ],
      },
      {
        titulo: 'Fase 1: las esquinas',
        texto: [
          'Olvida las aristas y los centros y piensa solo en las ocho esquinas, como en un 2x2: hay que devolver cada bloque a su rincón hasta que vuelva a ser un cubo. Bastan los giros de cara.',
          'Si en esta fase se arrastra una capa del medio, no importa: no cambia ninguna esquina.',
          'No coloques antes las aristas: al mover los bloques se mezcla otra vez todo lo de dentro.',
        ],
      },
      {
        titulo: 'Fase 1: con forma de cubo, pero con bloques cambiados',
        texto: [
          'Los tres bloques de 2x2 son iguales de forma, y los tres en L también. Puedes tener un cubo perfecto con dos cambiados de sitio: se ve porque los colores de una cara no casan.',
          'Estos algoritmos cambian dos bloques y vuelven a dejar el cubo. Mueven también aristas, así que úsalos antes de ocuparte de ellas.',
        ],
        algoritmos: [
          { nombre: 'Dos bloques de 2x2', alg: "U2' R' F2' R F' R' F2' R2' U' R' U'", texto: 'Cambia el de arriba a la izquierda delante por el de arriba a la derecha detrás.', efecto: { cambia: { esquinas: 2, aristas: 4 }, sinCambiar: ['centros'] }, inicio: 'resuelto' },
          { nombre: 'Dos bloques en L', alg: "R' F' U2' F2 R' U' F U' F2 U", texto: 'Cambia el de abajo a la izquierda delante por el de arriba a la izquierda detrás.', efecto: { cambia: { esquinas: 2, aristas: 9 }, sinCambiar: ['centros'] }, inicio: 'resuelto' },
        ],
      },
      {
        titulo: 'La parada: mira lo de dentro',
        texto: [
          'Con el cubo formado y todas las esquinas en su sitio, compara las aristas y los centros con el dibujo de la solución. Si alguna capa se arrastró por el camino, no coincidirán.',
          'En ese caso pulsa «No, corregirlo» y cambia los colores que no sean iguales: la segunda fase se calcula desde lo que tienes. Solo quedan tapadas tres aristas y tres centros; si hacen falta, te preguntará tras girar M, E o S.',
        ],
      },
      {
        titulo: 'Fase 2: aristas y centros',
        texto: [
          'Con el cubo formado, las aristas y los centros se mueven con M, E y S y algún giro de cara que se deshace. Gira una sola cara cada vez y devuélvela a su sitio antes de tocar otra: así nunca se bloquea nada.',
          'En un cubo entero hay tres aristas y tres centros que no se ven, así que conviene ir asomándolos con M, E y S. Lleva primero los centros a sus colores y después las aristas del bloque más grande; al final quedan las de la capa de la esquina pequeña.',
          'Los cuatro algoritmos mueven solo tres aristas de arriba. Para usarlos con otras, súbelas antes con capas del medio, haz el algoritmo y deshaz esos giros en orden contrario. También puedes sujetar el cubo con otra cara arriba.',
          'Con las esquinas en su sitio, nunca quedan dos aristas cambiadas ni una sola volteada: si lo parece, mira los centros.',
        ],
        algoritmos: [
          { nombre: 'Tres aristas', alg: "M2 U' M U2 M' U' M2", texto: 'Izquierda → derecha → delante → izquierda. La de detrás no se mueve.', efecto: { cambia: { aristas: 3 }, sinCambiar: ['esquinas', 'centros'], orden: 3 }, inicio: 'resuelto' },
          { nombre: 'Tres aristas, al revés', alg: "M2 U M U2 M' U M2", texto: 'El mismo ciclo en sentido contrario.', efecto: { cambia: { aristas: 3 }, sinCambiar: ['esquinas', 'centros'], orden: 3 }, inicio: 'resuelto' },
          { nombre: 'Tres aristas, dos volteadas', alg: "M U M' U2 M U M'", texto: 'El mismo recorrido que el primero, y se voltean la que llega delante y la que llega a la izquierda.', efecto: { cambia: { aristas: 3 }, sinCambiar: ['esquinas', 'centros'] }, inicio: 'resuelto' },
          { nombre: 'Tres aristas, dos volteadas, al revés', alg: "M U' M' U2 M U' M'", texto: 'En sentido contrario: se voltean la que llega delante y la que llega a la derecha.', efecto: { cambia: { aristas: 3 }, sinCambiar: ['esquinas', 'centros'] }, inicio: 'resuelto' },
        ],
      },
      {
        titulo: 'Errores típicos',
        texto: [
          'Forzar un giro bloqueado: los bloques pueden saltar y el cubo queda en una forma a la que no se llega girando.',
          'Colocar aristas antes de tener el cubo: se pierden en cuanto muevas un bloque.',
          'Buscar una pieza que no asoma. Si no la encuentras, está debajo de un bloque: gira una capa del medio.',
          'Seguir la segunda fase tras arrastrar una capa: lo que queda ya no vale. Vuelve a meter lo que ves y resuelve otra vez.',
        ],
      },
    ],
  }],
  fuentes: [
    'Puzzle: MoYu, 2020. Una tienda da a Guan Yang como autor del diseño, pero no se ha podido confirmar.',
    'Método en cinco pasos: Vincenzo Nardozza, «Solving Rubik\'s Cubes» (viXra 2201.0038, versión 3), sección 11. De ahí son los cuatro algoritmos de aristas, explicados con otras palabras.',
    'Los cambios de bloques, buscados con el modelo de la app: son los más cortos sin contar las aristas. Todos los algoritmos están comprobados con sus bloqueos.',
  ],
};

export const CONSEJOS = [CONSEJOS_VENDADOS, CONSEJOS_CUBOIDES, CONSEJOS_SHAPEMODS, CONSEJOS_CLOVER, CONSEJOS_TIME_MACHINE, CONSEJOS_SKEWB_2X2, CONSEJOS_PUPPET_V2];
