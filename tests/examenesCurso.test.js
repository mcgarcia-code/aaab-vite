import { expect, it } from 'vitest'
import { promedioTeoricos } from '@/composables/useExamenesCurso'
import { validarFormularioCurso, formularioCursoVacio } from '@/composables/useCursoArbitro'

const ex = (id, nota, d = {}) => ({ id, tipo: 'teorico', fecha: `2026-05-0${id}`, nota, notaMaxima: 100, porcentajeAprobacion: 75, ausente: false, aprobado: nota === null ? null : nota >= 75, esFinal: false, esRecuperatorioParcialitos: false, idExamenOriginal: null, recupera: [], ...d })
const recup = (id, nota, d) => ex(id, nota, { esRecuperatorioParcialitos: true, ...d })

it('sin notas no hay promedio, y prácticos y físicos no cuentan', () => {
  expect(promedioTeoricos([])).toBe(null)
  expect(promedioTeoricos([ex(1, null)])).toBe(null)
  expect(promedioTeoricos([ex(1, 80), ex(2, 1, { tipo: 'practico' }), ex(3, 7, { tipo: 'fisico' })])).toBe(80)
})
it('el recuperatorio del final reemplaza al desaprobado, con la nota más alta', () => {
  expect(promedioTeoricos([ex(1, 50, { esFinal: true }), ex(2, 90, { esFinal: true, idExamenOriginal: 1 })])).toBe(90)
  expect(promedioTeoricos([ex(1, 50, { esFinal: true }), ex(2, 40, { esFinal: true, idExamenOriginal: 1 })])).toBe(50)
  expect(promedioTeoricos([ex(1, null, { esFinal: true, ausente: true }), ex(2, 80, { esFinal: true, idExamenOriginal: 1 })])).toBe(80)
})
it('el recuperatorio de parcialitos vale solo para los que recupera', () => {
  const lista = [ex(1, 40), ex(2, 80), ex(3, 60)]
  expect(promedioTeoricos([...lista, recup(4, 100, { recupera: [1] })])).toBe(80) // 100, 80, 60
  expect(promedioTeoricos([...lista, recup(4, 100)])).toBe(93) // a mano y aprobado: los dos que debía
  expect(promedioTeoricos([...lista, recup(4, 70)])).toBe(60) // a mano y desaprobado: no recupera nada
})
it('no toma dos veces un segundo recuperatorio', () => {
  expect(promedioTeoricos([ex(1, 40), recup(2, 60, { recupera: [1] }), recup(3, 90, { recupera: [1], idExamenOriginal: 2 })])).toBe(90)
})
it('los mensajes del formulario le hablan a quien lo completa', () => {
  const f = { ...formularioCursoVacio(), modalidadCurso: '', esJugador: 'si', idClubJugador: '' }
  expect(validarFormularioCurso(f).jugador).toContain('jugás')
  expect(validarFormularioCurso(f, { admin: true }).jugador).toContain('juega')
  expect(validarFormularioCurso(f, { admin: true }).modalidadCurso).not.toContain('anotás')
})
