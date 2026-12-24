import { describe, it, expect } from 'vitest'
import { indiceNotas, indiceAsistencias, resultadoExamen, arbitrosParaRecuperar, cumpleResultado } from '@/utils/examenesArbitros'

const fila = (id_evento, id_arbitro, tipo, calificacion, estado) => ({ id_evento, id_arbitro, tipo, calificacion, estado })
const datos = {
  notas: indiceNotas([
    fila(1, 1, 'teorico', '80%', 'aprobado'),
    fila(1, 2, 'teorico', '60%', 'desaprobado'),
    fila(1, 3, 'teorico', '', 'no lo hizo'),
    fila(1, 5, 'teorico', '50', 'desaprobado'),
    fila(1, 6, 'teorico', '90', '4'),
    fila(1, 2, 'fisico', '9.5', '1'),
    fila(2, 5, 'teorico', '85', 'aprobado'),
  ]),
  asistencias: indiceAsistencias([
    { id_evento: 1, id_arbitro: 4, estado: 0 },
    { id_evento: 1, id_arbitro: 2, estado: 0 },
    { id_evento: 1, id_arbitro: 1, estado: '1' },
  ]),
}
const arbitros = [1, 2, 3, 4, 5, 6].map(id => ({ id }))
const resultado = (id, tipo = 'teorico', porcentaje = 75) => resultadoExamen(datos, 1, id, tipo, porcentaje)

describe('resultados de los exámenes de árbitros', () => {
  it('calcula el teórico con el porcentaje de la fecha y no con el estado guardado', () => {
    expect(resultado(1)).toBe('aprobado')
    expect(resultado(1, 'teorico', 85)).toBe('desaprobado')
    expect(resultado(2, 'teorico', 60)).toBe('aprobado')
  })
  it('usa el estado del físico, y la ausencia general solo si no hay nota', () => {
    expect(resultado(2, 'fisico')).toBe('aprobado')
    expect(resultado(4)).toBe('ausente')
    expect(resultado(4, 'fisico')).toBe('ausente')
  })
  it('ignora lo borrado y lo que no está cargado', () => {
    expect(resultado(6)).toBe('')
    expect(resultado(1, 'fisico')).toBe('')
  })
  it('marca para recuperar a quien desaprobó, faltó o no lo hizo', () => {
    expect(arbitrosParaRecuperar(datos, arbitros, { id: 1, porcentaje: 75 })).toEqual([2, 3, 4, 5])
  })
  it('deja afuera a quien ya lo aprobó en un examen posterior', () => {
    expect(arbitrosParaRecuperar(datos, arbitros, { id: 1, porcentaje: 75 }, [{ id: 2, porcentaje: 75 }])).toEqual([2, 3, 4])
    expect(arbitrosParaRecuperar(datos, arbitros, { id: 1, porcentaje: 75 }, [{ id: 2, porcentaje: 90 }])).toEqual([2, 3, 4, 5])
  })
  it('filtra la planilla por resultado y tipo', () => {
    const filtrar = (tipos, buscado) => arbitros.filter(a => cumpleResultado(datos, a.id, [{ id: 1, porcentaje: 75 }], tipos, buscado)).map(a => a.id)
    expect(filtrar(['teorico'], 'desaprobado')).toEqual([2, 5])
    expect(filtrar(['teorico'], 'ausente')).toEqual([4])
    expect(filtrar(['teorico'], 'recuperar')).toEqual([2, 3, 4, 5])
    expect(filtrar(['teorico'], 'sinCargar')).toEqual([6])
    expect(filtrar(['teorico', 'fisico'], 'aprobado')).toEqual([1, 2])
  })
  it('en la planilla tampoco tiene que recuperar quien aprobó después, aunque se mire un solo examen', () => {
    const examenes = [{ id: 1, porcentaje: 75 }, { id: 2, porcentaje: 75 }]
    const filtrar = (buscado, idEvento) => arbitros.filter(a => cumpleResultado(datos, a.id, examenes, ['teorico'], buscado, idEvento)).map(a => a.id)
    expect(filtrar('recuperar')).toEqual([2, 3, 4])
    expect(filtrar('recuperar', 1)).toEqual([2, 3, 4])
    expect(filtrar('desaprobado', 1)).toEqual([2, 5])
    expect(filtrar('desaprobado', 2)).toEqual([])
  })
})
