import { describe, it, expect } from 'vitest'
import { duracionMaxima, textoFormato, textoPuntos, textoResultado, textoTiempo, textoVence } from '@/utils/duelo'

describe('duelo de reglamento', () => {
  it('dice cuánto dura como mucho', () => {
    expect([[5, 30], [10, 60], [5, 20]].map(d => duracionMaxima(...d))).toEqual(['2,5 minutos', '10 minutos', '1,7 minutos'])
    expect(textoFormato({ cantidad: 5, segundos: 30 })).toBe('5 preguntas · 30 segundos cada una')
  })

  it('dice cuándo vence', () => {
    expect(textoVence('2027-01-14 09:00:00', '2027-01-12 09:00:00')).toBe('Vence en 48 h')
    expect(textoVence('2027-01-14 09:00:00', '2027-01-14 08:39:30')).toBe('Vence en 20 min')
    expect(textoVence('2027-01-14 09:00:00', '2027-01-14 09:05:00')).toBe('Vence en 0 min')
  })

  it('cuenta cómo terminó', () => {
    const d = { estado: 'terminado', resultado: 'gane', mis_aciertos: 4, sus_aciertos: 4, por_tiempo: true }
    expect(textoResultado(d)).toBe('Ganaste 4 a 4, por tiempo')
    expect(textoResultado({ ...d, resultado: 'perdi', mis_aciertos: 2, por_tiempo: false })).toBe('Perdiste 2 a 4')
    expect(textoResultado({ estado: 'vencido' })).toBe('No jugó a tiempo: se anuló')
    expect([1, 3].map(textoPuntos)).toEqual(['1 punto', '3 puntos'])
    expect(textoTiempo(31540)).toBe('31,5 s')
  })
})
