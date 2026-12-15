// Envíos programados (notificaciones push). Mismos límites que context/Programacion.php en el back:
// como mínimo 10 minutos para adelante y como máximo 120 días. La hora es la del celular/compu (Argentina).
export const MINUTOS_MINIMOS_PROGRAMAR = 10
export const DIAS_MAXIMOS_PROGRAMAR = 120

const dos = (n) => String(n).padStart(2, '0')

// Date → 'AAAA-MM-DDTHH:MM' (formato del input datetime-local, en hora local)
export const aValorFechaHora = (fecha) =>
  `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}T${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`

export const minimoProgramable = () => aValorFechaHora(new Date(Date.now() + (MINUTOS_MINIMOS_PROGRAMAR + 1) * 60000))
export const maximoProgramable = () => aValorFechaHora(new Date(Date.now() + DIAS_MAXIMOS_PROGRAMAR * 86400000))

// Propuesta inicial: mañana a las 9
export const sugerenciaProgramacion = () => {
  const manana = new Date()
  manana.setDate(manana.getDate() + 1)
  manana.setHours(9, 0, 0, 0)
  return aValorFechaHora(manana)
}

// '' si está bien; si no, el mensaje de error
export const validarProgramacion = (valor) => {
  if (!valor) return 'Elegí el día y la hora.'
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return 'La fecha y hora no son válidas.'
  if (fecha.getTime() < Date.now() + MINUTOS_MINIMOS_PROGRAMAR * 60000) return `Tiene que ser dentro de ${MINUTOS_MINIMOS_PROGRAMAR} minutos o más. Si es para ya, elegí «Enviar ahora».`
  if (fecha.getTime() > Date.now() + DIAS_MAXIMOS_PROGRAMAR * 86400000) return `Se puede programar hasta ${DIAS_MAXIMOS_PROGRAMAR} días para adelante.`
  return ''
}

// 'AAAA-MM-DDTHH:MM' → 'mié 10/02 a las 09:30'
export const textoProgramacion = (valor) => {
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return ''
  const dia = fecha.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '')
  return `${dia} ${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)} a las ${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`
}
