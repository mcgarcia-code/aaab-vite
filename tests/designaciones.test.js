import { describe, it, expect } from 'vitest'
import { tieneCambiosSinPublicar, semanasAtrasDe, esSinMatch } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'

describe('partidos con cambios sin publicar', () => {
  const hoy = new Date(2026, 11, 24).getTime()
  const avisados = { 5: { estado: 'confirmado' } }
  it('marca el que ya estaba publicado y volvió a designado', () => {
    expect(tieneCambiosSinPublicar({ estado: 'designado', fecha: '2026-12-26', confirmaciones: avisados }, hoy)).toBe(true)
    expect(tieneCambiosSinPublicar({ estado: 'publicado', fecha: '2026-12-26', confirmaciones: avisados }, hoy)).toBe(false)
  })
  it('no marca el que nunca se publicó', () => {
    expect(tieneCambiosSinPublicar({ estado: 'designado', fecha: '2026-12-26', confirmaciones: {} }, hoy)).toBe(false)
    expect(tieneCambiosSinPublicar({ estado: 'designado', fecha: '2026-12-26' }, hoy)).toBe(false)
  })
  it('sin árbitros solo cuenta si todavía no se jugó', () => {
    expect(tieneCambiosSinPublicar({ estado: 'a_designar', fecha: '2026-12-24', confirmaciones: avisados }, hoy)).toBe(true)
    expect(tieneCambiosSinPublicar({ estado: 'a_designar', fecha: '2026-12-20', confirmaciones: avisados }, hoy)).toBe(false)
  })
})

describe('semana de una fecha', () => {
  const hoy = new Date(2026, 11, 24, 23, 30)
  it.each([['2026-12-21', 0], ['2026-12-27', 0], ['2026-12-20', 1], ['2026-12-28', -1], ['2027-01-04', -2]])('%s', (fecha, semanas) => {
    expect(semanasAtrasDe(fecha, hoy) + 0).toBe(semanas)
  })
})

it('externos y "Sin Árbitro" no cuentan como sin coincidencia', () => {
  expect(esSinMatch({ arbitro_1: 'Sin Árbitro' }, 1)).toBe(false)
  expect(esSinMatch({ arbitro_1: 'Paz, Sol', _ext1: true }, 1)).toBe(false)
  expect(esSinMatch({ arbitro_1: 'Paz, Sol' }, 1)).toBe(true)
})
