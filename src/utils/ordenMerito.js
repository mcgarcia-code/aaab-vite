// Orden de mérito: nombre, observaciones del año, orden por nivel y armado de parejas.
// Funciones puras: las usan la sección Orden de mérito y el selector de árbitros de Partidos

export const nombreArbitro = (a) => (a ? `${a.apellido}, ${a.nombre}` : '')

/* ====================================================
   NIVEL: observaciones aprobadas del año elegido
   ==================================================== */
export const anioActual = () => String(new Date().getFullYear())

// { cantidad, promedio, ultima: { fecha, puntaje } } con las observaciones de ese año
export const resumenObservaciones = (a, anio) => {
  const lista = (a?.observaciones || []).filter(o => !anio || String(o.fecha || '').startsWith(anio))
  if (!lista.length) return { cantidad: 0, promedio: null, ultima: null }
  const total = lista.reduce((suma, o) => suma + Number(o.puntaje || 0), 0)
  return { cantidad: lista.length, promedio: total / lista.length, ultima: lista[lista.length - 1] }
}

// Orden automático por nivel: con observaciones primero, mayor promedio, más observaciones y por apellido
export const compararNivel = (a, b, anio) => {
  const ra = resumenObservaciones(a, anio), rb = resumenObservaciones(b, anio)
  return (ra.cantidad ? 0 : 1) - (rb.cantidad ? 0 : 1) ||
    (rb.promedio ?? 0) - (ra.promedio ?? 0) ||
    rb.cantidad - ra.cantidad ||
    nombreArbitro(a).localeCompare(nombreArbitro(b))
}

/* ====================================================
   NOTAS: vale el recuperatorio si aprobó ahí
   ==================================================== */
const numero = (valor) => {
  const n = parseFloat(String(valor ?? '').replace(',', '.'))
  return Number.isNaN(n) ? null : n
}
const rindio = (nota) => nota?.estado === 'aprobado' || nota?.estado === 'desaprobado'

// { estado, nota, deRecuperatorio } con el resultado que cuenta para el orden
export const resultadoExamen = (examen) => {
  const { asamblea, recuperatorio } = examen || {}
  if (asamblea?.estado === 'aprobado') return { estado: 'aprobado', nota: numero(asamblea.calificacion), deRecuperatorio: false }
  if (rindio(recuperatorio)) return { estado: recuperatorio.estado, nota: numero(recuperatorio.calificacion), deRecuperatorio: true }
  if (rindio(asamblea)) return { estado: asamblea.estado, nota: numero(asamblea.calificacion), deRecuperatorio: false }
  return { estado: null, nota: null, deRecuperatorio: false }
}

export const tramoNotas = (a) => {
  const t = resultadoExamen(a.teorico)
  const f = resultadoExamen(a.fisico)
  if (!t.estado && !f.estado) return 4
  if (t.estado === 'aprobado' && f.estado === 'aprobado') return 0
  if (t.estado === 'aprobado') return 1
  if (f.estado === 'aprobado') return 2
  return 3
}

// Orden automático por notas: tramo, nota del teórico, nota del físico y puesto por nivel
export const compararNotas = (a, b, puestoNivel) => {
  const ta = resultadoExamen(a.teorico), tb = resultadoExamen(b.teorico)
  const fa = resultadoExamen(a.fisico), fb = resultadoExamen(b.fisico)
  return tramoNotas(a) - tramoNotas(b) ||
    (tb.nota ?? -1) - (ta.nota ?? -1) ||
    (fb.nota ?? -1) - (fa.nota ?? -1) ||
    puestoNivel(a.id) - puestoNivel(b.id)
}

/* ====================================================
   ORDEN GUARDADO Y PAREJAS (también los usa el selector de Partidos)
   ==================================================== */
// Ajusta un orden guardado al grupo actual: saca a los que ya no están y suma al final a los nuevos
export const completarOrden = (ids, delGrupo) => {
  const idsDelGrupo = delGrupo.map(a => a.id)
  const validos = (ids || []).filter(id => idsDelGrupo.includes(id))
  const faltan = delGrupo
    .filter(a => !validos.includes(a.id))
    .sort((a, b) => nombreArbitro(a).localeCompare(nombreArbitro(b)))
    .map(a => a.id)
  return [...validos, ...faltan]
}

// Junta cada pareja en una unidad: [id] o [id, idCompañero]. El compañero puede ser de otro grupo.
// En automático la pareja va en el tramo de su integrante más abajo
export const armarUnidades = ({ orden, automatico, companero, porId, comparar }) => {
  const vistos = new Set()
  const unidades = []
  orden.forEach(id => {
    if (vistos.has(id)) return
    const otro = companero(id)
    const unidad = otro ? [id, otro.id] : [id]
    unidad.forEach(x => vistos.add(x))
    unidades.push(unidad)
  })
  if (automatico) {
    const ordenados = (u) => u.map(id => porId[id]).filter(Boolean).sort(comparar)
    unidades.sort((x, y) => {
      const ox = ordenados(x), oy = ordenados(y)
      return comparar(ox.at(-1), oy.at(-1)) || comparar(ox[0], oy[0])
    })
  }
  return unidades
}
