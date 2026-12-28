import { describe, it, expect } from 'vitest'
import { plazoSugerido, dinero, nombreMes, plural, alertasDeAportes, estadoSaldo, errorDePago, porcentaje, saldoAInformar, totalesSaldos, montoDeItem, tipoDeItem } from '@/utils/aportes'

describe('aportes', () => {
  it('suma por separado lo que deben y lo que tienen a favor', () => {
    expect(totalesSaldos([{ saldo: 100.1 }, { saldo: '200.20' }, { saldo: -50 }, { saldo: 0 }])).toEqual([
      { texto: 'Debe', personas: 2, total: 300.3 },
      { texto: 'A favor', personas: 1, total: 50 }
    ])
  })

  it('muestra los montos en pesos, también los negativos', () => {
    expect(dinero(1234.5)).toBe('$1.234,50')
    expect(dinero('-1000')).toBe('-$1.000,00')
    expect(dinero(null)).toBe('$0,00')
  })
  it('muestra los porcentajes con coma', () => {
    expect(porcentaje('12.50')).toBe('12,5 %')
    expect(porcentaje('10.00')).toBe('10 %')
  })
  it('nombra el mes', () => {
    expect(nombreMes('2026-10')).toBe('octubre de 2026')
    expect(nombreMes('')).toBe('')
  })
  it('usa singular y plural', () => {
    expect(plural(1, 'partido', 'partidos')).toBe('1 partido')
    expect(plural(0, 'partido', 'partidos')).toBe('0 partidos')
  })
  it('el delegado de clubes se cobra con el porcentaje de la persona y el resto de los ítems se paga entero', () => {
    expect(tipoDeItem('delegado_tecnico_clubes')).toBe('debito')
    expect(tipoDeItem('viaticos')).toBe('credito')
    expect(tipoDeItem('delegado_tecnico_interno')).toBe('credito')
    expect(montoDeItem('delegado_tecnico_interno', 20000, null)).toBe(20000)
    expect(montoDeItem('delegado_tecnico_clubes', 60000, 12.5)).toBe(7500)
    expect(montoDeItem('delegado_tecnico_clubes', 60000, null)).toBeNull()
    expect(montoDeItem('viaticos', 15000, 10)).toBe(15000)
    expect(montoDeItem('viaticos', null, 10)).toBeNull()
  })

  it('avisa las observaciones y los viáticos sin valor', () => {
    const avisos = alertasDeAportes({ sin_valor: [], observaciones_sin_valor: 1, viaticos_sin_valor: 2 })
    expect(avisos).toHaveLength(2)
    expect(avisos[0]).toContain('Observaciones')
    expect(avisos[1]).toContain('2 créditos')
  })

  it('propone el plazo para pagar', () => {
    expect(plazoSugerido('2027-02-01')).toBe('2027-02-10')
    expect(plazoSugerido('2027-02-06')).toBe('2027-02-16')
    expect(plazoSugerido('2027-12-28')).toBe('2028-01-07')
  })

  it('avisa lo que quedó sin cobrar', () => {
    expect(alertasDeAportes({ sin_valor: [], rechazados: 0, sin_publicar: 0 })).toEqual([])
    expect(alertasDeAportes(undefined)).toEqual([])
    const alertas = alertasDeAportes({ sin_valor: [{ valor: 'Cadetes A', partidos: 3 }, { valor: 'delegado_tecnico_televisado', partidos: 1 }], rechazados: 2, sin_publicar: 1, reuniones_sin_valor: 1 })
    expect(alertas).toHaveLength(5)
    expect(alertas[0]).toContain('Cadetes A')
    expect(alertas[1]).toContain('Delegado televisado')
    const [sinCategoria, sinValor] = alertasDeAportes({ sin_valor: [{ valor: 'Mayores Cab 3º División', partidos: 1, sin_categoria: true, fechas: ['23/11'] }, { valor: 'Cadetes A', partidos: 2, sin_categoria: false, fechas: ['01/11', '02/11'] }] })
    expect(sinCategoria).toContain('no coincide con ninguna de la lista (1 partido: 23/11)')
    expect(sinValor).toContain('no tiene valor cargado para la fecha del partido (2 partidos: 01/11, 02/11)')
    expect(alertasDeAportes({ clases_sin_valor: 1, clases_sin_rol: 2 })).toEqual([expect.stringContaining('1 crédito sin generar'), expect.stringContaining('2 personas')])
  })
  it('avisa los partidos sin designar o sin publicar con sus fechas', () => {
    expect(alertasDeAportes({ sin_designar: 1, sin_designar_fechas: ['06/02'], sin_publicar: 9, sin_publicar_fechas: ['01/02', '02/02', '03/02', '04/02', '05/02', '06/02', '07/02'] })).toEqual([
      '1 partido ya jugado sin designar (06/02): no se cobran aportes hasta que se designen y se publiquen en Partidos.',
      '9 partidos ya jugados sin publicar (01/02, 02/02, 03/02, 04/02, 05/02, 06/02 y 1 fecha más): no se cobran aportes hasta que se publiquen en Partidos.'
    ])
  })
  it('avisa transferencias sin verificar, árbitros sin coincidencia y partidos sin cancha', () => {
    const alertas = alertasDeAportes({ transferencias_sin_verificar: 3, transferencias_monto: 45000, sin_vincular: 1, sin_vincular_fechas: ['07/02'], sin_cancha: 2, sin_cancha_fechas: ['08/02'] })
    expect(alertas).toHaveLength(3)
    expect(alertas[0]).toContain('3 transferencias sin verificar por $45.000,00')
    expect(alertas[1]).toContain('1 partido publicado con un árbitro sin coincidencia (07/02)')
    expect(alertas[2]).toContain('2 partidos publicados sin cancha del listado (08/02)')
  })
  it('avisa las reuniones sin aprobar o sin disertante y dónde se resuelven', () => {
    const alertas = alertasDeAportes({ reuniones_sin_aprobar: ['12/02'], reuniones_sin_disertante: ['Grupo 3 A (15/02)'] })
    expect(alertas).toEqual([
      'Reuniones: falta aprobar la del 12/02. Se aprueban en Eventos.',
      'Reuniones sin disertante: Grupo 3 A (15/02). Se elige en Reuniones mensuales.'
    ])
    expect(alertasDeAportes({ reuniones_sin_aprobar: [], reuniones_sin_disertante: [] })).toEqual([])
  })
  it('dice si debe, tiene a favor o está al día', () => {
    expect(estadoSaldo(10).texto).toBe('Debe')
    expect(estadoSaldo(-10).texto).toBe('A favor')
    expect(estadoSaldo('0.00').texto).toBe('Al día')
  })
  it('valida los datos de un pago', () => {
    const pago = { medio: 'efectivo', monto: 100, fecha: '2026-12-20' }
    expect(errorDePago(pago, '2026-12-25')).toBe('')
    expect(errorDePago({ ...pago, medio: '' }, '2026-12-25')).toContain('efectivo')
    expect(errorDePago({ ...pago, monto: '' }, '2026-12-25')).toContain('monto')
    expect(errorDePago({ ...pago, monto: -5 }, '2026-12-25')).toContain('monto')
    expect(errorDePago({ ...pago, fecha: '' }, '2026-12-25')).toContain('fecha')
    expect(errorDePago({ ...pago, fecha: '2026-12-26' }, '2026-12-25')).toContain('futura')
  })

  it('lo que falta pagar descuenta lo que está en revisión', () => {
    const informados = [{ estado: 'pendiente', monto: '1000.10' }, { estado: 'rechazado', monto: '500.00' }]
    expect(saldoAInformar(3000.3, informados)).toBe(2000.2)
    expect(saldoAInformar(900, informados)).toBe(0)
    expect(saldoAInformar(-50, [])).toBe(0)
    expect(saldoAInformar(undefined, [])).toBe(0)
  })
})
