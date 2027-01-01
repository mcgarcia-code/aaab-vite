// Mi carrera de árbitro: dibuja una jugada en un canvas, vista desde arriba.
// crearPintor(canvas) => { medir, dibujar(jugada, segundos, marcarFalta, conCartel, { repeticion, festejo }) }
// repeticion: 0 a 1, cuánto se acerca la cámara. festejo: la tribuna salta
import { altura, cuerpo, enRuta, mezcla, pelota, pies, piques } from './jugadas'
const TAU = Math.PI * 2
const ROPA = ['#e4572e', '#f2bd45', '#4aa3df', '#7bbf4a', '#f4f1ea', '#8a4fc0', '#d0649a', '#2f8f83']
const PIELES = ['#f1c9a5', '#d9a37c', '#a8714b', '#7a4a2e']
const PELOS = ['#3a2618', '#1f1410', '#8a5a2b', '#d9b36a', '#5b3a24']
// Siempre el mismo público en el mismo asiento
const suerte = (a, b, n) => Math.abs(Math.floor(Math.sin(a * 127.1 + b * 311.7) * 43758.5)) % n
const PASILLO = 2.3 // metros entre la línea y la primera fila
export const crearPintor = cv => {
  const g = cv.getContext('2d')
  const quieto = matchMedia('(prefers-reduced-motion: reduce)')
  let foco = 0,
    E = 30,
    CX = 10,
    CY = 10,
    W = 0,
    H = 0,
    espejo = 0
  const medir = () => {
    // clientWidth no cambia con la animación de la ventana al abrirse: getBoundingClientRect sí, y quedaba borroso
    const d = Math.min(devicePixelRatio || 1, 2)
    W = cv.clientWidth
    H = cv.clientHeight
    cv.width = W * d
    cv.height = H * d
    g.setTransform(d, 0, 0, d, 0, 0)
  }
  const X = x => W / 2 + ((espejo ? 20 - x : x) - (espejo ? 20 - CX : CX)) * E,
    Y = y => H / 2 + (y - CY) * E
  const circ = (x, y, r, c) => {
    g.fillStyle = c
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.fill()
  }
  const cancha = () => {
    g.fillStyle = '#123f7a'
    g.fillRect(0, 0, W, H)
    tribuna()
    const x0 = Math.min(X(0), X(20)),
      an = 20 * E
    g.fillStyle = '#1c5aa6'
    g.fillRect(x0, Y(0), an, 20 * E)
    g.fillStyle = '#ffffff0a'
    for (let x = 0; x < 20; x += 2) g.fillRect(x0 + x * E, Y(0), E, 20 * E)
    const arco = r => {
      g.beginPath()
      g.moveTo(X(10) - (1.5 + r) * E, Y(0))
      g.arc(X(10) - 1.5 * E, Y(0), r * E, Math.PI, Math.PI / 2, true)
      g.lineTo(X(10) + 1.5 * E, Y(r))
      g.arc(X(10) + 1.5 * E, Y(0), r * E, Math.PI / 2, 0, true)
    }
    g.save()
    g.beginPath()
    g.rect(x0, Y(0), an, 20 * E)
    g.clip()
    arco(6)
    g.fillStyle = '#f2bd45'
    g.fill()
    g.strokeStyle = '#fff'
    g.lineWidth = 0.12 * E
    g.stroke()
    g.setLineDash([0.5 * E, 0.4 * E])
    arco(9)
    g.lineWidth = 0.08 * E
    g.stroke()
    g.setLineDash([])
    g.restore()
    g.fillStyle = '#fff'
    g.fillRect(X(10) - 0.5 * E, Y(7), E, 0.09 * E)
    g.fillRect(X(10) - 0.15 * E, Y(4), 0.3 * E, 0.08 * E)
    g.lineWidth = 0.12 * E
    g.strokeStyle = '#fff'
    g.strokeRect(x0, Y(0), an, 20 * E)
    g.lineWidth = 1
    g.strokeStyle = '#ffffff70'
    g.beginPath()
    for (let i = 0; i <= 10; i++) {
      g.moveTo(X(10) - 1.5 * E + i * 0.3 * E, Y(0))
      g.lineTo(X(10) - 1.5 * E + i * 0.3 * E, Y(-1))
    }
    for (let i = 0; i < 4; i++) {
      g.moveTo(X(10) - 1.5 * E, Y(-i * 0.33))
      g.lineTo(X(10) + 1.5 * E, Y(-i * 0.33))
    }
    g.stroke()
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? '#fff' : '#d6202b'
      g.fillRect(X(10) - 1.5 * E + (i * E) / 3, Y(0) - 0.09 * E, E / 3, 0.18 * E)
    }
  }
  // Una persona sentada, mirando a la cancha
  const sentado = (x, y, semilla, salto, ropa) => {
    const r = 0.27 * E * (1 + salto * 0.25)
    circ(x, y, r, ropa || ROPA[suerte(semilla, 3, ROPA.length)])
    if (salto > 0.15) {
      g.strokeStyle = PIELES[suerte(semilla, 7, PIELES.length)]
      g.lineWidth = 0.1 * E
      g.beginPath()
      g.moveTo(x - r, y)
      g.lineTo(x - r * 1.5, y - r * (0.6 + salto))
      g.moveTo(x + r, y)
      g.lineTo(x + r * 1.5, y - r * (0.6 + salto))
      g.stroke()
    }
    circ(x, y - 0.04 * E, 0.15 * E, PELOS[suerte(semilla, 5, PELOS.length)])
  }
  // Público detrás del arco y de la línea de enfrente: solo se dibuja lo que se ve. Del lado de la cámara de cambios va el banco
  const tribuna = () => {
    const fila = (n) => PASILLO + 0.5 + n * 0.85,
      salto = (s) => festejo ? Math.abs(Math.sin(reloj * 7 + s)) : 0
    for (let n = 0; n < 5; n++) {
      const d = fila(n)
      g.fillStyle = n % 2 ? '#2b2f45' : '#343952'
      g.fillRect(0, Y(-d - 0.42), W, 0.85 * E)
      for (const lado of [0, 1]) g.fillRect(lado ? X(20 + d) - 0.42 * E : X(-d) - 0.42 * E, Y(-d - 0.42), 0.85 * E, H + 40 * E)
    }
    // Los carteles del borde
    g.fillStyle = '#f4f1ea'
    g.fillRect(0, Y(-PASILLO), W, 0.3 * E)
    for (const lado of [0, 1]) g.fillRect((lado ? X(20 + PASILLO) : X(-PASILLO)) - 0.15 * E, Y(-PASILLO), 0.3 * E, H + 40 * E)
    for (let n = 0; n < 5; n++) {
      const d = fila(n)
      if (Y(-d) > -E) for (let i = -8; i < 36; i++) {
        const px = X(-4 + i * 0.66 + (n % 2) * 0.33), s = n * 50 + i
        if (px > -E && px < W + E && suerte(s, 1, 7)) sentado(px, Y(-d) - salto(s) * 0.16 * E, s, salto(s))
      }
      for (const lado of [0, 1]) {
        const px = lado ? X(20 + d) : X(-d)
        if (px < -E || px > W + E) continue
        for (let i = 0; i < 34; i++) {
          const y = -PASILLO + 0.6 + i * 0.66 + (n % 2) * 0.33, py = Y(y), s = 900 + lado * 400 + n * 60 + i
          if (py > -E && py < H + E && suerte(s, 1, 7)) sentado(px, py - salto(s) * 0.16 * E, s, salto(s))
        }
      }
    }
  }
  const banco = () => {
    const px = X(21.75)
    if (px < -E || px > W + E) return
    g.strokeStyle = '#fff'
    g.lineWidth = 0.09 * E
    g.beginPath()
    g.moveTo(X(19.85), Y(15.5))
    g.lineTo(X(20.15), Y(15.5))
    g.stroke()
    g.fillStyle = '#8b5a34'
    g.fillRect(px - 0.2 * E, Y(10.2), 0.4 * E, 4.6 * E)
    for (let i = 0; i < 5; i++) sentado(px, Y(10.7 + i * 0.9), 40 + i, 0, '#d6202b')
  }
  // Piernas: de la cadera a cada pie. pasos: [[x, y], [x, y]] en la pantalla
  const piernas = (x, y, ang, destinos, z) => {
    g.lineCap = 'round'
    destinos.forEach(([px, py], i) => {
      const s = i ? 0.15 : -0.15,
        cx = x + Math.cos(ang) * s * z,
        cy = y + Math.sin(ang) * s * z
      g.strokeStyle = '#d9a37c'
      g.lineWidth = 0.17 * z
      g.beginPath()
      g.moveTo(cx, cy)
      g.lineTo(px, py)
      g.stroke()
      g.strokeStyle = '#20222c'
      g.lineWidth = 0.27 * z
      g.beginPath()
      g.moveTo(cx, cy)
      g.lineTo(cx + (px - cx) * 0.45, cy + (py - cy) * 0.45)
      g.stroke()
    })
  }
  const zapatilla = (x, y, ang, z, c = '#fff') => {
    g.save()
    g.translate(x, y)
    g.rotate(ang)
    g.fillStyle = c
    g.strokeStyle = '#0b2547'
    g.lineWidth = 1.2
    g.beginPath()
    g.ellipse(0, 0, 0.11 * z, 0.21 * z, 0, 0, TAU)
    g.fill()
    g.stroke()
    g.restore()
  }
  // Jugador visto desde arriba: hombros, brazos, espalda con el número y cabeza
  const jugador = (x, y, ang, o) => {
    const z = E * (1 + (o.h || 0) * 0.28)
    if (o.sombra !== 0) {
      g.fillStyle = '#00000038'
      g.beginPath()
      g.ellipse(x + (0.12 + 0.5 * (o.h || 0)) * E, y + (0.14 + 0.6 * (o.h || 0)) * E, 0.5 * E, 0.38 * E, ang, 0, TAU)
      g.fill()
    }
    g.save()
    g.translate(x, y)
    g.rotate(ang)
    g.lineCap = 'round'
    g.strokeStyle = '#d9a37c'
    g.lineWidth = 0.17 * z
    g.beginPath()
    for (const s of [-1, 1]) {
      g.moveTo(s * 0.4 * z, 0)
      const m = o.manos?.[s < 0 ? 0 : 1] || [s * 0.72, -0.2]
      g.lineTo(m[0] * z, m[1] * z)
    }
    g.stroke()
    g.fillStyle = o.col
    g.beginPath()
    g.ellipse(0, 0, 0.5 * z, 0.27 * z, 0, 0, TAU)
    g.fill()
    g.beginPath()
    g.roundRect(-0.36 * z, 0, 0.72 * z, 0.5 * z, 0.16 * z)
    g.fill()
    if (o.num && E > 20) {
      g.fillStyle = '#fff'
      g.font = `800 ${Math.round(0.3 * z)}px system-ui, sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(o.num, 0, 0.35 * z)
    }
    g.fillStyle = '#ffffff2e'
    g.beginPath()
    g.ellipse(-0.14 * z, -0.06 * z, 0.28 * z, 0.13 * z, 0, 0, TAU)
    g.fill()
    g.restore()
    circ(x, y, 0.2 * z, o.pelo || '#3a2618')
    circ(x - 0.06 * z, y - 0.07 * z, 0.08 * z, '#ffffff30')
  }
  // El brazo en alto del árbitro: desde acá se cuentan los pases
  const aviso = () => {
    const alto = 30,
      ancho = 172
    g.fillStyle = '#ffc93c'
    g.beginPath()
    g.roundRect(W / 2 - ancho / 2, 8, ancho, alto, 15)
    g.fill()
    g.fillStyle = '#26200c'
    g.font = '700 15px system-ui, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('✋ Aviso de pasivo', W / 2, 8 + alto / 2 + 1)
  }
  const rotulo = () => {
    g.fillStyle = '#d6202b'
    g.beginPath()
    g.roundRect(10, j0.aviso ? 46 : 10, 104, 26, 6)
    g.fill()
    g.fillStyle = '#fff'
    g.font = '800 14px system-ui, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('Repetición', 62, (j0.aviso ? 46 : 10) + 14)
  }
  let festejo = false,
    reloj = 0,
    j0 = null
  const dibujar = (j, t, marca, cartel, { repeticion = 0, festejo: salta = false } = {}) => {
    espejo = j.espejo
    j0 = j
    festejo = salta && !quieto.matches
    reloj = performance.now() / 1000
    ;[CX, CY] = j.cam
    const ancho = j.cam[2] * (1 - 0.22 * repeticion)
    E = Math.min(W / ancho, H / (ancho * 1.02))
    if (repeticion) {
      const a = cuerpo(j, t),
        q = j.donde || (j.sinPique ? pelota(j, t).p : j.mundo(a.f, a.l))
      CX = mezcla(CX, q[0], 0.5 * repeticion)
    }
    // con el cartel abierto la cámara sube la jugada para que no quede tapada
    foco += ((cartel ? 1 : 0) - foco) * (quieto.matches ? 1 : 0.14)
    if (foco > 0.01) {
      const a = cuerpo(j, t),
        q = (repeticion && j.donde) || j.mundo(a.f, a.l)
      CY = mezcla(CY, q[1] + (0.24 * H) / E, foco)
    }
    cancha()
    banco()
    const ang = Math.atan2((j.espejo ? -1 : 1) * j.ux, -j.uy),
      huella = (f, l, al, c) => {
        const [x, y] = j.mundo(f, l)
        g.save()
        g.translate(X(x), Y(y))
        g.rotate(ang)
        g.globalAlpha = al
        g.fillStyle = c
        g.beginPath()
        g.ellipse(0, 0, 0.11 * E, 0.24 * E, 0, 0, TAU)
        g.fill()
        g.restore()
      }
    for (const p of j.pies) if (p.t > 0 && p.t <= t && t - p.t < 1.1) huella(p.f, p.l, 0.35 * (1 - (t - p.t) / 1.1), '#0b2547')
    for (const q of piques(j)) {
      const e = t - q
      if (e >= 0 && e < 0.35) {
        const [x, y] = pelota(j, q).p
        g.strokeStyle = `rgba(255,255,255,${0.8 * (1 - e / 0.35)})`
        g.lineWidth = 2
        g.beginPath()
        g.arc(X(x), Y(y), (0.2 + e * 1.3) * E, 0, TAU)
        g.stroke()
      }
    }
    j.otros.forEach((o, i) => {
      let [bx, by] = j.sinPique ? pelota(j, t).p : j.mundo(cuerpo(j, t).f, cuerpo(j, t).l)
      const [ox, oy] = enRuta(o, t)
      const v = Math.sin(t * 3 + o.x) * 0.08 + (o.sigue || 0) * (bx - 10)
      const a = Math.atan2((bx - ox) * (j.espejo ? -1 : 1), -(by - oy))
      // Corre si se está moviendo; si no, acompaña con pasos cortos
      const [ax, ay] = enRuta(o, t - 0.1),
        vel = Math.hypot(ox - ax, oy - ay) * 10,
        mx = ((ox - ax) * 10 / (vel || 1)) * (j.espejo ? -1 : 1),
        my = ((oy - ay) * 10) / (vel || 1),
        largo = Math.min(0.68, 0.06 + vel * 0.22),
        fase = Math.sin(t * (vel > 0.4 ? 10 : 3) + i * 1.7) * largo,
        px = X(ox + v),
        py = Y(oy),
        corre = vel > 0.4,
        dir = corre ? Math.atan2(mx, -my) : a
      const destinos = [-1, 1].map(s => [px + (Math.cos(dir) * s * (corre ? 0.17 : 0.27) + Math.sin(dir) * fase * s) * E, py + (Math.sin(dir) * s * (corre ? 0.17 : 0.27) - Math.cos(dir) * fase * s) * E])
      piernas(px, py, dir, destinos, E)
      for (const [fx, fy] of destinos) zapatilla(fx, fy, dir, E, o.r ? '#fff' : '#ffe08a')
      jugador(px, py, a, {
        num: o.arq ? 1 : o.r ? [5, 9, 14, 20][i % 4] : [3, 6, 11, 18, 22][i % 5],
        pelo: PELOS[(i * 2 + (o.r ? 1 : 0)) % PELOS.length],
        col: o.arq ? '#1d8a4e' : o.r ? '#d6202b' : '#15171c',
        manos: o.r
          ? [
              [-0.35, -0.5],
              [0.35, -0.5]
            ]
          : [
              [-0.85, -0.35],
              [0.85, -0.35]
            ]
      })
    })
    const c = cuerpo(j, t),
      h = altura(j, t),
      [x, y] = j.mundo(c.f, c.l),
      b = pelota(j, t),
      seg = j.bola.find(s => t >= s.t0 && t < s.t1)
    const apoyos = pies(j, t)
    if (!j.sinPique || j.pies.length > 2) piernas(X(x), Y(y), ang, [...apoyos].sort((p, q) => (p.s - q.s) * (j.espejo ? 1 : -1)).map(p => j.mundo(p.f, p.l)).map(([a, b2]) => [X(a), Y(b2)]), E * (1 + h * 0.2))
    for (const p of apoyos) {
      const [fx, fy] = j.mundo(p.f, p.l),
        z = 1 + p.alto * 0.12 + h * 0.2
      g.save()
      g.translate(X(fx), Y(fy))
      g.rotate(ang)
      g.fillStyle = '#fff'
      g.strokeStyle = '#0b2547'
      g.lineWidth = 1.5
      g.beginPath()
      g.ellipse(0, 0, 0.13 * E * z, 0.26 * E * z, 0, 0, TAU)
      g.fill()
      g.stroke()
      g.restore()
    }
    jugador(X(x), Y(y), ang, {
      col: '#d6202b',
      num: 7,
      h,
      pelo: '#1f1410',
      manos:
        seg?.m === 'mano'
          ? [
              [-0.16, -0.36],
              [0.24, -0.36]
            ]
          : seg?.m === 'pica'
            ? (j.mano || 1) * (j.espejo ? -1 : 1) > 0
              ? [
                  [-0.6, -0.2],
                  [0.55, -0.4]
                ]
              : [
                  [-0.55, -0.4],
                  [0.6, -0.2]
                ]
            : [
                [-0.45, -0.5],
                [0.45, -0.5]
              ]
    })
    const s = E * (1 + b.h * 0.22),
      px = X(b.p[0]),
      py = Y(b.p[1])
    circ(px + b.h * 0.22 * E, py + b.h * 0.26 * E, 0.17 * E, '#00000040')
    circ(px, py, 0.2 * s, '#fff')
    circ(px, py, 0.165 * s, '#ff7a1a')
    g.strokeStyle = '#8a3a00'
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(px, py, 0.1 * s, 0.4, 3.4)
    g.stroke()
    // El contacto
    if (j.choque && t >= j.choque.t && t < j.choque.t + 0.4) {
      const k = (t - j.choque.t) / 0.4,
        [qx, qy] = [X(j.choque.p[0]), Y(j.choque.p[1])]
      g.strokeStyle = `rgba(255,214,64,${1 - k})`
      g.lineWidth = 4
      g.beginPath()
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8
        g.moveTo(qx + Math.cos(a) * (0.3 + k * 0.5) * E, qy + Math.sin(a) * (0.3 + k * 0.5) * E)
        g.lineTo(qx + Math.cos(a) * (0.6 + k * 0.7) * E, qy + Math.sin(a) * (0.6 + k * 0.7) * E)
      }
      g.stroke()
    }
    if (marca && j.mal) {
      let q
      if (j.donde) q = j.donde
      else if (j.enBola) q = pelota(j, j.ver).p
      else {
        const a = j.pies.find(p => Math.abs(p.t - j.tf) < 0.001)
        q = j.mundo(a.f, a.l)
      }
      g.strokeStyle = '#fff'
      g.lineWidth = 4
      g.beginPath()
      g.arc(X(q[0]), Y(q[1]), 0.55 * E, 0, TAU)
      g.stroke()
      g.strokeStyle = '#d6202b'
      g.lineWidth = 2
      g.beginPath()
      g.arc(X(q[0]), Y(q[1]), 0.55 * E + 4, 0, TAU)
      g.stroke()
    }
    if (j.aviso && t >= j.aviso) aviso()
    if (repeticion) rotulo()
  }

  return { medir, dibujar, lienzo: cv }
}
