import { describe, it, expect } from 'vitest'
import { participaEnComentariosDe as participaEnComentarios } from '@/utils/aaabTv'

// Quién comenta un clip de AAAB TV (VITE_AAAB_TV_COMENTARIOS_DECISION): npm test

const arbitro = (id, extra = {}) => ({ id, esAutoridad: false, rol: 1, ...extra })
const coordinacionGeneral = { id: 1, esAutoridad: true, rol: 'Coordinador General' }
const clipDe = (idAutor, extra = {}) => ({
  id: 'c1', idAutor, tipoAutor: 'arbitro', origen: 'analisis',
  destinos: [{ idGrupo: null, estado: 'pendiente' }, { idGrupo: 3, estado: 'pendiente' }], ...extra
})

describe('comentarios de un clip', () => {
  it('quien lo publicó comenta solo en los suyos', () => {
    expect(participaEnComentarios(clipDe(10), [], arbitro(10, { rol: 2 }))).toBe(true)
    expect(participaEnComentarios(clipDe(11), [], arbitro(10, { rol: 2 }))).toBe(false)
  })
  it('la coordinación general comenta en todos', () => {
    expect(participaEnComentarios(clipDe(11), [], coordinacionGeneral)).toBe(true)
  })
  it('las personas autorizadas comentan', () => {
    expect(participaEnComentarios(clipDe(11), [20], arbitro(20))).toBe(true)
    expect(participaEnComentarios(clipDe(11), ['20'], arbitro(20))).toBe(true)
  })
  it('una autoridad con el mismo id que un autorizado no comenta por eso', () => {
    expect(participaEnComentarios(clipDe(11), [20], { id: 20, esAutoridad: true, rol: 'Secretaría' })).toBe(false)
  })
  it('comenta el coordinador de un grupo donde se publicó el clip (análisis o externo)', () => {
    const coordinador = arbitro(30, { rol: 4 })
    expect(participaEnComentarios(clipDe(11), [], coordinador, [3])).toBe(true)
    expect(participaEnComentarios(clipDe(11, { origen: 'externo' }), [], coordinador, [3])).toBe(true)
    // Coordina otro grupo
    expect(participaEnComentarios(clipDe(11), [], coordinador, [5])).toBe(false)
  })
  it('un clip solo en el canal público no tiene coordinador de grupo', () => {
    const soloPublico = clipDe(11, { destinos: [{ idGrupo: null, estado: 'autorizado' }] })
    expect(participaEnComentarios(soloPublico, [], arbitro(30, { rol: 4 }), [3])).toBe(false)
  })
  it('coordinar el grupo no alcanza si no es coordinador (rol 4)', () => {
    expect(participaEnComentarios(clipDe(11), [], arbitro(30, { rol: 2 }), [3])).toBe(false)
  })
  it('sin clip no participa nadie', () => {
    expect(participaEnComentarios(null, [], coordinacionGeneral)).toBe(false)
  })
})
