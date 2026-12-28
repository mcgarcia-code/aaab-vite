// PDF de una planilla: toma el mismo libro que se arma para el Excel y lo pasa a tablas, con el logo de la AAAB.
// Se escribe como texto (no como imagen): soporta listados largos y se puede buscar adentro.

const MARGEN = 10
const MM_POR_LETRA = 0.19 // ancho de una letra por cada punto de tamaño
const LETRA = { ideal: 8, minima: 6 }
const MAXIMO_LETRAS = 40 // de ahí en más, el texto baja de renglón
// Se usa la primera hoja donde entran todas las columnas con letra legible
const HOJAS = [
  { formato: 'a4', orientacion: 'portrait', ancho: 210 },
  { formato: 'a4', orientacion: 'landscape', ancho: 297 },
  { formato: 'a3', orientacion: 'landscape', ancho: 420 },
  { formato: 'a2', orientacion: 'landscape', ancho: 594 },
  { formato: 'a1', orientacion: 'landscape', ancho: 841 },
  { formato: 'a0', orientacion: 'landscape', ancho: 1189 }
]

const color = (argb) => (/^[0-9a-f]{8}$/i.test(argb || '') ? `#${argb.slice(2)}` : null)

// La letra del PDF no tiene emojis ni algunos símbolos
const limpiar = (texto) => String(texto)
  .replace(/[\u2713\u2714\u2705]/g, 'Sí').replace(/[\u2717\u2718\u274C]/g, 'No').replace(/\u2192/g, '->').replace(/\u2212/g, '-')
  .replace(/[\u00A0\u202F\u2009]/g, ' ')
  .replace(/[^\n\u0020-\u007E\u00A1-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u20AC]/gu, '')

export const textoCelda = (celda) => {
  let v = celda.value
  if (v && typeof v === 'object' && !(v instanceof Date)) v = v.result ?? v.text ?? v.richText?.map(r => r.text).join('') ?? ''
  if (v === null || v === undefined) return ''
  if (v instanceof Date) return v.toLocaleDateString('es-AR', { timeZone: 'UTC' })
  if (typeof v === 'number') {
    const decimales = /0\.00/.test(celda.numFmt || '') ? 2 : 0
    return v.toLocaleString('es-AR', decimales
      ? { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: /#,##/.test(celda.numFmt) }
      : { maximumFractionDigits: 2, useGrouping: false })
  }
  return limpiar(v)
}

// Cada hoja del libro: filas de celdas, cuántas son de cabecera y el ancho de cada columna en letras
export const tablaDeHoja = (hoja) => {
  const columnas = hoja.columnCount
  const cabeceras = Math.max(1, hoja.views?.[0]?.ySplit || 1)
  const filas = []
  const anchos = Array(columnas).fill(4)
  for (let n = 1; n <= hoja.rowCount; n++) {
    const fila = []
    for (let c = 1; c <= columnas; c++) {
      const celda = hoja.getCell(n, c)
      const unida = celda.isMerged
      if (unida && celda.master !== celda) continue
      let colSpan = 1
      let rowSpan = 1
      if (unida) {
        while (c + colSpan <= columnas && hoja.getCell(n, c + colSpan).master === celda) colSpan++
        while (n + rowSpan <= hoja.rowCount && hoja.getCell(n + rowSpan, c).master === celda) rowSpan++
      }
      const texto = textoCelda(celda)
      if (colSpan === 1) {
        // La cabecera puede bajar de renglón entre palabras; los datos, desde el máximo
        const esCabecera = n <= cabeceras
        const partes = texto.split(esCabecera ? /\s+/ : '\n')
        // La negrita y las mayúsculas ocupan más
        const ancho = (p) => p.length * (p.length > 3 && p === p.toUpperCase() && /[A-Z]/.test(p) ? 1.25 : 1) * (esCabecera ? 1.15 : 1)
        anchos[c - 1] = Math.max(anchos[c - 1], ...partes.map(p => Math.min(ancho(p), MAXIMO_LETRAS) + 2))
      }
      const relleno = celda.fill?.type === 'pattern' ? color(celda.fill.fgColor?.argb) : null
      const letra = color(celda.font?.color?.argb)
      fila.push({
        content: texto, colSpan, rowSpan,
        styles: {
          ...(relleno && { fillColor: relleno }), ...(letra && { textColor: letra }),
          fontStyle: n <= cabeceras || celda.font?.bold ? 'bold' : 'normal',
          halign: n <= cabeceras ? 'center' : typeof celda.value === 'number' ? 'right' : celda.alignment?.horizontal || 'left'
        }
      })
    }
    filas.push(fila)
  }
  return { titulo: hoja.name.replace(/_/g, ' '), cabecera: filas.slice(0, cabeceras), filas: filas.slice(cabeceras), anchos }
}

export const elegirHoja = (letras) => {
  const necesita = (punto) => letras * MM_POR_LETRA * punto
  const entra = (h, punto) => necesita(punto) <= h.ancho - MARGEN * 2
  const hoja = HOJAS.find((h, i) => entra(h, i === 0 ? LETRA.ideal : LETRA.minima)) || HOJAS.at(-1)
  const tamanio = Math.min(LETRA.ideal, Math.max(4, (hoja.ancho - MARGEN * 2) / (letras * MM_POR_LETRA)))
  return { ...hoja, tamanio }
}

// logo: { datos, proporcion } (ancho / alto) · fecha: texto para el encabezado
export const armarPdf = async (libro, logo, fecha) => {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const tablas = libro.worksheets.map(tablaDeHoja)
  const conDatos = tablas.filter(t => t.filas.length)
  const lista = conDatos.length ? conDatos : tablas.slice(0, 1)
  let doc = null

  lista.forEach(t => {
    const letras = t.anchos.reduce((a, b) => a + b, 0)
    const hoja = elegirHoja(letras)
    if (doc) doc.addPage(hoja.formato, hoja.orientacion)
    else doc = new jsPDF({ orientation: hoja.orientacion, format: hoja.formato, unit: 'mm', compress: true })

    const util = doc.internal.pageSize.getWidth() - MARGEN * 2
    const anchoLogo = logo ? 14 * logo.proporcion : 0
    if (logo) doc.addImage(logo.datos, 'PNG', MARGEN, 8, anchoLogo, 14, 'logo', 'FAST')
    const x = MARGEN + (logo ? anchoLogo + 4 : 0)
    doc.setFont('helvetica', 'bold').setFontSize(14).setTextColor('#dc2626').text(limpiar(t.titulo), x, 14)
    doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor('#475569').text(`Asociación Argentina de Árbitros de Balonmano · ${fecha}`, x, 19.5)
    doc.setDrawColor('#dc2626').setLineWidth(0.6).line(MARGEN, 25, MARGEN + util, 25)

    if (!t.filas.length) {
      doc.setFontSize(10).text('No hay datos para mostrar.', MARGEN, 33)
      return
    }
    autoTable(doc, {
      startY: 29,
      margin: { top: 12, right: MARGEN, bottom: 14, left: MARGEN },
      head: t.cabecera,
      body: t.filas,
      theme: 'grid',
      rowPageBreak: 'avoid',
      styles: { font: 'helvetica', fontSize: hoja.tamanio, cellPadding: 1.2, overflow: 'linebreak', valign: 'middle', textColor: '#212529', lineColor: '#d4d4d8', lineWidth: 0.1 },
      headStyles: { fillColor: '#f1f3f5', textColor: '#212529' },
      columnStyles: Object.fromEntries(t.anchos.map((a, i) => [i, { cellWidth: util * a / letras }]))
    })
  })

  const paginas = doc.getNumberOfPages()
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p)
    const { width, height } = doc.internal.pageSize
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor('#64748b').text(`Página ${p} de ${paginas}`, width - MARGEN, height - 6, { align: 'right' })
  }
  return doc
}

// El logo, achicado para que el archivo no pese
const cargarLogo = async () => {
  const { default: url } = await import('@/assets/fotos/logo.png')
  const imagen = new Image()
  imagen.src = url
  await imagen.decode()
  const proporcion = imagen.naturalWidth / imagen.naturalHeight
  const lienzo = document.createElement('canvas')
  lienzo.height = 240
  lienzo.width = Math.round(240 * proporcion)
  lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
  return { datos: lienzo.toDataURL('image/png'), proporcion }
}

export const descargarLibroPdf = async (libro, nombreArchivo) => {
  const doc = await armarPdf(libro, await cargarLogo(), new Date().toLocaleDateString('es-AR'))
  doc.save(nombreArchivo)
}
