import { expect, it } from 'vitest'
import { ordenarPorFalladas, porcentajeBien } from '@/utils/cuestionarios'

it('ordena primero las que peor se responden', () => {
  const lista = [{ id: 1, veces: 10, bien: 9 }, { id: 2, veces: 10, bien: 0 }, { id: 3, veces: 20, bien: 0 }, { id: 4, veces: 4, bien: 2 }]
  expect(ordenarPorFalladas(lista).map(p => p.id)).toEqual([3, 2, 4, 1])
  expect(lista[0].id).toBe(1)
  expect([porcentajeBien(lista[0]), porcentajeBien({ veces: 3, bien: 1 }), porcentajeBien({ veces: 0, bien: 0 })]).toEqual([90, 33, 0])
})
