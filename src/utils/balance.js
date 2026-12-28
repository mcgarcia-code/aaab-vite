import { dinero } from '@/utils/aportes'
import { MESES, MESES_CORTOS } from '@/utils/fechas'

// Desde qué mes cuenta el balance (igual que CierreCaja::PRIMER_MES del back). PRUEBA con diciembre: en serio arranca en '2027-01'
export const PRIMER_MES_BALANCE = '2026-12'
const PRIMER_ANIO_BALANCE = Number(PRIMER_MES_BALANCE.slice(0, 4))
export const nombreMesInicio = MESES[Number(PRIMER_MES_BALANCE.slice(5)) - 1].toLowerCase()
export const diaInicioBalance = `1 de ${nombreMesInicio} de ${PRIMER_ANIO_BALANCE}`
export const aniosBalance = (actual) => {
  const anios = []
  for (let a = Math.max(PRIMER_ANIO_BALANCE, Number(actual)); a >= PRIMER_ANIO_BALANCE; a--) anios.push(String(a))
  return anios
}

export const dolares = (monto) => `${Number(monto) < 0 ? '-' : ''}US$ ${Math.abs(Number(monto || 0)).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const nombrePeriodo = (periodo) => `${MESES[Number(periodo.slice(5)) - 1]} ${periodo.slice(0, 4)}`

const centavos = (n) => Math.round(n * 100) / 100
const suma = (grupo, medio) => centavos(grupo.reduce((t, c) => t + Number(c[medio]), 0))
export const totalDe = (grupo) => centavos(suma(grupo, 'efectivo') + suma(grupo, 'transferencia'))

// El último mes que ya empezó, o el primero si todavía no empezó ninguno
export const mesVigente = (meses) => meses.filter(m => m.estado !== 'futuro').at(-1) || meses[0]

// Filas del balance de un mes: { texto, efectivo, banco, total, tipo }. tipo: titulo, total, detalle o ''
export const filasDelMes = (m) => {
  const fila = (texto, efectivo, banco, tipo = '') => ({ texto, efectivo, banco, total: centavos(efectivo + banco), tipo })
  const { pases, cambios } = m
  const grupo = (titulo, lista) => [
    ...lista.map(c => fila(c.categoria, Number(c.efectivo), Number(c.transferencia), 'detalle')),
    fila(`Total de ${titulo}`, suma(lista, 'efectivo'), suma(lista, 'transferencia'), 'total')
  ]
  const resultado = (medio) => centavos(suma(m.ingresos, medio) - suma(m.egresos, medio))
  // Lo que falta para llegar al saldo final y no es ni pase ni resultado: los pesos de los dólares
  const pase = centavos(pases.a_efectivo - pases.a_banco)
  const enDolares = (cuenta, neto) => centavos(m.final[cuenta] - m.inicial[cuenta] - resultado(cuenta) - neto)
  return [
    fila('Saldo inicial', m.inicial.efectivo, m.inicial.transferencia, 'total'),
    ...grupo('ingresos', m.ingresos),
    ...grupo('egresos', m.egresos),
    fila('Resultado del mes', resultado('efectivo'), resultado('transferencia'), 'total'),
    ...(pases.a_banco || pases.a_efectivo ? [fila('Pases entre efectivo y banco', pase, -pase, 'detalle')] : []),
    ...(cambios.compra.pesos || cambios.venta.pesos ? [fila('Compra y venta de dólares', enDolares('efectivo', pase), enDolares('transferencia', -pase), 'detalle')] : []),
    fila('Saldo final', m.final.efectivo, m.final.transferencia, 'total')
  ]
}

// Filas del balance del año: { texto, valores (uno por mes, null si no empezó), total, tipo, enDolares }
export const filasDelAnio = (meses) => {
  const porMes = (valor) => meses.map(m => (m.estado === 'futuro' ? null : valor(m)))
  const fila = (texto, valor, tipo = '') => {
    const valores = porMes(valor)
    return { texto, valores, total: centavos(valores.reduce((t, v) => t + (v || 0), 0)), tipo }
  }
  const saldo = (texto, cuenta) => ({ texto, valores: porMes(m => m.final[cuenta]), total: null, tipo: '', enDolares: cuenta === 'dolares' })
  const grupo = (clave) => {
    const nombres = [...new Set(meses.filter(m => m.estado !== 'futuro').flatMap(m => m[clave].map(c => c.categoria)))].sort((a, b) => a.localeCompare(b))
    return [
      ...nombres.map(n => fila(n, m => totalDe(m[clave].filter(c => c.categoria === n)), 'detalle')),
      fila(`Total de ${clave}`, m => totalDe(m[clave]), 'total')
    ]
  }
  return [
    ...grupo('ingresos'),
    ...grupo('egresos'),
    fila('Resultado', m => centavos(totalDe(m.ingresos) - totalDe(m.egresos)), 'total'),
    saldo('Saldo final en efectivo', 'efectivo'),
    saldo('Saldo final en banco', 'transferencia'),
    saldo('Saldo final en dólares', 'dolares')
  ]
}

// Encabezado y filas para el Excel, con los montos como número
export const excelDelMes = (m) => [
  [nombrePeriodo(m.periodo), 'Efectivo', 'Banco', 'Total'],
  ...filasDelMes(m).map(f => [f.texto, f.efectivo, f.banco, f.total]),
  [],
  ['Dólares al empezar', m.inicial.dolares],
  ['Dólares comprados', m.cambios.compra.dolares],
  ['Dólares vendidos', m.cambios.venta.dolares],
  ['Dólares al terminar', m.final.dolares],
  ...(m.arbitros ? [[], ['Deben los árbitros', m.arbitros.deben], ['A favor de los árbitros', m.arbitros.a_favor]] : [])
]
export const excelDelAnio = (anio, meses) => [
  [`Balance ${anio}`, ...MESES_CORTOS, 'TOTAL'],
  ...filasDelAnio(meses).map(f => [f.texto, ...f.valores, f.total])
]

export const textoCelda = (valor, enDolares) => (valor === null ? '' : enDolares ? dolares(valor) : dinero(valor))
