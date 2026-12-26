// Ingresos y egresos de la asociación que no salen de otra sección. Un pase mueve plata entre efectivo y banco, y los dólares
// se compran o venden con pesos: no son ni ingreso ni egreso
export const TIPOS_CAJA = [
  { clave: 'egreso', etiqueta: 'Egreso', plural: 'Egresos', icono: 'bi-arrow-up-right', pill: 'estado-rojo' },
  { clave: 'ingreso', etiqueta: 'Ingreso', plural: 'Ingresos', icono: 'bi-arrow-down-left', pill: 'estado-verde' },
  { clave: 'pase', etiqueta: 'Pase', plural: 'Pases', icono: 'bi-arrow-left-right', pill: 'estado-azul' },
  { clave: 'dolares', etiqueta: 'Dólares', plural: 'Dólares', icono: 'bi-currency-dollar', pill: 'estado-violeta' }
]
export const CAMBIOS_DOLARES = [{ clave: 'compra_dolares', etiqueta: 'Compra de dólares' }, { clave: 'venta_dolares', etiqueta: 'Venta de dólares' }]
export const esCambio = (tipo) => CAMBIOS_DOLARES.some(c => c.clave === tipo)
// La compra y la venta comparten pestaña y color, pero cada una tiene su nombre
export const tipoCaja = (clave) => {
  const cambio = CAMBIOS_DOLARES.find(c => c.clave === clave)
  return cambio ? { ...TIPOS_CAJA[3], ...cambio } : TIPOS_CAJA.find(t => t.clave === clave) || TIPOS_CAJA[0]
}

// medio 'transferencia' = la cuenta del banco
export const MEDIOS_CAJA = [
  { clave: 'efectivo', etiqueta: 'Efectivo', icono: 'bi-cash' },
  { clave: 'transferencia', etiqueta: 'Banco', icono: 'bi-bank' }
]
export const nombreMedioCaja = ({ tipo, medio }) => {
  const nombre = (clave) => MEDIOS_CAJA.find(m => m.clave === clave)?.etiqueta || '-'
  return tipo === 'pase' ? `De ${nombre(medio).toLowerCase()} a ${nombre(medio === 'efectivo' ? 'transferencia' : 'efectivo').toLowerCase()}` : nombre(medio)
}

// Qué falta para guardar un movimiento, o '' si está completo
export const errorDeMovimiento = ({ tipo, monto, dolares, fecha, medio, id_categoria: categoria, persona }, hoy) => {
  if (tipo === 'dolares') return 'Elegí si compraste o vendiste dólares.'
  if (!medio) return tipo === 'pase' ? 'Elegí de dónde sale la plata.' : 'Elegí si fue en efectivo o por banco.'
  if (!(Number(monto) > 0)) return 'Ingresá el monto.'
  if (esCambio(tipo) && !(Number(dolares) > 0)) return 'Ingresá cuántos dólares fueron.'
  if (!fecha) return 'Ingresá la fecha.'
  if (fecha > hoy) return 'La fecha no puede ser futura.'
  if (tipo === 'egreso' && !String(persona || '').trim()) return 'Indicá a quién se le pagó.'
  if (['egreso', 'ingreso'].includes(tipo) && !categoria) return 'Elegí una categoría.'
  return ''
}

// { ingreso, egreso }, cada uno con { efectivo, transferencia, total }. Los anulados, los pases y los dólares no suman
export const totalesCaja = (movimientos) => {
  const totales = { ingreso: { efectivo: 0, transferencia: 0, total: 0 }, egreso: { efectivo: 0, transferencia: 0, total: 0 } }
  for (const m of movimientos) {
    if (m.estado === 'anulado' || !totales[m.tipo]) continue
    totales[m.tipo][m.medio] += Number(m.monto)
    totales[m.tipo].total += Number(m.monto)
  }
  return totales
}
