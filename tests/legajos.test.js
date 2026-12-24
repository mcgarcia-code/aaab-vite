import { describe, it, expect } from 'vitest'
import { FILTROS_RAPIDOS, camposBuscables, coincideBusqueda, coincideFiltros, estadoApto, estadoLegajo, textoDisponibilidad } from '@/utils/legajos'

const HOY = '2026-12-24'
const persona = (o = {}) => {
  const a = { id: 1, apellido: 'Pérez', nombre: 'Ana María', dni: '30.111.222', celular: '11 5555-0101', email: 'ana@ejemplo.com', grupo: '1', subgrupo: 'A', rol: 1, es_activo: 1, apto_medico: false, provincia: 1, fecha_ingreso: '2018-03-01', donde_juega: 'Ferro', ...o }
  return { ...a, _buscar: camposBuscables(a) }
}

describe('buscador de legajos', () => {
  it('encuentra por nombre en cualquier orden, sin tildes', () => {
    for (const q of ['perez', 'ana perez', 'Pérez, Ana', 'EJEMPLO.com', '  ']) expect(coincideBusqueda(persona(), q)).toBe(true)
    expect(coincideBusqueda(persona(), 'ana gomez')).toBe(false)
  })
  it('encuentra DNI y celular con o sin puntos', () => {
    for (const q of ['30111222', '30.111.222', '111222', '1155550101', '11 5555', 'perez 30111']) expect(coincideBusqueda(persona(), q)).toBe(true)
    expect(coincideBusqueda(persona(), '99999')).toBe(false)
  })
})

describe('más filtros', () => {
  it('los de lista comparan exacto y los de texto por partes', () => {
    expect(coincideFiltros(persona(), { grupo: '1', provincia: '1', donde_juega: 'fer', rol: 1, es_activo: 'SI', apto_medico: 'NO', zona: '' })).toBe(true)
    expect(coincideFiltros(persona({ grupo: '10' }), { grupo: '1' })).toBe(false)
    expect(coincideFiltros(persona({ provincia: 12 }), { provincia: '1' })).toBe(false)
    expect(coincideFiltros(persona({ rol: 0 }), { rol: 0 })).toBe(true)
    expect(coincideFiltros(persona(), { rol: 0 })).toBe(false)
  })
  it('la fecha se busca como se lee', () => {
    for (const f of ['01/03/2018', '03/2018', '2018-03']) expect(coincideFiltros(persona(), { fecha_ingreso: f })).toBe(true)
  })
})

describe('estado', () => {
  const texto = (o) => estadoLegajo(persona(o), HOY).texto
  it('muestra licencia, baja e inactivo', () => {
    expect(texto()).toBe('Activo')
    expect(texto({ fecha_licencia_aprobada: '2026-12-23 al 2026-12-30,2027-01-02' })).toBe('Licencia hasta el 30/12')
    expect(texto({ fecha_licencia_aprobada: '2026-12-24' })).toBe('Licencia hoy')
    expect(texto({ fecha_licencia_aprobada: '2026-12-27' })).toBe('Licencia desde el 27/12')
    expect(texto({ licencia_indeterminada: 1 })).toBe('Licencia indeterminada')
    expect(texto({ licencia_indeterminada: 1, licencia_indeterminada_pide_anular: 1 })).toBe('Pidió volver a dirigir')
    expect(texto({ es_activo: 0, licencia_indeterminada: 1 })).toBe('Inactivo')
    expect(texto({ es_activo: 0, baja_temporal_desde: '2026-01-01' })).toBe('Baja temporal')
  })
  it('sin apto no cuenta inactivos, dados de baja ni los que están en revisión', () => {
    const { cumple } = FILTROS_RAPIDOS.find(f => f.clave === 'sin_apto')
    expect(cumple(persona())).toBe(true)
    for (const o of [{ es_activo: 0 }, { baja_temporal_desde: 'x' }, { apto_medico: true }, { apto_en_revision: 1 }]) expect(cumple(persona(o))).toBe(false)
    expect(estadoApto(persona({ apto_en_revision: '1' })).texto).toBe('En revisión')
  })
  it('disponibilidad', () => {
    expect(textoDisponibilidad({ disponibilidad_sabado: 'FT' }, 'sabado')).toBe('Todo el día')
    expect(textoDisponibilidad({ disponibilidad_sabado: 'OTROS', disponibilidad_sabado_desde: '10:00:00', disponibilidad_sabado_hasta: '20:00:00' }, 'sabado')).toBe('10:00 a 20:00')
    expect(textoDisponibilidad({ disponibilidad_domingo: 'NO' }, 'domingo')).toBe('No disponible')
  })
})
