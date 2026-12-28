import { describe, it, expect } from 'vitest'
import { personasDe, filtrarPartidos, resumenPersonas, pestanasDias, agruparPorCancha } from '@/utils/designacionesGrupo'

const partido = (o) => ({ id: 1, fecha: '2026-12-19', horario: '15:00', cancha: 'Ferro', local: 'River', visitante: 'Boca', confirmaciones: {}, del_grupo: {}, ...o })
const A = partido({ arbitro_1: 'Paz, Sol', id_arb1: '10', arbitro_2: 'Ruiz, Leo', id_arb2: '20', del_grupo: { 10: 1 }, estado: 'publicado', confirmaciones: { 10: { estado: 'pendiente' } } })
const B = partido({ id: 2, fecha: '2026-12-20', horario: '10:00', cancha: 'Lanús', arbitro_1: 'Gil, Ana', id_arb1: '30', delegado: 'Paz, Sol', id_delegado: 10, del_grupo: { 10: 1, 30: 2 }, estado: 'publicado', confirmaciones: { 30: { estado: 'confirmado' } } })
const sinFiltros = { busqueda: '', grupo: '', persona: '', confirmacion: '' }
const ids = (f) => filtrarPartidos([A, B], { ...sinFiltros, ...f }).map(p => p.id)

describe('designaciones de mi grupo', () => {
  it('marca solo a las personas de los grupos que coordina', () => {
    expect(personasDe(A).map(x => x.idGrupo)).toEqual([1, null])
  })
  it('muestra al observador y lo marca si es del grupo', () => {
    const p = partido({ observador: 'Obs, Eva', id_observador: 31, del_grupo: { 31: 1 } })
    expect(personasDe(p)).toEqual([{ lugar: 'observador', funcion: 'Observador', nombre: 'Obs, Eva', id: 31, idGrupo: 1 }])
  })
  it('filtra por grupo, persona, confirmación y texto (también del compañero de otro grupo)', () => {
    expect(ids({})).toEqual([1, 2])
    expect(ids({ grupo: 2 })).toEqual([2])
    expect(ids({ persona: 30 })).toEqual([2])
    expect(ids({ confirmacion: 'sin_confirmar' })).toEqual([1])
    expect(ids({ confirmacion: 'confirmado' })).toEqual([2])
    expect(ids({ busqueda: 'ruiz' })).toEqual([1])
    expect(ids({ busqueda: 'lanus' })).toEqual([2])
  })
  it('cuenta los partidos de cada persona del grupo', () => {
    expect(resumenPersonas([A, B]).map(x => [x.nombre, x.cantidad])).toEqual([['Gil, Ana', 1], ['Paz, Sol', 2]])
    expect(resumenPersonas([A, B], 2).map(x => x.id)).toEqual([30])
  })
  it('ordena días y canchas', () => {
    expect(pestanasDias([B, A]).map(d => d.clave)).toEqual(['2026-12-19', '2026-12-20'])
    expect(agruparPorCancha([partido({ id: 3, horario: '18:00' }), A]).map(c => c.partidos.map(p => p.id))).toEqual([[1, 3]])
  })
})
