// Mi carrera de árbitro: lo que se pregunta después de silbar bien, la gestoforma o la sanción.
// Gestoformas según las Reglas de Juego (julio de 2025); sanciones según la regla 8 y el catálogo de preguntas

// Brazos de quien arbitra, visto de frente: [codo, mano] en las medidas de PersonaCarrera (hombros en ±13, -60). izq y der son los lados de la pantalla.
// mano: forma que se dibuja (abierta, punio, dedos, palma, caida). flechas: el movimiento. tarjeta: color. parecidas: no van juntas como opciones
export const SENIAS = {
  area: { nombre: 'Invasión del área', der: [[29, -52], [46, -42]], manos: ['', 'abierta'], flechas: ['M36-28q9 6 18-4'] },
  dobles: { nombre: 'Dobles', izq: [[-22, -47], [-14, -33]], der: [[24, -52], [22, -45]], manos: ['abierta', 'abierta'], flechas: ['M-26-38v12', 'M34-38v-12'] },
  pasos: { nombre: 'Pasos', izq: [[-22, -46], [8, -47]], der: [[24, -56], [-4, -63]], manos: ['punio', 'punio'], flechas: ['M34-68a14 14 0 0 1 0 24'] },
  agarrar: { nombre: 'Agarrar o empujar', izq: [[-20, -44], [4, -46]], der: [[22, -44], [10, -47]], manos: ['punio', 'punio'], parecidas: ['golpear', 'pasivo'] },
  golpear: { nombre: 'Golpear', izq: [[-20, -44], [20, -50]], der: [[26, -48], [44, -48]], manos: ['abierta', 'abierta'], flechas: ['M12-64l7 9'], parecidas: ['agarrar', 'pasivo'] },
  ataque: { nombre: 'Falta en ataque', izq: [[-20, -42], [20, -50]], der: [[32, -46], [27, -55]], manos: ['punio', 'palma'], parecidas: ['tiempo'] },
  lateral: { nombre: 'Lateral, dirección', izq: [[-16, -46], [30, -54]], der: [[28, -62], [46, -60]], manos: ['abierta', 'abierta'], parecidas: ['franco', 'arco'] },
  arco: { nombre: 'Saque de arco', der: [[30, -64], [45, -66]], manos: ['', 'caida'], parecidas: ['franco', 'lateral'] },
  franco: { nombre: 'Golpe franco, dirección', der: [[30, -62], [49, -64]], manos: ['', 'abierta'], parecidas: ['arco', 'lateral'] },
  distancia: { nombre: 'Distancia de tres metros', izq: [[-27, -52], [-20, -66]], der: [[27, -52], [20, -66]], manos: ['palma', 'palma'] },
  pasivo: { nombre: 'Juego pasivo', izq: [[-20, -42], [22, -46]], der: [[27, -50], [42, -38]], manos: ['punio', 'abierta'], parecidas: ['golpear', 'agarrar'] },
  gol: { nombre: 'Gol', izq: [[-17, -84], [-18, -108]], manos: ['palma', ''], parecidas: ['aviso'] },
  tarjeta: { nombre: 'Amonestación', izq: [[-27, -76], [-24, -100]], manos: ['punio', ''], tarjeta: '#ffd21f' },
  exclusion: { nombre: 'Dos minutos', der: [[27, -76], [26, -100]], manos: ['', 'dedos'] },
  tiempo: { nombre: 'Tiempo muerto', izq: [[-18, -42], [25, -48]], der: [[36, -50], [26, -64]], manos: ['', ''], te: true, parecidas: ['ataque'] },
  aviso: { nombre: 'Advertencia de pasivo', izq: [[-32, -62], [-32, -90]], manos: ['palma', ''], parecidas: ['gol'] }
}
// Qué gestoforma va con cada jugada que se cobra. Las que no están preguntan la sanción
export const SENIA_DE = { pasos: 'pasos', pique: 'dobles', area: 'area', pasivo: 'pasivo', ataque: 'ataque' }
export const seniaDe = (jugada) => jugada.tipo === 'lateral' ? (jugada.variante === 'pelota' ? 'lateral' : 'franco') : SENIA_DE[jugada.tipo]

export const SANCIONES = { nada: 'Sin sanción', amarilla: 'Amarilla', dos: 'Dos minutos', roja: 'Roja' }
// El detalle que no se llega a ver en la jugada. tipo: después de qué jugada puede salir
export const CASOS = {
  'siete-antebrazo': { tipo: 'siete', texto: 'Fue a buscar la pelota y solo llegó a tocarle el antebrazo.', correcta: 'nada', porque: 'Fue a la pelota, no al cuerpo: alcanza con el siete metros.' },
  'siete-espalda': { tipo: 'siete', texto: 'Lo empujó por la espalda en el aire y perdió por completo el control del cuerpo.', correcta: 'roja', porque: 'Puso en peligro a alguien que no se podía proteger.' },
  'siete-brazo': { tipo: 'siete', texto: 'Le agarró desde atrás el brazo de lanzamiento y tiró hacia abajo.', correcta: 'roja', porque: 'Es una acción peligrosa contra quien está lanzando en el aire.' },
  'siete-golpe': { tipo: 'siete', texto: 'Le pegó fuerte en el brazo de lanzamiento.', correcta: 'dos', porque: 'Un golpe fuerte al torso o al brazo lanzador es exclusión directa.' },
  'ventaja-frente': { tipo: 'ventaja', texto: 'Lo agarró de frente, al cuerpo. Es la primera falta así del partido.', correcta: 'amarilla', porque: 'La sanción progresiva empieza con la amonestación.' },
  'ventaja-largo': { tipo: 'ventaja', texto: 'Lo sujetó un rato largo y lo hizo caer al piso.', correcta: 'dos', porque: 'Sujetar mucho tiempo o hacer caer es exclusión directa.' },
  'ventaja-repite': { tipo: 'ventaja', texto: 'Lo volvió a agarrar. Ya tenía amarilla por lo mismo.', correcta: 'dos', porque: 'Después de la amonestación sigue la exclusión.' },
  'ventaja-cuello': { tipo: 'ventaja', texto: 'El golpe fue al cuello.', correcta: 'dos', porque: 'Las faltas a la cabeza, la garganta o el cuello son exclusión directa.' },
  'ventaja-leve': { tipo: 'ventaja', texto: 'Fue un contacto leve, buscando la pelota.', correcta: 'nada', porque: 'Alcanza con el golpe franco.' },
  'cambio-antes': { tipo: 'cambio', texto: 'Entró antes de que terminara de salir su compañero.', correcta: 'dos', porque: 'El cambio antirreglamentario es exclusión para quien entró.' }
}
export const esParecida = (a, b) => a !== b && !!(SENIAS[a].parecidas?.includes(b) || SENIAS[b].parecidas?.includes(a))
const mezclar = (lista) => lista.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
// { clase: 'senia', texto, opciones: [clave de SENIAS], correcta }
export const preguntaDeSenia = (correcta) => {
  const otras = mezclar(Object.keys(SENIAS).filter(s => s !== correcta && !esParecida(s, correcta)))
  const elegidas = otras.slice(0, 2)
  return { clase: 'senia', texto: `¿Cuál es la gestoforma de ${SENIAS[correcta].nombre.toLowerCase()}?`, opciones: mezclar([correcta, ...elegidas]), correcta, porque: '' }
}
