import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'

// Estados que manda el back (estado_dinamico): 1 Vigente, 2 Cumplida, 3 En proceso, 4 Anulada
const ESTADOS = {
  1: { texto: 'Vigente', clase: 'estado-vigente' },
  2: { texto: 'Cumplida', clase: 'estado-cumplida' },
  3: { texto: 'En proceso', clase: 'estado-en-proceso' },
  4: { texto: 'Anulada', clase: 'estado-anulada' },
}
export const estadoSancion = (s) => ESTADOS[s?.estado_dinamico] || { texto: 'Desconocido', clase: 'estado-default' }
export const enProceso = (s) => s?.estado_dinamico == 3
export const tieneDescargoNuevo = (s) => !!s?.tiene_nuevos && enProceso(s)

export const PESTANAS_SANCIONES = [
  { clave: 'todas', etiqueta: 'Todas', cumple: () => true },
  { clave: 'descargos', etiqueta: 'Descargos nuevos', cumple: tieneDescargoNuevo },
  { clave: 'en_proceso', etiqueta: 'En proceso', cumple: enProceso },
  { clave: 'vigentes', etiqueta: 'Vigentes', cumple: (s) => s.estado_dinamico == 1 },
  { clave: 'cumplidas', etiqueta: 'Cumplidas', cumple: (s) => s.estado_dinamico == 2 },
  { clave: 'anuladas', etiqueta: 'Anuladas', cumple: (s) => s.estado_dinamico == 4 },
]

// Sin fecha de inicio (en proceso y casi todas las anuladas) se toma el año en que se cargó
export const anioSancion = (s) => String(s.desde || s.fecha_carga || '').slice(0, 4)

// Las que siguen abiertas (en proceso o vigentes) se ven siempre, aunque sean de otro año
export const coincideAnio = (s, anio) => !anio || s.estado_dinamico == 1 || enProceso(s) || anioSancion(s) === String(anio)

// "12/03/2026" también se encuentra como 12/03 o 12/03/26
const fechaBuscable = (fecha) => {
  const completa = fechaArg(fecha)
  return completa ? `${completa} ${completa.slice(0, 6)}${completa.slice(8)}` : ''
}
export const textoBuscable = (s) => normalizarTexto([
  s.arbitro, s.motivo, `art. ${s.articulo}`, s.sancion, `#${s.id}`,
  fechaBuscable(s.desde), s.es_indefinido == 1 ? 'indefinida' : fechaBuscable(s.hasta),
].join(' '))

export const coincideTexto = (s, busqueda) => {
  const texto = s._buscar ?? textoBuscable(s)
  return normalizarTexto(busqueda).replace(/,/g, ' ').split(' ').filter(Boolean).every(p => texto.replace(/,/g, ' ').includes(p))
}

export const periodoSancion = (s) => {
  if (!s.desde) return ''
  if (s.es_indefinido == 1) return `Desde el ${fechaArg(s.desde)}, por tiempo indefinido`
  return s.hasta ? `${fechaArg(s.desde)} al ${fechaArg(s.hasta)}` : fechaArg(s.desde)
}

const DIAS_POR_TIPO = { dias: 1, meses: 30, anios: 365 }
export const esPorTiempo = (tipo) => tipo in DIAS_POR_TIPO
export const diasDeSancion = (tipo, cantidad) => (DIAS_POR_TIPO[tipo] || 0) * (Number.parseInt(cantidad, 10) || 0)

// Último día de la sanción: el de inicio cuenta como primer día
export const finDeSancion = (desde, dias) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde || '') || !(dias > 0)) return ''
  const [anio, mes, dia] = desde.split('-').map(Number)
  const fin = new Date(Date.UTC(anio, mes - 1, dia + dias - 1))
  return Number.isNaN(fin.getTime()) ? '' : fin.toISOString().slice(0, 10)
}
