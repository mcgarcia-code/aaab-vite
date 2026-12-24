import { normalizarTexto } from '@/utils/texto'

const RAMAS = [['femenino', 'fem.'], ['masculino', 'masc.']]

// "fem. y masc.", "fem.", "fem. (invitado)": según lo que diga el Excel en cada columna
export const ramasEquipo = (equipo) => RAMAS
  .filter(([clave]) => equipo[clave] && equipo[clave].toUpperCase() !== 'NO')
  .map(([clave, texto]) => (equipo[clave].toUpperCase() === 'SI' ? texto : `${texto} (${equipo[clave].toLowerCase()})`))
  .join(' y ')

// "Sábado 26 de diciembre"
export const fechaLarga = (fecha) => {
  const texto = new Date(`${fecha}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// Cómo está cada sede, de lo más urgente a lo resuelto
export const ESTADOS_SEDE = {
  designar: { texto: 'Sin designar', tono: 'rojo' },
  publicar: { texto: 'Designado', tono: 'ambar' },
  confirmar: { texto: 'Sin confirmar', tono: 'azul' },
  confirmada: { texto: 'Confirmado', tono: 'verde' }
}

export const estadoSede = (sede) => {
  if (sede.suspendida) return 'suspendida'
  if (!sede.arbitros.length || sede.arbitros.some(a => a.rechazo !== null)) return 'designar'
  if (sede.arbitros.some(a => !a.publicada)) return 'publicar'
  return sede.arbitros.every(a => a.confirmado) ? 'confirmada' : 'confirmar'
}

// Filtros de la pantalla: los estados (con los nombres de Partidos) y lo que hay para revisar
export const FILTROS_SEDE = {
  designar: (s) => estadoSede(s) === 'designar',
  publicar: (s) => estadoSede(s) === 'publicar',
  publicado: (s) => ['confirmar', 'confirmada'].includes(estadoSede(s)),
  confirmar: (s) => estadoSede(s) === 'confirmar',
  confirmada: (s) => estadoSede(s) === 'confirmada',
  avisos: (s) => !s.suspendida && s.arbitros.some(a => a.rechazo === null && a.avisos.length),
  sin_cancha: (s) => !s.suspendida && !s.cancha
}
export const cumpleFiltro = (sede, filtro) => !filtro || FILTROS_SEDE[filtro](sede)

export const tieneEquipo = (sede, buscado) => !!buscado && sede.equipos.some(e => normalizarTexto(e.nombre).includes(buscado))

// Busca por sede, cancha, equipo o árbitro
export const coincideSede = (sede, buscado) => !buscado ||
  normalizarTexto([sede.sede, sede.cancha, ...sede.arbitros.map(a => a.nombre)].join(' ')).includes(buscado) || tieneEquipo(sede, buscado)
