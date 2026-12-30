import { describe, it, expect } from 'vitest'
import { fechaLarga, textoInscripcion, validarFechasInscripcion } from '@/utils/inscripcionesCurso'

describe('inscripciones del curso', () => {
  it('arma el texto según el estado', () => {
    const i = { anio: 2027, abre: '2027-02-05', cierra: '2027-03-31' }
    expect(fechaLarga(i.abre)).toBe('5 de febrero de 2027')
    expect(textoInscripcion({ ...i, estado: 'abierta' })).toBe('Inscripciones abiertas hasta el 31 de marzo de 2027')
    expect(textoInscripcion({ ...i, estado: 'proxima' })).toBe('Las inscripciones abren el 5 de febrero de 2027')
    expect(textoInscripcion({ ...i, estado: 'cerrada' })).toBe('Las inscripciones cerraron el 31 de marzo de 2027')
    expect(textoInscripcion(undefined)).toBe('Fechas de inscripción a confirmar')
  })
  it('valida las fechas', () => {
    expect(validarFechasInscripcion({ anio: 2027, abre: '', cierra: '' })).toBe('')
    expect(validarFechasInscripcion({ anio: 2027, abre: '2026-12-30', cierra: '2027-03-31' })).toBe('')
    expect(validarFechasInscripcion({ anio: 2027, abre: '2027-03-01', cierra: '' })).toMatch('las dos fechas')
    expect(validarFechasInscripcion({ anio: 2027, abre: '2027-03-01', cierra: '2027-02-01' })).toMatch('anterior')
    expect(validarFechasInscripcion({ anio: 2026, abre: '2027-02-01', cierra: '2027-03-01' })).toMatch('curso 2026')
  })
})
