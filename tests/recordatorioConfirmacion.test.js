import { describe, it, expect } from 'vitest'
import { mensajeRecordatorio, textoHace } from '@/utils/recordatorioConfirmacion'
import { seccionesPorPartidos } from '@/components/panel-admin/designaciones/carga-partidos/ordenSelector'

describe('recordatorio a quienes no confirmaron', () => {
  it('arma el mensaje de WhatsApp en singular y plural', () => {
    const una = mensajeRecordatorio({ nombre: 'Ana', designaciones: [{ detalle: 'Árbitro · A vs. B' }] }, 'https://x/panel')
    expect(una).toContain('Hola Ana, te falta confirmar esta designación:\n• Árbitro · A vs. B')
    expect(una).toContain('https://x/panel')
    expect(mensajeRecordatorio({ nombre: 'Ana', designaciones: [{ detalle: 'A' }, { detalle: 'B' }] }, 'x')).toContain('estas designaciones:\n• A\n• B')
  })
  it('dice hace cuánto se le recordó', () => {
    expect([0, 45, 60, 1439, 1440, 3000].map(textoHace)).toEqual(['recién', 'hace 45 min', 'hace 1 h', 'hace 23 h', 'hace 1 día', 'hace 2 días'])
  })
})

describe('rechazos del mes en el selector', () => {
  const datos = { partidos: {}, impedimentos: {}, notas: {}, dirigidos: {} }
  it('los lleva a la fila y no falla si el servidor no los manda', () => {
    const arbitros = [{ id: 1, apellido: 'A' }, { id: 2, apellido: 'B' }]
    const [con] = seccionesPorPartidos(arbitros, { ...datos, rechazos: { 1: { total: 2, injustificados: 1 } } })
    expect(con.filas.map(f => f.rechazos)).toEqual([{ total: 2, injustificados: 1 }, null])
    expect(seccionesPorPartidos(arbitros, datos)[0].filas[0].rechazos).toBe(null)
  })
})
