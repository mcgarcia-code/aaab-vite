import { UMBRAL_APROBADO } from '@/utils/cuestionarios'

// Notas de exámenes del curso (examenes_curso_arbitro + notas_examen_curso_arbitro).
// Lo usan MiRendimientoCurso.vue, MisExamenesCurso.vue y ExamenesCursoAdmin.vue.

// El teórico se aprueba con el 75% de la nota máxima (cada examen puede tener su porcentaje)
export const PORCENTAJE_APROBACION_DEFECTO = UMBRAL_APROBADO

export const formatoNota = (n) => {
  if (n === null || n === undefined || n === '') return ''
  const num = Number(n)
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/0$/, '')
}

// Usa "aprobado" si lo calculó el backend; si no, lo calcula con el porcentaje del examen
export const estaAprobado = (e) => {
  if (e.aprobado !== null && e.aprobado !== undefined) return e.aprobado
  if (e.nota === null || e.nota === undefined) return null
  const porcentaje = e.porcentajeAprobacion ?? PORCENTAJE_APROBACION_DEFECTO
  return (e.nota / (e.notaMaxima || 100)) * 100 >= porcentaje
}

// Promedio de los teóricos (0 a 100, o null si no hay notas). El examen desaprobado o ausente que se recuperó cuenta una sola
// vez, con la nota más alta. e.recupera: qué parcialitos rindió en ese recuperatorio; si se cargó a mano no se sabe,
// y uno aprobado vale para los que debía de fechas anteriores (la misma regla que la planilla).
export const promedioTeoricos = (examenes = []) => {
  const teoricos = examenes.filter(e => (e.tipo || 'teorico') === 'teorico')
  const porId = Object.fromEntries(teoricos.map(e => [e.id, e]))
  const puntos = (e) => (e.nota === null || e.nota === undefined || e.ausente ? null : (e.nota / (e.notaMaxima || 100)) * 100)
  const esOriginal = (e) => !e.esRecuperatorioParcialitos && !porId[e.idExamenOriginal]
  const recuperatoriosDe = (e) => teoricos.filter(r => {
    if (!r.esRecuperatorioParcialitos) return r.idExamenOriginal === e.id
    if (e.esFinal) return false
    if (r.recupera?.length) return r.recupera.includes(e.id)
    return estaAprobado(r) && String(r.fecha) >= String(e.fecha)
  })
  const valores = teoricos.filter(esOriginal).map(e => {
    const propia = puntos(e)
    const debia = e.ausente || estaAprobado(e) === false
    const notas = [propia, ...(debia ? recuperatoriosDe(e).map(puntos) : [])].filter(n => n !== null)
    return notas.length ? Math.max(...notas) : null
  }).filter(n => n !== null)
  return valores.length ? Math.round(valores.reduce((s, n) => s + n, 0) / valores.length) : null
}

export const claseNota = (e) => {
  const aprobado = estaAprobado(e)
  if (aprobado === null) return 'text-muted'
  return aprobado ? 'text-success' : 'text-danger'
}

// Texto de la nota según el tipo: práctico (aprobado/desaprobado), físico (nivel), online (%) o teórico (nota / máxima)
export const textoNotaExamen = (e) => {
  if (e.ausente) return 'Ausente'
  if (e.nota === null || e.nota === undefined) return 'Pendiente'
  if (e.tipo === 'practico') return e.nota >= 1 ? 'Aprobado' : 'Desaprobado'
  if (e.tipo === 'fisico') return `Nivel ${formatoNota(e.nota)}`
  if (e.online) return `${formatoNota(e.nota / (e.notaMaxima || 100) * 100)}%`
  return `${formatoNota(e.nota)} / ${formatoNota(e.notaMaxima)}`
}
