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

// ['06/02', '07/02'] → " (06/02, 07/02)", hasta 6 fechas
const listaFechas = (fechas) => {
  const resto = fechas.length - 6
  return `${fechas.slice(0, 6).join(', ')}${resto > 0 ? ` y ${plural(resto, 'fecha', 'fechas')} más` : ''}`
}
const enFechas = (fechas = []) => (fechas.length ? ` (${listaFechas(fechas)})` : '')

// Lo que quedó sin cobrar al calcular un mes, para revisarlo antes de cerrarlo (r: respuesta de generarAportesPeriodo)
export const alertasDeAportes = (r) => {
  const alertas = []
  if (r?.transferencias_sin_verificar) alertas.push(`${plural(r.transferencias_sin_verificar, 'transferencia', 'transferencias')} sin verificar por ${dinero(r.transferencias_monto)}: si cerrás sin confirmarlas, les va a llegar que deben esa plata. Están en Pagos a verificar.`)
  alertas.push(...(r?.sin_valor || []).map(s => (s.sin_categoria
    ? `${s.valor}: esa categoría no coincide con ninguna de la lista (${plural(s.partidos, 'partido', 'partidos')}${s.fechas?.length ? `: ${listaFechas(s.fechas)}` : ''}). Editá el partido en Partidos y elegí la categoría.`
    : `${NOMBRES_VALORES[s.valor] || s.valor}: no tiene valor cargado para la fecha del partido (${plural(s.partidos, 'partido', 'partidos')}${s.fechas?.length ? `: ${listaFechas(s.fechas)}` : ''}). Fijate en Valores y porcentaje desde cuándo rige.`)))
  if (r?.reuniones_sin_valor) alertas.push(`Reuniones: «Reunión Mensual Coordinador» no tiene valor cargado para esa fecha (${plural(r.reuniones_sin_valor, 'crédito', 'créditos')} sin generar).`)
  if (r?.reuniones_sin_aprobar?.length) alertas.push(`Reuniones: falta aprobar ${r.reuniones_sin_aprobar.length === 1 ? 'la' : 'las'} del ${r.reuniones_sin_aprobar.join(', ')}. Se aprueban en Eventos.`)
  if (r?.reuniones_sin_disertante?.length) alertas.push(`Reuniones sin disertante: ${r.reuniones_sin_disertante.join(', ')}. Se elige en Reuniones mensuales.`)
  if (r?.observaciones_sin_valor) alertas.push(`Observaciones: el tipo no tiene un valor cargado para esa fecha (${plural(r.observaciones_sin_valor, 'crédito', 'créditos')} sin generar).`)
  if (r?.viaticos_sin_valor) alertas.push(`Viáticos: no tienen valor cargado para esa fecha (${plural(r.viaticos_sin_valor, 'crédito', 'créditos')} sin generar).`)
  if (r?.clases_sin_valor) alertas.push(`Clases del curso: el rol no tiene un valor cargado para esa fecha (${plural(r.clases_sin_valor, 'crédito', 'créditos')} sin generar).`)
  if (r?.clases_sin_rol) alertas.push(`Clases del curso: ${plural(r.clases_sin_rol, 'persona', 'personas')} a cargo sin rol, no generan crédito.`)
  if (r?.rechazados) alertas.push(`${plural(r.rechazados, 'designación rechazada', 'designaciones rechazadas')} sin reemplazo: no se cobran.`)
  if (r?.sin_designar) alertas.push(`${plural(r.sin_designar, 'partido ya jugado', 'partidos ya jugados')} sin designar${enFechas(r.sin_designar_fechas)}: no se cobran aportes hasta que se designen y se publiquen en Partidos.`)
  if (r?.sin_publicar) alertas.push(`${plural(r.sin_publicar, 'partido ya jugado', 'partidos ya jugados')} sin publicar${enFechas(r.sin_publicar_fechas)}: no se cobran aportes hasta que se publiquen en Partidos.`)
  if (r?.sin_vincular) alertas.push(`${plural(r.sin_vincular, 'partido publicado', 'partidos publicados')} con un árbitro sin coincidencia${enFechas(r.sin_vincular_fechas)}: a esa persona no se le cobra hasta que la elijas del padrón en Partidos.`)
  if (r?.sin_cancha) alertas.push(`${plural(r.sin_cancha, 'partido publicado', 'partidos publicados')} sin cancha del listado${enFechas(r.sin_cancha_fechas)}: no se sabe si corresponde viático. Se elige en Partidos.`)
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

// Cuánto deben entre todos y cuánto hay a favor de los árbitros. cuentas: [{ saldo }]
export const totalesSaldos = (cuentas) => ['Debe', 'A favor'].map(texto => {
  const grupo = cuentas.filter(c => estadoSaldo(c.saldo).texto === texto)
  return { texto, personas: grupo.length, total: Math.abs(Math.round(grupo.reduce((suma, c) => suma + Number(c.saldo), 0) * 100) / 100) }
})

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
  if (!medio) return 'Elegí si fue en efectivo o por transferencia.'
  if (!(Number(monto) > 0)) return 'Ingresá el monto del pago.'
  if (!fecha) return 'Ingresá la fecha del pago.'
  if (fecha > hoy) return 'La fecha del pago no puede ser futura.'
  return ''
}
