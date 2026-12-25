import { describe, it, expect } from 'vitest'
import { debeDe, errorDePagoCuota, estadoCuota, situacionCuotas, sumar, totalConBeca } from '@/utils/cuotasCurso'

const cuotas = [
  { mes: 4, debe: 0, estado: 'pagada', vencida: false },
  { mes: 5, debe: 5000, estado: 'parcial', vencida: true },
  { mes: 6, debe: 10000, estado: 'pendiente', vencida: true },
  { mes: 7, debe: 10000, estado: 'pendiente', vencida: false }
]
const pago = { meses: [5, 6], medio: 'efectivo', monto: 15000, fecha: '2026-06-20' }
const error = (cambios) => errorDePagoCuota({ ...pago, ...cambios }, cuotas, '2026-06-20')

describe('cuotas del curso', () => {
  it('distingue vencida, pendiente y pagada en parte', () => {
    expect(cuotas.map(c => estadoCuota(c).etiqueta)).toEqual(['Pagada', 'Pagó una parte', 'Vencida', 'Pendiente'])
  })
  it('suma sin diferencias de redondeo', () => {
    expect(sumar([0.1, 0.2])).toBe(0.3)
    expect(debeDe(cuotas, [5, 7])).toBe(15000)
  })
  it('calcula la beca sobre el total de sus meses', () => {
    const valores = Object.fromEntries([4, 5, 6, 7, 8, 9, 10, 11].map(m => [m, 80000]))
    expect(totalConBeca(valores, 1, 12, 25)).toEqual({ total: 640000, paga: 480000 })
    expect(totalConBeca(valores, 10, 12, 0)).toEqual({ total: 160000, paga: 160000 })
  })
  it('le dice al alumno qué debe o cuándo vence lo próximo', () => {
    expect(situacionCuotas(cuotas)).toMatchObject({ detalle: 'Vencido: mayo, junio', clase: 'text-danger' })
    expect(situacionCuotas(cuotas.slice(3))).toMatchObject({ titulo: 'Estás al día', detalle: expect.stringContaining('de julio, vence el 10/7') })
    expect(situacionCuotas(cuotas.slice(0, 1)).titulo).toBe('No debés nada')
  })
  it('valida el pago', () => {
    expect(error({})).toBe('')
    expect(error({ monto: 7000 })).toBe('')
    expect(error({ meses: [] })).toContain('al menos una cuota')
    expect(error({ medio: '' })).toContain('efectivo')
    expect(error({ monto: 15000.01 })).toContain('supera')
    expect(error({ monto: 5000 })).toContain('no alcanza')
    expect(error({ fecha: '2026-06-21' })).toContain('futura')
  })
})
