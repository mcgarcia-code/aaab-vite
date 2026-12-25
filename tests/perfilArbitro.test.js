import { describe, it, expect, vi } from 'vitest'

vi.mock('@/api/api', () => ({ api: {} }))
vi.mock('@/api/auth', () => ({ auth: {} }))
import { elegirCampos, validarHorarios, validarContacto, validarPassword, CAMPOS_CONTACTO, CAMPOS_DISPONIBILIDAD } from '@/composables/usePerfilArbitro'

describe('datos del árbitro', () => {
  it('cada pantalla manda solo sus campos', () => {
    const perfil = { id: 1, rol: 4, email: 'a@b.com', celular: '11', movilidad: 'auto', donde_juega: null, permitir_edicion: 1 }
    expect(elegirCampos(perfil, CAMPOS_CONTACTO)).toEqual({ email: 'a@b.com', celular: '11' })
    expect(elegirCampos(perfil, CAMPOS_DISPONIBILIDAD)).toEqual({ movilidad: 'auto', donde_juega: null })
    expect(CAMPOS_CONTACTO.filter(c => CAMPOS_DISPONIBILIDAD.includes(c))).toEqual([])
  })

  it('valida los horarios solo si eligió OTROS', () => {
    const sabado = (desde, hasta, tipo = 'OTROS') => validarHorarios({ disponibilidad_sabado: tipo, disponibilidad_sabado_desde: desde, disponibilidad_sabado_hasta: hasta, disponibilidad_domingo: 'FT' })
    expect(sabado(null, null, 'NO')).toBe('')
    expect(sabado('10:00:00', '18:00')).toBe('')
    expect(sabado('10:00', '')).toContain('Completá')
    expect(sabado('18:00', '10:00')).toContain('terminar después')
    expect(validarHorarios({ disponibilidad_domingo: 'OTROS' })).toContain('domingo')
  })

  it('valida contacto y contraseña', () => {
    expect(validarContacto({ email: 'ana@x.com', celular: '11 5555-4444' })).toBe('')
    expect(validarContacto({ email: 'ana@x', celular: '11 5555-4444' })).toContain('email')
    expect(validarContacto({ email: 'ana@x.com', celular: '123' })).toContain('celular')
    expect(validarPassword('1234567', '1234567')).toContain('8')
    expect(validarPassword('12345678', '12345679')).toContain('no coinciden')
    expect(validarPassword('12345678', '12345678')).toBe('')
  })
})
