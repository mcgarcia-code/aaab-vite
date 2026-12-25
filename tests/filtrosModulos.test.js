import { describe, it, expect } from 'vitest'
import { hayFiltrosPuestos } from '@/utils/filtros'
import { filtrarModulos, nombrePropio } from '@/utils/modulos'
import { fechaHoraDMA } from '@/utils/fechas'

describe('filtros y menú', () => {
  it('avisa si hay algún filtro puesto', () => {
    expect(hayFiltrosPuestos({ nombre: ' ', anio: '2026' }, { anio: 2026 })).toBe(false)
    expect(hayFiltrosPuestos({ nombre: '', anio: '' }, { anio: '2026' })).toBe(true)
    expect(hayFiltrosPuestos({ nombre: 'ana' })).toBe(true)
  })

  it('busca módulos por nombre, descripción o categoría', () => {
    const grupos = [{ categoria: 'Ética', items: [{ title: 'Sanciones', desc: 'Listado' }] }, { categoria: 'Curso', items: [{ title: 'Exámenes', desc: 'Notas' }, { title: 'Mini', desc: 'Sedes' }] }]
    expect(filtrarModulos(grupos, ' ')).toBe(grupos)
    expect(filtrarModulos(grupos, 'etica').map(g => g.items.length)).toEqual([1])
    expect(filtrarModulos(grupos, 'EXAMENES')[0].items).toHaveLength(1)
    expect(filtrarModulos(grupos, 'zzz')).toEqual([])
    expect(nombrePropio('ANA MARÍA')).toBe('Ana María')
  })

  it('las fechas con hora salen con barras', () => {
    expect(fechaHoraDMA('2026-12-05 09:30:00')).toBe('05/12/2026 09:30')
    expect(fechaHoraDMA(null)).toBe('')
  })
})
