import { describe, it, expect } from 'vitest'
import { promedioPuntajes, formatoPromedio } from '@/utils/observaciones'

describe('promedio de observaciones', () => {
  it('promedia solo las que tienen puntaje, con coma o punto', () => {
    expect(promedioPuntajes([{ puntaje_final: '80,5' }, { puntaje_final: 90 }, { puntaje_final: null }, { puntaje_final: '' }])).toBe(85.25)
  })
  it('cuenta el cero y devuelve null sin puntajes', () => {
    expect(promedioPuntajes([{ puntaje_final: 0 }, { puntaje_final: 50 }])).toBe(25)
    expect(promedioPuntajes([{ puntaje_final: null }])).toBeNull()
    expect(formatoPromedio(null)).toBe('')
    expect(formatoPromedio(82.333)).toBe('82,33')
  })
})
