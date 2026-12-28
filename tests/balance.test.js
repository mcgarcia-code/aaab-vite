import { describe, it, expect } from 'vitest'
import { PRIMER_MES_BALANCE, aniosBalance, diaInicioBalance, dolares, excelDelAnio, filasDelAnio, filasDelMes, mesVigente } from '@/utils/balance'

const enero = {
  periodo: '2027-01', estado: 'abierto',
  inicial: { efectivo: 1000, transferencia: 200000, dolares: 0 },
  ingresos: [{ categoria: 'Aportes', efectivo: 10000, transferencia: 0 }, { categoria: 'Curso', efectivo: 0, transferencia: 60000.1 }],
  egresos: [{ categoria: 'Alquileres', efectivo: 500, transferencia: 5000 }],
  pases: { a_banco: 7000, a_efectivo: 0 },
  cambios: { compra: { pesos: 150000, dolares: 100 }, venta: { pesos: 0, dolares: 0 } },
  final: { efectivo: 3500, transferencia: 112000.1, dolares: 100 }
}
const futuro = { ...enero, periodo: '2027-02', estado: 'futuro' }

describe('balance', () => {
  it('las filas del mes van del saldo inicial al final', () => {
    const f = filasDelMes(enero)
    const de = (texto) => f.find(x => x.texto === texto)
    expect(de('Total de ingresos')).toMatchObject({ efectivo: 10000, banco: 60000.1, total: 70000.1 })
    expect(de('Resultado del mes')).toMatchObject({ efectivo: 9500, banco: 55000.1 })
    expect(de('Pases entre efectivo y banco')).toMatchObject({ efectivo: -7000, banco: 7000, total: 0 })
    expect(de('Compra y venta de dólares')).toMatchObject({ efectivo: 0, banco: -150000 })
    expect(f.at(-1)).toMatchObject({ texto: 'Saldo final', total: 115500.1 })
  })
  it('sin pases ni dólares no muestra esas filas', () => {
    const cero = { pesos: 0, dolares: 0 }
    expect(filasDelMes({ ...enero, pases: { a_banco: 0, a_efectivo: 0 }, cambios: { compra: cero, venta: cero } }).map(f => f.texto)).not.toContain('Compra y venta de dólares')
  })
  it('el año suma por categoría y deja vacío lo que no empezó', () => {
    const f = filasDelAnio([enero, futuro])
    expect(f.find(x => x.texto === 'Curso')).toMatchObject({ valores: [60000.1, null], total: 60000.1 })
    expect(f.find(x => x.texto === 'Resultado').total).toBe(64500.1)
    expect(f.at(-1)).toMatchObject({ valores: [100, null], total: null, enDolares: true })
    expect(excelDelAnio('2027', [enero, futuro])[0]).toHaveLength(14)
  })
  it('elige el mes y los años', () => {
    expect(mesVigente([enero, futuro]).periodo).toBe('2027-01')
    expect(mesVigente([futuro]).periodo).toBe('2027-02')
    const primero = PRIMER_MES_BALANCE.slice(0, 4)
    expect(aniosBalance(primero - 1)).toEqual([primero])
    expect(aniosBalance(Number(primero) + 1)).toEqual([String(Number(primero) + 1), primero])
    expect(diaInicioBalance).toMatch(/^1 de (diciembre de 2026|enero de 2027)$/)
    expect(dolares(-1500)).toBe('-US$ 1.500,00')
  })
})
