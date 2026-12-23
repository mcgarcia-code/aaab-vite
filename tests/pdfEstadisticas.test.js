import { describe, it, expect } from 'vitest'
import { htmlEstadisticas } from '@/composables/usePdfEstadisticas'
import { estadisticasDeTags } from '@/utils/aaabTv'

// PDF de estadísticas: el detalle numera cada situación (npm test)

const tags = [
  { id: 'a', nombre: 'Pasos', segundoReloj: 120, segundo: 220 },
  { id: 'b', nombre: '7 m', segundoReloj: 600, segundo: 700 },
  { id: 'c', nombre: 'Pasivo', segundoReloj: 900, segundo: null }
]
const celdasNumero = (html) => [...html.matchAll(/color:#dc2626;">([^<]*)<\/td>/g)].map(m => m[1])

describe('PDF de estadísticas', () => {
  it('con la numeración del Análisis (los clips sin ubicar van sin número)', () => {
    const html = htmlEstadisticas({ partido: 'X', fecha: '2026-12-20', estadisticas: estadisticasDeTags(tags), numeros: { a: 1, b: 2 } })
    expect(celdasNumero(html)).toEqual(['1', '2', '—'])
  })
  it('sin numeración (desde la observación), en orden de partido', () => {
    const html = htmlEstadisticas({ partido: 'X', fecha: '2026-12-20', estadisticas: estadisticasDeTags(tags) })
    expect(celdasNumero(html)).toEqual(['1', '2', '3'])
  })
})
