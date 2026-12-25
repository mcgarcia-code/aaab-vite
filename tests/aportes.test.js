import { describe, it, expect } from 'vitest'
import { dinero, nombreMes, plural, alertasDeAportes, estadoSaldo } from '@/utils/aportes'

describe('aportes', () => {
  it('muestra los montos en pesos, también los negativos', () => {
    expect(dinero(1234.5)).toBe('$1.234,50')
    expect(dinero('-1000')).toBe('-$1.000,00')
    expect(dinero(null)).toBe('$0,00')
  })
  it('nombra el mes', () => {
    expect(nombreMes('2026-10')).toBe('octubre de 2026')
    expect(nombreMes('')).toBe('')
  })
  it('usa singular y plural', () => {
    expect(plural(1, 'partido', 'partidos')).toBe('1 partido')
    expect(plural(0, 'partido', 'partidos')).toBe('0 partidos')
  })
  it('avisa lo que quedó sin cobrar', () => {
    expect(alertasDeAportes({ sin_valor: [], rechazados: 0, sin_publicar: 0 })).toEqual([])
    expect(alertasDeAportes(undefined)).toEqual([])
    const alertas = alertasDeAportes({ sin_valor: [{ valor: 'Cadetes A', partidos: 3 }, { valor: 'valor_delegado', partidos: 1 }], rechazados: 2, sin_publicar: 1, reuniones_sin_valor: 1 })
    expect(alertas).toHaveLength(5)
    expect(alertas[0]).toContain('Cadetes A')
    expect(alertas[1]).toContain('Delegado televisado')
  })
  it('dice si debe, tiene a favor o está al día', () => {
    expect(estadoSaldo(10).texto).toBe('Debe')
    expect(estadoSaldo(-10).texto).toBe('A favor')
    expect(estadoSaldo('0.00').texto).toBe('Al día')
  })
})
