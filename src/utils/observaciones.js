// Datos comunes de las observaciones de partidos (admin, coordinadores, observadores y árbitro observado)

// Qué puede ser una observación. Las claves son los ítems de Valores y porcentaje con los que se paga al aprobarla
export const TIPOS_OBSERVACION = [
  { clave: 'observacion_lh', etiqueta: 'Observación LH' },
  { clave: 'observacion_ayudante', etiqueta: 'Observación ayudante' },
  { clave: 'observacion_coordinador', etiqueta: 'Observación coordinador' }
]
export const etiquetaTipoObs = (o) => TIPOS_OBSERVACION.find(t => t.clave === o?.tipo_observacion)?.etiqueta || ''

// Categoría del partido observado: según el origen viene como "categoria" o como "categoria_edad"
export const categoriaObs = (o) => o?.categoria || o?.categoria_edad || '-'

// Nombre del torneo de una observación, buscándolo en la lista de torneos que cargó la pantalla
export const nombreDeTorneo = (torneos, o, vacio = '-') => {
  const t = (torneos || []).find(t => String(t.id) === String(o?.id_torneo))
  return t ? t.nombre : vacio
}

export const tienePuntaje = (o) => String(o?.puntaje_final ?? '').trim() !== ''

// Promedio de los puntajes finales cargados, o null si ninguna observación tiene
export const promedioPuntajes = (lista) => {
  const puntajes = (lista || []).filter(tienePuntaje).map(o => Number(String(o.puntaje_final).replace(',', '.'))).filter(n => !Number.isNaN(n))
  return puntajes.length ? puntajes.reduce((suma, n) => suma + n, 0) / puntajes.length : null
}

export const formatoPromedio = (promedio) => (promedio === null ? '' : promedio.toLocaleString('es-AR', { maximumFractionDigits: 2 }))
