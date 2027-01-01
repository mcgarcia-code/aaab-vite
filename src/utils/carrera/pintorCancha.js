// Mi carrera de árbitro: dibuja una jugada en un canvas, vista desde arriba.
// crearPintor(canvas) => { medir, dibujar(jugada, segundos, marcarFalta, conCartel) }
import { altura, cuerpo, enRuta, mezcla, pelota, pies, piques } from './jugadas'
const TAU = Math.PI * 2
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
    const r = cv.getBoundingClientRect(),
      d = Math.min(devicePixelRatio || 1, 2)
    W = r.width
    H = r.height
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
  // Jugador visto desde arriba: hombros, brazos y cabeza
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
    g.fillStyle = '#ffffff2e'
    g.beginPath()
    g.ellipse(-0.14 * z, -0.06 * z, 0.28 * z, 0.13 * z, 0, 0, TAU)
    g.fill()
    g.restore()
    circ(x, y, 0.21 * z, o.pelo || '#3a2618')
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
  const dibujar = (j, t, marca, cartel) => {
    espejo = j.espejo
    ;[CX, CY] = j.cam
    E = Math.min(W / j.cam[2], H / (j.cam[2] * 1.02))
    // con el cartel abierto la cámara sube la jugada para que no quede tapada
    foco += ((cartel ? 1 : 0) - foco) * (quieto.matches ? 1 : 0.14)
    if (foco > 0.01) {
      const a = cuerpo(j, t),
        q = j.mundo(a.f, a.l)
      CY = mezcla(CY, q[1] + (0.24 * H) / E, foco)
    }
    cancha()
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
    for (const o of j.otros) {
      let [bx, by] = j.sinPique ? pelota(j, t).p : j.mundo(cuerpo(j, t).f, cuerpo(j, t).l)
      const [ox, oy] = enRuta(o, t)
      const v = Math.sin(t * 3 + o.x) * 0.08 + (o.sigue || 0) * (bx - 10)
      const a = Math.atan2((bx - ox) * (j.espejo ? -1 : 1), -(by - oy))
      jugador(X(ox + v), Y(oy), a, {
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
    }
    const c = cuerpo(j, t),
      h = altura(j, t),
      [x, y] = j.mundo(c.f, c.l),
      b = pelota(j, t),
      seg = j.bola.find(s => t >= s.t0 && t < s.t1)
    for (const p of pies(j, t)) {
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
  }

  return { medir, dibujar, lienzo: cv }
}
