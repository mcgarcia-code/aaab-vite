import { describe, it, expect } from 'vitest'
import { tipoMeritoDe, partidosPorPersona, seccionesPorPartidos, seccionesPorMerito } from '@/components/panel-admin/designaciones/carga-partidos/ordenSelector'

const A = (id, apellido, id_grupo, subgrupo) => ({ id, apellido, nombre: 'X', id_grupo, grupo: 'G', subgrupo })
const arbitros = [A(1, 'Alba', 1, 'A'), A(2, 'Bruno', 1, 'A'), A(3, 'Cano', 1, 'A'), A(4, 'Díaz', 2, 'B'), A(5, 'Ero', null, null)]
const P = (id, o) => ({ id, fecha: '2026-12-26', horario: '15:00:00', cancha: 'Ferro', estado: 'designado', ...o })
const sinNada = { partidos: {}, impedimentos: {}, notas: {} }
const resumen = (secciones) => secciones.map(s => [s.titulo, s.filas.map(f => (f.puesto ? `${f.puesto}-` : '') + f.arbitro.id)])

describe('partidos del día por persona', () => {
  const actual = P(1, { id_arb1: 1 })
  const r = partidosPorPersona([
    P(2, { horario: '18:00:00', id_delegado: 1, id_planillero: 1 }), actual,
    P(3, { fecha: '2026-12-27', id_arb1: 2 }), P(4, { suspendido: 1, id_arb1: 3 })
  ], actual)
  it('cuenta cualquier función una sola vez por partido, en orden de horario', () => {
    expect(r).toEqual({ 1: [{ hora: '15:00', cancha: 'Ferro', este: true, mismaCancha: false }, { hora: '18:00', cancha: 'Ferro', este: false, mismaCancha: true }] })
  })
})

it('por partidos: de menos a más y los que no pueden al final', () => {
  const partidos = { 1: [{}, {}], 2: [{}] }
  expect(resumen(seccionesPorPartidos(arbitros, { partidos, impedimentos: { 3: ['Inactivo'] }, notas: {} }))).toEqual([
    ['Sin partidos ese día', ['4', '5']], ['1 partido ese día', ['2']], ['2 partidos ese día', ['1']], ['No pueden ese día', ['3']]
  ])
})

it('dentro de la misma cantidad, primero quien menos dirige en el mes', () => {
  const secciones = seccionesPorPartidos(arbitros, { ...sinNada, dirigidos: { 1: 4, 2: 1, 4: 1 } })
  expect(resumen(secciones)).toEqual([['Sin partidos ese día', ['3', '5', '2', '4', '1']]])
  expect(secciones[0].filas.map(f => f.mes)).toEqual([0, 0, 1, 1, 4])
})

it('entre semana por notas, sábado y domingo por nivel', () => {
  expect(['2026-12-23', '2026-12-25', '2026-12-26', '2026-12-27'].map(tipoMeritoDe)).toEqual(['notas', 'notas', 'nivel', 'nivel'])
})

describe('por orden de mérito', () => {
  const obs = (puntaje) => [{ fecha: '2026-05-01', puntaje }]
  const de = (id, idGrupo, observaciones = []) => ({ id, idGrupo, apellido: arbitros[id - 1].apellido, nombre: 'X', observaciones })
  const merito = { arbitros: [de(1, 1), de(2, 1, obs(7)), de(3, 1, obs(9)), de(4, 2)], ordenes: {} }
  const armar = (extra = {}, lista = arbitros, datos = sinNada) => resumen(seccionesPorMerito(lista, datos, { merito, parejas: {}, anio: '2026', ...extra }))

  it('automático: por promedio, separado por grupo', () => {
    expect(armar()).toEqual([['G · A', ['1-3', '2-2', '3-1']], ['G · B', ['1-4']], ['Sin orden de mérito', ['5']]])
  })
  it('respeta el orden guardado y suma al final a los nuevos', () => {
    expect(armar({ merito: { ...merito, ordenes: { 1: [1, 99, 3] } } })[0]).toEqual(['G · A', ['1-1', '2-3', '3-2']])
  })
  it('las parejas comparten el número; la de otro grupo queda en el suyo', () => {
    expect(armar({ parejas: { 1: 3, 3: 1 } })[0]).toEqual(['G · A', ['1-2', '2-3', '2-1']])
    const [a, b] = armar({ parejas: { 2: 4, 4: 2 } })
    expect(a).toEqual(['G · A', ['1-3', '2-1', '3-2']])
    expect(b).toEqual(['G · B', ['1-4']])
  })
  it('por notas: tramo, nota y, si empatan, nivel; respeta el guardado de notas', () => {
    const nota = (calificacion, estado) => ({ asamblea: { calificacion, estado }, recuperatorio: null })
    const conNotas = merito.arbitros.map(a => ({
      ...a,
      ...({ 1: { teorico: nota('8', 'aprobado'), fisico: nota('7', 'aprobado') }, 2: { teorico: nota('9', 'aprobado'), fisico: nota('2', 'desaprobado') } }[a.id] || {})
    }))
    const m = { arbitros: conNotas, ordenes: {}, ordenesNotas: {} }
    expect(armar({ tipo: 'notas', merito: m })[0]).toEqual(['G · A', ['1-1', '2-2', '3-3']])
    expect(armar({ merito: m })[0]).toEqual(['G · A', ['1-3', '2-2', '3-1']])
    expect(armar({ tipo: 'notas', merito: { ...m, ordenesNotas: { 1: [3, 1, 2] } } })[0]).toEqual(['G · A', ['1-3', '2-1', '3-2']])
  })
  it('el número no cambia al buscar, ni para los que no pueden', () => {
    expect(armar({}, [arbitros[0]])).toEqual([['G · A', ['3-1']]])
    expect(armar({}, arbitros, { ...sinNada, impedimentos: { 3: ['Licencia aprobada'] } }).at(-1)).toEqual(['No pueden ese día', ['1-3']])
  })
})
