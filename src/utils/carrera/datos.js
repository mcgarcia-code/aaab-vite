// Mi carrera de árbitro: contenido del juego (lugares, objetos, acciones, emociones y eventos).
// Para agregar algo alcanza con sumarlo acá; un objeto nuevo además necesita su dibujo en LugarCasa, LugarParque, LugarSede o LugarCancha.

export const PIELES = ['#f6d2b5', '#e5b08a', '#c98a5e', '#95603c', '#5f3b26']
export const PELOS = ['#1d1512', '#5a3520', '#a9642a', '#e0b352', '#b9b6b2', '#c23b6b']
export const CAMISAS = ['#f4c430', '#1f1f24', '#d92d3a', '#37a7d6', '#46a35a']
export const PEINADOS = ['Corto', 'Largo', 'Rulos', 'Rodete', 'Pelado']

export const CATEGORIAS = ['Mini', 'Inferiores', 'Liga de Honor Plata', 'Liga de Honor Oro', 'Mundial']
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

// baja: cuánto pierde por hora del juego
export const NECESIDADES = [
  { clave: 'energia', nombre: 'Energía', baja: 5 },
  { clave: 'hambre', nombre: 'Comida', baja: 7 },
  { clave: 'higiene', nombre: 'Higiene', baja: 4 },
  { clave: 'diversion', nombre: 'Diversión', baja: 5 },
  { clave: 'social', nombre: 'Compañía', baja: 4 }
]
export const HABILIDADES = [
  { clave: 'fisico', nombre: 'Estado físico' },
  { clave: 'reglamento', nombre: 'Reglamento' },
  { clave: 'confianza', nombre: 'Confianza' }
]
export const PERSONAS = {
  luz: { nombre: 'Luz', que: 'Tu pareja arbitral', persona: { piel: PIELES[2], pelo: PELOS[0], peinado: 'Rodete', camisa: CAMISAS[0], lentes: true } },
  tito: { nombre: 'Tito', que: 'Árbitro veterano', persona: { piel: PIELES[0], pelo: PELOS[4], peinado: 'Corto', camisa: CAMISAS[1], lentes: false } }
}
export const nombreDe = (clave) =>
  [...NECESIDADES, ...HABILIDADES].find(x => x.clave === clave)?.nombre || (clave === 'monedas' ? 'monedas' : PERSONAS[clave]?.nombre || clave)

export const EMOCIONES = {
  calma: { nombre: 'En calma', color: '#46a35a', cara: 'bien' },
  alegria: { nombre: 'Con alegría', color: '#3fbf4c', cara: 'feliz', efecto: 'Las charlas salen mejor.' },
  foco: { nombre: 'En foco', color: '#2f7fd0', cara: 'bien', efecto: 'Estudiar rinde más y en el partido sabe qué mirar.' },
  impulso: { nombre: 'Con impulso', color: '#f08a24', cara: 'feliz', efecto: 'Entrenar rinde más.' },
  seguridad: { nombre: 'Con seguridad', color: '#8a4fc0', cara: 'feliz', efecto: 'En el partido ve las jugadas más despacio.' },
  nervios: { nombre: 'Con nervios', color: '#d9a400', cara: 'nervios', efecto: 'En el partido todo pasa más rápido.' },
  bronca: { nombre: 'Con bronca', color: '#d92d3a', cara: 'bronca', efecto: 'Las charlas salen peor y el partido se acelera.' },
  tristeza: { nombre: 'Con tristeza', color: '#4a62b8', cara: 'mal', efecto: 'Todo rinde un poco menos.' },
  verguenza: { nombre: 'Con vergüenza', color: '#d0649a', cara: 'nervios', efecto: 'Le cuesta hablar con los demás.' },
  cansancio: { nombre: 'Con cansancio', color: '#77717f', cara: 'mal', efecto: 'Entrenar y estudiar rinden menos.' },
  aburrimiento: { nombre: 'Con aburrimiento', color: '#8c8a80', cara: 'mal', efecto: 'Estudiar rinde menos.' }
}

export const LUGARES = {
  casa: { nombre: 'Tu casa', icono: 'bi-house-door', entrada: { x: 220, y: 372 } },
  parque: { nombre: 'El parque', icono: 'bi-tree', entrada: { x: 230, y: 366 } },
  sede: { nombre: 'La sede', icono: 'bi-building', entrada: { x: 240, y: 372 } },
  cancha: { nombre: 'La cancha', icono: 'bi-dribbble', entrada: { x: 240, y: 372 } }
}

// x, y: dónde se para para usarlo (en la casa, 206 es el piso de arriba y 372 el de abajo). alto: hasta dónde llega el dibujo, para ubicar el menú.
// cosa: hay que comprarlo en la tienda. quien: es una persona. horas: cuándo está
export const OBJETOS = {
  ducha: { lugar: 'casa', nombre: 'Ducha', x: 52, y: 206, alto: 90, acciones: ['bano', 'ducha'] },
  espejo: { lugar: 'casa', nombre: 'Espejo', x: 104, y: 206, alto: 80, acciones: ['dientes', 'animo'] },
  cama: { lugar: 'casa', nombre: 'Cama', x: 190, y: 206, alto: 60, acciones: ['dormir', 'siesta'] },
  ropero: { lugar: 'casa', nombre: 'Ropero', x: 262, y: 206, alto: 90, acciones: ['look'] },
  escritorio: { lugar: 'casa', nombre: 'Escritorio', x: 414, y: 206, alto: 76, acciones: ['pregunta', 'estudiar', 'videos'] },
  heladera: { lugar: 'casa', nombre: 'Heladera', x: 50, y: 372, alto: 100, acciones: ['picar', 'ensalada'] },
  cocina: { lugar: 'casa', nombre: 'Cocina', x: 108, y: 372, alto: 70, acciones: ['cocinar', 'torta'] },
  sofa: { lugar: 'casa', nombre: 'Sillón', x: 336, y: 372, alto: 50, acciones: ['descansar', 'partidoTele', 'serie'] },
  planta: { lugar: 'casa', cosa: true, precio: 40, nombre: 'Planta', x: 152, y: 206, alto: 50, acciones: ['regar'] },
  bici: { lugar: 'casa', cosa: true, precio: 120, nombre: 'Bicicleta fija', x: 330, y: 206, alto: 56, acciones: ['pedalear'] },
  cafetera: { lugar: 'casa', cosa: true, precio: 70, nombre: 'Cafetera', x: 160, y: 372, alto: 76, acciones: ['cafe'] },
  guitarra: { lugar: 'casa', cosa: true, precio: 90, nombre: 'Guitarra', x: 392, y: 372, alto: 96, acciones: ['guitarra'] },
  gato: { lugar: 'casa', cosa: true, precio: 150, nombre: 'Gato', x: 268, y: 372, alto: 34, acciones: ['mimar', 'jugarGato'] },

  pista: { lugar: 'parque', nombre: 'Pista', x: 90, y: 366, alto: 70, acciones: ['correr', 'elongar'] },
  conos: { lugar: 'parque', nombre: 'Conos', x: 190, y: 392, alto: 30, acciones: ['velocidad', 'desplazamientos'] },
  pasto: { lugar: 'parque', nombre: 'Pasto', x: 300, y: 330, alto: 30, acciones: ['picado', 'respirar'] },
  luzParque: { lugar: 'parque', quien: 'luz', horas: [9, 20], nombre: 'Luz', x: 372, y: 366, alto: 112, acciones: ['charlar', 'chiste', 'mate', 'senias', 'criticaBien', 'discutir'] },

  pizarron: { lugar: 'sede', nombre: 'Pizarrón', x: 118, y: 372, alto: 130, acciones: ['charlaTecnica', 'explicar'] },
  cafeSede: { lugar: 'sede', nombre: 'Mesa con facturas', x: 244, y: 372, alto: 60, acciones: ['facturas'] },
  titoSede: { lugar: 'sede', quien: 'tito', horas: [9, 22], nombre: 'Tito', x: 372, y: 372, alto: 112, acciones: ['charlar', 'chiste', 'consejo', 'anecdotas', 'discutir'] },

  tribuna: { lugar: 'cancha', nombre: 'Tribuna', x: 100, y: 372, alto: 150, acciones: ['mirarPartido', 'alentar'] },
  silbato: { lugar: 'cancha', nombre: 'Práctica de silbato', x: 240, y: 372, alto: 60, acciones: ['practicar'] },
  bufet: { lugar: 'cancha', nombre: 'Bufet', x: 400, y: 372, alto: 120, acciones: ['pancho'] },

  // De visita en la casa
  luzCasa: { lugar: 'casa', quien: 'luz', visita: true, nombre: 'Luz', x: 300, y: 372, alto: 112, acciones: ['charlar', 'chiste', 'mate', 'hablarPartido', 'senias', 'criticaBien', 'discutir', 'despedir'] },
  titoCasa: { lugar: 'casa', quien: 'tito', visita: true, nombre: 'Tito', x: 300, y: 372, alto: 112, acciones: ['charlar', 'chiste', 'consejo', 'anecdotas', 'mate', 'discutir', 'despedir'] }
}

// min: cuánto dura en el juego. ef: lo que cambia al completarla ('con' = la relación con la persona).
// emo: [emoción, motivo, horas, peso]. riesgo: probabilidad de que salga mal, con mal: { ef, emo }.
// abre: pantalla que abre al llegar. pose: cómo se dibuja mientras la hace
export const ACCIONES = {
  bano: { nombre: 'Baño de espuma', min: 50, ef: { higiene: 90, diversion: 12, energia: 6 }, emo: ['calma', 'Se dio un baño largo', 3, 2], pose: 'ducha' },
  ducha: { nombre: 'Ducha rápida', min: 20, ef: { higiene: 70 }, emo: ['impulso', 'Ducha con agua fría', 2, 2], pose: 'ducha' },
  dientes: { nombre: 'Lavarse los dientes', min: 6, ef: { higiene: 14 } },
  animo: { nombre: 'Darse ánimo', min: 15, ef: { confianza: 3 }, emo: ['seguridad', 'Se dio ánimo frente al espejo', 4, 3] },
  dormir: { nombre: 'Dormir', min: 480, ef: { energia: 100 }, emo: ['calma', 'Durmió bien', 4, 2], pose: 'cama' },
  siesta: { nombre: 'Siesta', min: 90, ef: { energia: 28 }, pose: 'cama' },
  look: { nombre: 'Cambiar el look', min: 5, ef: {}, abre: 'look' },
  pregunta: { nombre: 'Pregunta del día', min: 10, ef: {}, abre: 'pregunta', unaPorDia: true },
  estudiar: { nombre: 'Estudiar el reglamento', min: 90, ef: { reglamento: 8, diversion: -12, energia: -4 }, emo: ['foco', 'Estudió a fondo', 3, 2] },
  videos: { nombre: 'Mirar jugadas', min: 45, ef: { reglamento: 4, diversion: 6 }, emo: ['foco', 'Vio jugadas en cámara lenta', 2, 2] },
  picar: { nombre: 'Comer algo rápido', min: 10, ef: { hambre: 28 } },
  ensalada: { nombre: 'Ensalada', min: 25, ef: { hambre: 45, fisico: 1 } },
  cocinar: { nombre: 'Cocinar milanesas', min: 50, ef: { hambre: 85, diversion: 6 }, emo: ['alegria', 'Comió rico', 4, 2], riesgo: 0.1, mal: { ef: { hambre: 20 }, emo: ['tristeza', 'Se le quemaron las milanesas', 2, 2] } },
  torta: { nombre: 'Hacer una torta', min: 80, ef: { hambre: 55, diversion: 22 }, emo: ['alegria', 'Hizo una torta', 5, 3] },
  descansar: { nombre: 'Tirarse un rato', min: 40, ef: { energia: 8, diversion: 6 }, pose: 'sienta' },
  partidoTele: { nombre: 'Ver un partido', min: 70, ef: { diversion: 34, reglamento: 2 }, pose: 'sienta' },
  serie: { nombre: 'Ver una serie', min: 60, ef: { diversion: 48 }, emo: ['calma', 'Desconectó con una serie', 2, 1], pose: 'sienta' },
  regar: { nombre: 'Regarla', min: 5, ef: { diversion: 6 }, emo: ['calma', 'La planta está hermosa', 3, 1] },
  pedalear: { nombre: 'Pedalear', min: 45, ef: { fisico: 6, energia: -12, higiene: -14 }, emo: ['impulso', 'Entrenó en casa', 3, 2], pose: 'corre' },
  cafe: { nombre: 'Tomar un café', min: 8, ef: { energia: 14 }, emo: ['foco', 'Café recién hecho', 2, 2] },
  guitarra: { nombre: 'Tocar la guitarra', min: 40, ef: { diversion: 45 }, emo: ['alegria', 'Le salió un tema entero', 3, 2] },
  mimar: { nombre: 'Hacerle mimos', min: 12, ef: { social: 14, diversion: 8 }, emo: ['alegria', 'El gato ronroneó', 3, 2] },
  jugarGato: { nombre: 'Jugar con el gato', min: 20, ef: { diversion: 22, social: 8 }, riesgo: 0.15, mal: { ef: { diversion: 5 }, emo: ['bronca', 'El gato le rasguñó la mano', 1, 2] } },

  correr: { nombre: 'Correr', min: 50, ef: { fisico: 9, energia: -18, higiene: -24 }, emo: ['impulso', 'Corrió y se siente genial', 4, 3], pose: 'pista' },
  elongar: { nombre: 'Elongar', min: 20, ef: { fisico: 2, energia: 3 }, emo: ['calma', 'Elongó bien', 2, 1] },
  velocidad: { nombre: 'Piques cortos', min: 30, ef: { fisico: 7, energia: -14, higiene: -18 }, emo: ['impulso', 'Hizo sus mejores piques', 3, 2], pose: 'pista' },
  desplazamientos: { nombre: 'Practicar desplazamientos', min: 40, ef: { fisico: 4, confianza: 4, energia: -9, higiene: -10 }, pose: 'pista' },
  picado: { nombre: 'Jugar un picado', min: 60, ef: { diversion: 42, social: 24, fisico: 3, energia: -14, higiene: -20 }, emo: ['alegria', 'Se divirtió en el picado', 4, 2], pose: 'pista' },
  respirar: { nombre: 'Respirar hondo', min: 20, ef: { diversion: 6 }, emo: ['calma', 'Respiró y aflojó', 4, 4] },

  charlar: { nombre: 'Charlar', min: 30, ef: { social: 26, con: 6 }, social: true },
  chiste: { nombre: 'Contar un chiste', min: 10, ef: { social: 12, diversion: 12, con: 5 }, social: true, riesgo: 0.3, mal: { ef: { con: -3 }, emo: ['verguenza', 'Nadie se rió de su chiste', 2, 3] } },
  mate: { nombre: 'Tomar mate', min: 40, ef: { social: 32, con: 8, energia: 4 }, social: true, emo: ['alegria', 'Buenos mates y buena charla', 3, 2] },
  senias: { nombre: 'Practicar señas', min: 35, ef: { con: 7, reglamento: 3, confianza: 2 }, social: true },
  criticaBien: { nombre: 'Decirle qué puede mejorar', min: 15, ef: { con: 9, confianza: 2 }, social: true, riesgo: 0.4, mal: { ef: { con: -9 }, emo: ['bronca', 'Lo que dijo cayó mal', 3, 2] } },
  hablarPartido: { nombre: 'Hablar del último partido', min: 35, ef: { con: 9, reglamento: 3 }, social: true, emo: ['foco', 'Repasaron jugada por jugada', 3, 2] },
  discutir: { nombre: 'Discutir', min: 15, ef: { con: -14, social: 6 }, social: true, emo: ['bronca', 'Tuvo una discusión', 4, 3] },
  consejo: { nombre: 'Pedirle un consejo', min: 25, ef: { con: 4, confianza: 5, social: 10 }, social: true, emo: ['seguridad', 'Tito le dio un buen consejo', 5, 2] },
  anecdotas: { nombre: 'Escuchar anécdotas', min: 45, ef: { con: 7, social: 20, reglamento: 3 }, social: true, emo: ['alegria', 'Las historias de Tito', 3, 2] },
  despedir: { nombre: 'Despedirse', min: 4, ef: {}, abre: 'despedir' },

  charlaTecnica: { nombre: 'Ir a la charla técnica', min: 90, ef: { reglamento: 10, social: 14, energia: -7, diversion: -8 }, emo: ['foco', 'La charla técnica le sirvió', 5, 3] },
  explicar: { nombre: 'Explicar una regla', min: 30, ef: { confianza: 5, reglamento: 3 }, riesgo: 0.3, mal: { ef: { confianza: -4 }, emo: ['verguenza', 'Se trabó delante de todos', 3, 3] }, emo: ['seguridad', 'Explicó y lo entendieron', 4, 2] },
  facturas: { nombre: 'Comer una factura', min: 8, ef: { hambre: 18, diversion: 6 } },
  mirarPartido: { nombre: 'Mirar un partido', min: 70, ef: { reglamento: 5, diversion: 22, social: 8 }, emo: ['foco', 'Miró cómo dirigen otros', 3, 1] },
  alentar: { nombre: 'Hacer la ola', min: 15, ef: { diversion: 16, social: 8 }, emo: ['alegria', 'Hizo la ola', 2, 1] },
  practicar: { nombre: 'Practicar tres jugadas', min: 20, ef: {}, abre: 'practicar' },
  pancho: { nombre: 'Comer un pancho', min: 12, ef: { hambre: 38, monedas: -8 } },
  desmayo: { nombre: 'Dormir en el piso', min: 240, ef: { energia: 45, higiene: -10 }, emo: ['verguenza', 'Se durmió en cualquier lado', 5, 3], pose: 'piso' }
}

// Partidos y examen de cada semana. dia: 0 = lunes; hora del juego
export const CITAS = [
  { clave: 'partido1', tipo: 'partido', dia: 2, hora: 19, nombre: 'Partido del miércoles' },
  { clave: 'partido2', tipo: 'partido', dia: 5, hora: 16, nombre: 'Partido del sábado' },
  { clave: 'examen', tipo: 'examen', dia: 6, hora: 18, nombre: 'Examen de ascenso' }
]

// Opciones: [texto, ef, emo]
export const EVENTOS = [
  { titulo: 'Se rompió el silbato', texto: 'Lo probó antes de salir y no suena.', opciones: [['Comprar uno nuevo', { monedas: -20 }, ['seguridad', 'Silbato nuevo', 8, 2]], ['Pedirle uno a Luz', { luz: -4 }]] },
  { titulo: 'Es el cumpleaños de su mejor amiga', texto: 'Festeja esta noche.', opciones: [['Ir un rato', { social: 40, diversion: 30, energia: -20 }, ['alegria', 'La pasó genial en el cumpleaños', 8, 3]], ['Saludar por teléfono', { social: 8 }, ['tristeza', 'Se perdió el cumpleaños', 4, 1]]] },
  { titulo: 'Falta alguien para un encuentro de mini', texto: 'Le preguntan si puede cubrirlo hoy.', opciones: [['Voy', { monedas: 30, confianza: 5, energia: -18, higiene: -15 }, ['alegria', 'Los chicos le agradecieron', 6, 2]], ['Hoy no puedo', {}]] },
  { titulo: 'Va a haber un observador en el partido', texto: 'Se va a sentar en la platea con la planilla.', opciones: [['Repasar el reglamento', { reglamento: 5, diversion: -10 }, ['foco', 'Repasó para el observador', 10, 2]], ['No pensar en eso', {}, ['nervios', 'Lo van a observar', 10, 2]]] },
  { titulo: 'Un técnico se queja en un grupo', texto: 'Habla de un partido de la semana pasada.', opciones: [['No contestar', { confianza: -2 }, ['calma', 'Lo dejó pasar', 5, 2]], ['Contestarle ahí mismo', { confianza: -4 }, ['bronca', 'Discutió por mensajes', 8, 3]]] },
  { titulo: 'Luz no está de acuerdo', texto: 'Dice que en el último partido no se miraron nunca.', opciones: [['Escuchar y hablarlo', { luz: 9 }, ['calma', 'Lo hablaron bien', 5, 2]], ['Decirle que exagera', { luz: -12 }, ['bronca', 'Se enojaron', 6, 2]]] },
  { titulo: 'Le toca un viaje largo', texto: 'La próxima cancha queda a dos horas.', opciones: [['Ir con Luz y charlar', { luz: 7, social: 15 }], ['Dormir en el viaje', { energia: 15, luz: -2 }]] },
  { titulo: 'Un jugador le agradece', texto: 'Se lo cruza en la calle y le dice que dirigió muy bien.', opciones: [['Agradecerle', { confianza: 6, social: 8 }, ['seguridad', 'Le dijeron que dirige bien', 10, 3]]] },
  { titulo: 'Se cortó el agua caliente', texto: 'Justo hoy.', opciones: [['Bañarse igual', { higiene: 40 }, ['impulso', 'Baño helado', 4, 2]], ['Pagar el arreglo', { monedas: -25 }]] }
]
