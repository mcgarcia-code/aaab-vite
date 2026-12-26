// Desde y hasta cuándo rige un valor de Aportes (Valores y porcentaje)
import { fechaArg } from '@/utils/fechas'

// Qué está mal en las fechas, o '' si sirven. "hasta" es opcional
export const errorVigencia = (desde, hasta) => {
  if (!desde) return 'Indicá desde qué fecha rige.'
  if (hasta && hasta < desde) return 'La fecha hasta no puede ser anterior a la fecha desde.'
  return ''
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
