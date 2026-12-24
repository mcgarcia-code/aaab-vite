import { describe, it, expect } from 'vitest'
import { htmlMini } from '@/utils/pdfMini'
import { estadoSede, cumpleFiltro, coincideSede, tieneEquipo } from '@/utils/sedesMini'

const arbitro = (datos = {}) => ({ id: 1, nombre: 'Pérez, Ana', publicada: true, confirmado: null, rechazo: null, avisos: [], ...datos })
const sede = (arbitros, datos = {}) => ({ sede: 'LANUS', cancha: 'Gimnasio 1', suspendida: false, equipos: [{ nombre: 'C.A. VÉLEZ' }], arbitros, ...datos })

describe('estado de una sede de mini', () => {
  it('va de lo más urgente a lo resuelto', () => {
    const lista = [arbitro({ confirmado: '2026-10-30' }), arbitro({ id: 2 })]
    expect(estadoSede(sede([]))).toBe('designar')
    expect(estadoSede(sede([...lista, arbitro({ rechazo: 'no_llego' })]))).toBe('designar')
    expect(estadoSede(sede([...lista, arbitro({ publicada: false })]))).toBe('publicar')
    expect(estadoSede(sede(lista))).toBe('confirmar')
    expect(estadoSede(sede([lista[0]]))).toBe('confirmada')
    expect(estadoSede(sede([], { suspendida: true }))).toBe('suspendida')
  })
  it('filtra publicadas, con avisos y sin cancha', () => {
    const publicada = sede([arbitro({ avisos: ['JUEGA en Lanús.'] })])
    const sinCancha = sede([arbitro({ publicada: false })], { cancha: '' })
    const suspendida = sede([], { cancha: '', suspendida: true })
    const cumplen = (filtro) => [publicada, sinCancha, suspendida].map(s => cumpleFiltro(s, filtro))
    expect(cumplen('')).toEqual([true, true, true])
    expect(cumplen('publicado')).toEqual([true, false, false])
    expect(cumplen('avisos')).toEqual([true, false, false])
    expect(cumplen('sin_cancha')).toEqual([false, true, false])
  })
  it('el PDF escapa los datos y no incluye a quien rechazó', () => {
    const html = htmlMini({ fecha: '2026-12-26', sedes: [sede([arbitro({ rechazo: 'no_llego' })], { sede: '<b>X', desde: '10:30', hasta: '12:30' })] })
    expect(html).toContain('&lt;b&gt;X')
    expect(html).toContain('Sin designar')
    expect(html).toContain('Sábado 26 de diciembre de 2026')
    expect(html).not.toContain('Pérez')
  })
  it('busca por sede, cancha, árbitro o equipo sin tildes', () => {
    const s = sede([arbitro()])
    for (const texto of ['', 'lanus', 'gimnasio', 'perez', 'velez']) expect(coincideSede(s, texto)).toBe(true)
    expect(coincideSede(s, 'moreno')).toBe(false)
    expect([tieneEquipo(s, 'velez'), tieneEquipo(s, 'lanus'), tieneEquipo(s, '')]).toEqual([true, false, false])
  })
})
