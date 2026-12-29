// Desde y hasta cuándo rige un valor de Aportes (Valores y porcentaje)
import { fechaArg } from '@/utils/fechas'

// Qué está mal en las fechas, o '' si sirven. "hasta" es opcional
export const errorVigencia = (desde, hasta) => {
  if (!desde) return 'Indicá desde qué fecha rige.'
  if (hasta && hasta < desde) return 'La fecha hasta no puede ser anterior a la fecha desde.'
  return ''
}

// Un valor nuevo tiene que empezar después del actual: si no, el actual lo taparía y el cambio no se vería
export const errorCambio = (desde, hasta, actual) => {
  const error = errorVigencia(desde, hasta)
  if (error || !actual?.fecha_desde || desde > actual.fecha_desde || (hasta && hasta < actual.fecha_desde)) return error
  return `El valor actual rige desde el ${fechaArg(actual.fecha_desde)}. Para que empiece ese día o antes, elegí «Corregir el actual».`
}

// Al corregir el valor actual: qué cambia para atrás
export const avisosDeCorreccion = (desde, hasta, actual, cambiaMonto) => {
  if (errorVigencia(desde, hasta) || !actual) return []
  const avisos = avisosDeCambio(desde, hasta, actual)
  if (desde > actual.fecha_desde) avisos.unshift(`Hasta el día anterior al ${fechaArg(desde)} rige el valor que estaba antes. Si no había ninguno, queda sin valor.`)
  else if (cambiaMonto) avisos.unshift(`El monto nuevo vale desde el ${fechaArg(desde)}. Si empieza otro día, elegí «Cambiar desde una fecha».`)
  return avisos
}

// "desde el 01/01/2027 hasta el 31/12/2027"
export const textoVigencia = (desde, hasta) => `desde el ${fechaArg(desde)}${hasta ? ` hasta el ${fechaArg(hasta)}` : ''}`

// Lo que va a pasar al guardar un solo valor. vigente: el de hoy con su próximo ya cargado, o null
export const avisosDeCambio = (desde, hasta, vigente) => {
  if (errorVigencia(desde, hasta)) return []
  const avisos = []
  const proximo = vigente?.proximo
  if (proximo && proximo.fecha_desde > desde && (!hasta || proximo.fecha_desde <= hasta)) {
    avisos.push(`Ya hay otro valor cargado ${textoVigencia(proximo.fecha_desde, proximo.fecha_hasta)}: en esas fechas rige ese.`)
  }
  if (hasta) avisos.push(`Después del ${fechaArg(hasta)} vuelve el valor que corresponda a esa fecha. Si no hay ninguno, queda sin valor.`)
  else avisos.push('Sin fecha de fin, rige hasta que cargues otro.')
  return avisos
}

// Períodos ya cargados (varios valores con las mismas fechas), primero los que todavía no empezaron y después los de más valores.
// items: filas de Valores y porcentaje ({ desde, hasta, proximo })
export const periodosCargados = (items) => {
  const periodos = new Map()
  const sumar = (desde, hasta, programado) => {
    if (!desde) return
    const clave = `${desde}|${hasta || ''}`
    const p = periodos.get(clave) || { clave, desde, hasta: hasta || '', programado, cantidad: 0 }
    p.cantidad++
    periodos.set(clave, p)
  }
  items.forEach(i => {
    sumar(i.desde, i.hasta, false)
    sumar(i.proximo?.fecha_desde, i.proximo?.fecha_hasta, true)
  })
  return [...periodos.values()].filter(p => p.cantidad > 1).sort((a, b) => (b.programado - a.programado) || (b.cantidad - a.cantidad))
}

// Lo cargado para un ítem en una fecha: { valor, exento }. Sin fecha, lo de hoy
export const cargadoEn = (item, fecha) => {
  const rige = (desde, hasta) => desde && desde <= fecha && (!hasta || hasta >= fecha)
  const p = item.proximo
  if (fecha && p && rige(p.fecha_desde, p.fecha_hasta)) return { valor: Number(p.valor), exento: Number(p.exento) === 1 }
  if (fecha && !rige(item.desde, item.hasta)) return { valor: null, exento: false }
  return { valor: item.valor, exento: item.exento }
}
