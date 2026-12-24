// Excel de mini de la federación: SEDE | EQUIPOS | FEMENINO | MASCULINO | (árbitros, los pone la asociación).
// Cada sede es un bloque de renglones. El horario general va al pie; si una sede tiene otro, está en su columna.
import { MESES } from '@/utils/fechas'
import { normalizarTexto } from '@/utils/texto'

const HORARIO = /(\d{1,2})(?:[.:](\d{2}))?\s*(?:hs?\.?)?\s*a\s*(\d{1,2})(?:[.:](\d{2}))?\s*hs?/i
const dos = (n) => String(n).padStart(2, '0')

export const leerHorario = (texto) => {
  const m = String(texto).match(HORARIO)
  if (!m || Number(m[1]) > 23 || Number(m[3]) > 23) return null
  return { desde: `${dos(m[1])}:${m[2] || '00'}`, hasta: `${dos(m[3])}:${m[4] || '00'}` }
}

// "SABADO 31 de OCTUBRE de 2026" → "2026-10-31"
export const leerFecha = (texto) => {
  const m = normalizarTexto(texto).match(/(\d{1,2}) de ([a-z]+)(?: (?:de|del) (\d{4}))?/)
  const mes = m ? MESES.findIndex(x => normalizarTexto(x) === m[2]) : -1
  if (mes === -1 || !m[3]) return ''
  const fecha = new Date(Number(m[3]), mes, Number(m[1]))
  return fecha.getMonth() === mes ? `${m[3]}-${dos(mes + 1)}-${dos(m[1])}` : ''
}

// Texto de la celda, con sus renglones. En las combinadas, solo la primera (ExcelJS repite el valor en todas)
const textoCrudo = (hoja, fila, columna) => {
  const celda = hoja.getCell(fila, columna)
  if (celda.isMerged && celda.master !== celda) return ''
  const v = celda.value
  if (v instanceof Date) return `${v.getUTCDate()} de ${MESES[v.getUTCMonth()]} de ${v.getUTCFullYear()}`
  if (v && typeof v === 'object') return String(v.richText ? v.richText.map(t => t.text).join('') : v.result ?? v.text ?? '')
  return String(v ?? '')
}
const texto = (...celda) => textoCrudo(...celda).replace(/\s+/g, ' ').trim()

const buscarEncabezado = (hoja) => {
  for (let fila = 1; fila <= Math.min(hoja.rowCount, 40); fila++) {
    const columnas = {}
    for (let c = 1; c <= 12; c++) {
      const t = normalizarTexto(texto(hoja, fila, c))
      if (/^sedes?$/.test(t)) columnas.sede = c
      else if (/^equipos?$/.test(t)) columnas.equipo = c
      else if (/^fem/.test(t)) columnas.femenino = c
      else if (/^masc/.test(t)) columnas.masculino = c
    }
    if (columnas.sede && columnas.equipo) return { fila, ...columnas }
  }
  return null
}

// { fecha, columnaArbitros, sedes: [{ sede, desde, hasta, equipos, filaDesde, filaHasta, nombresArbitros }], sinSede: [texto] }
// Lanza un Error con el motivo si no es el Excel esperado
export const leerExcelMini = (libro) => {
  const hoja = libro.worksheets.find(h => h.state === 'visible' && buscarEncabezado(h))
  if (!hoja) throw new Error('No encontré las columnas SEDE y EQUIPOS. Revisá que sea el Excel de mini.')
  const col = buscarEncabezado(hoja)
  const columnaArbitros = Math.max(col.sede, col.equipo, col.femenino || 0, col.masculino || 0) + 1

  let fecha = ''
  for (let f = 1; f < col.fila && !fecha; f++) {
    for (let c = 1; c <= 12 && !fecha; c++) fecha = leerFecha(texto(hoja, f, c))
  }

  const sedes = []
  const sinSede = []
  let general = null
  let actual = null
  for (let f = col.fila + 1; f <= hoja.rowCount; f++) {
    const enSede = texto(hoja, f, col.sede)
    const equipo = texto(hoja, f, col.equipo)
    const horario = leerHorario(enSede)
    if (!equipo) {
      // Renglón vacío: termina el bloque. Texto sin equipo: notas del pie (ahí está el horario general)
      if (horario) general = horario
      actual = null
      continue
    }
    const femenino = col.femenino ? texto(hoja, f, col.femenino) : ''
    const masculino = col.masculino ? texto(hoja, f, col.masculino) : ''
    if (enSede && !horario) {
      actual = { sede: enSede, desde: '', hasta: '', equipos: [], filaDesde: f, filaHasta: f, nombresArbitros: [] }
      sedes.push(actual)
    }
    if (!actual) {
      sinSede.push([equipo, femenino === masculino ? femenino : ''].filter(Boolean).join(': '))
      continue
    }
    if (horario) Object.assign(actual, horario)
    actual.equipos.push({ nombre: equipo, femenino, masculino })
    actual.filaHasta = f
    actual.nombresArbitros.push(...textoCrudo(hoja, f, columnaArbitros).split(/[\n/;]|\s-\s/).map(n => n.replace(/\s+/g, ' ').trim()).filter(Boolean))
  }
  if (!sedes.length) throw new Error('El Excel no tiene sedes cargadas.')
  sedes.forEach(s => { if (!s.desde && general) Object.assign(s, general) })
  return { fecha, columnaArbitros, sedes, sinSede }
}

const palabras = (t) => normalizarTexto(String(t).replace(/,/g, ' ')).split(' ').filter(Boolean)

// La persona del padrón que corresponde a "Apellido, Nombre"; null si no hay o hay más de una posible
export const buscarPersona = (nombre, padron) => {
  const buscadas = palabras(nombre)
  if (buscadas.length < 2) return null
  const conPalabras = padron.map(a => ({ a, p: palabras(`${a.apellido} ${a.nombre}`) }))
  const exactas = conPalabras.filter(x => x.p.join(' ') === buscadas.join(' '))
  const posibles = exactas.length ? exactas : conPalabras.filter(({ p }) => buscadas.every(b => p.includes(b)) || (p.length > 1 && p.every(x => buscadas.includes(x))))
  return posibles.length === 1 ? posibles[0].a : null
}

const LINEA = { style: 'thin', color: { argb: 'FF000000' } }

// Completa la columna de árbitros del Excel original, sin tocar el resto
export const escribirArbitros = (libro, { sedes, columnaArbitros }) => {
  const hoja = libro.worksheets.find(h => h.state === 'visible' && buscarEncabezado(h))
  if (!hoja) throw new Error('El Excel guardado no tiene el formato esperado.')
  const columna = hoja.getColumn(columnaArbitros)
  columna.width = Math.max(columna.width || 0, 25)
  sedes.filter(s => s.filaDesde).forEach(s => {
    const celda = hoja.getCell(s.filaDesde, columnaArbitros)
    if (!celda.isMerged && s.filaHasta > s.filaDesde) hoja.mergeCells(s.filaDesde, columnaArbitros, s.filaHasta, columnaArbitros)
    celda.master.value = s.arbitros.filter(a => a.rechazo === null).map(a => a.nombre).join('\n') || null
    celda.master.font = { name: 'Calibri', size: 12 }
    celda.master.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    celda.master.border = { top: LINEA, bottom: LINEA, left: LINEA, right: LINEA }
  })
}
