// Cuotas del curso de árbitros: cómo se muestra cada una y qué falta para registrar un pago.
import { MEDIOS_PAGO, dinero, errorDePago } from '@/utils/aportes'
import { MESES, MESES_CORTOS, fechaArg } from '@/utils/fechas'

// Fecha máxima de pago de una cuota si no se elige otra: el 10 de su mes (el back usa la misma)
export const venceComun = (anio, mes) => `${anio}-${String(mes).padStart(2, '0')}-10`

// La matrícula del curso anual viaja como el mes 0: se paga aparte de las cuotas y la beca no la descuenta
export const MATRICULA = 0
const MATRICULA_DESDE = 2027 // en 2026 no se cobró
export const llevaMatricula = (modalidad, anio) => modalidad === 'anual' && Number(anio) >= MATRICULA_DESDE
export const nombreCuota = (mes) => (mes === MATRICULA ? 'Matrícula' : MESES[mes - 1])
export const nombreCuotaCorto = (mes) => (mes === MATRICULA ? 'Matr.' : MESES_CORTOS[mes - 1])

const ESTADOS = {
  pagada: { etiqueta: 'Pagada', icono: 'bi-check-lg', clase: 'cuota-verde', pildora: 'estado-verde' },
  becada: { etiqueta: 'Becada', icono: 'bi-award', clase: 'cuota-gris', pildora: 'estado-violeta' },
  parcial: { etiqueta: 'Pagó una parte', icono: 'bi-circle-half', clase: 'cuota-ambar', pildora: 'estado-ambar' },
  vencida: { etiqueta: 'Vencida', icono: 'bi-exclamation-lg', clase: 'cuota-roja', pildora: 'estado-rojo' },
  pendiente: { etiqueta: 'Pendiente', icono: 'bi-clock', clase: 'cuota-gris', pildora: 'estado-gris' }
}
export const LEYENDA_CUOTAS = Object.entries(ESTADOS).map(([clave, e]) => ({ clave, ...e }))

// Una cuota pagada en parte se ve como tal aunque esté vencida
export const estadoCuota = (cuota) => ESTADOS[cuota.estado === 'pendiente' && cuota.vencida ? 'vencida' : cuota.estado]

export const esBecado = (alumno) => alumno.beca >= 100

export const nombreMedio = (clave) => MEDIOS_PAGO.find(m => m.clave === clave)?.etiqueta || '-'

// [4, 5] → "Abril, mayo"
export const nombresMeses = (meses) => meses.map((m, i) => (i ? nombreCuota(m).toLowerCase() : nombreCuota(m))).join(', ')

// Suma en centavos, para que no aparezcan diferencias de redondeo
export const sumar = (montos) => montos.reduce((total, m) => total + Math.round(Number(m) * 100), 0) / 100

// Total de un alumno: las cuotas de sus meses (sin la matrícula) y lo que paga con la beca. valores: { 4: 80000, ... }
export const totalConBeca = (valores, desde, hasta, beca) => {
  const total = sumar(Object.entries(valores || {}).filter(([mes]) => Number(mes) !== MATRICULA && mes >= desde && mes <= hasta).map(([, monto]) => monto))
  return { total, paga: sumar([total * (1 - Number(beca || 0) / 100)]) }
}

export const debeDe = (cuotas, meses) => sumar(cuotas.filter(c => meses.includes(c.mes)).map(c => c.debe))

// Lo primero que se ve en la cuenta: qué debe hoy o cuándo vence lo próximo. esAlumno: se le habla a esa persona
export const situacionCuotas = (cuotas, esAlumno = true) => {
  const vencidas = cuotas.filter(c => c.vencida)
  if (vencidas.length) return { titulo: `${esAlumno ? 'Debés' : 'Debe'} ${dinero(sumar(vencidas.map(c => c.debe)))}`, detalle: `Vencido: ${nombresMeses(vencidas.map(c => c.mes)).toLowerCase()}`, clase: 'text-danger' }
  const [proxima] = cuotas.filter(c => c.debe > 0).sort((a, b) => a.vence.localeCompare(b.vence))
  if (proxima) return { titulo: esAlumno ? 'Estás al día' : 'Al día', detalle: `Lo próximo: ${dinero(proxima.debe)} de ${nombreCuota(proxima.mes).toLowerCase()}, vence el ${fechaArg(proxima.vence)}`, clase: 'text-success' }
  return { titulo: esAlumno ? 'No debés nada' : 'No debe nada', detalle: 'No quedan cuotas por pagar', clase: 'text-success' }
}

// Resumen por cuota: a cobrar (con las becas ya descontadas), cobrado y lo que falta, vencido o todavía no
export const resumenPorCuota = (alumnos, meses) => meses.map(mes => {
  const cuotas = alumnos.flatMap(a => a.cuotas.filter(c => c.mes === mes && c.estado !== 'becada'))
  const suma = (lista, campo) => sumar(lista.map(c => c[campo]))
  return {
    mes,
    pagaron: cuotas.filter(c => c.estado === 'pagada').length,
    alumnos: cuotas.length,
    esperado: suma(cuotas, 'valor'),
    cobrado: suma(cuotas, 'pagado'),
    vencido: suma(cuotas.filter(c => c.vencida), 'debe'),
    porVencer: suma(cuotas.filter(c => !c.vencida), 'debe')
  }
})

// Lo que entró cada mes según la fecha del pago, sin los anulados: [{ mes: '2026-04', efectivo, transferencia, total }]
export const ingresosPorMes = (pagos) => {
  const validos = pagos.filter(p => p.estado !== 'anulado')
  return [...new Set(validos.map(p => p.fecha.slice(0, 7)))].sort().map(mes => {
    const delMes = validos.filter(p => p.fecha.startsWith(mes))
    const total = (medio) => sumar(delMes.filter(p => !medio || p.medio === medio).map(p => p.monto))
    return { mes, efectivo: total('efectivo'), transferencia: total('transferencia'), total: total() }
  })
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
