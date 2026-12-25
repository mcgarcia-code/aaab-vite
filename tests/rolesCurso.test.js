import { describe, it, expect } from 'vitest'
import { docenteConRol, nombreRol } from '@/utils/rolesCurso'

describe('roles de las clases del curso', () => {
  it('acorta el nombre del ítem de Valores y porcentaje', () => {
    expect(nombreRol('Reunión Mensual Prep. Física')).toBe('Prep. Física')
    expect(nombreRol('reunion mensual ayudante')).toBe('Ayudante')
    expect(nombreRol('Invitado especial')).toBe('Invitado especial')
    expect(nombreRol(null)).toBe('')
  })
  it('suma el rol solo si lo tiene', () => {
    expect(docenteConRol({ nombre: 'Uno, A', rol: 'Reunión Mensual Profesor' })).toBe('Uno, A (Profesor)')
    expect(docenteConRol({ nombre: 'Uno, A', rol: null })).toBe('Uno, A')
  })
})
