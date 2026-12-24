import { fechaArg } from '@/utils/fechas'

// Con cuántos días de anticipación se avisa que una solicitud está por vencer
export const DIAS_AVISO_VENCIMIENTO = 30

const dia = (fecha) => String(fecha ?? '').slice(0, 10)
const aISO = (f) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`

export const hoyISO = () => aISO(new Date())

export const sumarDias = (fecha, dias) => {
  const [anio, mes, d] = dia(fecha).split('-').map(Number)
  return aISO(new Date(anio, mes - 1, d + dias))
}

// Lo que hace que dos solicitudes sean "la misma" en distinto período
const clave = (s) => [s.tipo, s.id_arbitro, s.id_arbitro_par || '', s.club_id || '', s.rama || '', Number(s.todas_categorias) || 0, s.id_categoria || ''].join('|')

// Ids de las que se pueden renovar: vigentes o cumplidas, sin otra igual que termine después
export const idsRenovables = (solicitudes) => {
  const ultima = new Map()
  for (const s of solicitudes) {
    if (s.estado === 'borrado') continue
    const k = clave(s)
    if (!ultima.has(k) || dia(s.fecha_hasta) > ultima.get(k)) ultima.set(k, dia(s.fecha_hasta))
  }
  return new Set(solicitudes
    .filter(s => ['vigente', 'cumplida'].includes(s.estado) && dia(s.fecha_hasta) === ultima.get(clave(s)))
    .map(s => s.id))
}

// Vigentes que vencen dentro de los próximos días y todavía no se renovaron, la más próxima primero
export const solicitudesPorVencer = (solicitudes, hoy = hoyISO()) => {
  const renovables = idsRenovables(solicitudes)
  const limite = sumarDias(hoy, DIAS_AVISO_VENCIMIENTO)
  return solicitudes
    .filter(s => s.estado === 'vigente' && renovables.has(s.id) && dia(s.fecha_hasta) <= limite)
    .sort((a, b) => dia(a.fecha_hasta).localeCompare(dia(b.fecha_hasta)))
}

// Desde cuándo rige la renovación: el día siguiente al vencimiento o, si ya venció, hoy
export const inicioRenovacion = (solicitud, hoy = hoyISO()) => {
  const siguiente = sumarDias(solicitud.fecha_hasta, 1)
  return siguiente > hoy ? siguiente : hoy
}

// Fecha hasta que se propone: el 31/12 del año en que empieza la que arranca más tarde
export const hastaSugerida = (solicitudes, hoy = hoyISO()) => {
  const inicios = solicitudes.map(s => inicioRenovacion(s, hoy)).sort()
  return `${(inicios.at(-1) || hoy).slice(0, 4)}-12-31`
}

export const textoSolicitud = (s) => {
  if (s.tipo === 'no_designar_arbitro') return `No con ${s.arbitro_par_apellido}, ${s.arbitro_par_nombre}`
  const rama = { F: 'Femenina', M: 'Masculina', ambas: 'Ambas ramas' }[s.rama]
  return ['No a ' + (s.club || '-'), rama, Number(s.todas_categorias) ? 'Todas las categorías' : s.categoria].filter(Boolean).join(' · ')
}

export const textoVence = (s, hoy = hoyISO()) => {
  const vence = dia(s.fecha_hasta)
  if (vence < hoy) return `Venció el ${fechaArg(vence)}`
  if (vence === hoy) return 'Vence hoy'
  if (vence === sumarDias(hoy, 1)) return 'Vence mañana'
  return `Vence el ${fechaArg(vence)}`
}
