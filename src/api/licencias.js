import { api } from '@/api/api'

// Partidos y mini que la persona ya tiene en esas fechas. Devuelve null si no se pudo consultar
export const obtenerDesignacionesEnFechas = async ({ idArbitro, desde, hasta, indeterminado }) => {
  const res = await api.get({
    entity: 'licencias_designaciones',
    action: 'obtenerDesignacionesEnFechas',
    payload: { id_arbitro: idArbitro, fecha_desde: desde || null, fecha_hasta: hasta || desde || null, tiempo_indeterminado: indeterminado ? 1 : 0 }
  })
  return res?.ok && Array.isArray(res.payload) ? res.payload : null
}
