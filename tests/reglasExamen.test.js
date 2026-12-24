import { describe, expect, it, vi } from 'vitest'
import { reglaVigente, textoEdades, textoRegla, errorTramos } from '@/composables/useReglasExamen'

vi.mock('@/api/api', () => ({ api: {} }))

const actual = { id: 1, ambito: 'curso', tipo: 'fisico', vigenciaDesde: '2020-01-01', tramos: { femenino: [{ edadDesde: 0, nivel: 8.5 }], masculino: [{ edadDesde: 0, nivel: 9.5 }, { edadDesde: 45, nivel: 8.5 }] } }
const nueva = { ...actual, id: 2, vigenciaDesde: '2027-07-01' }
const arbitros = { ...actual, id: 3, ambito: 'arbitros', vigenciaDesde: '2027-01-01' }

describe('reglas de aprobación', () => {
  it('usa la regla que regía en la fecha del examen y del mismo ámbito', () => {
    const teorico = { id: 4, ambito: 'curso', tipo: 'teorico', vigenciaDesde: '2020-01-01', porcentaje: 80 }
    const reglas = [teorico, nueva, arbitros, actual]
    expect(reglaVigente(reglas, 'curso', 'teorico', '15/08/2027').id).toBe(4)
    expect(reglaVigente(reglas, 'curso', 'fisico', new Date(2027, 6, 1).getTime()).id).toBe(2)
    expect(reglaVigente(reglas, 'curso', 'fisico', '2027-06-30').id).toBe(1)
    expect(reglaVigente(reglas, 'curso', 'fisico', '2027-07-01 20:00').id).toBe(2)
    expect(reglaVigente(reglas, 'arbitros', 'fisico', '2026-12-31')).toBeNull()
  })

  it('describe los tramos de edad', () => {
    expect(textoEdades(actual.tramos.masculino, 0)).toBe('Hasta 44 años')
    expect(textoEdades(actual.tramos.masculino, 1)).toBe('45 años o más')
    expect(textoRegla(actual)).toBe('Aprueba con · Femenino y otros géneros: 8.5 · Masculino: 9.5 (hasta 44 años), 8.5 (45 años o más)')
  })

  it('valida edades y niveles', () => {
    expect(errorTramos(actual.tramos.masculino)).toBe('')
    expect(errorTramos([{ edadDesde: 0, nivel: '' }])).toContain('nivel')
    expect(errorTramos([{ edadDesde: 0, nivel: 9 }, { edadDesde: '', nivel: 8 }])).toContain('edad')
    expect(errorTramos([{ edadDesde: 0, nivel: 9 }, { edadDesde: 45, nivel: 8 }, { edadDesde: 40, nivel: 7 }])).toContain('menor a mayor')
  })
})
