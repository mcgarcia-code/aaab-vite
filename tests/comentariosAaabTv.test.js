import { describe, it, expect } from 'vitest'
import { participaEnComentariosDe as participaEnComentarios } from '@/utils/aaabTv'

// Quién comenta un clip de AAAB TV (VITE_AAAB_TV_COMENTARIOS_DECISION): npm test

const arbitro = (id, extra = {}) => ({ id, esAutoridad: false, rol: 1, ...extra })
const coordinacionGeneral = { id: 1, esAutoridad: true, rol: 'Coordinador General' }
const clipDe = (idAutor, extra = {}) => ({ id: 'c1', idAutor, tipoAutor: 'arbitro', origen: 'analisis', ...extra })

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
  it('en un video externo comentan los mismos: quien lo subió, autorizados y coordinación general', () => {
    const externo = clipDe(11, { origen: 'externo' })
    expect(participaEnComentarios(externo, [], arbitro(11, { rol: 4 }))).toBe(true)
    expect(participaEnComentarios(externo, [20], arbitro(20))).toBe(true)
    expect(participaEnComentarios(externo, [], coordinacionGeneral)).toBe(true)
    // Un coordinador que no lo subió ni está autorizado, no
    expect(participaEnComentarios(externo, [], arbitro(30, { rol: 4 }))).toBe(false)
  })
  it('sin clip no participa nadie', () => {
    expect(participaEnComentarios(null, [], coordinacionGeneral)).toBe(false)
  })
})
