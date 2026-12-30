import { describe, it, expect } from 'vitest'
import { debeDe, errorDePagoCuota, estadoCuota, ingresosPorMes, llevaMatricula, nombresMeses, resumenPorCuota, situacionCuotas, sumar, totalConBeca } from '@/utils/cuotasCurso'

const cuotas = [
  { mes: 4, debe: 0, estado: 'pagada', vencida: false },
  { mes: 5, debe: 5000, estado: 'parcial', vencida: true },
  { mes: 6, debe: 10000, estado: 'pendiente', vencida: true },
  { mes: 7, debe: 10000, estado: 'pendiente', vencida: false, vence: '2026-07-15' }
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
  it('la matrícula es el mes 0, solo del anual desde 2027, y no entra en la beca', () => {
    expect([llevaMatricula('anual', '2026'), llevaMatricula('anual', '2027'), llevaMatricula('intensivo', 2027)]).toEqual([false, true, false])
    expect(nombresMeses([0, 4])).toBe('Matrícula, abril')
    expect(totalConBeca({ 0: 50000, 4: 80000, 5: 80000 }, 1, 12, 50)).toEqual({ total: 160000, paga: 80000 })
    expect(situacionCuotas([{ mes: 0, debe: 50000, vencida: false, vence: '2027-03-31' }]).detalle).toContain('de matrícula, vence el 31/03/2027')
  })
  it('le dice al alumno qué debe o cuándo vence lo próximo', () => {
    expect(situacionCuotas(cuotas)).toMatchObject({ detalle: 'Vencido: mayo, junio', clase: 'text-danger' })
    expect(situacionCuotas(cuotas.slice(3))).toMatchObject({ titulo: 'Estás al día', detalle: expect.stringContaining('de julio, vence el 15/07/2026') })
    expect(situacionCuotas(cuotas.slice(0, 1)).titulo).toBe('No debés nada')
  })
  it('resume lo cobrado y lo que falta de cada cuota', () => {
    const c = (mes, valor, pagado, estado, vencida) => ({ mes, valor, pagado, debe: valor - pagado, estado, vencida })
    const alumnos = [
      { cuotas: [c(4, 100, 100, 'pagada', false), c(5, 100, 40, 'parcial', true)] },
      { cuotas: [c(4, 100, 0, 'pendiente', true), c(5, 0, 0, 'becada', false)] },
      { cuotas: [c(5, 100, 0, 'pendiente', false)] }
    ]
    expect(resumenPorCuota(alumnos, [4, 5])).toEqual([
      { mes: 4, pagaron: 1, alumnos: 2, esperado: 200, cobrado: 100, vencido: 100, porVencer: 0 },
      { mes: 5, pagaron: 0, alumnos: 2, esperado: 200, cobrado: 40, vencido: 60, porVencer: 100 }
    ])
  })
  it('suma lo que entró por mes de pago, sin los anulados', () => {
    const pagos = [
      { fecha: '2026-05-02', medio: 'efectivo', monto: '100.50' }, { fecha: '2026-04-30', medio: 'transferencia', monto: '80' },
      { fecha: '2026-05-09', medio: 'transferencia', monto: '20' }, { fecha: '2026-06-01', medio: 'efectivo', monto: '999', estado: 'anulado' }
    ]
    expect(ingresosPorMes(pagos)).toEqual([
      { mes: '2026-04', efectivo: 0, transferencia: 80, total: 80 },
      { mes: '2026-05', efectivo: 100.5, transferencia: 20, total: 120.5 }
    ])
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
