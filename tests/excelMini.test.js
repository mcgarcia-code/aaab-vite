import { describe, it, expect } from 'vitest'
import ExcelJS from 'exceljs'
import { leerFecha, leerHorario, leerExcelMini, buscarPersona, escribirArbitros } from '../src/utils/excelMini'

const armarLibro = ({ conArbitros = true, fecha = 'SABADO 31 de OCTUBRE de 2026' } = {}) => {
  const libro = new ExcelJS.Workbook()
  const h = libro.addWorksheet('Minis')
  h.getCell('B2').value = 'MINIHANDBALL'
  h.getCell('B5').value = fecha
  h.getRow(7).values = ['SEDE', 'EQUIPOS', 'FEMENINO', 'MASCULINO']
  const filas = [
    [9, 'CLUB A', 'CLUB A', 'SI', 'SI'], [10, null, 'CLUB B', 'SI', 'NO'], [11, null, 'CLUB C', 'Invitado', 'NO'],
    [13, 'SEDE DOS', 'CLUB D', 'SI', 'SI'], [14, '10.00 a 12.00 hs', 'CLUB E', 'NO', 'SI'],
    [16, null, 'SIN LUGAR', 'Cesión Pts', 'Cesión Pts']
  ]
  filas.forEach(([f, ...v]) => { h.getRow(f).values = v })
  h.mergeCells('A9:A11')
  if (conArbitros) { h.getCell('E9').value = 'Pérez, Ana'; h.mergeCells('E9:E11') }
  h.getCell('A18').value = 'Cada Institución deberá presentar un mínimo de 5 (cinco) jugadores'
  h.mergeCells('A18:D18')
  h.getCell('A20').value = '10.30 hs a 12.30 hs'
  h.mergeCells('A20:D21')
  return libro
}

describe('Excel de mini', () => {
  it('lee fechas y horarios', () => {
    expect(leerFecha('SABADO 31 de OCTUBRE de 2026')).toBe('2026-10-31')
    expect(leerFecha('Domingo 1 de noviembre del 2026')).toBe('2026-11-01')
    expect(leerFecha('31 de febrero de 2026')).toBe('')
    expect(leerFecha('MINIHANDBALL')).toBe('')
    expect(leerHorario('10.30 hs a 12.30 hs')).toEqual({ desde: '10:30', hasta: '12:30' })
    expect(leerHorario('9 a 11 hs')).toEqual({ desde: '09:00', hasta: '11:00' })
    expect(leerHorario('CI.DE.CO A')).toBeNull()
  })

  it('arma las sedes con su horario, equipos y árbitro', () => {
    const r = leerExcelMini(armarLibro())
    expect(r.fecha).toBe('2026-10-31')
    expect(r.columnaArbitros).toBe(5)
    expect(r.sedes.map(s => [s.sede, s.desde, s.hasta, s.equipos.length, s.filaDesde, s.filaHasta, s.nombresArbitros])).toEqual([
      ['CLUB A', '10:30', '12:30', 3, 9, 11, ['Pérez, Ana']],
      ['SEDE DOS', '10:00', '12:00', 2, 13, 14, []]
    ])
    expect(r.sedes[0].equipos[2]).toEqual({ nombre: 'CLUB C', femenino: 'Invitado', masculino: 'NO' })
    expect(r.sinSede).toEqual(['SIN LUGAR: Cesión Pts'])
  })

  it('avisa si no es el Excel esperado', () => {
    const libro = new ExcelJS.Workbook()
    libro.addWorksheet('Otra').getCell('A1').value = 'Hola'
    expect(() => leerExcelMini(libro)).toThrow('SEDE y EQUIPOS')
  })

  it('reconoce a la persona solo si no hay dudas', () => {
    const padron = [
      { id: 1, apellido: 'Pérez', nombre: 'Ana María' }, { id: 2, apellido: 'Pérez', nombre: 'Ana Laura' },
      { id: 3, apellido: 'DIAZ LAMBERTO', nombre: 'Tiziana Abril' }, { id: 4, apellido: 'Silva', nombre: 'Marco' }
    ]
    expect(buscarPersona('Diaz Lamberto, Tiziana abril', padron).id).toBe(3)
    expect(buscarPersona('Silva, Marco Antonio', padron).id).toBe(4)
    expect(buscarPersona('Perez, Ana', padron)).toBeNull()
    expect(buscarPersona('Silva', padron)).toBeNull()
  })

  it('completa los árbitros y el Excel se puede volver a leer', async () => {
    const libro = armarLibro({ conArbitros: false })
    const sedes = leerExcelMini(libro).sedes.map((s, i) => ({
      ...s, arbitros: i ? [{ nombre: 'Vega, Juan', rechazo: 'no_llego' }] : [{ nombre: 'Ruiz, Leo', rechazo: null }, { nombre: 'Sosa, Mía', rechazo: null }]
    }))
    escribirArbitros(libro, { sedes, columnaArbitros: 5 })
    const copia = new ExcelJS.Workbook()
    await copia.xlsx.load(await libro.xlsx.writeBuffer())
    const h = copia.worksheets[0]
    expect(h.getCell('E9').value).toBe('Ruiz, Leo\nSosa, Mía')
    expect(h.getCell('E11').master.address).toBe('E9')
    expect(h.getCell('E13').value).toBeNull()
    expect(h.getCell('B10').value).toBe('CLUB B')
    expect(leerExcelMini(copia).sedes[0].nombresArbitros).toEqual(['Ruiz, Leo', 'Sosa, Mía'])
  })
})
