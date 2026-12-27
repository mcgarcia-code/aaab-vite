import { describe, it, expect } from 'vitest'
import { PESTANAS_PEDIDOS, PESTANAS_STOCK, agruparCompras, coincideCompra, siguientePaso } from '@/utils/indumentaria'

const fila = (o = {}) => ({ id: 1, id_compra: 1, apellido: 'Pérez', nombre: 'Ana', descripcion: 'REMERA', talle: 'M', cantidad: 1, cantidad_encargada: 0, precioUnitario: '25000.00', estado: 'creado', fecha_creacion: '20/12/26', pagado: 0, ...o })
const enPestana = (clave, compra) => PESTANAS_PEDIDOS.find(p => p.clave === clave).cumple(compra)

describe('pedidos de indumentaria', () => {
  it('junta lo que se pidió en la misma compra y suma solo lo que se cobra', () => {
    const [nueva, vieja] = agruparCompras([fila(), fila({ id: 2, cantidad_encargada: 2, pagado: 1 }), fila({ id: 3, estado: 'cancelado', pagado: 1 }), fila({ id: 9, id_compra: null })])
    expect([nueva.id, vieja.id]).toEqual([9, 1])
    expect(vieja).toMatchObject({ arbitro: 'Pérez, Ana', anio: '2026', total: 100000, debe: 25000, devolver: 25000 })
    expect(vieja.prendas.map(p => p.id)).toEqual([1, 2, 3])
  })
  it('aparece en la pestaña de cada estado que tiene', () => {
    const [c] = agruparCompras([fila({ estado: 'aceptado' }), fila({ id: 2, estado: 'rechazado' })])
    expect(['nuevos', 'aceptados', 'anulados', 'deben'].map(k => enPestana(k, c))).toEqual([false, true, true, true])
    expect(enPestana('deben', agruparCompras([fila({ estado: 'cancelado' })])[0])).toBe(false)
  })
  it('el pago informado queda en su compra y va a verificar solo si está pendiente', () => {
    const con = (estado) => agruparCompras([fila(), fila({ id: 9, id_compra: null })], [{ id: 5, id_compra: 1, estado }])
    const [otra, compra] = con('pendiente')
    expect([otra.informado, otra.enRevision, compra.informado.id, compra.enRevision]).toEqual([null, false, 5, true])
    expect([enPestana('verificar', compra), enPestana('verificar', otra)]).toEqual([true, false])
    expect(enPestana('verificar', con('rechazado')[1])).toBe(false)
  })
  it('primero acepta y después entrega', () => {
    const paso = (...estados) => siguientePaso(agruparCompras(estados.map((estado, i) => fila({ id: i + 1, estado })))[0])
    expect(paso('creado', 'aceptado', 'en proceso')).toMatchObject({ estado: 'aceptado', prendas: [{ id: 1 }, { id: 3 }] })
    expect(paso('aceptado', 'entregado')).toMatchObject({ estado: 'entregado', prendas: [{ id: 1 }] })
    expect(paso('entregado', 'cancelado')).toBe(null)
  })
  it('busca por árbitro, prenda, talle y número', () => {
    const [c] = agruparCompras([fila({ id: 33, id_compra: 32 })])
    for (const q of ['perez, ana', 'remera ana', '#33', '32', '']) expect(coincideCompra(c, q)).toBe(true)
    expect(coincideCompra(c, 'gomez')).toBe(false)
  })
})

it('stock: poco y sin stock', () => {
  const en = (...cantidades) => PESTANAS_STOCK.filter(p => p.cumple({ items: cantidades.map(cantidad => ({ cantidad })) })).map(p => p.clave)
  expect(en(8, 9)).toEqual(['todos'])
  expect(en(8, 0)).toEqual(['todos', 'poco'])
  expect(en(0, -1)).toEqual(['todos', 'agotados'])
  expect(en()).toEqual(['todos', 'agotados'])
})
