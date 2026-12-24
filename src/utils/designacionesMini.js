import { api, listaDe } from '@/api/api'

// Designaciones de mini del árbitro, con la misma forma que las de partidos.
// Si falla devuelve []: no tapa las designaciones comunes
export const cargarMisMinis = async (marcarVistas = false) =>
  listaDe(await api.get({ entity: 'designaciones_mini', action: 'obtenerMisMinis', payload: { marcarVistas } }))
