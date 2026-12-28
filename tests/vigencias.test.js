import { describe, it, expect } from 'vitest'
import { avisosDeCambio, avisosDeCorreccion, errorCambio, errorVigencia, textoVigencia } from '@/utils/vigencias'

describe('vigencias de los valores', () => {
  it('revisa las fechas', () => {
    expect(errorVigencia('', '')).toContain('desde')
    expect(errorVigencia('2027-05-01', '2027-04-30')).toContain('anterior')
    expect(errorVigencia('2027-05-01', '2027-05-01')).toBe('')
    expect(errorVigencia('2027-05-01', '')).toBe('')
  })
  it('arma el texto', () => {
    expect(textoVigencia('2027-01-01', '2027-12-31')).toBe('desde el 01/01/2027 hasta el 31/12/2027')
    expect(textoVigencia('2027-01-01', null)).toBe('desde el 01/01/2027')
  })
  it('avisa si se cruza con uno ya cargado', () => {
    const vigente = { proximo: { fecha_desde: '2027-03-01', fecha_hasta: null } }
    expect(avisosDeCambio('2027-02-01', '', vigente)[0]).toContain('01/03/2027')
    expect(avisosDeCambio('2027-02-01', '2027-02-28', vigente)).toHaveLength(1)
    expect(avisosDeCambio('2027-03-01', '', vigente)).toHaveLength(1)
    expect(avisosDeCambio('', '', vigente)).toEqual([])
    expect(avisosDeCambio('2027-02-01', '', null)).toEqual(['Sin fecha de fin, rige hasta que cargues otro.'])
  })
  it('un cambio no puede empezar antes que el valor actual, porque quedaría tapado', () => {
    const actual = { fecha_desde: '2026-12-28', fecha_hasta: null }
    expect(errorCambio('2026-12-01', '', actual)).toContain('Corregir el actual')
    expect(errorCambio('2026-12-28', '', actual)).toContain('28/12/2026')
    expect(errorCambio('2026-12-29', '', actual)).toBe('')
    expect(errorCambio('2026-11-01', '2026-11-30', actual)).toBe('')
    expect(errorCambio('2026-12-01', '', null)).toBe('')
  })
  it('al corregir avisa lo que pasa para atrás', () => {
    const actual = { fecha_desde: '2026-12-28', fecha_hasta: null }
    expect(avisosDeCorreccion('2026-12-01', '', actual, false)).toHaveLength(1)
    expect(avisosDeCorreccion('2026-12-01', '', actual, true)[0]).toContain('Cambiar desde una fecha')
    expect(avisosDeCorreccion('2027-01-01', '', actual, false)[0]).toContain('sin valor')
  })
})
