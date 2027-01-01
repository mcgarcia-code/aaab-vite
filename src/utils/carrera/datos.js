// Mi carrera de árbitro: el contenido del juego (personas, trabajos, lugares, cosas, acciones, tienda y eventos).
// Para agregar algo alcanza con sumarlo acá; una cosa con dibujo nuevo, además, va en modelos.js

export const PIELES = ['#f6d2b5', '#e5b08a', '#c98a5e', '#95603c', '#5f3b26']
export const PELOS = ['#1d1512', '#5a3520', '#a9642a', '#e0b352', '#b9b6b2', '#c23b6b']
export const CAMISAS = ['#f4c430', '#2b2b36', '#d92d3a', '#37a7d6', '#46a35a']
export const PEINADOS = ['Corto', 'Largo', 'Rulos', 'Rodete', 'Pelado']

export const CATEGORIAS = ['Mini', 'Local', 'Federativo', 'Nacional B', 'Nacional A', 'Continental', 'Internacional']
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

// Torneos a los que se puede viajar según la categoría. Los Juegos Olímpicos son la meta
export const TORNEOS = {
  nacional: { nombre: 'Torneo Nacional', desde: 2, nota: 7.5, premio: 180, viaje: 'Son ocho horas de micro con toda la delegación arbitral.' },
  continental: { nombre: 'Torneo Continental', desde: 5, nota: 8, premio: 320, viaje: 'Primer vuelo con el uniforme en la valija de mano.' },
  mundial: { nombre: 'Mundial', desde: 6, nota: 8, premio: 500, viaje: 'Doce horas de avión y arbitraje de todos los continentes en el hotel.' },
  olimpico: { nombre: 'Juegos Olímpicos', desde: 6, nota: 8.5, premio: 1000, requiere: 'mundial', viaje: 'La villa olímpica. Todo lo que hizo hasta acá era para esto.' }
}

export const NECESIDADES = [
  { clave: 'energia', nombre: 'Energía', baja: 4.5 },
  { clave: 'hambre', nombre: 'Comida', baja: 6 },
  { clave: 'higiene', nombre: 'Higiene', baja: 3.5 },
  { clave: 'diversion', nombre: 'Diversión', baja: 4.5 },
  { clave: 'social', nombre: 'Compañía', baja: 3.5 }
]
export const HABILIDADES = [
  { clave: 'fisico', nombre: 'Estado físico' },
  { clave: 'reglamento', nombre: 'Reglamento' },
  { clave: 'confianza', nombre: 'Confianza' }
]

// Compañeros inventados. gusta y cansa: temas que suben el vínculo el doble o lo bajan. casa: colores de su living y su cosa favorita
export const PERSONAS = {
  luz: { nombre: 'Luz', que: 'Kinesióloga. No se le escapa un paso.', gusta: 'handball', cansa: 'chiste', casa: { piso: '#d9b98c', pared: '#8fcbbd', cosa: 'bici' }, persona: { piel: PIELES[2], pelo: PELOS[0], peinado: 'Rodete', camisa: CAMISAS[0], lentes: true } },
  tito: { nombre: 'Tito', que: 'Treinta años dirigiendo y mil historias.', gusta: 'anecdotas', cansa: 'futuro', casa: { piso: '#b98a62', pared: '#d8c08c', cosa: 'parrilla' }, persona: { piel: PIELES[0], pelo: PELOS[4], peinado: 'Corto', camisa: CAMISAS[1], lentes: false } },
  caro: { nombre: 'Caro', que: 'Maestra. Organiza todos los asados.', gusta: 'vida', cansa: 'quejarse', casa: { piso: '#e4c9a0', pared: '#f0a58f', cosa: 'karaoke' }, persona: { piel: PIELES[1], pelo: PELOS[3], peinado: 'Largo', camisa: CAMISAS[3], lentes: false } },
  rama: { nombre: 'Rama', que: 'Cocina en un restaurante y vive de buen humor.', gusta: 'chiste', cansa: 'reglas', casa: { piso: '#a7b6c9', pared: '#f2cf6b', cosa: 'metegol' }, persona: { piel: PIELES[3], pelo: PELOS[0], peinado: 'Rulos', camisa: CAMISAS[4], lentes: false } },
  meli: { nombre: 'Meli', que: 'Estudia Derecho y se sabe el reglamento de memoria.', gusta: 'reglas', cansa: 'anecdotas', casa: { piso: '#cdb6dd', pared: '#a9b8ea', cosa: 'biblioteca' }, persona: { piel: PIELES[4], pelo: PELOS[1], peinado: 'Rodete', camisa: CAMISAS[2], lentes: true } }
}

export const TRABAJOS = {
  docente: { nombre: 'Docencia', entra: 8, sale: 13, paga: 55, frases: ['¡Silencio, por favor!', 'Eso entra en la prueba.', '¿Quién borró el pizarrón?'] },
  oficina: { nombre: 'Oficina', entra: 9, sale: 16, paga: 80, frases: ['Te lo mando por mail.', 'Otra reunión más…', '¿Quién quiere café?'] },
  salud: { nombre: 'Enfermería', entra: 7, sale: 13, paga: 70, frases: ['Respirá hondo.', 'Que pase el que sigue.', 'Ya casi termina el turno.'] },
  cocina: { nombre: 'Cocina', entra: 10, sale: 15, paga: 60, frases: ['¡Marchan dos milanesas!', '¿Quién pidió sin sal?', 'Cuidado que quema.'] },
  comercio: { nombre: 'Comercio', entra: 9, sale: 14, paga: 58, frases: ['¿Te lo envuelvo?', 'Queda uno solo.', 'Hoy hay promo.'] }
}

export const nombreDe = (clave) =>
  [...NECESIDADES, ...HABILIDADES].find(x => x.clave === clave)?.nombre || PERSONAS[clave]?.nombre || clave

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

// Colores de la casa que se compran en la tienda
export const ESTILOS_CASA = {
  clasica: { nombre: 'Clásica', precio: 0, pared: '#ffd9a0', pared2: '#f7c583', bano: '#bfe6ee', pieza: '#f4b8a8', estudio: '#b4dcc8', living: '#e6b77e', cocina: '#f3dca6' },
  bosque: { nombre: 'Bosque', precio: 120, pared: '#a9cf9b', pared2: '#8dba80', bano: '#d5ecd8', pieza: '#cfe0a6', estudio: '#9cc7a6', living: '#b88a5c', cocina: '#dcd3a0' },
  mar: { nombre: 'Mar', precio: 120, pared: '#9fd4ea', pared2: '#7dbfdc', bano: '#e2f5fa', pieza: '#f7e3b4', estudio: '#a8d8e6', living: '#e9cf9c', cocina: '#c9e8ef' },
  cancha: { nombre: 'Cancha', precio: 200, pared: '#f2bd45', pared2: '#dfa52c', bano: '#dfeaf6', pieza: '#3f7ac2', estudio: '#f2bd45', living: '#2a69b4', cocina: '#e9eef5' }
}

const CONVERSAR = ['handball', 'finde', 'vida', 'chiste', 'reglas', 'anecdotas', 'futuro', 'quejarse', 'abrazo', 'disculpas']

// Cada lugar: tamaño, piso (zonas [x, y, ancho, largo, color]), paredes, tabiques bajos, cosas colgadas y muebles
// colgado: [pared, posición, altura, ancho, alto, qué, color]; pared 'y' = la de la derecha, 'x' = la de la izquierda
// calle: líneas blancas del medio de la calle. afuera: es al aire libre, sin paredes
export const LUGARES = {
  barrio: {
    nombre: 'El barrio', icono: 'bi-signpost-2', ancho: 18, largo: 16, entrada: [6, 12], pasto: true, sinGrilla: true, escala: 0.34,
    zonas: () => [
      [0, 0, 18, 16, '#86cd68'], [0, 6, 18, 4, '#d9d3c7'], [7, 0, 4, 16, '#d9d3c7'], [0, 7, 18, 2, '#6b6f80'], [8, 0, 2, 16, '#6b6f80'],
      // Caminitos desde cada puerta
      [1, 3, 1, 3, '#e8dcc0'], [6, 2, 1, 4, '#e8dcc0'], [2, 5, 5, 1, '#e8dcc0'], [11, 2, 7, 1, '#e8dcc0'], [13, 3, 1, 3, '#e8dcc0'],
      [6, 12, 1, 1, '#e8dcc0'], [0, 12, 3, 1, '#e8dcc0'], [2, 13, 1, 3, '#e8dcc0'], [3, 15, 4, 1, '#e8dcc0'], [11, 12, 2, 1, '#e8dcc0'],
      // Sendas peatonales
      ...[0, 1, 2, 3].flatMap(i => [[7.35, 7.1 + i * 0.5, 0.5, 0.28, '#ffffff'], [10.15, 7.1 + i * 0.5, 0.5, 0.28, '#ffffff'], [8.1 + i * 0.5, 6.35, 0.28, 0.5, '#ffffff'], [8.1 + i * 0.5, 9.15, 0.28, 0.5, '#ffffff']])
    ],
    calle: [[[0, 8], [7, 8]], [[11, 8], [18, 8]], [[9, 0], [9, 6]], [[9, 10], [9, 16]]]
  },
  casa: {
    nombre: 'Tu casa', icono: 'bi-house-door', ancho: 11, largo: 9, entrada: [6, 4], techo: true,
    zonas: (c) => [[0, 0, 3, 3, c.bano], [3, 0, 4, 3, c.pieza], [7, 0, 4, 3, c.estudio], [0, 3, 4, 6, c.cocina], [4, 3, 7, 6, c.living]],
    tabiques: [['x', 3, 0, 3], ['x', 7, 0, 3], ['y', 3, 0, 2], ['y', 3, 3, 6], ['y', 3, 7, 9], ['x', 4, 6, 9]],
    colgado: [['y', 1.15, 38, 0.7, 28, 'espejo'], ['y', 6.1, 40, 0.8, 26, 'ventana'], ['y', 9.1, 50, 0.9, 24, 'cuadro', '#d6303d'], ['x', 5.4, 44, 1.2, 28, 'ventana'], ['x', 7.6, 44, 1, 24, 'cuadro', '#2f7fd0']]
  },
  parque: {
    nombre: 'El parque', icono: 'bi-tree', ancho: 11, largo: 9, entrada: [5, 8], pasto: true,
    zonas: () => [[0, 0, 11, 9, '#7cc860'], [1, 1, 9, 1, '#d2694a'], [1, 6, 9, 1, '#d2694a'], [1, 1, 1, 6, '#d2694a'], [9, 1, 1, 6, '#d2694a'], [3, 3, 4, 2, '#93d977']],
    ruta: [[1, 1], [9, 1], [9, 6], [1, 6], [1, 1]]
  },
  pizzeria: {
    nombre: 'La pizzería', icono: 'bi-cup-hot', ancho: 9, largo: 8, entrada: [6, 7], techo: true, horas: [11, 24],
    zonas: () => [[0, 0, 9, 8, '#e9c79a'], [0, 0, 4, 8, '#d99a6a']], pared: ['#c5483f', '#a93a34'],
    colgado: [['y', 5, 36, 3.6, 26, 'cartel', '#ffd95a', 'Tercer tiempo'], ['x', 3, 40, 1.4, 28, 'ventana'], ['x', 6, 44, 1, 24, 'cuadro', '#46a35a']]
  },
  sede: {
    nombre: 'La sede', icono: 'bi-building', ancho: 9, largo: 8, entrada: [7, 7], techo: true, horas: [9, 23],
    zonas: () => [[0, 0, 9, 8, '#dccff0']], pared: ['#7a55b0', '#66449a'],
    colgado: [['y', 1.4, 26, 3, 46, 'pizarron'], ['y', 5.4, 40, 2.4, 24, 'cartel', '#ffffff', 'Sede AAAB'], ['x', 2.5, 40, 1.4, 28, 'ventana'], ['x', 5, 40, 1.4, 28, 'ventana']]
  },
  cancha: {
    nombre: 'La cancha', icono: 'bi-dribbble', ancho: 11, largo: 9, entrada: [9, 8], techo: true,
    zonas: () => [[0, 0, 11, 9, '#2a69b4']], area: true, pared: ['#8d66c4', '#7650ad'],
    colgado: [['x', 4, 46, 2.4, 26, 'marcador', '#262338']]
  },
  visita: { // la casa de un compañero: los colores y su cosa favorita salen de PERSONAS
    nombre: 'Visitar', icono: 'bi-people', ancho: 8, largo: 7, entrada: [6, 6], techo: true, horas: [10, 23],
    zonas: (c, p) => [[0, 0, 8, 7, p.casa.piso]],
    colgado: [['y', 2.2, 40, 1.2, 28, 'ventana'], ['y', 5.2, 42, 1, 26, 'cuadro', '#ffc93c'], ['x', 4, 40, 1.4, 28, 'ventana']]
  },
  trabajo: {
    nombre: 'El trabajo', ancho: 8, largo: 7, entrada: [4, 5], techo: true,
    zonas: () => [[0, 0, 8, 7, '#cfd9e2']], pared: ['#8fb4c9', '#789fb6'],
    colgado: [['y', 2, 40, 1.4, 28, 'ventana'], ['y', 4.6, 40, 1.4, 28, 'ventana'], ['x', 3, 42, 1.4, 26, 'cuadro', '#46a35a']]
  }
}

// La casa de otro árbitro que juega: la misma planta, con sus muebles y colores
LUGARES.vecino = { ...LUGARES.casa, nombre: 'Casa de otro árbitro', icono: 'bi-house-heart' }

// en: [x, y]. cosa: hay que comprarla. quien: es una persona. fijo: no se puede mover
// va: el lugar al que se entra; de: de quién es la casa; puerta: la baldosa de adelante, contada desde su esquina; rotulo: cartel en el barrio
const edificio = (modelo, en, puerta, va, rotulo, nombre, de) => ({ lugar: 'barrio', modelo, en, puerta, va, rotulo, nombre, de, fijo: true, acciones: [va === 'trabajo' ? 'pasarTrabajo' : 'entrar'] })
export const OBJETOS = {
  edCancha: edificio('edCancha', [0, 0], [1, 3], 'cancha', 'Cancha', 'La cancha'),
  edSede: edificio('edSede', [5, 0], [1, 2], 'sede', 'Sede', 'La sede'),
  edTrabajo: edificio('edTrabajo', [11, 0], [1, 2], 'trabajo', 'Trabajo', 'Tu trabajo'),
  edPizzeria: edificio('edPizzeria', [11, 4], [2, 0], 'pizzeria', 'Pizzería', 'La pizzería'),
  edParque: edificio('edParque', [13, 12], [-1, 0], 'parque', 'Parque', 'El parque'),
  miCasa: edificio('casa-clasica', [5, 10], [1, 2], 'casa', 'Tu casa', 'Tu casa'),
  casaLuz: edificio('casa-luz', [0, 4], [2, 1], 'visita', 'Luz', 'Casa de Luz', 'luz'),
  casaMeli: edificio('casa-meli', [16, 0], [0, 2], 'visita', 'Meli', 'Casa de Meli', 'meli'),
  casaTito: edificio('casa-tito', [0, 10], [1, 2], 'visita', 'Tito', 'Casa de Tito', 'tito'),
  casaCaro: edificio('casa-caro', [0, 14], [2, 0], 'visita', 'Caro', 'Casa de Caro', 'caro'),
  casaRama: edificio('casa-rama', [11, 10], [0, 2], 'visita', 'Rama', 'Casa de Rama', 'rama'),
  arbolB1: { lugar: 'barrio', modelo: 'arbolito', en: [4, 4], nombre: 'Árbol', acciones: ['respirar'] },
  arbolB2: { lugar: 'barrio', modelo: 'arbolito', en: [16, 4], nombre: 'Árbol', acciones: ['respirar'] },
  arbolB3: { lugar: 'barrio', modelo: 'arbolito', en: [4, 14], nombre: 'Árbol', acciones: ['respirar'] },
  arbolB4: { lugar: 'barrio', modelo: 'arbolito', en: [3, 1], nombre: 'Árbol', acciones: ['respirar'] },
  arbolB5: { lugar: 'barrio', modelo: 'arbolito', en: [14, 0], nombre: 'Árbol', acciones: ['respirar'] },
  arbolB6: { lugar: 'barrio', modelo: 'arbolito', en: [3, 10], nombre: 'Árbol', acciones: ['respirar'] },
  farol1: { lugar: 'barrio', modelo: 'farol', en: [7, 6], nombre: 'Farol', acciones: ['mirarBarrio'] },
  farol2: { lugar: 'barrio', modelo: 'farol', en: [10, 9], nombre: 'Farol', acciones: ['mirarBarrio'] },
  farol3: { lugar: 'barrio', modelo: 'farol', en: [7, 14], nombre: 'Farol', acciones: ['mirarBarrio'] },
  farol4: { lugar: 'barrio', modelo: 'farol', en: [16, 6], nombre: 'Farol', acciones: ['mirarBarrio'] },
  kiosco: { lugar: 'barrio', modelo: 'kiosco', en: [15, 4], nombre: 'Kiosco', acciones: ['alfajor', 'charlaKiosco'] },
  bancoB: { lugar: 'barrio', modelo: 'banquito', en: [5, 14], nombre: 'Banco de la esquina', acciones: ['mirarGente', 'mirarBarrio'] },
  perro: { lugar: 'barrio', modelo: 'perro', en: [4, 12], nombre: 'Silbato, el perro del barrio', acciones: ['mimarPerro', 'pasearPerro'] },

  ducha: { lugar: 'casa', modelo: 'ducha', en: [0, 0], nombre: 'Ducha', acciones: ['ducha', 'cantarDucha'] },
  espejo: { lugar: 'casa', modelo: 'lavatorio', en: [1, 0], nombre: 'Espejo', acciones: ['dientes', 'animo', 'seniasEspejo'], fijo: true },
  inodoro: { lugar: 'casa', modelo: 'inodoro', en: [2, 0], nombre: 'Inodoro', acciones: ['inodoro'] },
  ropero: { lugar: 'casa', modelo: 'ropero', en: [3, 0], nombre: 'Ropero', acciones: ['look'] },
  cama: { lugar: 'casa', modelo: 'cama', en: [4, 0], nombre: 'Cama', acciones: ['dormir', 'siesta'] },
  escritorio: { lugar: 'casa', modelo: 'escritorio', en: [8, 0], nombre: 'Escritorio', acciones: ['pregunta', 'estudiar', 'videos', 'informe'] },
  heladera: { lugar: 'casa', modelo: 'heladera', en: [0, 3], nombre: 'Heladera', acciones: ['picar', 'ensalada'] },
  cocina: { lugar: 'casa', modelo: 'cocina', en: [0, 5], nombre: 'Cocina', acciones: ['cocinar', 'torta'] },
  mesa: { lugar: 'casa', modelo: 'mesa', en: [2, 6], nombre: 'Mesa', acciones: ['desayuno', 'mensajes'] },
  sofa: { lugar: 'casa', modelo: 'sofa', en: [4, 6], nombre: 'Sillón', acciones: ['partidoTele', 'serie', 'descansar'] },
  tele: { lugar: 'casa', modelo: 'tele', en: [7, 6], nombre: 'Tele', acciones: ['bailar'] },
  planta: { lugar: 'casa', cosa: true, precio: 40, modelo: 'planta', en: [10, 3], nombre: 'Planta', acciones: ['regar'] },
  lampara: { lugar: 'casa', cosa: true, precio: 45, modelo: 'lampara', en: [4, 4], nombre: 'Lámpara', acciones: ['leer'] },
  alfombra: { lugar: 'casa', cosa: true, precio: 50, modelo: 'alfombra', en: [5, 6], nombre: 'Alfombra', acciones: ['yoga'] },
  cafetera: { lugar: 'casa', cosa: true, precio: 70, modelo: 'cafetera', en: [0, 7], nombre: 'Cafetera', acciones: ['cafe'] },
  guitarra: { lugar: 'casa', cosa: true, precio: 90, modelo: 'guitarra', en: [8, 4], nombre: 'Guitarra', acciones: ['guitarra'] },
  biblioteca: { lugar: 'casa', cosa: true, precio: 110, modelo: 'biblioteca', en: [7, 0], nombre: 'Biblioteca', acciones: ['novela', 'historia'] },
  vitrina: { lugar: 'casa', cosa: true, precio: 120, modelo: 'vitrina', en: [6, 0], nombre: 'Vitrina', acciones: ['recuerdos'] },
  bici: { lugar: 'casa', cosa: true, precio: 130, modelo: 'bici', en: [10, 0], nombre: 'Bicicleta fija', acciones: ['pedalear'] },
  gato: { lugar: 'casa', cosa: true, precio: 150, modelo: 'gato', en: [6, 5], nombre: 'Gato', acciones: ['mimar', 'jugarGato', 'contarleGato'] },
  consola: { lugar: 'casa', cosa: true, precio: 170, modelo: 'consola', en: [8, 8], nombre: 'Consola', acciones: ['jugarConsola'] },
  metegol: { lugar: 'casa', cosa: true, precio: 220, modelo: 'metegol', en: [9, 5], nombre: 'Metegol', acciones: ['metegol'] },
  parrilla: { lugar: 'casa', cosa: true, precio: 240, modelo: 'parrilla', en: [10, 8], nombre: 'Parrilla', acciones: ['asado'] },

  arbol1: { lugar: 'parque', modelo: 'arbol', en: [0, 0], nombre: 'Árbol', acciones: ['respirar'] },
  arbol2: { lugar: 'parque', modelo: 'arbol', en: [10, 0], nombre: 'Árbol', acciones: ['respirar'] },
  arbol3: { lugar: 'parque', modelo: 'arbol', en: [0, 8], nombre: 'Árbol', acciones: ['respirar'] },
  pista: { lugar: 'parque', modelo: 'conos', en: [3, 7], nombre: 'Pista y conos', acciones: ['correr', 'velocidad', 'desplazamientos', 'elongar'] },
  arco: { lugar: 'parque', modelo: 'arco', en: [2, 3], nombre: 'Arco', acciones: ['picado', 'penales'] },
  banco: { lugar: 'parque', modelo: 'banco', en: [8, 3], nombre: 'Banco', acciones: ['mirarGente'] },
  carrito: { lugar: 'parque', modelo: 'carrito', en: [10, 7], nombre: 'Heladero', acciones: ['helado'] },

  horno: { lugar: 'pizzeria', modelo: 'horno', en: [0, 0], nombre: 'Horno de pizza', acciones: ['pizza', 'invitarPizza'] },
  karaoke: { lugar: 'pizzeria', modelo: 'karaoke', en: [5, 0], nombre: 'Karaoke', acciones: ['karaoke'] },
  metegolBar: { lugar: 'pizzeria', modelo: 'metegol', en: [1, 4], nombre: 'Metegol', acciones: ['metegol'] },
  mesaBar: { lugar: 'pizzeria', modelo: 'mesa', en: [6, 3], nombre: 'Mesa del tercer tiempo', acciones: ['tercerTiempo', 'truco'] },

  pizarron: { lugar: 'sede', modelo: 'sillas', en: [2, 2], nombre: 'Charla técnica', acciones: ['charlaTecnica', 'explicar'] },
  mesaSede: { lugar: 'sede', modelo: 'mesaLarga', en: [5, 2], nombre: 'Mesa con facturas', acciones: ['facturas', 'ayudarCurso'] },

  tribuna: { lugar: 'cancha', modelo: 'tribuna', en: [3, 0], fondo: true, nombre: 'Tribuna', acciones: ['mirarPartido', 'alentar'] },
  silbato: { lugar: 'cancha', modelo: 'silbato', en: [6, 5], nombre: 'Práctica de silbato', acciones: ['practicar'] },
  bufet: { lugar: 'cancha', modelo: 'bufet', en: [0, 0], nombre: 'Bufet', acciones: ['pancho'] },

  sofaVisita: { lugar: 'visita', modelo: 'sofa', en: [0, 2], nombre: 'Sillón', acciones: ['pelicula', 'descansar'] },
  mesaVisita: { lugar: 'visita', modelo: 'mesa', en: [5, 1], nombre: 'Mesa', acciones: ['comerJuntos', 'truco'] },
  plantaVisita: { lugar: 'visita', modelo: 'planta', en: [0, 0], nombre: 'Planta', acciones: ['regar'] },

  puesto: { lugar: 'trabajo', modelo: 'mostrador', en: [2, 1], nombre: 'Tu puesto', acciones: ['trabajar'] },
  plantaTrabajo: { lugar: 'trabajo', modelo: 'planta', en: [0, 0], nombre: 'Planta', acciones: ['regar'] }
}
// Dónde se para cada compañero fuera de su casa, y en qué horario se lo encuentra
const ENCUENTROS = {
  barrio: { luz: [3, 6, 7, 9], rama: [12, 9, 9, 15], caro: [3, 9, 16, 19], meli: [14, 6, 8, 12], tito: [6, 9, 17, 22] },
  parque: { luz: [7, 4, 9, 13], rama: [5, 4, 16, 20] },
  pizzeria: { rama: [4, 3, 20, 24], caro: [7, 6, 20, 24], tito: [3, 6, 12, 16] },
  sede: { tito: [7, 4, 9, 22], meli: [4, 5, 15, 22] },
  cancha: { caro: [8, 5, 10, 20], meli: [4, 6, 14, 20] }
}
for (const [lugar, gente] of Object.entries(ENCUENTROS)) {
  for (const [quien, [x, y, desde, hasta]] of Object.entries(gente)) {
    OBJETOS[`${quien}-${lugar}`] = { lugar, quien, en: [x, y], horas: [desde, hasta], nombre: PERSONAS[quien].nombre, acciones: CONVERSAR }
  }
}
// La visita en tu casa y quien te recibe en la suya
for (const quien of Object.keys(PERSONAS)) {
  OBJETOS[`${quien}-casa`] = { lugar: 'casa', quien, visita: true, en: [6, 4], nombre: PERSONAS[quien].nombre, acciones: [...CONVERSAR, 'mate', 'despedir'] }
  OBJETOS[`${quien}-visita`] = { lugar: 'visita', quien, anfitrion: true, en: [3, 3], nombre: PERSONAS[quien].nombre, acciones: [...CONVERSAR, 'mate'] }
}

// min: cuánto dura en el juego. ef: lo que cambia al completarla ('con' = el vínculo con la persona).
// Todas suman monedas según lo que duran, salvo las que cuestan (ef.monedas negativo).
// emo: [emoción, motivo, horas, peso]. riesgo: probabilidad de que salga mal, con mal: { ef, emo }. abre: pantalla que abre al llegar.
// pose: cama | sienta | ducha | bici | ruta | hace. dice: globos que alternan [personaje, la otra persona]
export const ACCIONES = {
  ducha: { nombre: 'Ducharse', min: 20, ef: { higiene: 80 }, emo: ['impulso', 'Recién salió de la ducha', 2, 1], pose: 'ducha' },
  cantarDucha: { nombre: 'Cantar en la ducha', min: 35, ef: { higiene: 90, diversion: 18 }, emo: ['alegria', 'Cantó a los gritos en la ducha', 3, 2], pose: 'ducha', dice: ['♪ Dale campeón… ♪', '♪ La, la, laaa ♪'] },
  dientes: { nombre: 'Lavarse los dientes', min: 6, ef: { higiene: 14 } },
  animo: { nombre: 'Darse ánimo', min: 15, ef: { confianza: 3 }, emo: ['seguridad', 'Se dio ánimo frente al espejo', 4, 3], dice: ['Hoy la rompo.', 'Nadie me mueve.'] },
  seniasEspejo: { nombre: 'Practicar señas', min: 25, ef: { reglamento: 4, confianza: 3 }, emo: ['foco', 'Tiene las señas afiladas', 3, 1], dice: ['Pasos. Saca blanco.', 'Dos minutos, siete.'] },
  inodoro: { nombre: 'Ir al baño', min: 8, ef: { higiene: 4, diversion: 3 } },
  dormir: { nombre: 'Dormir', min: 480, ef: { energia: 100 }, emo: ['calma', 'Durmió bien', 4, 2], pose: 'cama' },
  siesta: { nombre: 'Siesta', min: 90, ef: { energia: 28 }, pose: 'cama' },
  look: { nombre: 'Cambiar el look', min: 5, ef: {}, abre: 'look' },
  pregunta: { nombre: 'Pregunta del día', min: 10, ef: {}, abre: 'pregunta', unaPorDia: true },
  estudiar: { nombre: 'Estudiar el reglamento', min: 90, ef: { reglamento: 8, diversion: -12, energia: -4 }, emo: ['foco', 'Estudió a fondo', 3, 2], dice: ['Regla 8, punto…', '¿Y si pisa la línea?'] },
  videos: { nombre: 'Mirar sus partidos', min: 45, ef: { reglamento: 5, diversion: 4 }, emo: ['foco', 'Se vio dirigir en cámara lenta', 2, 2], dice: ['¡Esa la vi mal!', 'Tendría que estar más cerca.'] },
  informe: { nombre: 'Escribir un informe', min: 40, ef: { reglamento: 3, diversion: -8, monedas: 12 }, dice: ['A los 23 minutos del…', '¿«Protestar» va con…?'] },
  picar: { nombre: 'Comer algo rápido', min: 10, ef: { hambre: 28 } },
  ensalada: { nombre: 'Ensalada', min: 25, ef: { hambre: 45, fisico: 1 } },
  cocinar: { nombre: 'Cocinar milanesas', min: 50, ef: { hambre: 85, diversion: 6 }, emo: ['alegria', 'Comió rico', 4, 2], riesgo: 0.1, mal: { ef: { hambre: 20 }, emo: ['tristeza', 'Se le quemaron las milanesas', 2, 2] } },
  torta: { nombre: 'Hacer una torta', min: 80, ef: { hambre: 55, diversion: 22 }, emo: ['alegria', 'Hizo una torta', 5, 3] },
  desayuno: { nombre: 'Desayunar tranqui', min: 30, ef: { hambre: 40, diversion: 8 }, emo: ['calma', 'Desayunó sin apuro', 3, 1] },
  mensajes: { nombre: 'Contestar el grupo de árbitros', min: 15, ef: { social: 18, diversion: 6 }, dice: ['Jajaja, mirá esto.', '¿Quién va el sábado?'] },
  partidoTele: { nombre: 'Ver handball', min: 70, ef: { diversion: 34, reglamento: 2 }, pose: 'sienta', dice: ['¡Eso era pasivo!', 'Qué golazo.'] },
  serie: { nombre: 'Ver una serie', min: 60, ef: { diversion: 48 }, emo: ['calma', 'Desconectó con una serie', 2, 1], pose: 'sienta' },
  descansar: { nombre: 'Tirarse un rato', min: 40, ef: { energia: 8, diversion: 6 }, pose: 'sienta' },
  bailar: { nombre: 'Bailar', min: 25, ef: { diversion: 32, energia: -6, fisico: 1 }, emo: ['alegria', 'Bailó como si nadie mirara', 3, 2], dice: ['♪ ♫ ♪', '¡Epa!'] },
  regar: { nombre: 'Regarla', min: 5, ef: { diversion: 6 }, emo: ['calma', 'La planta está hermosa', 3, 1] },
  leer: { nombre: 'Leer bajo la lámpara', min: 40, ef: { diversion: 24 }, emo: ['calma', 'Leyó un rato', 3, 2] },
  yoga: { nombre: 'Hacer yoga', min: 35, ef: { fisico: 4, energia: 6, diversion: 8 }, emo: ['calma', 'Hizo yoga', 5, 3] },
  cafe: { nombre: 'Tomar un café', min: 8, ef: { energia: 14 }, emo: ['foco', 'Café recién hecho', 2, 2] },
  guitarra: { nombre: 'Tocar la guitarra', min: 40, ef: { diversion: 45 }, emo: ['alegria', 'Le salió un tema entero', 3, 2], dice: ['♪ ♫', '♫ ♪ ♫'] },
  novela: { nombre: 'Leer una novela', min: 60, ef: { diversion: 38 }, emo: ['calma', 'Se perdió en la novela', 4, 2] },
  historia: { nombre: 'Leer historia del handball', min: 50, ef: { reglamento: 6, diversion: 12 }, emo: ['foco', 'Aprendió algo del deporte', 3, 2] },
  recuerdos: { nombre: 'Mirar los recuerdos', min: 12, ef: { confianza: 4, diversion: 8 }, emo: ['seguridad', 'Se acordó de todo lo que logró', 5, 3] },
  pedalear: { nombre: 'Pedalear', min: 45, ef: { fisico: 6, energia: -12, higiene: -14 }, emo: ['impulso', 'Entrenó en casa', 3, 2], pose: 'bici' },
  mimar: { nombre: 'Hacerle mimos', min: 12, ef: { social: 14, diversion: 8 }, emo: ['alegria', 'El gato ronroneó', 3, 2], dice: ['¿Quién es lo más lindo?', 'Prrr…'] },
  jugarGato: { nombre: 'Jugar con el gato', min: 20, ef: { diversion: 22, social: 8 }, riesgo: 0.15, mal: { ef: { diversion: 5 }, emo: ['bronca', 'El gato le rasguñó la mano', 1, 2] } },
  contarleGato: { nombre: 'Contarle el partido al gato', min: 20, ef: { social: 14, confianza: 2 }, emo: ['calma', 'El gato supo escuchar', 3, 2], dice: ['¡Y ahí cobré pasos!', 'El gato bosteza.'] },
  jugarConsola: { nombre: 'Jugar a la consola', min: 60, ef: { diversion: 55, energia: -4 }, emo: ['alegria', 'Pasó de nivel', 2, 2], dice: ['¡Dale, dale!', 'Una más y corto.'] },
  metegol: { nombre: 'Jugar al metegol', min: 30, ef: { diversion: 34, social: 14 }, emo: ['alegria', 'Ganó al metegol', 2, 2], dice: ['¡Sin molinete!', '¡Gooool!'] },
  asado: { nombre: 'Hacer un asado', min: 150, ef: { hambre: 95, social: 35, diversion: 25, energia: -8 }, emo: ['alegria', 'Aplauso para el asador', 10, 4], dice: ['Le falta un ratito.', '¡Un aplauso para el asador!'] },
  mate: { nombre: 'Tomar mate', min: 40, ef: { social: 32, con: 8, energia: 4 }, social: true, emo: ['alegria', 'Buenos mates y buena charla', 3, 2], dice: ['¿Dulce o amargo?', 'Amargo, siempre.', 'Se lavó la yerba.', 'Dale, uno más.'] },

  correr: { nombre: 'Correr en la pista', min: 50, ef: { fisico: 9, energia: -18, higiene: -24 }, emo: ['impulso', 'Corrió y se siente genial', 4, 3], pose: 'ruta' },
  velocidad: { nombre: 'Piques cortos', min: 30, ef: { fisico: 7, energia: -14, higiene: -18 }, emo: ['impulso', 'Hizo sus mejores piques', 3, 2], pose: 'ruta' },
  desplazamientos: { nombre: 'Practicar desplazamientos', min: 40, ef: { fisico: 4, confianza: 4, energia: -9, higiene: -10 }, pose: 'ruta' },
  elongar: { nombre: 'Elongar', min: 20, ef: { fisico: 2, energia: 3 }, emo: ['calma', 'Elongó bien', 2, 1] },
  picado: { nombre: 'Jugar un picado', min: 60, ef: { diversion: 42, social: 24, fisico: 3, energia: -14, higiene: -20 }, emo: ['alegria', 'Se divirtió en el picado', 4, 2], dice: ['¡Pasala!', '¡Falta! Ah, no dirijo hoy.'] },
  penales: { nombre: 'Tirar siete metros', min: 25, ef: { diversion: 24, energia: -6, fisico: 2 }, riesgo: 0.25, mal: { ef: { diversion: 8 }, emo: ['verguenza', 'La tiró al río', 1, 1] }, dice: ['Al ángulo…', '¡Adentro!'] },
  mirarGente: { nombre: 'Mirar pasar a la gente', min: 30, ef: { diversion: 12, social: 10, energia: 4 }, emo: ['calma', 'Se sentó a no hacer nada', 3, 2] },
  respirar: { nombre: 'Respirar hondo', min: 20, ef: { diversion: 6 }, emo: ['calma', 'Respiró y aflojó', 4, 4] },
  helado: { nombre: 'Comprar un helado', min: 10, ef: { hambre: 15, diversion: 16, monedas: -6 }, emo: ['alegria', 'Helado de dulce de leche', 3, 2] },

  pizza: { nombre: 'Comer una porción', min: 20, ef: { hambre: 45, diversion: 8, monedas: -8 } },
  invitarPizza: { nombre: 'Invitar pizza a todos', min: 60, ef: { hambre: 70, social: 40, diversion: 20, todos: 5, monedas: -35 }, emo: ['alegria', 'Invitó la pizza del tercer tiempo', 8, 3], dice: ['¡Hoy invito yo!', '¡Grande!'] },
  karaoke: { nombre: 'Cantar karaoke', min: 25, ef: { diversion: 45, social: 18, confianza: 2 }, emo: ['alegria', 'Hubo ovación en el karaoke', 4, 3], riesgo: 0.3, mal: { ef: { diversion: 20 }, emo: ['verguenza', 'Desafinó todo el tema', 2, 3] }, dice: ['♪ Y volveré, volveréee ♪', '♪ ¡Todos juntos! ♪'] },
  tercerTiempo: { nombre: 'Contar el partido', min: 45, ef: { social: 34, diversion: 16, reglamento: 2 }, emo: ['calma', 'Se rió de lo que pasó en la cancha', 5, 3], dice: ['Y el técnico me dice…', '¡No te puedo creer!'] },
  truco: { nombre: 'Jugar al truco', min: 50, ef: { diversion: 40, social: 24 }, emo: ['alegria', 'Ganó al truco', 3, 2], dice: ['¡Quiero retruco!', 'Son buenas…'] },

  charlaTecnica: { nombre: 'Escuchar la charla', min: 90, ef: { reglamento: 10, social: 14, energia: -7, diversion: -8 }, emo: ['foco', 'La charla técnica le sirvió', 5, 3] },
  explicar: { nombre: 'Explicar una regla', min: 30, ef: { confianza: 5, reglamento: 3 }, riesgo: 0.3, mal: { ef: { confianza: -4 }, emo: ['verguenza', 'Se trabó delante de todos', 3, 3] }, emo: ['seguridad', 'Explicó y lo entendieron', 4, 2] },
  facturas: { nombre: 'Comer una factura', min: 8, ef: { hambre: 18, diversion: 6 } },
  ayudarCurso: { nombre: 'Ayudar en el curso de árbitros', min: 100, ef: { reglamento: 5, confianza: 5, social: 20, monedas: 25, energia: -8 }, emo: ['seguridad', 'Le enseñó a la próxima camada', 6, 3], dice: ['El brazo bien arriba.', '¡Muy buena esa!'] },
  mirarPartido: { nombre: 'Mirar un partido', min: 70, ef: { reglamento: 5, diversion: 22, social: 8 }, emo: ['foco', 'Miró cómo dirigen otros', 3, 1] },
  alentar: { nombre: 'Hacer la ola', min: 15, ef: { diversion: 16, social: 8 }, emo: ['alegria', 'Hizo la ola', 2, 1], dice: ['¡Ooooola!', '¡Otra más!'] },
  practicar: { nombre: 'Practicar tres jugadas', min: 20, ef: {}, abre: 'practicar' },
  pancho: { nombre: 'Comer un pancho', min: 12, ef: { hambre: 38, monedas: -7 } },
  pelicula: { nombre: 'Ver una película', min: 100, ef: { diversion: 50, social: 22, con: 7 }, emo: ['alegria', 'Noche de película', 4, 2], pose: 'sienta', dice: ['No me cuentes el final.', '¿Hay pochoclo?'] },
  comerJuntos: { nombre: 'Comer juntos', min: 60, ef: { hambre: 80, social: 30, con: 8 }, emo: ['alegria', 'Cenó en buena compañía', 5, 2], dice: ['¡Qué rico!', 'La receta es secreta.'] },

  handball: { nombre: 'Hablar de handball', min: 30, ef: { social: 24, con: 6, reglamento: 2 }, social: true, dice: ['¿Viste la final?', '¡Qué arquera, por favor!', 'Ese pasivo estaba bien.', 'Yo lo levantaba antes.'] },
  finde: { nombre: 'Contarle el fin de semana', min: 25, ef: { social: 22, con: 6 }, social: true, emo: ['calma', 'Se sacó el partido de encima', 4, 2], dice: ['Me gritaron de todo.', '¿Y qué hiciste?', 'Respiré y seguí.', 'Así se hace.'] },
  vida: { nombre: 'Preguntarle por su vida', min: 30, ef: { social: 28, con: 7 }, social: true, dice: ['¿Y vos cómo andás?', 'Cansancio, pero bien.', '¿Y el trabajo?', 'Ahí va, ahí va.'] },
  chiste: { nombre: 'Contar un chiste', min: 10, ef: { social: 12, diversion: 12, con: 5 }, social: true, riesgo: 0.25, mal: { ef: { con: -3 }, emo: ['verguenza', 'Nadie se rió de su chiste', 2, 3] }, dice: ['¿Qué le dice un poste a otro?', '¿Qué?', 'Nada, son postes.', '…'] },
  reglas: { nombre: 'Discutir una regla', min: 35, ef: { con: 5, social: 12, reglamento: 4 }, social: true, dice: ['¿Y si cae adentro?', 'Depende del cuerpo.', 'No, mirá el punto…', '¡Tenés razón!'] },
  anecdotas: { nombre: 'Contar anécdotas de viaje', min: 45, ef: { con: 6, social: 24, diversion: 14 }, social: true, emo: ['alegria', 'Se rieron recordando viajes', 4, 2], dice: ['¿Te acordás del micro?', '¡El que se rompió!', 'Dormimos en la ruta.', 'Lo mejor del torneo.'] },
  futuro: { nombre: 'Soñar con los Juegos', min: 25, ef: { con: 6, social: 14, confianza: 3 }, social: true, emo: ['impulso', 'Sueña en grande', 5, 2], dice: ['Un día llegamos.', '¿A los Juegos?', 'A los Juegos.', 'Vamos, entonces.'] },
  quejarse: { nombre: 'Quejarse de un técnico', min: 20, ef: { con: 4, social: 14 }, social: true, dice: ['¡Protesta todo!', '¿Todo, todo?', 'Hasta el saque inicial.', 'Lo conozco…'] },
  abrazo: { nombre: 'Darle un abrazo', min: 5, ef: { con: 5, social: 14 }, social: true, vinculo: 30, emo: ['alegria', 'Un abrazo a tiempo', 4, 3] },
  disculpas: { nombre: 'Pedirle disculpas', min: 10, ef: { con: 9 }, social: true, vinculoMaximo: 35, dice: ['Estuve mal.', 'Gracias por decirlo.'] },
  despedir: { nombre: 'Despedirse', min: 4, ef: {}, abre: 'despedir' },

  entrar: { nombre: 'Entrar', min: 1, ef: {}, abre: 'entrar' },
  curiosear: { nombre: 'Mirar de cerca', min: 4, ef: { diversion: 4 } },
  saludarVecino: { nombre: 'Dejarle un saludo', min: 5, ef: {}, abre: 'saludo' },
  hamaca: { nombre: 'Hamacarse un rato', min: 15, ef: { diversion: 18 }, emo: ['alegria', 'Se hamacó como en la infancia', 3, 2] },
  feriaComprar: { nombre: 'Comprar algo rico en la feria', min: 20, ef: { hambre: 30, diversion: 12, social: 8, monedas: -10 }, emo: ['alegria', 'Encontró empanadas en la feria', 4, 2] },
  fotoEstatua: { nombre: 'Sacarse una foto', min: 8, ef: { confianza: 3, diversion: 8 }, emo: ['seguridad', 'Foto con el silbato gigante', 5, 2] },
  pasarTrabajo: { nombre: 'Saludar a quien esté de turno', min: 10, ef: { social: 12 } },
  mirarBarrio: { nombre: 'Mirar el barrio', min: 15, ef: { diversion: 8 }, emo: ['calma', 'El barrio estaba lindo', 3, 1] },
  alfajor: { nombre: 'Comprar un alfajor', min: 5, ef: { hambre: 14, diversion: 8, monedas: -4 }, emo: ['alegria', 'Alfajor triple', 2, 1] },
  charlaKiosco: { nombre: 'Charlar en el kiosco', min: 15, ef: { social: 16, diversion: 4 }, dice: ['¿Dirigís el sábado?', 'A las 16. ¿Venís?', '¡Obvio!'] },
  mimarPerro: { nombre: 'Hacerle mimos', min: 8, ef: { social: 10, diversion: 10 }, emo: ['alegria', 'Silbato le movió la cola', 3, 2], dice: ['¡Hola, Silbato!', '¡Guau!'] },
  pasearPerro: { nombre: 'Sacarlo a pasear', min: 30, ef: { diversion: 18, social: 10, fisico: 2, energia: -5 }, emo: ['alegria', 'Paseó con Silbato', 4, 2], dice: ['¡Despacio, Silbato!', '¡Guau, guau!'] },

  trabajar: { nombre: 'Trabajar', min: 300, ef: { energia: -16, diversion: -10, social: 16 } },
  ir: { nombre: 'Caminar', min: 1, ef: {} },
  desmayo: { nombre: 'Dormir en el piso', min: 240, ef: { energia: 45, higiene: -10 }, emo: ['verguenza', 'Se durmió en cualquier lado', 5, 3], pose: 'piso' }
}

// ── Tienda ── Lo de la casa sale de OBJETOS y los colores, de ESTILOS_CASA
export const ACCESORIOS = {
  vincha: { nombre: 'Vincha', precio: 25 },
  gorra: { nombre: 'Gorra', precio: 50 },
  anteojos: { nombre: 'Anteojos de sol', precio: 60 },
  auriculares: { nombre: 'Auriculares', precio: 90 },
  silbatoOro: { nombre: 'Silbato dorado', precio: 300 }
}
// horas: cuánto tiempo del juego lleva
export const SALIDAS = {
  masaje: { nombre: 'Masaje', precio: 45, horas: 1, texto: 'Las piernas lo agradecen', ef: { energia: 25, fisico: 3 }, emo: ['calma', 'Masaje descontracturante', 6, 3] },
  kinesiologia: { nombre: 'Kinesiología', precio: 30, horas: 1, texto: 'Vuelve un día antes de la lesión', ef: { energia: 5 }, emo: ['calma', 'Salió mejor de kinesiología', 6, 2] },
  cine: { nombre: 'Cine con tu pareja arbitral', precio: 40, horas: 3, texto: 'Prohibido hablar de handball', ef: { diversion: 45, social: 30, pareja: 10 }, emo: ['alegria', 'Fueron al cine', 6, 2] },
  clinica: { nombre: 'Clínica de arbitraje', precio: 150, horas: 5, texto: 'Un día entero con instructores', ef: { reglamento: 15, confianza: 8, energia: -15 }, emo: ['foco', 'Hizo una clínica de arbitraje', 24, 4] },
  mar: { nombre: 'Escapada al mar', precio: 180, horas: 10, texto: 'Arena, viento y cero silbatos', ef: { diversion: 90, energia: 40, higiene: 20 }, emo: ['calma', 'Fue a ver el mar', 48, 5] }
}
// En qué se le va el viaje a un torneo: [texto, ef, emo]
export const VIAJES = [
  ['Mates y anécdotas con la delegación', { social: 30, todos: 4, energia: -8 }, ['alegria', 'Se rieron todo el viaje', 12, 3]],
  ['Repasar jugadas con su pareja', { reglamento: 5, pareja: 6 }, ['foco', 'Llegó con las jugadas repasadas', 12, 3]],
  ['Dormir hasta llegar', { energia: 30 }, ['calma', 'Durmió todo el viaje', 8, 2]]
]
export const REGALO = { precio: 30, vinculo: 14 }

// ── Partidos ── Lo que pasa entre jugada y jugada. Opciones: [texto, ritmo, actitud, qué pasó]; ritmo: por cuánto cambia la velocidad del partido
export const MOMENTOS = [
  { texto: 'Desde la tribuna le gritan de todo.', opciones: [['Respirar y seguir', 0.96, 1, 'Los gritos quedan afuera de la cancha.'], ['Buscar la mirada de su pareja', 0.92, 1, 'Un gesto alcanza: están en esto de a dos.'], ['Contestarle a la tribuna', 1.14, -1, 'Ahora gritan el doble.']] },
  { texto: 'Un técnico protesta parado, con los brazos abiertos.', opciones: [['Acercarse y hablarle tranqui', 0.95, 1, 'Se sienta. Por ahora.'], ['Marcarle el límite con una sanción', 0.98, 1, 'El banco entendió el mensaje.'], ['Hacer como que no escucha', 1.08, 0, 'Sigue protestando toda la jugada.']] },
  { texto: 'Dos jugadores se empujan lejos de la pelota.', opciones: [['Parar y separarlos', 0.95, 1, 'Se dan la mano y el partido se enfría.'], ['Avisarle a su pareja para que los mire', 0.96, 1, 'Los tienen controlados.'], ['Dejar que se arreglen', 1.12, -1, 'El partido se puso áspero.']] },
  { texto: 'Se da cuenta de que en la jugada anterior dudó.', opciones: [['Soltarla: la próxima es otra', 0.94, 1, 'La cabeza ya está en la que viene.'], ['Darle vueltas', 1.1, 0, 'Mientras piensa, el juego sigue.']] },
  { texto: 'Una nena de la platea le copia todas las señas.', opciones: [['Guiñarle un ojo', 0.93, 1, 'Capaz algún día dirige.'], ['Seguir en lo suyo', 0.98, 1, 'Concentración total.']] }
]

// Hechos del día. Opciones: [texto, ef, emo]. 'pareja' = el vínculo con su pareja arbitral
export const EVENTOS = [
  { titulo: 'Se rompió el silbato', texto: 'Lo probó antes de salir y no suena.', opciones: [['Comprar uno nuevo', { monedas: -20 }, ['seguridad', 'Silbato nuevo', 8, 2]], ['Pedirle uno a su pareja', { pareja: -3 }]] },
  { titulo: 'Cumpleaños el sábado a la noche', texto: 'Justo después del partido, como siempre.', opciones: [['Ir igual, con el bolso', { social: 40, diversion: 30, energia: -20 }, ['alegria', 'Llegó tarde pero llegó', 8, 3]], ['Mandar un audio largo', { social: 8 }, ['tristeza', 'Se perdió otro cumpleaños', 6, 2]]] },
  { titulo: 'Falta alguien para un encuentro de mini', texto: 'Le preguntan si puede cubrirlo hoy.', opciones: [['Voy', { monedas: 40, confianza: 5, energia: -16, higiene: -15 }, ['alegria', 'Los chicos le agradecieron', 6, 2]], ['Hoy no puedo', {}]] },
  { titulo: 'Le piden quedarse más horas en el trabajo', texto: 'Hay mucho atrasado.', opciones: [['Quedarse', { monedas: 45, energia: -18, diversion: -10 }], ['Hoy entrena', { fisico: 2 }, ['calma', 'Puso un límite', 5, 2]]] },
  { titulo: 'Un técnico se queja en un grupo', texto: 'Habla de un partido de la semana pasada.', opciones: [['No contestar', { confianza: -2 }, ['calma', 'Lo dejó pasar', 5, 2]], ['Contestarle ahí mismo', { confianza: -4 }, ['bronca', 'Discutió por mensajes', 8, 3]]] },
  { titulo: 'Su pareja no está de acuerdo', texto: 'Dice que en el último partido no se miraron nunca.', opciones: [['Escuchar y hablarlo', { pareja: 9 }, ['calma', 'Lo hablaron bien', 5, 2]], ['Decirle que exagera', { pareja: -12 }, ['bronca', 'Se enojaron', 6, 2]]] },
  { titulo: 'El auto no arranca', texto: 'Y la cancha queda lejos.', opciones: [['Pagar el arreglo', { monedas: -35 }], ['Ir en colectivo con el bolso', { energia: -10, diversion: 5 }, ['alegria', 'Charló con medio colectivo', 4, 1]]] },
  { titulo: 'Un jugador le agradece', texto: 'Se lo cruza en la calle y le dice que dirigió muy bien.', opciones: [['Agradecerle', { confianza: 6, social: 8 }, ['seguridad', 'Le dijeron que dirige bien', 10, 3]]] },
  { titulo: 'Encontró plata en el bolso', texto: 'Estaba con las tarjetas, del año pasado.', opciones: [['¡Gracias, yo del pasado!', { monedas: 25 }, ['alegria', 'Plata olvidada en el bolso', 4, 2]]] },
  { titulo: 'La familia pregunta cuándo va', texto: 'Hace tres domingos que está en una cancha.', opciones: [['Almorzar con ellos hoy', { social: 45, hambre: 60 }, ['alegria', 'Comió en familia', 10, 3]], ['Prometer que el próximo', {}, ['tristeza', 'Extraña a su familia', 6, 2]]] }
]

// ── Cómo es ── Cada rasgo tiene algo a favor y algo en contra.
// gana: por cuánto multiplica lo que suma ('con' = vínculos). baja: por cuánto multiplica lo que se gasta. emo: por cuánto pesa cada emoción
export const MAXIMO_RASGOS = 3
export const RASGOS = {
  mecha: { nombre: 'Mecha corta', que: 'Se enoja fácil, pero entrena con todo.', gana: { fisico: 1.3 }, emo: { bronca: 1.6 } },
  libros: { nombre: 'Ratón de biblioteca', que: 'Aprende rápido. Necesita menos gente y le cuesta entrenar.', gana: { reglamento: 1.3, fisico: 0.85 }, baja: { social: 0.7 } },
  fiesta: { nombre: 'Alma de la fiesta', que: 'Cae bien enseguida. En soledad se apaga.', gana: { con: 1.35, social: 1.2 }, baja: { social: 1.4 } },
  detalle: { nombre: 'Perfeccionismo', que: 'Gana confianza con cada logro, y los errores le duelen más.', gana: { confianza: 1.4 }, emo: { tristeza: 1.5, verguenza: 1.5 } },
  hielo: { nombre: 'Sangre fría', que: 'Ni los nervios ni la bronca le pesan. Tampoco festeja mucho.', emo: { nervios: 0.5, bronca: 0.5, alegria: 0.7 } },
  siesta: { nombre: 'Amor por la cama', que: 'Descansa mejor que nadie. También se cansa antes.', gana: { energia: 1.3 }, baja: { energia: 1.2 } },
  deporte: { nombre: 'Siempre en movimiento', que: 'Rinde más entrenando y se aburre rápido.', gana: { fisico: 1.25 }, baja: { diversion: 1.25 } },
  humor: { nombre: 'Buen humor', que: 'Todo le divierte más. Estudiar, no tanto.', gana: { diversion: 1.25, reglamento: 0.85 }, emo: { alegria: 1.4 } }
}

// ── Su sueño ── cumple: recibe la partida
const amistades = (e, n) => Object.values(e.rel).filter(v => v >= n).length
export const SUENIOS = {
  juegos: { nombre: 'Llegar a los Juegos Olímpicos', que: 'Lo máximo para un árbitro.', hitos: [
    { texto: 'Ascender a Local', premio: 60, cumple: (e) => e.cat >= 1 }, { texto: 'Ascender a Nacional B', premio: 120, cumple: (e) => e.cat >= 3 },
    { texto: 'Ascender a Continental', premio: 200, cumple: (e) => e.cat >= 5 }, { texto: 'Dirigir en los Juegos', premio: 500, cumple: (e) => e.medallas.some(m => m.torneo === 'olimpico') }] },
  amistad: { nombre: 'Un barrio lleno de amigos', que: 'Lo más lindo son los compañeros.', hitos: [
    { texto: 'Vínculo de 60 con una persona', premio: 60, cumple: (e) => amistades(e, 60) >= 1 }, { texto: 'Vínculo de 60 con tres', premio: 120, cumple: (e) => amistades(e, 60) >= 3 },
    { texto: 'Vínculo de 70 con los cinco', premio: 300, cumple: (e) => amistades(e, 70) >= 5 }] },
  formar: { nombre: 'Formar árbitros nuevos', que: 'Que la próxima camada salga mejor.', hitos: [
    { texto: 'Ayudar una vez en el curso', premio: 50, cumple: (e) => (e.veces.ayudarCurso || 0) >= 1 }, { texto: 'Ayudar 5 veces en el curso', premio: 120, cumple: (e) => (e.veces.ayudarCurso || 0) >= 5 },
    { texto: 'Ayudar 12 veces y explicar 10 reglas', premio: 300, cumple: (e) => (e.veces.ayudarCurso || 0) >= 12 && (e.veces.explicar || 0) >= 10 }] },
  hogar: { nombre: 'La casa soñada', que: 'Un lugar lindo para volver después del partido.', hitos: [
    { texto: 'Comprar 3 muebles', premio: 50, cumple: (e) => e.cosas.length >= 3 }, { texto: 'Comprar 8 muebles', premio: 120, cumple: (e) => e.cosas.length >= 8 },
    { texto: 'Comprar todos los muebles', premio: 300, cumple: (e) => e.cosas.length >= Object.values(OBJETOS).filter(o => o.cosa).length }] }
}

// ── Lo que quiere hoy ── Tres por día. acciones: con cuál se cumple. {quien}: una persona al azar
export const PREMIO_DESEO = 15
export const DESEOS = [
  { texto: 'Hablar de handball con {quien}', acciones: ['handball'], con: true },
  { texto: 'Preguntarle a {quien} por su vida', acciones: ['vida'], con: true },
  { texto: 'Tomar mate con {quien}', acciones: ['mate'], con: true },
  { texto: 'Contar dos chistes', acciones: ['chiste'], n: 2 },
  { texto: 'Discutir una regla', acciones: ['reglas'] },
  { texto: 'Dormir una siesta', acciones: ['siesta'] },
  { texto: 'Cantar en la ducha', acciones: ['cantarDucha'] },
  { texto: 'Comer algo casero', acciones: ['cocinar', 'torta'] },
  { texto: 'Correr en el parque', acciones: ['correr', 'velocidad'] },
  { texto: 'Tirar siete metros', acciones: ['penales'] },
  { texto: 'Estudiar un rato', acciones: ['estudiar', 'videos'] },
  { texto: 'Responder la pregunta del día', acciones: ['pregunta'] },
  { texto: 'Bailar dos veces', acciones: ['bailar'], n: 2 },
  { texto: 'Mimar a Silbato, el perro', acciones: ['mimarPerro', 'pasearPerro'] },
  { texto: 'Comprarse un alfajor o un helado', acciones: ['alfajor', 'helado'] },
  { texto: 'Mirar un partido en la cancha', acciones: ['mirarPartido', 'alentar'] },
  { texto: 'Practicar con el silbato', acciones: ['practicar'] },
  { texto: 'Cantar karaoke', acciones: ['karaoke'] },
  { texto: 'Comer pizza', acciones: ['pizza', 'invitarPizza'] },
  { texto: 'Ver una serie', acciones: ['serie'] }
]

// ── Los compañeros tienen su vida ──
// Cómo anda cada uno hoy. rinde: qué charla le hace mejor ese día
export const ANIMOS = {
  bien: { texto: 'Anda bien', cara: 'bien', rinde: {} },
  contento: { texto: 'Hoy está de gran humor', cara: 'feliz', rinde: { chiste: 1.6, anecdotas: 1.4, futuro: 1.4 } },
  cansancio: { texto: 'Hoy tiene un cansancio bárbaro', cara: 'mal', rinde: { mate: 1.8, quejarse: 1.5 } },
  preocupa: { texto: 'Hoy algo le preocupa', cara: 'nervios', rinde: { vida: 2, abrazo: 2, chiste: 0.5 } }
}
// Mensajes que llegan al celular. {quien}: quien escribe; {otro}: otro compañero; {cat}: su categoría nueva.
// pasa: qué le ocurrió. Respuestas: [texto, ef, emo]; en ef, 'quien' y 'otro' son esos vínculos. La última es la que queda si no contesta.
export const NOVEDADES = [
  { texto: '¡Ascendí a {cat}! No lo puedo creer.', pasa: 'asciende', respuestas: [['¡Te lo merecés!', { quien: 8 }, ['alegria', '{quien} ascendió', 8, 2]], ['Invitarle un brindis', { quien: 14, monedas: -15, diversion: 15 }, ['alegria', 'Brindaron por {quien}', 8, 3]], ['Responder después', { quien: -2 }]] },
  { texto: 'Me lesioné entrenando. Unos días sin dirigir.', pasa: 'lesion', respuestas: [['Llevarle algo rico', { quien: 14, monedas: -12 }, ['calma', 'Acompañó a {quien}', 6, 2]], ['Mandarle un audio largo', { quien: 7, social: 6 }], ['Responder después', { quien: -3 }]] },
  { texto: 'Me peleé con {otro} por una jugada del sábado.', respuestas: [['Juntarlos a tomar unos mates', { quien: 8, otro: 8, energia: -6 }, ['alegria', 'Ayudó a que se amigaran', 8, 3]], ['Escuchar sin opinar', { quien: 6 }], ['Darle la razón a uno', { quien: 4, otro: -6 }]] },
  { texto: 'Hoy tuve un partido durísimo. ¿Hablamos?', respuestas: [['Llamar ahora', { quien: 11, social: 15, energia: -3 }, ['calma', 'Una buena charla con {quien}', 5, 2]], ['Mandarle ánimo', { quien: 5 }], ['Responder después', { quien: -3 }]] },
  { texto: '¿Me ayudás a estudiar para el teórico?', respuestas: [['Estudiar juntos', { quien: 9, reglamento: 6, energia: -5 }, ['foco', 'Estudió con {quien}', 5, 2]], ['Pasarle sus apuntes', { quien: 5 }], ['Hoy no puede', { quien: -1 }]] },
  { texto: 'Sobró torta de mi cumpleaños. ¿Paso a dejarte?', respuestas: [['¡Obvio!', { quien: 6, hambre: 25, diversion: 8 }, ['alegria', 'Torta de regalo', 4, 2]], ['Gracias, está a dieta', { quien: 1 }]] },
  { texto: 'Estoy juntando ropa deportiva para el curso. ¿Tenés algo?', respuestas: [['Llevar una bolsa', { quien: 7, confianza: 3 }, ['alegria', 'Donó ropa para el curso', 6, 2]], ['Fijarse otro día', { quien: -1 }]] },
  { texto: 'Mirá esta jugada. ¿Vos qué cobrabas?', respuestas: [['Analizarla en serio', { quien: 6, reglamento: 5 }, ['foco', 'Debatió una jugada', 4, 2]], ['Mandar un meme', { quien: 5, diversion: 8 }], ['Dejarlo en visto', { quien: -4 }]] },
  { texto: 'Sale mate en la plaza con {otro}. ¿Venís?', respuestas: [['Ir', { quien: 8, otro: 8, social: 25, energia: -4 }, ['alegria', 'Mates en la plaza', 5, 3]], ['La próxima', { quien: -1 }]] },
  { texto: 'Estoy cambiando los muebles y no puedo con el ropero.', respuestas: [['Dar una mano', { quien: 12, energia: -14, fisico: 2 }, ['alegria', 'Ayudó a {quien}', 6, 2]], ['Desearle suerte', { quien: -2 }]] }
]

// ── El observador ── Qué le marca según lo que falló, y con qué acciones se trabaja
export const VECES_DEVOLUCION = 2
export const DEVOLUCIONES = {
  pasos: { texto: 'En los pasos llegás justo. Mirá los pies antes que la pelota.', tarea: 'Mirar sus partidos o practicar con el silbato', acciones: ['videos', 'practicar'] },
  pique: { texto: 'Se te escapan los dobles. Seguí la mano, no al jugador.', tarea: 'Mirar sus partidos o practicar con el silbato', acciones: ['videos', 'practicar'] },
  area: { texto: 'Para ver el área tenés que estar sobre la línea. Movete más.', tarea: 'Practicar desplazamientos en el parque', acciones: ['desplazamientos', 'velocidad'] },
  lateral: { texto: 'En el lateral te quedás lejos. Acompañá la jugada.', tarea: 'Practicar desplazamientos en el parque', acciones: ['desplazamientos', 'velocidad'] },
  manejo: { texto: 'Técnicamente bien, pero te enganchaste con las protestas.', tarea: 'Respirar hondo, hacer yoga o darse ánimo', acciones: ['respirar', 'yoga', 'animo'] },
  seguir: { texto: 'Muy buen partido. Mantené la ubicación y la comunicación con tu pareja.', tarea: 'Hablar de handball o practicar señas', acciones: ['handball', 'seniasEspejo'] }
}

// ── Lesiones ── Entrenar sin descanso las provoca
export const ENTRENAR = ['correr', 'velocidad', 'desplazamientos', 'pedalear', 'picado']
export const LESIONES = ['Se desgarró', 'Se torció el tobillo', 'Se contracturó']

// ── El barrio compartido ── Cada árbitro que juega ocupa un terreno, y las obras avanzan con los partidos de todos juntos
export const LARGO_TRAMO = 8 // baldosas que se suman a la calle con cada tramo de seis terrenos
export const TRAMOS_POR_CALLE = 4 // 24 terrenos; cuando se llenan, se abre otra calle
export const TERRENOS = [ // [en, puerta], contado desde el comienzo del tramo
  [[1, 10], [1, 2]], [[1, 0], [1, 2]], [[6, 10], [0, 2]], [[1, 4], [2, 1]], [[6, 0], [0, 2]], [[1, 14], [2, 0]]
]
export const OBRAS = [
  { clave: 'juegos', partidos: 6, en: [22, 3], nombre: 'Juegos para los chicos', rotulo: 'Juegos', acciones: ['hamaca', 'mirarGente'] },
  { clave: 'feria', partidos: 20, en: [22, 13], nombre: 'La feria', rotulo: 'Feria', acciones: ['feriaComprar', 'charlaKiosco'] },
  { clave: 'estatua', partidos: 50, en: [14, 10], nombre: 'El silbato gigante', rotulo: '', acciones: ['fotoEstatua', 'mirarBarrio'] }
]
// Lo que se puede usar en la casa de otro
export const DE_VISITA = ['partidoTele', 'serie', 'descansar', 'bailar', 'regar', 'leer', 'guitarra', 'mimar', 'jugarGato', 'contarleGato', 'jugarConsola', 'metegol', 'novela', 'historia']
// Van por número al back (Carrera::SALUDOS): se pueden sumar al final, no cambiar de orden
export const SALUDOS = ['¡Qué linda te quedó la casa!', '¡Éxitos el fin de semana!', 'Pasé a tomar unos mates y no estabas.', '¡Gran partido el otro día!', 'Gracias por la ayuda.', '¡Nos vemos en la cancha!']
export const REGALO_VECINO = 15
