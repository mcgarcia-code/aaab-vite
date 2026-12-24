// Orden de la lista del selector de árbitros: por partidos del día o por orden de mérito (nivel o notas).
// Funciones puras: arman secciones [{ clave, titulo, noPueden, filas: [{ arbitro, puesto, pareja, tramo, partidos, enCancha, mes, rechazos, motivos, notas }] }]
import { compararNivel, compararNotas, tramoNotas, completarOrden, armarUnidades, nombreArbitro } from '@/utils/ordenMerito'
import { claveFecha, parsearFecha } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'
import { normalizarTexto } from '@/utils/texto'

const COLUMNAS_PERSONAS = ['id_arb1', 'id_arb2', 'id_observador', 'id_delegado', 'id_delegado_2', 'id_planillero', 'id_cronometrista']

export const nombreGrupo = (a) => [a.grupo, a.subgrupo].filter(Boolean).join(' · ') || 'Sin grupo'

// Entre semana se designa por notas; sábados y domingos, por nivel
export const tipoMeritoDe = (fecha) => ([0, 6].includes(new Date(parsearFecha(fecha)).getDay()) ? 'nivel' : 'notas')

// { idPersona: [{ hora, cancha, este, mismaCancha }] } con los partidos de ese día, en cualquier función (sin suspendidos).
// este = es el partido que se está designando; mismaCancha = es otro partido, en la cancha del que se está designando
export const partidosPorPersona = (designaciones, partido) => {
  const resultado = {}
  const nombreCancha = (p) => normalizarTexto(p.cancha || '').replace(/ \(mini\)$/, '')
  const cancha = nombreCancha(partido)
  designaciones
    .filter(p => claveFecha(p) === claveFecha(partido) && !Number(p.suspendido) && p.estado !== 'borrado')
    .sort((a, b) => String(a.horario || '').localeCompare(String(b.horario || '')))
    .forEach(p => {
      const personas = new Set(COLUMNAS_PERSONAS.map(c => Number(p[c])).filter(id => id > 0))
      const este = p === partido || (!!p.id && p.id === partido.id)
      const datos = { hora: String(p.horario || '').slice(0, 5), cancha: p.cancha || '', este, mismaCancha: !este && !!cancha && nombreCancha(p) === cancha }
      personas.forEach(id => { resultado[id] = [...(resultado[id] || []), datos] })
    })
  return resultado
}

// dirigidos: { id: partidos que dirige en el mes } o null si no corresponde mostrarlo
// rechazos: { id: { total, injustificados } } del mes, de partidos y mini
const armarFila = (arbitro, { partidos, impedimentos, notas, dirigidos, rechazos = {} }, extra = {}) => ({
  arbitro,
  partidos: partidos[arbitro.id] || [],
  enCancha: (partidos[arbitro.id] || []).some(x => x.mismaCancha),
  mes: dirigidos ? dirigidos[arbitro.id] || 0 : null,
  rechazos: rechazos[arbitro.id] || null,
  motivos: impedimentos[arbitro.id] || [],
  notas: notas[arbitro.id] || [],
  ...extra
})

// Los que no pueden ir ese día van juntos al final, en cualquiera de los dos órdenes
const separarNoPueden = (secciones) => {
  const noPueden = secciones.flatMap(s => s.filas.filter(f => f.motivos.length))
  return [
    ...secciones.map(s => ({ ...s, filas: s.filas.filter(f => !f.motivos.length) })),
    { clave: 'no-pueden', titulo: 'No pueden ese día', noPueden: true, filas: noPueden }
  ].filter(s => s.filas.length)
}

const tituloPartidos = (n) => (n === 0 ? 'Sin partidos ese día' : n === 1 ? '1 partido ese día' : `${n} partidos ese día`)

// Dentro de cada cantidad, primero quien menos dirige en el mes; si empatan, por apellido (arbitros ya viene así)
export const seccionesPorPartidos = (arbitros, datos) => {
  const porCantidad = new Map()
  arbitros.forEach(a => {
    const fila = armarFila(a, datos)
    const n = fila.partidos.length
    if (!porCantidad.has(n)) porCantidad.set(n, [])
    porCantidad.get(n).push(fila)
  })
  return separarNoPueden([...porCantidad.keys()].sort((a, b) => a - b)
    .map(n => ({ clave: `partidos-${n}`, titulo: tituloPartidos(n), filas: porCantidad.get(n).sort((a, b) => a.mes - b.mes) })))
}

// merito: { arbitros: [{ id, idGrupo, apellido, nombre, observaciones, teorico, fisico }], ordenes, ordenesNotas } (activos;
// ordenes = { idGrupo: [ids] } guardados a mano). tipo: 'nivel' | 'notas'.
// Mismo orden y mismo número que esa pestaña de la sección Orden de mérito, en la vista por parejas.
// El número sale del grupo entero: no cambia al buscar ni al filtrar
export const seccionesPorMerito = (arbitros, datos, { merito, parejas, anio, tipo = 'nivel' }) => {
  const porId = Object.fromEntries(merito.arbitros.map(a => [a.id, a]))
  const visibles = Object.fromEntries(arbitros.map(a => [a.id, a]))
  const porNivel = (a, b) => compararNivel(a, b, anio)
  const conPuesto = new Set()
  const grupos = new Map()
  merito.arbitros.forEach(a => {
    if (!grupos.has(a.idGrupo)) grupos.set(a.idGrupo, [])
    grupos.get(a.idGrupo).push(a)
  })

  const secciones = [...grupos.entries()].map(([idGrupo, delGrupo]) => {
    const ordenDe = (guardado, comparar) => (guardado ? completarOrden(guardado, delGrupo) : [...delGrupo].sort(comparar).map(a => a.id))
    const ordenNivel = ordenDe(merito.ordenes[idGrupo], porNivel)
    const puestoNivel = (id) => (ordenNivel.includes(id) ? ordenNivel.indexOf(id) : Number.MAX_SAFE_INTEGER)
    const comparar = tipo === 'notas' ? (a, b) => compararNotas(a, b, puestoNivel) : porNivel
    const guardado = (tipo === 'notas' ? merito.ordenesNotas : merito.ordenes)?.[idGrupo]
    const orden = tipo === 'notas' ? ordenDe(guardado, comparar) : ordenNivel
    const unidades = armarUnidades({ orden, automatico: !guardado, companero: id => porId[parejas[id]] || null, porId, comparar })
    const filas = unidades.flatMap((unidad, i) => unidad
      .filter(id => porId[id].idGrupo === idGrupo && visibles[id])
      .map(id => {
        conPuesto.add(id)
        const otro = porId[unidad.find(x => x !== id)]
        return armarFila(visibles[id], datos, { puesto: i + 1, pareja: otro ? nombreArbitro(otro) : '', tramo: tipo === 'notas' ? tramoNotas(porId[id]) : null })
      }))
    return { clave: `grupo-${idGrupo}`, titulo: filas.length ? nombreGrupo(filas[0].arbitro) : '', filas }
  }).sort((a, b) => a.titulo.localeCompare(b.titulo, 'es', { numeric: true }))

  const resto = arbitros.filter(a => !conPuesto.has(Number(a.id))).map(a => armarFila(a, datos))
  return separarNoPueden([...secciones, { clave: 'sin-orden', titulo: 'Sin orden de mérito', filas: resto }])
}
