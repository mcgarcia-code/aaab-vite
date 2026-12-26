// Aportes (tesorería): montos, meses y avisos de lo que quedó sin cobrar. Lo usan Movimientos y Cierres.
import { MESES } from '@/utils/fechas'

// 1234.5 → "$1.234,50" · -1234.5 → "-$1.234,50"
export const dinero = (monto) => {
  const numero = Number(monto) || 0
  return `${numero < 0 ? '-' : ''}$${Math.abs(numero).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// "2026-10" → "octubre de 2026"
export const nombreMes = (periodo) => {
  const [anio, mes] = String(periodo || '').split('-')
  const nombre = MESES[Number(mes) - 1]
  return nombre ? `${nombre.toLowerCase()} de ${anio}` : String(periodo || '')
}

// "12.50" → "12,5 %"
export const porcentaje = (valor) => `${Number(valor || 0).toLocaleString('es-AR', { maximumFractionDigits: 2 })} %`

export const plural = (n, uno, varios) => `${n} ${Number(n) === 1 ? uno : varios}`

const NOMBRES_VALORES = { porcentaje_aporte: 'Porcentaje de aporte', planillero_y_cronometrista: 'Planillero y cronometrista', delegado_tecnico_televisado: 'Delegado televisado', delegado_tecnico_interno: 'Delegado interno', delegado_tecnico_clubes: 'Delegado clubes' }

// Lo que quedó sin cobrar al calcular un mes, para revisarlo antes de cerrarlo (r: respuesta de generarAportesPeriodo)
export const alertasDeAportes = (r) => {
  const alertas = (r?.sin_valor || []).map(s => `${NOMBRES_VALORES[s.valor] || s.valor}: no tiene valor cargado (${plural(s.partidos, 'partido', 'partidos')}).`)
  if (r?.reuniones_sin_valor) alertas.push(`Reuniones: «Reunión Mensual Coordinador» no tiene valor cargado para esa fecha (${plural(r.reuniones_sin_valor, 'crédito', 'créditos')} sin generar).`)
  if (r?.observaciones_sin_valor) alertas.push(`Observaciones: el tipo no tiene un valor cargado para esa fecha (${plural(r.observaciones_sin_valor, 'crédito', 'créditos')} sin generar).`)
  if (r?.viaticos_sin_valor) alertas.push(`Viáticos: no tienen valor cargado para esa fecha (${plural(r.viaticos_sin_valor, 'crédito', 'créditos')} sin generar).`)
  if (r?.clases_sin_valor) alertas.push(`Clases del curso: el rol no tiene un valor cargado para esa fecha (${plural(r.clases_sin_valor, 'crédito', 'créditos')} sin generar).`)
  if (r?.clases_sin_rol) alertas.push(`Clases del curso: ${plural(r.clases_sin_rol, 'persona', 'personas')} a cargo sin rol, no generan crédito.`)
  if (r?.rechazados) alertas.push(`${plural(r.rechazados, 'designación rechazada', 'designaciones rechazadas')} sin reemplazo: no se cobran.`)
  if (r?.sin_publicar) alertas.push(`${plural(r.sin_publicar, 'partido ya jugado', 'partidos ya jugados')} sin publicar: sin aportes hasta que se publique.`)
  return alertas
}

// Ítem de Valores y porcentaje que se cobra en vez de pagarse: el delegado de clubes paga su porcentaje, igual que un árbitro
export const ITEM_DELEGADO_CLUBES = 'delegado_tecnico_clubes'
export const tipoDeItem = (clave) => (clave === ITEM_DELEGADO_CLUBES ? 'debito' : 'credito')
// Lo que se carga por un ítem. null si no tiene valor, o si falta el porcentaje de la persona
export const montoDeItem = (clave, valor, porcentajePersona) => {
  if (valor === null || clave !== ITEM_DELEGADO_CLUBES) return valor
  return porcentajePersona === null ? null : Math.round(valor * porcentajePersona) / 100
}

// Saldo de una persona: positivo = debe, negativo = tiene a favor
export const estadoSaldo = (saldo) => {
  const numero = Math.round((Number(saldo) || 0) * 100)
  if (numero > 0) return { texto: 'Debe', clase: 'text-danger' }
  if (numero < 0) return { texto: 'A favor', clase: 'text-success' }
  return { texto: 'Al día', clase: 'text-muted' }
}

// Lo que le falta pagar sin contar las transferencias que ya informó y están en revisión (0 si no debe)
export const saldoAInformar = (saldo, informados) => {
  const enRevision = informados.filter(i => i.estado === 'pendiente').reduce((suma, i) => suma + Number(i.monto), 0)
  return Math.max(0, Math.round((Number(saldo || 0) - enRevision) * 100) / 100)
}

// Hasta cuándo se propone poder pagar: el día 10 de este mes o, si faltan menos de 5 días (o ya pasó), dentro de 10 días
export const plazoSugerido = (hoy) => {
  const [anio, mes, dia] = hoy.split('-').map(Number)
  const fecha = new Date(Date.UTC(anio, mes - 1, dia <= 5 ? 10 : dia + 10))
  return fecha.toISOString().slice(0, 10)
}

export const MEDIOS_PAGO = [
  { clave: 'efectivo', etiqueta: 'Efectivo', icono: 'bi-cash' },
  { clave: 'transferencia', etiqueta: 'Transferencia', icono: 'bi-bank' }
]

// Qué falta para registrar un pago, o '' si está completo
export const errorDePago = ({ medio, monto, fecha }, hoy) => {
  if (!medio) return 'Elegí si pagó en efectivo o por transferencia.'
  if (!(Number(monto) > 0)) return 'Ingresá el monto del pago.'
  if (!fecha) return 'Ingresá la fecha del pago.'
  if (fecha > hoy) return 'La fecha del pago no puede ser futura.'
  return ''
}
