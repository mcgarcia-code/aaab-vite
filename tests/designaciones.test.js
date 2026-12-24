import { describe, it, expect } from 'vitest'
import { estaConfirmado, tieneCambiosSinPublicar, semanasAtrasDe, esSinMatch } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'

describe('partidos con cambios sin publicar', () => {
  const hoy = new Date(2026, 11, 24).getTime()
  it('marca el que ya estaba publicado y volvió a designado', () => {
    expect(tieneCambiosSinPublicar({ estado: 'designado', fecha: '2026-12-26', fue_publicado: true }, hoy)).toBe(true)
    expect(tieneCambiosSinPublicar({ estado: 'publicado', fecha: '2026-12-26', fue_publicado: true }, hoy)).toBe(false)
  })
  it('no marca el que nunca se publicó', () => {
    expect(tieneCambiosSinPublicar({ estado: 'designado', fecha: '2026-12-26', fue_publicado: false }, hoy)).toBe(false)
    expect(tieneCambiosSinPublicar({ estado: 'designado', fecha: '2026-12-26' }, hoy)).toBe(false)
  })
  it('uno ya jugado cuenta aunque no haya registro de la publicación', () => {
    const viejo = { estado: 'designado', fecha: '2026-11-14', id_arb1: 5, fue_publicado: false }
    expect(tieneCambiosSinPublicar(viejo, hoy)).toBe(true)
    expect(tieneCambiosSinPublicar({ ...viejo, estado: 'publicado' }, hoy)).toBe(false)
    expect(tieneCambiosSinPublicar({ ...viejo, estado: '' }, hoy)).toBe(false)
    expect(tieneCambiosSinPublicar({ ...viejo, suspendido: 1 }, hoy)).toBe(false)
    expect(tieneCambiosSinPublicar({ ...viejo, id_arb1: null }, hoy)).toBe(false)
  })
  it('sin árbitros solo cuenta si todavía no se jugó', () => {
    expect(tieneCambiosSinPublicar({ estado: 'a_designar', fecha: '2026-12-24', fue_publicado: true }, hoy)).toBe(true)
    expect(tieneCambiosSinPublicar({ estado: 'a_designar', fecha: '2026-12-20', fue_publicado: true }, hoy)).toBe(false)
  })
})

it('confirmado: publicado y sin nadie pendiente', () => {
  const p = (estado, ...estados) => ({ estado, id_arb1: 1, id_arb2: 2, confirmaciones: Object.fromEntries(estados.map((e, i) => [i + 1, { estado: e }])) })
  expect(estaConfirmado(p('publicado', 'confirmado', 'confirmado'))).toBe(true)
  expect(estaConfirmado(p('publicado', 'confirmado', 'visto'))).toBe(false)
  expect(estaConfirmado(p('publicado'))).toBe(false)
  expect(estaConfirmado(p('designado', 'confirmado', 'confirmado'))).toBe(false)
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
