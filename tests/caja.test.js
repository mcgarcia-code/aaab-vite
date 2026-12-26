import { describe, it, expect } from 'vitest'
import { errorDeMovimiento, nombreMedioCaja, tipoCaja, totalesCaja } from '@/utils/caja'

describe('caja', () => {
  const egreso = { tipo: 'egreso', monto: 100, fecha: '2027-01-05', medio: 'efectivo', id_categoria: 1, persona: 'Imprenta' }
  it('pide los datos de cada tipo de movimiento', () => {
    expect(errorDeMovimiento(egreso, '2027-01-05')).toBe('')
    expect(errorDeMovimiento({ ...egreso, persona: ' ' }, '2027-01-05')).toContain('a quién')
    expect(errorDeMovimiento({ ...egreso, id_categoria: '' }, '2027-01-05')).toContain('categoría')
    expect(errorDeMovimiento({ ...egreso, monto: '' }, '2027-01-05')).toContain('monto')
    expect(errorDeMovimiento(egreso, '2027-01-04')).toContain('futura')
    expect(errorDeMovimiento({ ...egreso, tipo: 'ingreso', persona: '' }, '2027-01-05')).toBe('')
    expect(errorDeMovimiento({ ...egreso, tipo: 'pase', persona: '', id_categoria: '' }, '2027-01-05')).toBe('')
    expect(errorDeMovimiento({ ...egreso, tipo: 'pase', medio: '' }, '2027-01-05')).toContain('de dónde')
  })
  it('suma sin contar anulados ni pases', () => {
    const t = totalesCaja([egreso, { ...egreso, medio: 'transferencia', monto: '50.50' }, { ...egreso, estado: 'anulado' }, { ...egreso, tipo: 'pase' }, { ...egreso, tipo: 'ingreso', monto: '20' }])
    expect(t.egreso).toEqual({ efectivo: 100, transferencia: 50.5, total: 150.5 })
    expect(t.ingreso.total).toBe(20)
  })
  it('en los dólares pide cuántos y no suma', () => {
    const compra = { ...egreso, tipo: 'compra_dolares', persona: '', id_categoria: '' }
    expect(errorDeMovimiento({ ...compra, tipo: 'dolares' }, '2027-01-05')).toContain('compraste')
    expect(errorDeMovimiento(compra, '2027-01-05')).toContain('cuántos')
    expect(errorDeMovimiento({ ...compra, dolares: 10 }, '2027-01-05')).toBe('')
    expect(totalesCaja([compra]).egreso.total).toBe(0)
    expect(tipoCaja('venta_dolares').etiqueta).toBe('Venta de dólares')
  })
  it('dice hacia dónde va un pase', () => {
    expect(nombreMedioCaja({ tipo: 'pase', medio: 'efectivo' })).toBe('De efectivo a banco')
    expect(nombreMedioCaja({ tipo: 'egreso', medio: 'transferencia' })).toBe('Banco')
  })
})
