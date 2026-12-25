import { describe, it, expect } from 'vitest'
import { coincideEnTexto } from '@/utils/texto'
import { PESTANAS_MIS_INFORMES } from '@/utils/informes'

describe('buscador', () => {
  it('encuentra palabras en cualquier orden, sin tildes ni mayúsculas', () => {
    const campos = ['Vélez Sarsfield', null, '30-12345678-9', undefined]
    expect(coincideEnTexto(campos, 'sarsfield velez')).toBe(true)
    expect(coincideEnTexto(campos, '  ')).toBe(true)
    expect(coincideEnTexto(campos, 'velez ferro')).toBe(false)
  })

  it('cada informe entra en una sola pestaña de estado, y sin estado cuenta como creado', () => {
    const estados = [undefined, 'creado', 'pendiente', 'aprobado', 'desestimado', 'anulado']
    const enCuales = estados.map(estado => PESTANAS_MIS_INFORMES.slice(1).filter(p => p.cumple({ estado })).map(p => p.clave))
    expect(enCuales).toEqual([['creados'], ['creados'], ['pendientes'], ['aprobados'], ['desestimados'], ['anulados']])
  })
})
