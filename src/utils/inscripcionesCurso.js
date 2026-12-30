import { MESES } from '@/utils/fechas'

// Apertura y cierre de las inscripciones de cada curso. Las fechas se cargan en el Tablero del curso.
// Cada curso: { anio, abre, cierra, estado }, con estado sin_fechas | proxima | abierta | cerrada (lo calcula el servidor)

// Enlace de inscripción de cada curso
export const RUTA_INSCRIPCION = {
  anual: '/registro-curso-anual',
  intensivo: '/registro-curso-intensivo',
}

export const ESTADOS_INSCRIPCION = {
  sin_fechas: { etiqueta: 'Sin fechas', clase: 'estado-gris' },
  proxima: { etiqueta: 'Todavía no abre', clase: 'estado-ambar' },
  abierta: { etiqueta: 'Abierta', clase: 'estado-verde' },
  cerrada: { etiqueta: 'Cerrada', clase: 'estado-rojo' },
}

// "2027-02-05" -> "5 de febrero de 2027"
export const fechaLarga = (iso) => {
  const [anio, mes, dia] = String(iso || '').slice(0, 10).split('-').map(Number)
  return anio && mes && dia ? `${dia} de ${MESES[mes - 1].toLowerCase()} de ${anio}` : ''
}

export const textoInscripcion = (i) => {
  if (i?.estado === 'abierta') return `Inscripciones abiertas hasta el ${fechaLarga(i.cierra)}`
  if (i?.estado === 'proxima') return `Las inscripciones abren el ${fechaLarga(i.abre)}`
  if (i?.estado === 'cerrada') return `Las inscripciones cerraron el ${fechaLarga(i.cierra)}`
  return 'Fechas de inscripción a confirmar'
}

// Devuelve el mensaje de error, o '' si está bien. Las dos fechas vacías borran la configuración.
export const validarFechasInscripcion = ({ anio, abre, cierra }) => {
  if (!abre && !cierra) return ''
  if (!abre || !cierra) return 'Completá las dos fechas, o dejá las dos vacías si todavía no están definidas.'
  if (cierra < abre) return 'El cierre no puede ser anterior a la apertura.'
  if (abre < `${Number(anio) - 1}-01-01` || cierra > `${anio}-12-31`) return `Las fechas no corresponden al curso ${anio}.`
  return ''
}
