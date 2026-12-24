import { describe, it, expect } from 'vitest'
import { hastaSugerida, idsRenovables, inicioRenovacion, solicitudesPorVencer, sumarDias, textoSolicitud, textoVence } from '@/utils/solicitudesInstitucionales'
import { textoDesignacionesEnFechas } from '@/utils/avisoLicencias'

const HOY = '2026-12-24'
const club = (id, hasta, o = {}) => ({ id, tipo: 'no_designar', id_arbitro: 1, id_arbitro_par: null, club_id: '7', rama: 'F', todas_categorias: 1, id_categoria: null, fecha_desde: '2026-01-01', fecha_hasta: hasta, estado: 'vigente', ...o })

describe('vencimiento de solicitudes institucionales', () => {
  it('avisa las que vencen en 30 días, la más próxima primero', () => {
    const lista = [club(1, '2027-01-23'), club(2, '2026-12-31', { id_arbitro: 2 }), club(3, '2027-01-24', { id_arbitro: 3 }), club(4, '2026-12-01', { id_arbitro: 4, estado: 'cumplida' }), club(5, HOY, { id_arbitro: 5 })]
    expect(solicitudesPorVencer(lista, HOY).map(s => s.id)).toEqual([5, 2, 1])
  })
  it('no avisa ni ofrece renovar las que ya tienen otra igual después', () => {
    const lista = [club(1, '2026-12-31'), club(2, '2027-12-31', { estado: 'creado', fecha_desde: '2027-01-01' })]
    expect(solicitudesPorVencer(lista, HOY)).toEqual([])
    expect([...idsRenovables(lista)]).toEqual([])
    // si la nueva se borró, vuelve a avisar; otra categoría u otro árbitro no cuentan
    expect(solicitudesPorVencer([lista[0], { ...lista[1], estado: 'borrado' }], HOY)).toHaveLength(1)
    expect(solicitudesPorVencer([lista[0], { ...lista[1], todas_categorias: 0, id_categoria: 9 }], HOY)).toHaveLength(1)
  })
  it('la renovación sigue a la anterior o arranca hoy si ya venció', () => {
    expect(inicioRenovacion(club(1, '2026-12-31'), HOY)).toBe('2027-01-01')
    expect(inicioRenovacion(club(1, '2026-10-01'), HOY)).toBe(HOY)
    expect(sumarDias('2026-02-28', 1)).toBe('2026-03-01')
    expect(hastaSugerida([club(1, '2026-10-01')], HOY)).toBe('2026-12-31')
    expect(hastaSugerida([club(1, '2026-10-01'), club(2, '2026-12-31')], HOY)).toBe('2027-12-31')
  })
  it('describe la solicitud y cuándo vence', () => {
    expect(textoSolicitud({ ...club(1, HOY), club: 'Ferro' })).toBe('No a Ferro · Femenina · Todas las categorías')
    expect(textoSolicitud({ tipo: 'no_designar_arbitro', arbitro_par_apellido: 'Paz', arbitro_par_nombre: 'Sol' })).toBe('No con Paz, Sol')
    expect([HOY, '2026-12-25', '2026-12-31', '2026-12-01'].map(f => textoVence(club(1, f), HOY))).toEqual(['Vence hoy', 'Vence mañana', 'Vence el 31/12/2026', 'Venció el 01/12/2026'])
  })
})

describe('aviso de licencia con designaciones', () => {
  const partido = (n) => ({ tipo: 'partido', id: n, detalle: `Árbitro · ${n}`, publicado: true })
  it('distingue sin partidos, con partidos y sin poder consultar', () => {
    expect(textoDesignacionesEnFechas([])).toContain('No tiene partidos')
    expect(textoDesignacionesEnFechas(null)).toContain('No se pudo revisar')
    const texto = textoDesignacionesEnFechas([partido(1), { tipo: 'mini', id: 'mini-1', detalle: '26/12/2026 · PILAR (mini)', publicado: null }, { ...partido(2), publicado: false }])
    expect(texto).toContain('Ya tiene 3 designaciones')
    expect(texto).toContain('• Mini · 26/12/2026 · PILAR\n')
    expect(texto).toContain('• Árbitro · 2 (sin publicar)')
  })
  it('corta las listas largas', () => {
    expect(textoDesignacionesEnFechas(Array.from({ length: 11 }, (_, i) => partido(i)))).toContain('• y 3 más')
  })
})
