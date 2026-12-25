// Datos comunes de los informes de partido (carga del árbitro, coordinadores y admin)

export const OPCIONES_TORNEO = [
  { valor: 'metropolitano_apertura', etiqueta: 'Metropolitano Apertura' },
  { valor: 'metropolitano_clausura', etiqueta: 'Metropolitano Clausura' },
  { valor: 'super_8', etiqueta: 'Super 8' },
  { valor: 'copa_campeones', etiqueta: 'Copa de Campeones' },
  { valor: 'desarrollo_apertura', etiqueta: 'Torneo Desarrollo Apertura' },
  { valor: 'desarrollo_clausura', etiqueta: 'Torneo Desarrollo Clausura' },
  { valor: 'otros', etiqueta: 'Otros' }
]

export const etiquetaTorneo = (valor) => (OPCIONES_TORNEO.find(t => t.valor === valor) || {}).etiqueta || valor

// Estado del informe: texto y píldora (creado · pendiente · aprobado · desestimado · anulado)
export const etiquetaEstadoInforme = (estado) => {
  const e = (estado || 'creado').toLowerCase()
  if (e === 'aprobado') return 'Aprobado'
  if (e === 'desestimado') return 'Desestimado'
  if (e === 'anulado') return 'Anulado'
  if (e === 'pendiente') return 'Pendiente'
  return 'Creado'
}

export const claseEstadoInforme = (estado) => {
  const e = (estado || 'creado').toLowerCase()
  if (e === 'aprobado') return 'estado-pill estado-aprobado'
  if (e === 'desestimado') return 'estado-pill estado-desestimado'
  if (e === 'anulado') return 'estado-pill estado-anulado'
  if (e === 'pendiente') return 'estado-pill estado-pendiente'
  return 'estado-pill estado-creado'
}

// Pestañas de Informes del panel. "Sin cargar en Larry" es lo que falta hacer después de aprobar
const estadoDe = (inf) => (inf.estado || 'creado').toLowerCase()
export const PESTANAS_INFORMES = [
  { clave: 'todos', etiqueta: 'Todos', cumple: () => true },
  { clave: 'creados', etiqueta: 'Creados', cumple: (inf) => estadoDe(inf) === 'creado' },
  { clave: 'pendientes', etiqueta: 'Pendientes', cumple: (inf) => estadoDe(inf) === 'pendiente' },
  { clave: 'sin_larry', etiqueta: 'Aprobados sin cargar en Larry', cumple: (inf) => estadoDe(inf) === 'aprobado' && !Number(inf.cargado_larry) },
  { clave: 'en_larry', etiqueta: 'Cargados en Larry', cumple: (inf) => !!Number(inf.cargado_larry) },
  { clave: 'desestimados', etiqueta: 'Desestimados', cumple: (inf) => estadoDe(inf) === 'desestimado' },
]

// Pestañas de los informes propios del árbitro
export const PESTANAS_MIS_INFORMES = [
  { clave: 'todos', etiqueta: 'Todos', cumple: () => true },
  { clave: 'creados', etiqueta: 'Creados', cumple: (inf) => estadoDe(inf) === 'creado' },
  { clave: 'pendientes', etiqueta: 'Pendientes', cumple: (inf) => estadoDe(inf) === 'pendiente' },
  { clave: 'aprobados', etiqueta: 'Aprobados', cumple: (inf) => estadoDe(inf) === 'aprobado' },
  { clave: 'desestimados', etiqueta: 'Desestimados', cumple: (inf) => estadoDe(inf) === 'desestimado' },
  { clave: 'anulados', etiqueta: 'Anulados', cumple: (inf) => estadoDe(inf) === 'anulado' },
]

// Un informe se puede editar (y cambiar sus archivos) mientras no fue resuelto
export const informeEditable = (inf) => !!inf && (inf.estado === 'creado' || inf.estado === 'pendiente')
