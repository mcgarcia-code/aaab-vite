import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'
import { textoDtClubes, MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { soloNumeros } from '@/utils/cuit'

const FECHAS = ['fecha_nacimiento', 'fecha_registro', 'fecha_estado']
const EXACTOS = new Set(['modalidad_curso', 'genero', 'es_jugador', 'es_dt'])

// general y numeros: los usa coincideBusqueda (utils/legajos)
export const camposBuscablesCurso = (l) => ({
  general: [l.apellido, l.nombre, l.apellido, l.email, l.usuario].map(normalizarTexto).join(' '),
  numeros: [soloNumeros(l.dni), soloNumeros(l.celular)].join(' '),
  dt_detalle: normalizarTexto(textoDtClubes(l.dt_clubes)),
  ...Object.fromEntries(FECHAS.map(f => [f, l[f] ? `${fechaArg(l[f])} ${l[f]}` : ''])),
})

// Dados de alta agrupados por curso y año: [{ clave, etiqueta, alumnos }]
export const cursosConAlta = (legajos) => {
  const grupos = {}
  for (const l of legajos) {
    const clave = `${l.modalidad_curso}-${l.anio_curso}`
    grupos[clave] ??= { clave, etiqueta: `${MODALIDADES_CURSO[l.modalidad_curso]?.etiqueta || 'Curso'} ${l.anio_curso}`, alumnos: [] }
    grupos[clave].alumnos.push(l)
  }
  return Object.values(grupos)
}

export const coincideFiltrosCurso = (l, filtros) => Object.entries(filtros).every(([campo, valor]) => {
  if (!valor) return true
  if (EXACTOS.has(campo)) return String(l[campo] ?? '') === String(valor)
  return (l._buscar[campo] ?? normalizarTexto(l[campo])).includes(normalizarTexto(valor))
})
