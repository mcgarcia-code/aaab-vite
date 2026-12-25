// Cuotas del curso de árbitros: cómo se muestra cada una y qué falta para registrar un pago.
import { MEDIOS_PAGO, errorDePago } from '@/utils/aportes'
import { MESES } from '@/utils/fechas'

export const DIA_VENCE = 10 // se pagan del 1 al 10 (el back usa el mismo día)

const ESTADOS = {
  pagada: { etiqueta: 'Pagada', icono: 'bi-check-lg', clase: 'cuota-verde' },
  becada: { etiqueta: 'Becada', icono: 'bi-award', clase: 'cuota-gris' },
  parcial: { etiqueta: 'Pagó una parte', icono: 'bi-circle-half', clase: 'cuota-ambar' },
  vencida: { etiqueta: 'Vencida', icono: 'bi-exclamation-lg', clase: 'cuota-roja' },
  pendiente: { etiqueta: 'Pendiente', icono: 'bi-clock', clase: 'cuota-gris' }
}
export const LEYENDA_CUOTAS = Object.entries(ESTADOS).map(([clave, e]) => ({ clave, ...e }))

// Una cuota pagada en parte se ve como tal aunque esté vencida
export const estadoCuota = (cuota) => ESTADOS[cuota.estado === 'pendiente' && cuota.vencida ? 'vencida' : cuota.estado]

export const esBecado = (alumno) => alumno.beca >= 100

export const nombreMedio = (clave) => MEDIOS_PAGO.find(m => m.clave === clave)?.etiqueta || '-'

// [4, 5] → "Abril, mayo"
export const nombresMeses = (meses) => meses.map((m, i) => (i ? MESES[m - 1].toLowerCase() : MESES[m - 1])).join(', ')

// Suma en centavos, para que no aparezcan diferencias de redondeo
export const sumar = (montos) => montos.reduce((total, m) => total + Math.round(Number(m) * 100), 0) / 100

// Total de un alumno: las cuotas de sus meses y lo que paga con la beca. valores: { 4: 80000, ... }
export const totalConBeca = (valores, desde, hasta, beca) => {
  const total = sumar(Object.entries(valores || {}).filter(([mes]) => mes >= desde && mes <= hasta).map(([, monto]) => monto))
  return { total, paga: sumar([total * (1 - Number(beca || 0) / 100)]) }
}

export const debeDe = (cuotas, meses) => sumar(cuotas.filter(c => meses.includes(c.mes)).map(c => c.debe))

// Meses que se marcan al abrir el pago: los vencidos o, si no debe nada vencido, el próximo
export const mesesSugeridos = (cuotas) => {
  const conDeuda = cuotas.filter(c => c.debe > 0)
  const vencidas = conDeuda.filter(c => c.vencida)
  return (vencidas.length ? vencidas : conDeuda.slice(0, 1)).map(c => c.mes)
}

// El monto cubre las cuotas elegidas en orden: solo la última puede quedar paga en parte
export const errorDePagoCuota = (form, cuotas, hoy) => {
  if (!form.meses.length) return 'Elegí al menos una cuota.'
  const error = errorDePago(form, hoy)
  if (error) return error
  const elegidas = cuotas.filter(c => form.meses.includes(c.mes)).map(c => c.debe)
  if (Number(form.monto) > sumar(elegidas)) return 'El monto supera lo que debe por las cuotas elegidas.'
  if (Number(form.monto) <= sumar(elegidas.slice(0, -1))) return 'El monto no alcanza para todas las cuotas elegidas. Sacá alguna.'
  return ''
}
