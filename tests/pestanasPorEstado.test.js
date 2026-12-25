import { describe, it, expect } from 'vitest'
import { pestanasPorEstado } from '@/utils/filtros'

const ESTADOS = [
  { clave: 'pendiente', etiqueta: 'Pendientes' },
  { clave: 'aprobada', etiqueta: 'Aprobadas' },
  { clave: 'anulada', etiqueta: 'Anuladas', soloSiHay: true }
]
const cumple = (item, clave) => item.estado === clave
const lista = [{ estado: 'pendiente' }, { estado: 'pendiente' }, { estado: 'aprobada' }]

describe('pestanasPorEstado', () => {
  it('pone "Todas" primero y cuenta cada estado', () => {
    expect(pestanasPorEstado(ESTADOS, lista, cumple)).toEqual([
      { clave: '', etiqueta: 'Todas', cantidad: 3 },
      { clave: 'pendiente', etiqueta: 'Pendientes', cantidad: 2 },
      { clave: 'aprobada', etiqueta: 'Aprobadas', cantidad: 1 }
    ])
  })

  it('muestra las de soloSiHay si tienen alguno o si son la elegida', () => {
    const claves = (l, elegida) => pestanasPorEstado(ESTADOS, l, cumple, elegida).map(p => p.clave)
    expect(claves([...lista, { estado: 'anulada' }])).toContain('anulada')
    expect(claves(lista, 'anulada')).toContain('anulada')
    expect(claves(lista)).not.toContain('anulada')
  })

  it('deja en cero los estados sin ninguno y permite cambiar el nombre de la primera', () => {
    expect(pestanasPorEstado(ESTADOS, [], cumple, '', 'Todos')[0]).toEqual({ clave: '', etiqueta: 'Todos', cantidad: 0 })
    expect(pestanasPorEstado(ESTADOS, [], cumple)).toHaveLength(3)
  })
})
