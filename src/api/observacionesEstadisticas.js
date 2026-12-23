import { api, listaDe } from '@/api/api'
import { DESTINO_AAAB_TV } from '@/api/aaabTvEventos'

// Estadísticas del partido en una observación: el observador (o la coordinación) elige uno de sus análisis
// de AAAB TV y el servicio Go guarda una COPIA de sus tags para esa observación (si después cambia el análisis,
// la observación no cambia hasta que se actualice). Los permisos son los mismos que los de los recortes.
// Apagado hasta que el Go lo tenga: VITE_OBSERVACIONES_ESTADISTICAS=true
//
// Contrato (todas devuelven { ok, payload, message }):
//   obtenerEstadisticas { idEvaluacion }           → { estado, papel, editable, analisis: Analisis | null }
//   vincularAnalisis    { idEvaluacion, idEvento } → Analisis   (copia el evento del usuario; reemplaza el anterior)
//   quitarAnalisis      { idEvaluacion }           → { idEvaluacion }
// Analisis = { idEvento, partido, fecha, sincronizacion, tags: [Tag], vinculadoEl }
// editable: observador o coordinación, mientras la observación está pendiente. El árbitro la ve si está aprobada

export const OBSERVACIONES_CON_ESTADISTICAS = import.meta.env.VITE_OBSERVACIONES_ESTADISTICAS === 'true' && !!import.meta.env.VITE_GO_BASE_URL

const ENTIDAD = 'observaciones_analisis'

export const obtenerEstadisticas = (idEvaluacion) =>
  api.get({ entity: ENTIDAD, action: 'obtenerEstadisticas', payload: { idEvaluacion } }, DESTINO_AAAB_TV)
export const vincularAnalisis = (idEvaluacion, idEvento) =>
  api.post({ entity: ENTIDAD, action: 'vincularAnalisis', payload: { idEvaluacion, idEvento } }, DESTINO_AAAB_TV)
export const quitarAnalisis = (idEvaluacion) =>
  api.post({ entity: ENTIDAD, action: 'quitarAnalisis', payload: { idEvaluacion } }, DESTINO_AAAB_TV)

// Los análisis (eventos) del usuario que tienen al menos un tag
export const listarMisAnalisis = async () => {
  const res = await api.get({ entity: 'aaab_tv', action: 'listarEventos' }, DESTINO_AAAB_TV)
  return res?.ok ? { ok: true, payload: listaDe(res).filter(e => e.cantidadTags > 0) } : res
}

// Un análisis (evento) completo del usuario, con sus tags
export const obtenerMiAnalisis = (id) =>
  api.get({ entity: 'aaab_tv', action: 'obtenerEvento', payload: { id } }, DESTINO_AAAB_TV)
