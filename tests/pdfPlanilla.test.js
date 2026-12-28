import { describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import { anchosColumnasExcel, crearPlanillaExcel, pintarCabeceraExcel, pintarCeldaExcel } from '@/composables/useExcelPlanilla'
import { armarPdf, elegirHoja, tablaDeHoja } from '@/utils/pdfPlanilla'

describe('PDF de las planillas', () => {
  it('pasa los montos, fechas y textos como se ven en el Excel', async () => {
    const { hoja } = await crearPlanillaExcel('Movimientos')
    hoja.addRow(['Árbitro', 'Monto', 'Cantidad'])
    hoja.addRow(['Pérez, Ana ✓', 1234567.5, 2026])
    hoja.getColumn(2).numFmt = '#,##0.00'
    pintarCabeceraExcel(hoja, 30)
    const t = tablaDeHoja(hoja)
    expect(t.cabecera[0].map(c => c.content)).toEqual(['Árbitro', 'Monto', 'Cantidad'])
    expect(t.filas[0].map(c => c.content)).toEqual(['Pérez, Ana Sí', '1.234.567,50', '2026'])
    expect(t.filas[0][1].styles.halign).toBe('right')
  })

  it('respeta las celdas unidas de la cabecera y los colores', () => {
    const hoja = new ExcelJS.Workbook().addWorksheet('Grupo 1', { views: [{ state: 'frozen', xSplit: 1, ySplit: 2 }] })
    hoja.addRows([['ÁRBITRO', 'ASAMBLEA', '', 'REUNIÓN'], ['', 'TEÓRICO', 'FÍSICO', 'ASISTENCIA'], ['Uno', '80', 'Apto', 'P']])
    hoja.mergeCells(1, 1, 2, 1)
    hoja.mergeCells(1, 2, 1, 3)
    hoja.mergeCells(1, 4, 2, 4)
    pintarCeldaExcel(hoja.getCell(3, 2), 'verde')
    const t = tablaDeHoja(hoja)
    expect(t.cabecera[0].map(c => [c.content, c.colSpan, c.rowSpan])).toEqual([['ÁRBITRO', 1, 2], ['ASAMBLEA', 2, 1], ['REUNIÓN', 1, 2]])
    expect(t.cabecera[1].map(c => c.content)).toEqual(['TEÓRICO', 'FÍSICO'])
    expect(t.filas[0][1].styles.fillColor).toBe('#D1E7DD')
  })

  it('agranda la hoja cuando hay muchas columnas', () => {
    expect(elegirHoja(100)).toMatchObject({ formato: 'a4', orientacion: 'portrait', tamanio: 8 })
    expect(elegirHoja(200)).toMatchObject({ formato: 'a4', orientacion: 'landscape' })
    expect(elegirHoja(400).formato).toBe('a2')
  })

  it('arma varias páginas y también un listado vacío', async () => {
    const { libro, hoja } = await crearPlanillaExcel('Largo')
    hoja.addRow(['Nombre', 'Detalle'])
    for (let i = 0; i < 300; i++) hoja.addRow([`Persona ${i}`, 'x'])
    anchosColumnasExcel(hoja, [30, 20])
    expect((await armarPdf(libro, null, '1/1/2027')).getNumberOfPages()).toBeGreaterThan(3)
    const vacio = new ExcelJS.Workbook()
    vacio.addWorksheet('Licencias')
    expect((await armarPdf(vacio, null, '1/1/2027')).getNumberOfPages()).toBe(1)
  })
})
