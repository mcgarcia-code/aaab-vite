// Resultados de asambleas y recuperatorios de los árbitros: los usan la planilla general, la ficha del árbitro
// y Configuración de exámenes (para marcar a quienes tienen que recuperar).
import { estadoTeorico } from '@/utils/cuestionarios'

// Los registros viejos guardan el estado como número; el 4 es borrado
const ESTADOS_NUMERICOS = { 1: 'aprobado', 2: 'desaprobado', 3: 'no lo hizo', 5: 'ausente' }

export const TIPOS_EXAMEN = ['teorico', 'fisico']

const clavePorTipo = (idEvento, idArbitro, tipo) => `${idEvento}|${idArbitro}|${tipo}`

// Filas de obtenerNotasPlanilla / obtenerExamenesArbitro → { "idEvento|idArbitro|tipo": { calificacion, estado } }
export const indiceNotas = (filas) => {
  const indice = {}
  for (const fila of filas || []) {
    const estado = String(fila.estado ?? '').trim().toLowerCase()
    if (estado === '4' || !fila.tipo) continue
    const clave = clavePorTipo(fila.id_evento, fila.id_arbitro, String(fila.tipo).trim().toLowerCase())
    indice[clave] = { calificacion: fila.calificacion, estado: ESTADOS_NUMERICOS[estado] || estado }
  }
  return indice
}

// Filas de obtenerAsistenciasPlanilla → { "idEvento|idArbitro": 'presente' | 'ausente' }
export const indiceAsistencias = (filas) => {
  const indice = {}
  for (const fila of filas || []) {
    const estado = Number(fila.estado)
    if (estado === 1 || estado === 0) indice[`${fila.id_evento}|${fila.id_arbitro}`] = estado === 1 ? 'presente' : 'ausente'
  }
  return indice
}

// 'aprobado' | 'desaprobado' | 'ausente' | 'no lo hizo' | '' (nada cargado).
// El teórico se calcula con el porcentaje que regía en la fecha del examen. Sin nota propia, cuenta la ausencia al evento.
export const resultadoExamen = ({ notas, asistencias = {} }, idEvento, idArbitro, tipo, porcentaje) => {
  const nota = notas[clavePorTipo(idEvento, idArbitro, tipo)]
  if (!nota) return asistencias[`${idEvento}|${idArbitro}`] === 'ausente' ? 'ausente' : ''
  return (tipo === 'teorico' ? estadoTeorico(nota, porcentaje) : nota.estado) || ''
}

export const tieneQueRecuperar = (resultado) => ['desaprobado', 'ausente', 'no lo hizo'].includes(resultado)

// Ids de los árbitros que tienen que recuperar el teórico de un examen: desaprobaron, faltaron o no lo hicieron,
// y no lo aprobaron después en otro. Quien no tiene nada cargado no entra.
//  - examen y posteriores: { id, porcentaje }
export const arbitrosParaRecuperar = (datos, arbitros, examen, posteriores = []) => arbitros
  .filter(a => tieneQueRecuperar(resultadoExamen(datos, examen.id, a.id, 'teorico', examen.porcentaje)))
  .filter(a => !posteriores.some(p => resultadoExamen(datos, p.id, a.id, 'teorico', p.porcentaje) === 'aprobado'))
  .map(a => a.id)

// Filtro de la planilla: ¿alguno de estos exámenes ({ id, porcentaje }, del más viejo al más nuevo) tiene el resultado buscado?
//  - buscado: un resultado, 'sinCargar' o 'recuperar' (desaprobó, faltó o no lo hizo, y no lo aprobó en uno posterior)
//  - idEvento: para mirar un solo examen
export const cumpleResultado = (datos, idArbitro, examenes, tipos, buscado, idEvento = null) => tipos.some(tipo => {
  const resultados = examenes.map(ex => resultadoExamen(datos, ex.id, idArbitro, tipo, ex.porcentaje))
  return resultados.some((resultado, i) => {
    if (idEvento && examenes[i].id !== idEvento) return false
    if (buscado === 'recuperar') return tieneQueRecuperar(resultado) && !resultados.slice(i + 1).includes('aprobado')
    return buscado === 'sinCargar' ? !resultado : resultado === buscado
  })
})
