// Mi carrera de árbitro: las jugadas del partido (qué pasa en cada instante, sin dibujar)
export const mezcla = (a, b, k) => a + (b - a) * k
export const limitar = (v, a, b) => Math.max(a, Math.min(b, v))
export const uno = lista => lista[Math.floor(Math.random() * lista.length)]
const azar = (a, b) => a + Math.random() * (b - a)
export const VENTANA = 1.3 // segundos para silbar después de la falta

// ── Jugadas ── medidas en metros: x 0–20 de lado a lado, y 0 = línea de gol.
// Cada jugada tiene apoyos de pies y tramos de pelota; tf es el instante exacto de la falta
const base = (ox, oy, ux, uy) => {
  const j = { ox, oy, ux, uy, pies: [], bola: [], otros: [], tf: null, n: 0, t: 0, f: 0 }
  j.mundo = (f, l) => [ox + f * ux - l * uy, oy + f * uy + l * ux]
  j.pie = (t, f, c, s, aire) => j.pies.push({ t, f, c, s, l: c + (s ? 0.21 : -0.21), aire })
  j.pie(-2, 0, 0, 0)
  j.pie(-1, 0, 0, 1)
  j.paso = (t, df, c = 0) => {
    j.n++
    j.f += df
    j.pie(t, j.f, c, j.n % 2)
  }
  j.b = (m, t0, t1, x = {}) => j.bola.push({ m, t0, t1, ...x })
  return j
}
export const JUGADAS = {
  pasos(mal) {
    const j = base(azar(8, 12), 15, 0, -1),
      lado = uno([-1, 1]),
      amigo = [j.ox + lado * 3.2, 12.6],
      D = 0.32
    j.otros = [
      { x: amigo[0], y: amigo[1], r: 1 },
      { x: j.ox + 0.4, y: 7.3 },
      { x: j.ox - lado * 2.6, y: 8.4 }
    ]
    j.cam = [j.ox + lado * 0.5, 11.4, 8.6]
    j.b('viene', 0, 0.5, { de: amigo })
    let t = 0.85
    if (Math.random() < 0.5) {
      for (let k = 1; k <= 3; k++) j.paso(t + D * k, 0.82)
      const p = t + D * 3 + 0.12
      j.b('mano', 0.5, p)
      j.b('pica', p, p + 0.5, { per: 0.5 })
      t = p + 0.55
      j.b('mano', p + 0.5, 99)
    } else j.b('mano', 0.5, 99)
    const n = mal ? 6 : 3
    for (let k = 1; k <= n; k++) j.paso(t + D * k, 0.82)
    if (mal) {
      j.tf = t + D * 4
      j.punto = 4 + j.pies.length - 1 - 6
    } else {
      const p = t + D * 3 + 0.14
      j.bola.at(-1).t1 = p
      j.b('va', p, p + 0.45, { a: amigo })
      j.fin = p + 0.8
    }
    j.tit = mal ? 'Pasos' : 'Jugada limpia'
    j.txt = mal ? 'Apoyó el cuarto paso con la pelota en la mano.' : 'Dio tres pasos y soltó la pelota.'
    return j
  },
  pique(mal) {
    const j = base(azar(8, 12), 15, 0, -1),
      lado = uno([-1, 1]),
      amigo = [j.ox + lado * 3.2, 10.6],
      n = uno([2, 3, 4]),
      tc = 0.7 + 0.5 * n
    j.otros = [
      { x: amigo[0], y: amigo[1], r: 1 },
      { x: j.ox - 0.4, y: 7.6 },
      { x: j.ox - lado * 2.7, y: 9 }
    ]
    j.cam = [j.ox + lado * 0.5, 11.4, 8.6]
    j.b('mano', 0, 0.7)
    j.b('pica', 0.7, tc, { per: 0.5 })
    let t = 0.7
    while (t + 0.36 <= tc - 0.05) {
      t += 0.36
      j.paso(t, 0.72)
    }
    j.paso(tc + 0.28, 0.6)
    if (mal) {
      const p = tc + 0.5
      j.b('mano', tc, p)
      j.b('pica', p, 99, { per: 0.5 })
      j.tf = p
      j.ver = p + 0.25
      j.enBola = 1
      for (let k = 1; k < 4; k++) j.paso(p + 0.36 * k, 0.6)
    } else {
      const p = tc + 0.55
      j.b('mano', tc, p)
      j.b('va', p, p + 0.45, { a: amigo })
      j.fin = p + 0.8
    }
    j.tit = mal ? 'Doble pique' : 'Jugada limpia'
    j.txt = mal ? 'Picó, la agarró con las dos manos y volvió a picar.' : 'Picó, la agarró y la pasó. No volvió a picar.'
    return j
  },
  area(mal) {
    const lado = uno([-1, 0, 1]),
      a = lado * azar(0.25, 0.75),
      px = 10 + lado * 1.5,
      vx = Math.sin(a),
      vy = Math.cos(a),
      salta = Math.random() < 0.5
    const d = salta ? 6.5 : mal ? uno([6, 5.7]) : 6.48,
      d0 = d + 0.8 * 6,
      j = base(px + vx * d0, vy * d0, -vx, -vy),
      D = 0.3
    j.otros = [
      { x: 10, y: 1.4, arq: 1 },
      { x: px + vx * 7.4 - 1.7 * (lado || 1), y: vy * 7.4 },
      { x: px + vx * 7 + 1.9 * (lado || 1), y: vy * 7 }
    ]
    j.cam = [10 + vx * 4.2, 5.6, 11.6]
    for (let k = 1; k <= 6; k++) j.paso(0.4 + D * k, 0.8)
    j.b('mano', 0, 0.4)
    j.b('pica', 0.4, 1.9, { per: 0.5 })
    const gol = [10 + uno([-1, 1]) * 1.1, 0.1]
    if (salta) {
      const t0 = 2.26,
        t1 = 2.96
      j.salto = [t0, t1]
      j.pie(t1, j.f + 1.55, 0, 0, 1)
      j.pie(t1 + 0.02, j.f + 1.75, 0, 1, 1)
      const s = mal ? t1 + 0.35 : 2.62
      j.b('mano', 1.9, s)
      j.b('va', s, s + 0.35, { a: gol })
      if (mal) j.tf = t1
      else j.fin = t1 + 0.55
      j.txt = mal ? 'Cayó dentro del área con la pelota todavía en la mano.' : 'Saltó desde afuera y soltó la pelota antes de caer.'
    } else if (mal) {
      j.tf = 2.2
      j.paso(2.5, 0.7)
      j.b('mano', 1.9, 2.75)
      j.b('va', 2.75, 3.1, { a: gol })
      j.txt = 'Pisó la línea con la pelota. La línea ya es área.'
    } else {
      j.b('mano', 1.9, 2.42)
      j.b('va', 2.42, 2.85, { a: gol })
      j.fin = 3.2
      j.txt = 'Frenó antes de la línea y lanzó desde afuera.'
    }
    j.tit = mal ? 'Invasión del área' : 'Jugada limpia'
    return j
  },
  // Sale el pie (botando adentro) o sale la pelota entera (con los pies adentro). Las limpias: pie o pelota sobre la línea, o todo adentro
  lateral(mal, variante = uno(mal ? ['pie', 'pelota'] : ['pieLinea', 'pelotaLinea', 'cerca'])) {
    const j = base(18.6, 15.4, 0, -1),
      k0 = uno([5, 7]),
      x = { pie: 20.42, pelota: 19.66, pieLinea: uno([20, 19.99]), pelotaLinea: 19.66, cerca: 19.3 }[variante],
      c0 = x - 18.6 - 0.21,
      D = 0.32,
      sale = variante === 'pelota'
    j.variante = variante
    j.mano = ['pelota', 'pelotaLinea'].includes(variante) ? 1 : -1 // pica con la mano de afuera o con la de adentro
    j.cam = [18.7, 11.6, 8.6]
    j.otros = [
      { x: 17.4, y: 15.2 - 0.8 * k0 },
      { x: 15.6, y: 9.4, r: 1 },
      { x: 16.2, y: 12.6 }
    ]
    for (let k = 1; k <= k0 + 4; k++) j.paso(0.4 + D * k, 0.8, k <= k0 ? (c0 * k) / k0 : c0 * (sale ? 1 : Math.max(0.35, 1 - (k - k0) * 0.3)))
    const fin = 0.4 + D * (k0 + 3),
      n = Math.ceil((fin - 0.4) / 0.5),
      p = 0.4 + 0.5 * n
    j.b('mano', 0, 0.4)
    if (sale) {
      j.b('pica', 0.4, 99, { per: 0.5 })
      j.desvio = [0.4 + D * k0, 0.75] // se le va hacia afuera
      j.tf = j.desvio[0]
      while (pelota(j, j.tf).p[0] < AFUERA) j.tf += 0.01
      j.ver = j.tf + 0.1
      j.enBola = 1
    } else if (mal) {
      j.b('pica', 0.4, 99, { per: 0.5 })
      j.tf = 0.4 + D * k0
    } else {
      j.b('pica', 0.4, p, { per: 0.5 })
      j.b('mano', p, p + 0.2)
      j.b('va', p + 0.2, p + 0.65, { a: [15.6, 9.4] })
      j.fin = p + 1
    }
    j.tit = { pie: 'Pie afuera de la cancha', pelota: 'Pelota afuera: lateral' }[variante] || 'Jugada limpia'
    j.txt = {
      pie: 'Apoyó el pie completo del otro lado de la línea mientras picaba.',
      pelota: 'La pelota pasó entera la línea. Es lateral aunque quien la lleva tenga los pies adentro.',
      pieLinea: 'Pisó la línea y la pelota siguió adentro. La línea es parte de la cancha.',
      pelotaLinea: 'La pelota tocó la línea, pero no la pasó entera.',
      cerca: 'Pasó cerca de la línea, siempre adentro.'
    }[variante]
    if (Math.random() < 0.5) {
      j.espejo = 1
    }
    return j
  },
  // Con el aviso de pasivo puesto hay cuatro pases para lanzar. Se cobra cuando alguien recibe el quinto
  pasivo(mal) {
    const PUESTOS = [[2.4, 4.6], [5.2, 10.2], [10, 11], [14.8, 10.2], [17.6, 4.6]],
      j = base(10, 11, 0, -1),
      antes = uno([1, 2]),
      pases = antes + (mal ? 5 : uno([3, 4]))
    // El último en recibir nunca es un extremo, para que se vea bien
    let ruta
    do {
      ruta = [uno([1, 2, 3])]
      for (let k = 0; k < pases; k++) ruta.push(uno([ruta[k] - 1, ruta[k] + 1].filter(q => PUESTOS[q])))
    } while (ruta[pases] % 4 === 0)
    const manos = q => [PUESTOS[q][0], PUESTOS[q][1] - 0.45]
    j.cam = [10, 6.6, 18]
    j.sinPique = 1
    j.otros = [
      { x: 10, y: 1.2, arq: 1 },
      ...[4.4, 7.4, 10, 12.6, 15.6].map((x, i) => ({ x, y: i % 4 ? 7.2 : 5.9, sigue: 0.16 })),
      ...PUESTOS.filter((_, q) => q !== 2).map(([x, y]) => ({ x, y, r: 1 }))
    ]
    let t = 0
    for (let k = 0; k <= pases; k++) {
      const tiene = k ? azar(0.5, 0.75) : 0.7
      if (k === antes) j.aviso = t + 0.15
      j.b('quieta', t, k === pases && mal ? 99 : t + tiene, { en: manos(ruta[k]) })
      if (k === pases) {
        if (mal) {
          j.tf = t
          j.ver = t + 0.1
          j.enBola = 1
        } else {
          j.b('pase', t + tiene, t + tiene + 0.45, { de: manos(ruta[k]), a: [10 + uno([-1, 1]) * 1.1, 0.1] })
          j.fin = t + tiene + 0.7
        }
      } else j.b('pase', t + tiene, t + tiene + 0.42, { de: manos(ruta[k]), a: manos(ruta[k + 1]) })
      t += tiene + 0.42
    }
    j.pases = pases - antes
    j.tit = mal ? 'Juego pasivo' : 'Jugada limpia'
    j.txt = mal ? 'Con el aviso puesto hicieron cinco pases y no lanzaron.' : `Con el aviso puesto, lanzaron después de ${j.pases === 3 ? 'tres' : 'cuatro'} pases.`
    return j
  },
  // Quien ataca choca contra alguien que ya estaba parado, o lo esquiva
  ataque(mal) {
    const j = base(azar(8, 12), 15, 0, -1),
      lado = uno([-1, 1]),
      amigo = [j.ox + lado * 4, 9.6],
      D = 0.34,
      fijo = { x: j.ox, y: 8.75 }
    j.otros = [fijo, { x: amigo[0], y: amigo[1], r: 1 }, { x: j.ox - lado * 2.8, y: 8 }]
    j.cam = [j.ox + lado * 0.6, 10.8, 9]
    j.b('mano', 0, 0.4)
    j.b('pica', 0.4, 1.9, { per: 0.5 })
    for (let k = 1; k <= 7; k++) j.paso(0.4 + D * k, 0.8, mal || k < 4 ? 0 : lado * [0.5, 1, 1.5, 1.6][k - 4])
    const t = 0.4 + D * 7
    if (mal) {
      j.b('mano', 1.9, 99)
      j.tf = t
      j.choque = { t, p: [j.ox, 9.1] }
      j.donde = [j.ox, 9]
      fijo.ruta = [[t, j.ox, 8.75], [t + 0.35, j.ox - lado * 0.2, 7.9]]
    } else {
      j.b('mano', 1.9, t + 0.2)
      j.b('va', t + 0.2, t + 0.6, { a: amigo })
      j.fin = t + 0.95
    }
    j.tit = mal ? 'Falta en ataque' : 'Jugada limpia'
    j.txt = mal ? 'Se llevó por delante a alguien que ya estaba parado en su lugar.' : 'Lo esquivó sin tocarlo y la pasó.'
    return j
  },
  // Queda en carrera al arco, sin nadie adelante más que quien ataja
  siete(mal) {
    const j = base(azar(9, 11), 12.1, 0, -1),
      lado = uno([-1, 1]),
      gol = [10 + lado * 1.1, 0.1],
      cerca = mal ? 0.75 : 2
    j.cam = [j.ox + lado * 0.4, 6.6, 12]
    for (let k = 1; k <= 7; k++) j.paso(0.4 + 0.3 * k, 0.8)
    j.b('mano', 0, 0.4)
    j.b('pica', 0.4, 1.9, { per: 0.5 })
    const t0 = 2.56, t1 = 3.26, tc = 2.86
    j.salto = [t0, t1]
    j.pie(t1, j.f + 1.55, 0, 0, 1)
    j.pie(t1 + 0.02, j.f + 1.75, 0, 1, 1)
    j.otros = [
      { x: 10, y: 1.4, arq: 1 },
      { x: 0, y: 0, ruta: [[0, j.ox + lado * 3, 10.6], [1, j.ox + lado * 2.6, 9.9], [tc, j.ox + lado * cerca, mal ? 6.1 : 7.4], [tc + 0.6, j.ox + lado * cerca, mal ? 5.6 : 7.2]] },
      { x: j.ox - lado * 3.4, y: 11, r: 1 }
    ]
    if (mal) {
      j.b('mano', 1.9, tc)
      j.b('va', tc, tc + 0.9, { a: [j.ox - lado * 2.2, 3.8] })
      j.tf = tc
      j.choque = { t: tc, p: [j.ox + lado * 0.4, 6] }
      j.donde = [j.ox, 5.9]
    } else {
      j.b('mano', 1.9, 2.95)
      j.b('va', 2.95, 3.3, { a: gol })
      j.fin = 3.8
    }
    j.tit = mal ? 'Siete metros' : 'Jugada limpia'
    j.txt = mal ? 'Le cortaron una ocasión clara de gol cuando estaba lanzando.' : 'Lo persiguieron, pero nadie lo tocó: lanzó con libertad.'
    return j
  },
  // Lo tocan: si puede seguir, se espera. Si pierde la pelota, golpe franco
  ventaja(mal) {
    const j = base(azar(8.5, 11.5), 15, 0, -1),
      lado = uno([-1, 1]),
      tc = 2
    j.cam = [j.ox, 9.2, 11.5]
    for (let k = 1; k <= (mal ? 5 : 8); k++) j.paso(0.4 + 0.32 * k, 0.8, !mal && k > 5 ? -lado * 0.25 * (k - 5) : 0)
    j.b('mano', 0, 0.4)
    j.b('pica', 0.4, 2.05, { per: 0.55 })
    j.otros = [
      { x: 0, y: 0, ruta: [[0.9, j.ox + lado * 1.8, 8.5], [tc, j.ox + lado * 0.7, 10.5], [tc + 0.5, j.ox + lado * (mal ? 0.6 : 1.2), 10.6]] },
      { x: j.ox - lado * 3, y: 7.4 },
      { x: j.ox + lado * 4.2, y: 10, r: 1 },
      { x: 10, y: 1.4, arq: 1 }
    ]
    j.choque = { t: tc, p: [j.ox + lado * 0.4, 10.8] }
    if (mal) {
      j.paso(2.4, 0.3)
      j.b('mano', 2.05, 2.25)
      j.b('va', 2.25, 3.4, { a: [j.ox - lado * 2.8, 12.6] })
      j.tf = 2.25
      j.donde = [j.ox, 10.9]
      j.antes = 'Lo habían tocado, pero todavía podía seguir. Esperá a ver si hay ventaja.'
    } else {
      j.b('mano', 2.05, 3.05)
      j.b('va', 3.05, 3.45, { a: [10 - lado * 1.1, 0.1] })
      j.fin = 3.8
    }
    j.tit = mal ? 'Golpe franco: no hubo ventaja' : 'Ventaja: se deja seguir'
    j.txt = mal ? 'Lo tocaron y perdió la pelota: ahí se cobra.' : 'Lo tocaron, pero siguió con la pelota y pudo lanzar.'
    return j
  },
  // En la zona de cambios: primero sale uno, después entra el otro
  cambio(mal) {
    const j = base(21.2, 16.8, -1, 0),
      te = azar(1.9, 2.5),
      sale = mal ? te + 0.75 : te - 0.5
    j.cam = [18.9, 14.8, 10]
    j.sinPique = 1
    j.paso(te - 0.34, 0.55)
    j.paso(te, 1)
    for (let k = 1; k <= 3; k++) j.paso(te + 0.34 * k, 0.8)
    j.b('quieta', 0, 99, { en: [13.6, 12.6] })
    j.otros = [
      { x: 13.6, y: 13, r: 1 },
      { x: 14.4, y: 10.8 },
      { x: 0, y: 0, r: 1, ruta: [[sale - 1.5, 15.6, 14.8], [sale, 20.6, 18.4], [sale + 0.4, 21.6, 18.8]] }
    ]
    if (mal) {
      j.tf = te
      j.donde = [19.7, 16.8]
    } else j.fin = te + 1
    j.tit = mal ? 'Cambio antirreglamentario' : 'Cambio bien hecho'
    j.txt = mal ? 'Entró a la cancha cuando su compañero todavía no había salido.' : 'Esperó a que saliera su compañero y recién ahí entró.'
    if (Math.random() < 0.5) j.espejo = 1
    return j
  }
}
// Dónde está en el instante t alguien que se mueve: ruta [[t, x, y], ...]
export const enRuta = (o, t) => {
  if (!o.ruta) return [o.x, o.y]
  const i = o.ruta.findLastIndex(p => p[0] <= t)
  if (i < 0) return o.ruta[0].slice(1)
  const a = o.ruta[i], b = o.ruta[i + 1]
  if (!b) return a.slice(1)
  const k = (t - a[0]) / (b[0] - a[0])
  return [mezcla(a[1], b[1], k), mezcla(a[2], b[2], k)]
}
const AFUERA = 20.3 // desde acá la pelota, entera, está del otro lado de la línea
export const NOMBRES_JUGADAS = { pasos: 'Pasos', pique: 'Doble pique', area: 'Invasión del área', lateral: 'Línea lateral', pasivo: 'Juego pasivo', ataque: 'Falta en ataque', siete: 'Siete metros', ventaja: 'Ventaja', cambio: 'Cambio antirreglamentario' }
export const NOMBRES_PREGUNTAS = { sancion: 'Elegir la sanción', senia: 'Elegir la gestoforma' }
// Todo lo que puede salir, para revisarlo en el panel admin
export const VERSIONES = [
  ['pasos', true, 'Pasos'], ['pasos', false, 'Tres pasos y pase'],
  ['pique', true, 'Doble pique'], ['pique', false, 'Pica, la agarra y pasa'],
  ['area', true, 'Invasión del área'], ['area', false, 'Lanza desde afuera del área'],
  ['lateral', true, 'Pelota afuera', 'pelota'], ['lateral', true, 'Pie afuera', 'pie'],
  ['lateral', false, 'Pelota sobre la línea', 'pelotaLinea'], ['lateral', false, 'Pie sobre la línea', 'pieLinea'], ['lateral', false, 'Cerca de la línea', 'cerca'],
  ['pasivo', true, 'Pasivo: quinto pase'], ['pasivo', false, 'Con aviso, lanza a tiempo'],
  ['ataque', true, 'Falta en ataque'], ['ataque', false, 'Esquiva sin tocar'],
  ['siete', true, 'Siete metros'], ['siete', false, 'Lanza con libertad'],
  ['ventaja', true, 'Golpe franco, sin ventaja'], ['ventaja', false, 'Ventaja: sigue'],
  ['cambio', true, 'Cambio antirreglamentario'], ['cambio', false, 'Cambio bien hecho']
].map(([tipo, mal, nombre, variante]) => ({ tipo, mal, nombre, variante }))
export const crearJugada = (tipo, mal, variante) => {
  const j = JUGADAS[tipo](mal, variante)
  j.tipo = tipo
  j.mal = mal
  j.variante ||= variante
  j.pies.sort((a, b) => a.t - b.t)
  if (mal) j.fin = j.tf + VENTANA
  return j
}
// ── Estado en el instante t ──
export const cuerpo = (j, t) => {
  const p = j.pies
  let i = 1
  while (i < p.length - 1 && p[i + 1].t <= t) i++
  const en = k => (k < 1 ? [0, 0] : [mezcla(p[k - 1].f, p[k].f, 0.62), mezcla(p[k - 1].c, p[k].c, 0.62)]),
    a = en(i),
    b = i < p.length - 1 ? en(i + 1) : a
  const t0 = Math.max(p[i].t, p[i + 1] ? p[i + 1].t - (p[i + 1].aire ? 0.7 : 0.36) : 0),
    k = p[i + 1] ? limitar((t - t0) / (p[i + 1].t - t0), 0, 1) : 0
  return { f: mezcla(a[0], b[0], k), l: mezcla(a[1], b[1], k) }
}
export const altura = (j, t) => (j.salto && t > j.salto[0] && t < j.salto[1] ? Math.sin(((t - j.salto[0]) / (j.salto[1] - j.salto[0])) * Math.PI) : 0)
export const pies = (j, t) =>
  [0, 1].map(s => {
    const l = j.pies.filter(p => p.s === s),
      i = l.findLastIndex(p => p.t <= t),
      a = l[Math.max(i, 0)],
      b = l[i + 1]
    if (!b) return { ...a, alto: 0 }
    const d = b.aire ? 0.7 : 0.3,
      k = limitar((t - (b.t - d)) / d, 0, 1)
    return { f: mezcla(a.f, b.f, k), l: mezcla(a.l, b.l, k), alto: Math.sin(k * Math.PI) }
  })
export const pelota = (j, t) => {
  const s = j.bola.find(b => t >= b.t0 && t < b.t1) || j.bola.at(-1),
    c = cuerpo(j, t),
    h = altura(j, t),
    k = limitar((t - s.t0) / (s.t1 - s.t0), 0, 1)
  const mano = (q = c) => j.mundo(q.f + 0.34, q.l + 0.05)
  if (s.m === 'quieta') return { p: s.en, h: 0.8 }
  if (s.m === 'mano') return { p: mano(), h: 0.8 + h }
  if (s.m === 'pica') {
    const q = ((t - s.t0) / s.per) % 1,
      abre = Math.min(1, (t - s.t0) / 0.12)
    const lejos = j.desvio ? j.desvio[1] * limitar((t - j.desvio[0]) / 0.5, 0, 1) : 0
    return { p: j.mundo(c.f + 0.42, c.l + (j.mano || 1) * (0.05 + 0.5 * abre + lejos)), h: Math.abs(Math.cos(q * Math.PI)) * 0.9 }
  }
  const a = s.de ? s.de : mano(cuerpo(j, s.t0)),
    b = s.m === 'viene' ? mano() : s.a
  return { p: [mezcla(a[0], b[0], k), mezcla(a[1], b[1], k)], h: 0.8 + Math.sin(k * Math.PI) * 0.6 }
}
export const piques = j =>
  j.bola
    .filter(b => b.m === 'pica')
    .flatMap(b => {
      const r = []
      for (let t = b.t0 + b.per / 2; t < Math.min(b.t1, b.t0 + 9); t += b.per) r.push(t)
      return r
    })
