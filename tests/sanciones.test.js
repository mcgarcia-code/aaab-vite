import { describe, expect, it } from 'vitest'
import { PESTANAS_SANCIONES, coincideAnio, coincideTexto, diasDeSancion, finDeSancion, periodoSancion } from '@/utils/sanciones'

const base = { id: 7, arbitro: 'Paz, Ana', motivo: 'Demora', articulo: '36', sancion: '30 días', estado_dinamico: 2, desde: '2026-03-01', hasta: '2026-03-30', fecha_carga: '2026-02-20 10:00:00' }

describe('sanciones', () => {
  it('el día de inicio cuenta como primer día', () => {
    expect(finDeSancion('2026-03-01', 30)).toBe('2026-03-30')
    expect(finDeSancion('2026-03-01', 1)).toBe('2026-03-01')
    expect(finDeSancion('2026-12-31', 2)).toBe('2027-01-01')
    expect(finDeSancion('', 5)).toBe('')
    expect(finDeSancion('2026-03-01', 0)).toBe('')
  })
  it('pasa meses y años a días', () => {
    expect([diasDeSancion('dias', '5'), diasDeSancion('meses', 2), diasDeSancion('anios', 1), diasDeSancion('amonestacion', 3), diasDeSancion('dias', '')]).toEqual([5, 60, 365, 0, 0])
  })
  it('las abiertas se ven aunque sean de otro año o no tengan inicio', () => {
    expect(coincideAnio(base, '2026')).toBe(true)
    expect(coincideAnio(base, '2025')).toBe(false)
    expect(coincideAnio({ ...base, estado_dinamico: 1 }, '2025')).toBe(true)
    expect(coincideAnio({ ...base, estado_dinamico: 3, desde: null }, '2030')).toBe(true)
    expect(coincideAnio({ ...base, estado_dinamico: 4, desde: null }, '2026')).toBe(true)
  })
  it('busca por nombre en cualquier orden, artículo y fecha', () => {
    for (const t of ['ana paz', 'Paz, Ana', 'art. 36', '01/03/2026', '01/03/26', '30/03', 'demora']) expect(coincideTexto(base, t), t).toBe(true)
    expect(coincideTexto(base, 'ruiz')).toBe(false)
  })
  it('reparte en pestañas', () => {
    const en = (s) => PESTANAS_SANCIONES.filter(p => p.cumple(s)).map(p => p.clave)
    expect(en({ ...base, estado_dinamico: 3, tiene_nuevos: true })).toEqual(['todas', 'descargos', 'en_proceso'])
    expect(en({ ...base, tiene_nuevos: true })).toEqual(['todas', 'cumplidas'])
    expect(en({ ...base, estado_dinamico: 4 })).toEqual(['todas', 'anuladas'])
  })
  it('muestra el período', () => {
    expect(periodoSancion(base)).toBe('01/03/2026 al 30/03/2026')
    expect(periodoSancion({ ...base, hasta: null, es_indefinido: 1 })).toContain('indefinido')
    expect(periodoSancion({ ...base, desde: null })).toBe('')
  })
})
