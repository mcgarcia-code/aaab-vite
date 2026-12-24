import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

// Campos que se normalizan una sola vez al cargar, para no hacerlo en cada tecla
const CAMPOS_TEXTO = [
  'apellido', 'nombre', 'dni', 'email', 'celular', 'direccion', 'zona',
  'localidad', 'provincia', 'movilidad', 'genero',
  'telefonocontacto', 'parentescocontacto', 'donde_juega', 'categoria_handball',
  'observaciones', 'juega_handball', 'grupo', 'subgrupo',
  'tiene_familiares', 'familiares_texto',
  'ex_jugador', 'club_ex_jugador', 'identifica_club', 'clubes_identifica_texto',
  'disponibilidad_sabado', 'disponibilidad_sabado_desde', 'disponibilidad_sabado_hasta',
  'disponibilidad_domingo', 'disponibilidad_domingo_desde', 'disponibilidad_domingo_hasta',
]
const CAMPOS_FECHA = ['fecha_nacimiento', 'fecha_ingreso']

// Salen de un select: comparación exacta, para que "1" no encuentre "10"
const CAMPOS_EXACTOS = new Set([
  'grupo', 'subgrupo', 'genero', 'provincia', 'localidad', 'juega_handball', 'tiene_familiares', 'ex_jugador', 'identifica_club',
  'disponibilidad_sabado', 'disponibilidad_domingo',
])

const soloNumeros = (texto) => String(texto ?? '').replace(/\D/g, '')

export const camposBuscables = (a) => {
  const buscar = {}
  for (const campo of CAMPOS_TEXTO) buscar[campo] = normalizarTexto(a[campo])
  // Las fechas se buscan como se leen (15/03/2020) o como se guardan (2020-03-15)
  for (const campo of CAMPOS_FECHA) buscar[campo] = a[campo] ? `${fechaArg(a[campo])} ${a[campo]}` : ''
  buscar.general = [a.apellido, a.nombre, a.apellido, a.email, a.grupo, a.subgrupo].map(normalizarTexto).join(' ')
  buscar.numeros = [soloNumeros(a.dni), soloNumeros(a.celular)].join(' ')
  return buscar
}

// Todas las palabras tienen que estar; los números se buscan en el DNI y el celular, con o sin puntos y guiones
export const coincideBusqueda = (a, busqueda) => {
  const palabras = normalizarTexto(busqueda).replace(/,/g, ' ').split(/\s+/).filter(Boolean)
  if (!palabras.length) return true
  const numero = soloNumeros(busqueda)
  if (numero && /^[\d\s.()+-]+$/.test(busqueda) && a._buscar.numeros.includes(numero)) return true
  return palabras.every(p => a._buscar.general.includes(p) || (/^[\d.-]+$/.test(p) && soloNumeros(p) && a._buscar.numeros.includes(soloNumeros(p))))
}

export const coincideFiltros = (a, filtros) => Object.entries(filtros).every(([campo, valor]) => {
  if (valor === '' || valor === null || valor === undefined) return true
  if (campo === 'rol') return a.rol == valor
  if (campo === 'es_activo') return (valor === 'SI') === (a.es_activo == 1)
  if (campo === 'apto_medico') return (valor === 'SI') === !!a.apto_medico
  const texto = a._buscar[campo] || ''
  const buscado = normalizarTexto(valor)
  return CAMPOS_EXACTOS.has(campo) ? texto === buscado : texto.includes(buscado)
})

// "2026-12-27 al 2026-12-30,2027-01-02" -> [{ desde, hasta }] (lo que manda arbitros/getArbitros: de hoy a 9 días)
const periodos = (texto) => String(texto || '').split(',').filter(Boolean).map(p => {
  const [desde, hasta] = p.split(' al ').map(f => f.trim().slice(0, 10))
  return { desde, hasta: hasta || desde }
})
const diaMes = (fecha) => fechaArg(fecha).slice(0, 5)

const licenciaDe = (a, hoy) => {
  if (Number(a.licencia_indeterminada) > 0) {
    return Number(a.licencia_indeterminada_pide_anular) > 0 ? 'Pidió volver a dirigir' : 'Licencia indeterminada'
  }
  const lista = periodos(a.fecha_licencia_aprobada)
  if (!lista.length) return ''
  const actual = lista.find(p => p.desde <= hoy && p.hasta >= hoy)
  if (!actual) return `Licencia desde el ${diaMes(lista[0].desde)}`
  return actual.hasta === hoy ? 'Licencia hoy' : `Licencia hasta el ${diaMes(actual.hasta)}`
}

// Lo más importante primero: baja del usuario, inactivo, licencia
export const estadoLegajo = (a, hoy = hoyISO()) => {
  if (a.baja_temporal_desde) return { texto: 'Baja temporal', clase: 'estado-rojo' }
  if (a.es_activo != 1) return { texto: 'Inactivo', clase: 'estado-gris' }
  const licencia = licenciaDe(a, hoy)
  return licencia ? { texto: licencia, clase: 'estado-ambar' } : { texto: 'Activo', clase: 'estado-verde' }
}

export const estadoApto = (a) => {
  if (a.apto_medico) return { texto: 'Aprobado', clase: 'estado-verde' }
  if (Number(a.apto_en_revision) > 0) return { texto: 'En revisión', clase: 'estado-ambar' }
  return { texto: 'Sin apto', clase: 'estado-rojo' }
}

export const FILTROS_RAPIDOS = [
  { clave: 'todos', etiqueta: 'Todos', cumple: () => true },
  { clave: 'sin_apto', etiqueta: 'Sin apto', cumple: (a) => a.es_activo == 1 && !a.baja_temporal_desde && !a.apto_medico && !Number(a.apto_en_revision) },
  { clave: 'licencia', etiqueta: 'Con licencia', cumple: (a, hoy) => !!licenciaDe(a, hoy) },
  { clave: 'baja', etiqueta: 'Baja temporal', cumple: (a) => !!a.baja_temporal_desde },
  { clave: 'inactivos', etiqueta: 'Inactivos', cumple: (a) => a.es_activo != 1 },
]

export const nombreRol = (rol) => ({ 0: 'Ninguno', 1: 'Árbitro', 2: 'Observador', 4: 'Coordinador' })[rol] || 'Desconocido'
export const nombreGrupo = (a) => [a.grupo, a.subgrupo].filter(Boolean).join(' ')
export const iniciales = (a) => `${String(a.nombre || '').trim()[0] || ''}${String(a.apellido || '').trim()[0] || ''}`.toUpperCase()

export const textoDisponibilidad = (a, dia) => {
  const valor = String(a[`disponibilidad_${dia}`] || '').toUpperCase()
  if (valor === 'NO') return 'No disponible'
  const desde = String(a[`disponibilidad_${dia}_desde`] || '').slice(0, 5)
  const hasta = String(a[`disponibilidad_${dia}_hasta`] || '').slice(0, 5)
  if (valor !== 'FT' && desde && hasta) return `${desde} a ${hasta}`
  return { FT: 'Todo el día', OTROS: 'Otros' }[valor] || valor
}
