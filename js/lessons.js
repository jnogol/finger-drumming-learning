// Contenido didáctico: guía inicial, unidades y lecciones.
// Patrones de batería: una cadena por instrumento, 1 carácter = 1 semicorchea.
//   x = golpe normal · X = acento · g = nota fantasma (suave) · . = silencio
//   (los espacios y | se ignoran; solo sirven para leer mejor)
// Melodías: "NOTA:duración" en semicorcheas (4 = negra, 8 = blanca). "-" = silencio.

export const INTRO = [
  {
    title: 'Postura',
    text: 'Muñecas relajadas y dedos ligeramente curvados, como sobre un teclado de piano. Apoya el iPad plano sobre una mesa, no en el regazo. Si notas tensión en el antebrazo, para y sacude las manos.',
  },
  {
    title: 'Toca, no aprietes',
    text: 'Golpe corto y deja que el dedo rebote solo. En la Maschine la fuerza del golpe (velocity) sale de la velocidad del dedo, no de apretar el pad. Apretar cansa y te hace llegar tarde.',
  },
  {
    title: 'Reparte el trabajo entre las dos manos',
    text: 'Regla de partida: la mano izquierda toca kick y snare (fila de abajo, pads 1 y 2) y la derecha los hi-hats (pads 3 y 4). Trabaja sobre todo con índice y medio. Los pads se colorean: azul = mano izquierda, naranja = derecha.',
  },
  {
    title: 'Cuenta en voz alta',
    text: 'Negras: «1, 2, 3, 4». Corcheas: «1 y 2 y 3 y 4 y». Semicorcheas: «1 e y a 2 e y a…». Contar en voz alta parece una tontería, pero es lo que más acelera el aprendizaje.',
  },
  {
    title: 'Lento primero',
    text: 'Precisión antes que velocidad. Empieza en el tempo propuesto y súbelo 5 BPM solo cuando saques 3 estrellas. Si fallas mucho, bájalo sin miedo: tocar lento y limpio es practicar bien.',
  },
  {
    title: 'Poco y a menudo',
    text: 'Diez o quince minutos al día valen más que una hora el domingo. Sesión tipo: 3 min de calentamiento (lección «La escalera»), 8 min con tu lección actual y 4 min de tocar libre.',
  },
  {
    title: 'Cómo leer la rejilla',
    text: 'Cada fila es un pad y cada columna una semicorchea; 4 columnas forman un tiempo (los números de arriba). El color indica la mano y la letra el dedo: i = índice, m = medio, a = anular, p = pulgar. Las celdas grandes son acentos y las pequeñas, notas fantasma.',
  },
  {
    title: 'Los tres modos de cada lección',
    text: '① Escuchar: oyes el patrón y ves qué pads se encienden. ② Paso a paso: el tiempo se para y espera a que pulses los pads marcados; ideal para memorizar coordinación. ③ Practicar: cuenta de 4, metrónomo y la app evalúa si llegas a tiempo (Perfecto / Bien / Pronto / Tarde).',
  },
  {
    title: 'De aquí a tu Maschine Mikro MK3',
    text: 'Los pads siguen la misma numeración que la Maschine: el pad 1 está abajo a la izquierda. La batería de las lecciones usa esa disposición (kick abajo a la izquierda, snare a su lado), así que lo que aprendes aquí se traslada tal cual. En el iPad no hay velocity: practica la dinámica (acentos y notas fantasma) cuando vuelvas a casa.',
  },
];

// Disposición de la batería (índice 0 = pad 1, abajo a la izquierda)
export const DRUM_PADS = [
  { id: 'kick', name: 'Kick' },
  { id: 'snare', name: 'Snare' },
  { id: 'hat', name: 'Hat' },
  { id: 'ohat', name: 'Hat abierto' },
  { id: 'kick2', name: 'Kick 2' },
  { id: 'clap', name: 'Clap' },
  { id: 'rim', name: 'Rim' },
  { id: 'shaker', name: 'Shaker' },
  { id: 'toml', name: 'Tom grave' },
  { id: 'tomm', name: 'Tom medio' },
  { id: 'tomh', name: 'Tom agudo' },
  { id: 'cowbell', name: 'Cencerro' },
  { id: 'crash', name: 'Crash' },
  { id: 'ride', name: 'Ride' },
  { id: 'conga', name: 'Conga' },
  { id: 'zap', name: 'Zap' },
];

const L = (f) => ['L', f];
const R = (f) => ['R', f];

export const UNITS = [
  {
    id: 'u1',
    title: 'Unidad 1 · Primeros golpes',
    lessons: [
      {
        id: 'pulso',
        title: 'El pulso',
        kit: 'drums',
        bpm: 70,
        target: 90,
        goal: 'Tocar el kick exactamente con cada clic del metrónomo.',
        text: [
          'El pulso es el latido de la música: lo que haces al seguir una canción con el pie. Todo lo demás se construye encima.',
          'Toca el pad 1 (kick) con el dedo medio de la mano izquierda en cada clic. Cuenta en voz alta «1, 2, 3, 4».',
        ],
        tips: [
          'Intenta que tu golpe «tape» el clic: si lo oyes antes o después de tu kick, ajusta.',
          'Deja que el dedo rebote. No lo dejes apoyado sobre el pad.',
        ],
        fingers: { kick: L('m') },
        tracks: { kick: 'x...x...x...x...' },
      },
      {
        id: 'backbeat',
        title: 'El backbeat',
        kit: 'drums',
        bpm: 70,
        target: 95,
        goal: 'Snare solo en los tiempos 2 y 4.',
        text: [
          'Casi todo el pop, rock, funk y hip hop pone la caja (snare) en los tiempos 2 y 4. A eso se le llama backbeat.',
          'Aquí lo difícil es esperar: en el 1 y el 3 no tocas, pero sigues contando. Usa el índice izquierdo en el pad 2.',
        ],
        tips: ['Cuenta «1, DOS, 3, CUATRO», remarcando los que tocas.', 'Mueve la cabeza en el 1 y el 3 para sentir los huecos.'],
        fingers: { snare: L('i') },
        tracks: { snare: '....x.......x...' },
      },
      {
        id: 'boomtak',
        title: 'Boom – tak',
        kit: 'drums',
        bpm: 70,
        target: 100,
        goal: 'Alternar kick (1 y 3) y snare (2 y 4) con la mano izquierda.',
        text: [
          'Juntamos las dos lecciones anteriores: kick en el 1 y el 3, snare en el 2 y el 4. Suena «boom – tak – boom – tak».',
          'Medio izquierdo en el pad 1 e índice izquierdo en el pad 2. La mano casi no se mueve: los dedos se turnan.',
        ],
        tips: ['Si te cuesta, prueba primero el modo Paso a paso.', 'Mantén los dos dedos cerca de sus pads todo el rato.'],
        fingers: { kick: L('m'), snare: L('i') },
        tracks: { kick: 'x.......x.......', snare: '....x.......x...' },
      },
      {
        id: 'hats8',
        title: 'Corcheas en el hi-hat',
        kit: 'drums',
        bpm: 70,
        target: 110,
        goal: 'Corcheas regulares con el índice derecho.',
        text: [
          'Ahora trabaja la mano derecha: hi-hat cerrado (pad 3) en corcheas, dos golpes por tiempo.',
          'Cuenta «1 y 2 y 3 y 4 y». Cada golpe debe sonar igual que el anterior y a la misma distancia.',
        ],
        tips: ['Imagina que el dedo es una pelota que bota sobre el pad.', 'Cuando vaya sólido, intenta acentuar (tocar más fuerte en la Maschine) los tiempos y no los «y».'],
        fingers: { hat: R('i') },
        tracks: { hat: 'x.x.x.x.x.x.x.x.' },
      },
      {
        id: 'rock',
        title: 'Tu primer groove',
        kit: 'drums',
        bpm: 65,
        target: 100,
        goal: 'Coordinar las dos manos: boom-tak abajo y corcheas arriba.',
        text: [
          'El groove de batería más famoso del mundo: hi-hat en corcheas (derecha), kick en 1 y 3 y snare en 2 y 4 (izquierda).',
          'Fíjate en que el kick y el snare siempre caen a la vez que un hi-hat: las dos manos golpean juntas. Eso es lo que hay que coordinar.',
        ],
        tips: [
          'Empieza con Paso a paso hasta que te salga sin pensar; luego Practicar a 65 BPM.',
          'Si se descontrola, toca solo los hi-hats y añade el kick; después el snare.',
        ],
        fingers: { kick: L('m'), snare: L('i'), hat: R('i') },
        tracks: {
          hat: 'x.x.x.x.x.x.x.x.',
          snare: '....x.......x...',
          kick: 'x.......x.......',
        },
      },
    ],
  },
  {
    id: 'u2',
    title: 'Unidad 2 · Grooves básicos',
    lessons: [
      {
        id: 'kicky',
        title: 'Kick en el «y»',
        kit: 'drums',
        bpm: 70,
        target: 100,
        goal: 'Meter un kick a contratiempo sin perder el hi-hat.',
        text: [
          'Mismo groove, pero añadimos un kick en el «y» del 3 (justo entre el 3 y el 4). Este pequeño cambio hace que el ritmo empuje hacia delante.',
          'Ese kick coincide con un hi-hat, así que sigue siendo «las dos manos a la vez».',
        ],
        tips: ['Cuenta «1 y 2 y 3 Y 4 y» marcando el «Y» donde entra el kick.'],
        fingers: { kick: L('m'), snare: L('i'), hat: R('i') },
        tracks: {
          hat: 'x.x.x.x.x.x.x.x.',
          snare: '....x.......x...',
          kick: 'x.......x.x.....',
        },
      },
      {
        id: 'house',
        title: 'Four on the floor',
        kit: 'drums',
        bpm: 90,
        target: 122,
        goal: 'Kick en cada tiempo, clap en 2 y 4 y hi-hat abierto a contratiempo.',
        text: [
          'La base del house y el techno: el kick en las cuatro negras, el clap encima del kick en 2 y 4 y el hi-hat abierto justo entre kicks.',
          'El hi-hat abierto (pad 4) cae en los «y»: cuando tu mano izquierda golpea, la derecha está arriba, y al revés. Es un vaivén.',
        ],
        tips: ['El clap (pad 6) está justo encima del snare: índice izquierdo.', 'Siente el «chik» del hi-hat como el rebote del kick.'],
        fingers: { kick: L('m'), clap: L('i'), ohat: R('m') },
        tracks: {
          ohat: '..x...x...x...x.',
          clap: '....x.......x...',
          kick: 'x...x...x...x...',
        },
      },
      {
        id: 'hats16',
        title: 'Semicorcheas alternando dedos',
        kit: 'drums',
        bpm: 60,
        target: 90,
        goal: 'Hi-hat en semicorcheas alternando índice y medio derechos.',
        text: [
          'Con un solo dedo no llegarás a semicorcheas rápidas. El truco del finger drumming es alternar dos dedos sobre el mismo pad: índice, medio, índice, medio…',
          'Cuenta «1 e y a 2 e y a…». El índice siempre cae en los números y en los «y»; el medio en las «e» y las «a».',
        ],
        tips: ['Primero solo los hi-hats, muy lento, hasta que suenen iguales los dos dedos.', 'El dedo medio suele ser el «flojo»: fíjate en él.'],
        fingers: { kick: L('m'), snare: L('i'), hat: [R('i'), R('m')] },
        tracks: {
          hat: 'xxxxxxxxxxxxxxxx',
          snare: '....x.......x...',
          kick: 'x.......x.......',
        },
      },
      {
        id: 'openhat',
        title: 'Abriendo el hi-hat',
        kit: 'drums',
        bpm: 70,
        target: 105,
        goal: 'Cambiar de pad con la mano derecha sin perder el pulso.',
        text: [
          'Un hi-hat abierto al final del compás (en el «y» del 4) da sensación de «respirar» antes de volver a empezar.',
          'El abierto se corta en cuanto suena el cerrado, como en una batería real. Índice derecho en el cerrado y medio derecho en el abierto.',
        ],
        tips: ['No mires los pads: intenta sentir dónde está el pad 4 a la derecha del 3.'],
        fingers: { kick: L('m'), snare: L('i'), hat: R('i'), ohat: R('m') },
        tracks: {
          ohat: '..............x.',
          hat: 'x.x.x.x.x.x.x...',
          snare: '....x.......x...',
          kick: 'x.......x.x.....',
        },
      },
    ],
  },
  {
    id: 'u3',
    title: 'Unidad 3 · Técnica de dedos',
    lessons: [
      {
        id: 'escalera',
        title: 'Calentamiento: la escalera',
        kit: 'drums',
        bpm: 60,
        target: 100,
        goal: 'Recorrer los 4 pads de abajo de forma regular con 4 dedos.',
        text: [
          'Ejercicio de calentamiento para cada sesión. Recorres los pads 1-2-3-4 y vuelves 4-3-2-1, en semicorcheas.',
          'Medio e índice izquierdos en los pads 1 y 2, índice y medio derechos en los pads 3 y 4. Todos los golpes deben sonar igual de regulares.',
        ],
        tips: ['Haz 2 o 3 minutos al empezar a practicar.', 'Los cambios de dirección (4→4 y 1→1) repiten pad: no te apresures.'],
        fingers: { kick: L('m'), snare: L('i'), hat: R('i'), ohat: R('m') },
        tracks: {
          ohat: '...xx......xx...',
          hat: '..x..x....x..x..',
          snare: '.x....x..x....x.',
          kick: 'x......xx......x',
        },
      },
      {
        id: 'singles',
        title: 'Golpes simples I-D',
        kit: 'drums',
        bpm: 60,
        target: 100,
        goal: 'Alternar manos de forma perfectamente regular.',
        text: [
          'El rudimento más básico: derecha, izquierda, derecha, izquierda, en semicorcheas. Derecha en el tom agudo (pad 11) e izquierda en el tom medio (pad 10).',
          'Los acentos (celdas grandes) caen en cada tiempo con la mano derecha. En la Maschine tócalos más fuertes.',
        ],
        tips: ['Escucha que el «tic-tac» entre manos sea idéntico.', 'Base de todos los redobles y fills.'],
        fingers: { tomh: R('i'), tomm: L('i') },
        tracks: {
          tomh: 'X.x.X.x.X.x.X.x.',
          tomm: '.x.x.x.x.x.x.x.x',
        },
      },
      {
        id: 'dobles',
        title: 'Golpes dobles DD-II',
        kit: 'drums',
        bpm: 60,
        target: 95,
        goal: 'Dos golpes por mano usando dos dedos.',
        text: [
          'Ahora dos golpes con cada mano: D D I I. Para que el doble sea rápido y limpio, cada golpe del doble lo hace un dedo distinto (índice y medio).',
          'Esta es una de las grandes ventajas del finger drumming frente a las baquetas: los dobles son mucho más fáciles.',
        ],
        tips: ['El segundo golpe del doble tiende a salir flojo o adelantado: escúchalo.'],
        fingers: { tomh: [R('i'), R('m')], tomm: [L('i'), L('m')] },
        tracks: {
          tomh: 'xx..xx..xx..xx..',
          tomm: '..xx..xx..xx..xx',
        },
      },
      {
        id: 'paradiddle',
        title: 'Paradiddle',
        kit: 'drums',
        bpm: 55,
        target: 90,
        goal: 'D I D D · I D I I con acento en el primer golpe de cada grupo.',
        text: [
          'El paradiddle mezcla simples y dobles: «pa-ra-di-ddle» = D I D D, y luego empieza la otra mano: I D I I.',
          'Es un rudimento clásico para la independencia de manos y aparece en muchos grooves y fills. Acento en el primero de cada grupo.',
        ],
        tips: ['Dilo en voz alta mientras tocas: «PA-ra-di-ddle, PA-ra-di-ddle».', 'Paso a paso primero: aquí la memoria de la secuencia es lo difícil.'],
        fingers: { tomh: [R('i'), R('m')], tomm: [L('i'), L('m')] },
        tracks: {
          tomh: 'X.xx.x..X.xx.x..',
          tomm: '.x..X.xx.x..X.xx',
        },
      },
    ],
  },
  {
    id: 'u4',
    title: 'Unidad 4 · Estilos',
    lessons: [
      {
        id: 'boombap',
        title: 'Boom bap',
        kit: 'drums',
        bpm: 75,
        target: 92,
        goal: 'Groove de hip hop con kick sincopado.',
        text: [
          'El sonido del hip hop de los 90: tempo tranquilo, snare pesado en 2 y 4 y un kick que cae fuera de los tiempos.',
          'El segundo kick llega en la «a» del 2, justo antes del snare… no lo adelantes, que es la tentación.',
        ],
        tips: ['Toca relajado y «detrás» del tiempo: el boom bap no tiene prisa.'],
        fingers: { kick: L('m'), snare: L('i'), hat: R('i') },
        tracks: {
          hat: 'x.x.x.x.x.x.x.x.',
          snare: '....x.......x...',
          kick: 'x......x..x.....',
        },
      },
      {
        id: 'ghost',
        title: 'Notas fantasma',
        kit: 'drums',
        bpm: 70,
        target: 90,
        goal: 'Añadir golpes suaves de snare entre los acentos.',
        text: [
          'Las notas fantasma son golpes muy suaves que dan «swing» y relleno. Las ves como celdas pequeñas en la rejilla.',
          'En el iPad no hay velocity, así que aquí trabajas la colocación rítmica. En la Maschine tócalas apenas rozando el pad.',
        ],
        tips: ['Primero toca el groove sin fantasmas; después añádelas.', 'Los acentos del 2 y el 4 tienen que seguir mandando.'],
        fingers: { kick: L('m'), snare: L('i'), hat: R('i') },
        tracks: {
          hat: 'x.x.x.x.x.x.x.x.',
          snare: '....X..g..g.X..g',
          kick: 'x.....x...x.....',
        },
      },
      {
        id: 'trap',
        title: 'Medio tiempo (trap)',
        kit: 'drums',
        bpm: 65,
        target: 80,
        goal: 'Snare/clap solo en el 3 y hi-hats en semicorcheas.',
        text: [
          'En el trap el tempo «real» suele ser rápido (130-150) pero se siente a la mitad: el clap cae solo en el tiempo 3.',
          'Hi-hats en semicorcheas alternando índice y medio, como en la lección de semicorcheas. El kick, libre y sincopado.',
        ],
        tips: ['Cuando te salga, prueba a duplicar algún hi-hat en el Tocar libre.'],
        fingers: { kick: L('m'), clap: L('i'), hat: [R('i'), R('m')] },
        tracks: {
          hat: 'xxxxxxxxxxxxxxxx',
          clap: '........x.......',
          kick: 'x.....x....x....',
        },
      },
      {
        id: 'fill',
        title: 'Tu primer fill',
        kit: 'drums',
        bpm: 60,
        target: 90,
        goal: 'Un compás de groove y un redoble por los toms para volver al principio.',
        text: [
          'Un fill es un adorno que anuncia el cambio de sección. Patrón de 2 compases: en el segundo, los dos últimos tiempos bajan por los toms (agudo → medio → grave) y terminan en snare.',
          'Al volver al principio, el crash sustituye al primer hi-hat. Los toms se tocan alternando manos: D I D I…',
        ],
        tips: ['Practica solo el fill en Paso a paso hasta memorizar el recorrido de las manos.', 'El fill no debe acelerar: es el error más típico.'],
        fingers: {
          crash: R('i'),
          kick: L('m'),
          // golpes de snare: 2, 4, 2 (compás 2) y los dos del final del fill (D, I)
          snare: [L('i'), L('i'), L('i'), R('i'), L('i')],
          hat: R('i'),
          tomh: [R('i'), L('i')],
          tomm: [R('i'), L('i')],
          toml: [R('i'), L('i')],
        },
        tracks: {
          crash: 'x............... ................',
          hat: '..x.x.x.x.x.x.x. x.x.x.x.........',
          tomh: '................ ........xx......',
          tomm: '................ ..........xx....',
          toml: '................ ............xx..',
          snare: '....x.......x... ....x.........xx',
          kick: 'x.......x.x..... x...............',
        },
      },
    ],
  },
  {
    id: 'u5',
    title: 'Unidad 5 · Melodías',
    lessons: [
      {
        id: 'escala',
        title: 'La escala de Do',
        kit: 'melodic',
        bpm: 70,
        target: 100,
        goal: 'Subir y bajar la escala de Do mayor por los pads.',
        text: [
          'En modo melódico cada pad es una nota, como un teclado: el pad 1 (abajo a la izquierda) es Do y sube de izquierda a derecha y de abajo arriba. Es el mismo orden que el modo Keyboard de la Maschine.',
          'Aquí solo hay teclas «blancas» (escala de Do mayor), así que no puedes desafinar. Sube Do-Re-Mi-Fa / Sol-La-Si-Do y vuelve a bajar.',
        ],
        tips: ['Usa índice y medio de la mano derecha caminando por los pads.', 'Canta las notas mientras tocas: entrenas el oído a la vez.'],
        melody: 'C4:2 D4:2 E4:2 F4:2 G4:2 A4:2 B4:2 C5:2 C5:2 B4:2 A4:2 G4:2 F4:2 E4:2 D4:2 C4:2',
      },
      {
        id: 'estrellita',
        title: 'Estrellita, ¿dónde estás?',
        kit: 'melodic',
        bpm: 80,
        target: 110,
        goal: 'Tocar la melodía completa en tempo.',
        text: [
          'La canción infantil de toda la vida. Usa solo los pads 1 a 6 (Do a La). Fíjate en la forma: sube por saltos y baja paso a paso.',
          'Las notas largas (blancas) duran dos tiempos: no toques antes de tiempo, cuenta.',
        ],
        tips: ['Escúchala primero en modo Escuchar.', 'Paso a paso es perfecto para aprender melodías nuevas.'],
        melody: 'C4:4 C4:4 G4:4 G4:4 A4:4 A4:4 G4:8 F4:4 F4:4 E4:4 E4:4 D4:4 D4:4 C4:8',
      },
      {
        id: 'oda',
        title: 'Himno de la alegría',
        kit: 'melodic',
        bpm: 80,
        target: 110,
        goal: 'Melodía con notas con puntillo.',
        text: [
          'La melodía de la Novena de Beethoven. Casi todo va por grados conjuntos (pads vecinos), así que la mano apenas se mueve.',
          'Al final de cada frase hay una nota con puntillo (dura tiempo y medio) seguida de una corchea: fíjate en la rejilla.',
        ],
        tips: ['Pon un dedo por pad: pulgar Do, índice Re, medio Mi… y la mano se queda quieta.'],
        melody:
          'E4:4 E4:4 F4:4 G4:4 G4:4 F4:4 E4:4 D4:4 C4:4 C4:4 D4:4 E4:4 E4:6 D4:2 D4:8 ' +
          'E4:4 E4:4 F4:4 G4:4 G4:4 F4:4 E4:4 D4:4 C4:4 C4:4 D4:4 E4:4 D4:6 C4:2 C4:8',
      },
      {
        id: 'cumple',
        title: 'Cumpleaños feliz',
        kit: 'melodic',
        bpm: 90,
        target: 120,
        beats: 3,
        goal: 'Melodía en 3/4 con saltos amplios.',
        text: [
          'Esta va en compás de 3/4: el metrónomo cuenta «1, 2, 3». Empieza con dos tiempos de silencio y una entrada en anacrusa (las dos primeras notas van antes del primer tiempo fuerte).',
          'Tiene un salto grande hasta el Sol agudo (pad 12) en la tercera frase. Prepara la mano antes de llegar.',
        ],
        tips: ['Dos manos: la izquierda en la parte baja y la derecha en la alta facilita los saltos.'],
        melody:
          '-:8 G4:3 G4:1 A4:4 G4:4 C5:4 B4:8 G4:3 G4:1 A4:4 G4:4 D5:4 C5:8 G4:3 G4:1 ' +
          'G5:4 E5:4 C5:4 B4:4 A4:4 F5:3 F5:1 E5:4 C5:4 D5:4 C5:12',
      },
    ],
  },
];

export const ALL_LESSONS = UNITS.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u.title })));

// --- Teoría musical para el modo melódico ---
const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOTE_NAMES_ES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];

export const SCALES = {
  major: { name: 'Mayor', steps: [0, 2, 4, 5, 7, 9, 11] },
  minor: { name: 'Menor natural', steps: [0, 2, 3, 5, 7, 8, 10] },
  pentaMaj: { name: 'Pentatónica mayor', steps: [0, 2, 4, 7, 9] },
  pentaMin: { name: 'Pentatónica menor', steps: [0, 3, 5, 7, 10] },
  blues: { name: 'Blues', steps: [0, 3, 5, 6, 7, 10] },
  chromatic: { name: 'Cromática', steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
};

export const ROOTS = NOTE_NAMES_ES.map((n, i) => ({ name: n, value: i }));

export function noteToMidi(n) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(n);
  if (!m) throw new Error('Nota no válida: ' + n);
  let v = NOTE_INDEX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return v + (parseInt(m[3], 10) + 1) * 12;
}

export function midiName(m) {
  return NOTE_NAMES_ES[m % 12] + (Math.floor(m / 12) - 1);
}

// 16 notas de una escala empezando en root (midi)
export function scalePadNotes(rootMidi, scaleKey) {
  const steps = SCALES[scaleKey].steps;
  const out = [];
  for (let i = 0; i < 16; i++) {
    const oct = Math.floor(i / steps.length);
    out.push(rootMidi + oct * 12 + steps[i % steps.length]);
  }
  return out;
}

export const LESSON_MELODIC_NOTES = scalePadNotes(60, 'major'); // Do4 mayor

const FINGER_NAMES = { i: 'índice', m: 'medio', a: 'anular', p: 'pulgar', me: 'meñique' };
export function fingerName(f) {
  return FINGER_NAMES[f] || f;
}

// Convierte una lección en eventos {step, pad, vel, len, hand, finger}
export function compileLesson(lesson) {
  const beats = lesson.beats || 4;
  const events = [];
  if (lesson.kit === 'melodic') {
    let step = 0;
    for (const tok of lesson.melody.trim().split(/\s+/)) {
      const [n, d] = tok.split(':');
      const len = parseInt(d, 10);
      if (n !== '-') {
        const midi = noteToMidi(n);
        const pad = LESSON_MELODIC_NOTES.indexOf(midi);
        if (pad < 0) throw new Error('Nota fuera de los pads: ' + n);
        events.push({ step, pad, vel: 0.85, len, hand: null, finger: null });
      }
      step += len;
    }
    const barSteps = beats * 4;
    const steps = Math.ceil(step / barSteps) * barSteps;
    return { steps, beats, events };
  }
  let steps = 0;
  for (const [inst, raw] of Object.entries(lesson.tracks)) {
    const pad = DRUM_PADS.findIndex((p) => p.id === inst);
    if (pad < 0) throw new Error('Instrumento desconocido: ' + inst);
    const s = raw.replace(/[\s|]/g, '');
    steps = Math.max(steps, s.length);
    const spec = lesson.fingers?.[inst];
    const alts = spec ? (Array.isArray(spec[0]) ? spec : [spec]) : [[null, null]];
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '.') continue;
      const vel = c === 'X' ? 1 : c === 'g' ? 0.35 : 0.8;
      const [hand, finger] = alts[n % alts.length];
      events.push({ step: i, pad, vel, len: 1, hand, finger, accent: c === 'X', ghost: c === 'g' });
      n++;
    }
  }
  events.sort((a, b) => a.step - b.step || a.pad - b.pad);
  return { steps, beats, events };
}
