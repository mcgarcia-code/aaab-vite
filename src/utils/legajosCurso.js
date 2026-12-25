import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'
import { textoDtClubes } from '@/composables/useCursoArbitro'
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

export const coincideFiltrosCurso = (l, filtros) => Object.entries(filtros).every(([campo, valor]) => {
  if (!valor) return true
  if (EXACTOS.has(campo)) return String(l[campo] ?? '') === String(valor)
  return (l._buscar[campo] ?? normalizarTexto(l[campo])).includes(normalizarTexto(valor))
})
