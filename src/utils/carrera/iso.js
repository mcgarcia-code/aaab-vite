// Mi carrera de árbitro: el mundo en perspectiva. Las medidas del piso van en baldosas (x hacia la derecha, y hacia la izquierda) y la altura en puntos.
export const MEDIO_ANCHO = 24
export const MEDIO_ALTO = 12
export const ALTO_PARED = 84

export const proyectar = (x, y, z = 0) => [(x - y) * MEDIO_ANCHO, (x + y) * MEDIO_ALTO - z]
export const desproyectar = (sx, sy) => [(sx / MEDIO_ANCHO + sy / MEDIO_ALTO) / 2, (sy / MEDIO_ALTO - sx / MEDIO_ANCHO) / 2]
export const puntos = (lista) => lista.map(p => proyectar(...p).map(n => Math.round(n * 10) / 10).join(',')).join(' ')

// Oscurece un color '#rrggbb'
export const sombrear = (color, k) => `#${[1, 3, 5].map(i => Math.round(parseInt(color.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`

// Las tres caras que se ven de una caja [x, y, z, ancho, largo, alto, color]
export const carasDeCaja = ([x, y, z, w, d, h, color], ox = 0, oy = 0) => {
  const [a, b, c, e] = [x + ox, y + oy, x + ox + w, y + oy + d]
  return [
    { puntos: puntos([[a, e, z], [c, e, z], [c, e, z + h], [a, e, z + h]]), color: sombrear(color, 0.86) },
    { puntos: puntos([[c, b, z], [c, e, z], [c, e, z + h], [c, b, z + h]]), color: sombrear(color, 0.7) },
    { puntos: puntos([[a, b, z + h], [c, b, z + h], [c, e, z + h], [a, e, z + h]]), color }
  ]
}

// ── Por dónde se camina ──
const clave = (x, y) => `${x},${y}`
export const baldosasDe = (m) => {
  const lista = []
  for (let x = Math.floor(m.x + 0.01); x < m.x + m.w - 0.01; x++) for (let y = Math.floor(m.y + 0.01); y < m.y + m.d - 0.01; y++) lista.push([x, y])
  return lista
}
// tabiques: ['x', 3, 0, 2] = pared sobre la línea x = 3, desde y = 0 hasta y = 2. Entre baldosas vecinas no se pasa
const hayTabique = (tabiques, [x, y], [nx, ny]) => tabiques.some(([eje, linea, desde, hasta]) => eje === 'x'
  ? y === ny && Math.max(x, nx) === linea && y >= desde && y < hasta
  : x === nx && Math.max(y, ny) === linea && x >= desde && x < hasta)

// blando: una persona de la casa, no tapa el paso
const tapa = (m) => !m.plano && !m.blando

// Camino más corto desde una baldosa hasta la primera que cumpla `llega`. [[x, y], ...] sin la de salida, o null
export const buscarCamino = ({ ancho, largo, tabiques = [], muebles }, desde, llega) => {
  const ocupadas = new Set(muebles.filter(tapa).flatMap(m => baldosasDe(m).map(b => clave(...b))))
  const inicio = [Math.max(0, Math.min(ancho - 1, Math.floor(desde[0]))), Math.max(0, Math.min(largo - 1, Math.floor(desde[1])))]
  const previo = new Map([[clave(...inicio), null]])
  const cola = [inicio]
  while (cola.length) {
    const actual = cola.shift()
    if (llega(actual)) {
      const camino = []
      for (let b = actual; b && b !== inicio; b = previo.get(clave(...b))) camino.unshift(b)
      return camino
    }
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const otra = [actual[0] + dx, actual[1] + dy]
      const k = clave(...otra)
      if (otra[0] < 0 || otra[1] < 0 || otra[0] >= ancho || otra[1] >= largo || previo.has(k) || ocupadas.has(k) || hayTabique(tabiques, actual, otra)) continue
      previo.set(k, actual)
      cola.push(otra)
    }
  }
  return null
}
// Está al lado del mueble y no hay una pared en el medio
export const alLado = (mueble, tabiques = []) => (b) => baldosasDe(mueble).some(m => Math.abs(m[0] - b[0]) + Math.abs(m[1] - b[1]) === 1 && !hayTabique(tabiques, m, b))
export const encima = (mueble) => (b) => baldosasDe(mueble).some(m => m[0] === b[0] && m[1] === b[1])

export const sePuedePoner = (escena, mueble, entrada) => {
  const propias = baldosasDe(mueble)
  if (propias.some(([x, y]) => x < 0 || y < 0 || x >= escena.ancho || y >= escena.largo)) return false
  const otros = escena.muebles.filter(m => m.id !== mueble.id && !m.blando)
  if (!mueble.plano && otros.some(m => tapa(m) && baldosasDe(m).some(a => propias.some(b => a[0] === b[0] && a[1] === b[1])))) return false
  if (propias.some(a => propias.some(b => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1 && hayTabique(escena.tabiques || [], a, b)))) return false
  // Que después se pueda llegar a todo
  const nueva = { ...escena, muebles: [...otros, mueble] }
  if (nueva.muebles.some(m => !m.plano && baldosasDe(m).some(encima({ x: entrada[0], y: entrada[1], w: 1, d: 1 })))) return false
  return nueva.muebles.every(m => buscarCamino(nueva, entrada, m.plano ? encima(m) : alLado(m, escena.tabiques)))
}
