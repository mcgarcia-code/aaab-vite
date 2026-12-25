import { describe, it, expect } from 'vitest'
import { candidatosDe, grupoHabitual, motivoPropuesta, proponer, sedesVacias } from '@/utils/propuestaMini'

const persona = (id, apellido, grupo = 'Grupo 4') => ({ id, apellido, nombre: 'X', grupo })
const gente = [persona(1, 'Alba'), persona(2, 'Bosco'), persona(3, 'Cruz'), persona(4, 'Duarte', 'Grupo 1')]
const datos = (sedes, extra = {}) => ({ sedes, delDia: {}, enElMes: {}, ultimoMini: {}, ...extra })
const ids = (lista) => lista.map(a => a.id)

describe('propuesta de mini', () => {
  it('por defecto usa el grupo 4', () => {
    expect(grupoHabitual(['Grupo 1', 'Grupo 4', 'Grupo 14'])).toBe('Grupo 4')
    expect(grupoHabitual(['1', '4'])).toBe('4')
    expect(grupoHabitual(['Grupo 14'])).toBe('')
  })

  it('ordena por partidos del día, del mes y último mini', () => {
    const d = datos([{ id: 10, descartados: [] }], { delDia: { 1: 1 }, enElMes: { 2: 3, 3: 3 }, ultimoMini: { 2: '2026-12-05', 3: '2026-10-03' } })
    expect(ids(candidatosDe(10, gente, d, 'Grupo 4'))).toEqual([3, 2, 1])
    expect(ids(candidatosDe(10, gente, d))).toEqual([4, 3, 2, 1])
  })

  it('primero quien nunca fue a mini', () => {
    const d = datos([{ id: 10, descartados: [] }], { ultimoMini: { 1: '2026-01-01', 2: '2026-01-02' } })
    expect(ids(candidatosDe(10, gente, d, 'Grupo 4'))).toEqual([3, 1, 2])
  })

  it('nadie va a dos sedes ni a una donde está descartado', () => {
    const p = proponer([10, 11, 12], gente, datos([{ id: 10, descartados: [1] }, { id: 11, descartados: [] }, { id: 12, descartados: [1, 2] }]), 'Grupo 4')
    expect(p).toEqual({ 10: 2, 11: 1, 12: 3 })
  })

  it('corre a alguien de lugar si es la única forma de cubrir todas', () => {
    // Las tres tienen dos opciones; elegir siempre la primera dejaría una vacía
    const p = proponer([10, 11, 12], gente, datos([{ id: 10, descartados: [3] }, { id: 11, descartados: [2] }, { id: 12, descartados: [3] }]), 'Grupo 4')
    expect(Object.keys(p)).toHaveLength(3)
    expect(new Set(Object.values(p)).size).toBe(3)
    expect(p[11]).toBe(3)
  })

  it('si no alcanza la gente, quedan sedes vacías', () => {
    expect(Object.keys(proponer([1, 2, 3, 4], gente, datos([1, 2, 3, 4].map(id => ({ id, descartados: [] }))), 'Grupo 4'))).toHaveLength(3)
    expect(proponer([1], gente, datos([{ id: 1, descartados: [1, 2, 3, 4] }]))).toEqual({})
  })

  it('sede vacía: sin nadie o solo con quien la rechazó', () => {
    const s = (id, arbitros, suspendida = false) => ({ id, arbitros, suspendida })
    expect(ids(sedesVacias([s(1, []), s(2, [{ rechazo: null }]), s(3, [{ rechazo: 'x' }]), s(4, [], true), s(5, [{ rechazo: '' }, { rechazo: null }])]))).toEqual([1, 3])
  })

  it('explica el motivo', () => {
    const d = datos([], { enElMes: { 1: 2 }, ultimoMini: { 1: '2026-12-05' }, delDia: { 2: 1 } })
    expect(motivoPropuesta(1, d)).toBe('sin partidos ese día · 2 en el mes · último mini 05/12/2026')
    expect(motivoPropuesta(2, d)).toBe('1 partido ese día · 0 en el mes · todavía no fue a mini')
  })
})
