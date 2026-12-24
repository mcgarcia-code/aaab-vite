import { api, listaDe } from '@/api/api'

const RAMAS = [['femenino', 'fem.'], ['masculino', 'masc.']]

// "fem. y masc.", "fem.", "fem. (invitado)": según lo que diga el Excel en cada columna
export const ramasEquipo = (equipo) => RAMAS
  .filter(([clave]) => equipo[clave] && equipo[clave].toUpperCase() !== 'NO')
  .map(([clave, texto]) => (equipo[clave].toUpperCase() === 'SI' ? texto : `${texto} (${equipo[clave].toLowerCase()})`))
  .join(' y ')

// Designaciones de mini del árbitro, con la misma forma que las de partidos.
// Si falla devuelve []: no tapa las designaciones comunes
export const cargarMisMinis = async (marcarVistas = false) =>
  listaDe(await api.get({ entity: 'designaciones_mini', action: 'obtenerMisMinis', payload: { marcarVistas } }))
