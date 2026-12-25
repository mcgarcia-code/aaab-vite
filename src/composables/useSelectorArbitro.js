// Lista del selector de árbitros de Partidos: pestañas (menos partidos / orden de mérito por nivel o notas), filtro por grupo
// y quién no puede ese día. El armado de las secciones está en carga-partidos/ordenSelector.js
import { ref, computed, watch } from 'vue'
import { api } from '@/api/api'
import { anioActual } from '@/utils/ordenMerito'
import { partidosPorPersona, seccionesPorPartidos, seccionesPorMerito, nombreGrupo, tipoMeritoDe } from '@/components/panel-admin/designaciones/carga-partidos/ordenSelector'
import { parsearFecha } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'

export const PESTANAS_SELECTOR = [
  { clave: 'partidos', etiqueta: 'Menos partidos', icono: 'bi-sort-numeric-down' },
  { clave: 'merito', etiqueta: 'Orden de mérito', icono: 'bi-bar-chart-steps' }
]

export function useSelectorArbitro({ designaciones, arbitros, arbitrosFiltrados, seleccionArbitro, busquedaArbitro, parejas }) {
  const pestanaSelector = ref('partidos') // queda la última elegida
  const tipoMerito = ref('nivel') // al abrir, según el día del partido
  const grupoSelector = ref('')
  const cargandoSelector = ref(false)
  const errorSelector = ref('')
  const merito = ref(null)
  const disponibles = ref({ impedimentos: {}, notas: {}, dirigidos: null })

  const partido = computed(() => seleccionArbitro.value?.partido || null)
  // El orden de mérito es solo para árbitro 1 y 2
  const conMerito = computed(() => [1, 2].includes(seleccionArbitro.value?.numero))

  // Se espera a tener quién puede antes de mostrar la lista, para que no cambie de lugar al ir a tocar un nombre
  const cargar = async (p) => {
    grupoSelector.value = ''
    errorSelector.value = ''
    disponibles.value = { impedimentos: {}, notas: {}, dirigidos: null }
    tipoMerito.value = tipoMeritoDe(p.fecha)
    cargandoSelector.value = true
    const [resDisponibles, resMerito] = await Promise.all([
      p.idSede
        ? api.get({ entity: 'designaciones_mini', action: 'obtenerImpedimentosMini', payload: { idSede: p.idSede, reemplaza: p.reemplaza } })
        : p.id ? api.get({ entity: 'designaciones', action: 'obtenerImpedimentosPartido', payload: { idPartido: p.id } }) : null,
      merito.value ? null : api.get({ entity: 'designaciones', action: 'obtenerOrdenNivel', payload: {} })
    ])
    if (resMerito?.ok) merito.value = resMerito.payload
    // Si mientras tanto se abrió otro partido, no se pisa
    if (partido.value !== p) return
    if (resDisponibles?.ok) disponibles.value = resDisponibles.payload
    else if (p.id) errorSelector.value = 'No se pudo revisar quién tiene licencia, sanción o no está disponible. Al designar se revisa de nuevo.'
    cargandoSelector.value = false
  }
  watch(partido, (p) => { if (p) cargar(p) })

  const gruposSelector = computed(() => {
    const grupos = new Map(arbitros.value.filter(a => a.id_grupo && a.grupo).map(a => [String(a.id_grupo), nombreGrupo(a)]))
    return [...grupos].map(([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }))
  })

  const seccionesSelector = computed(() => {
    if (!partido.value || cargandoSelector.value) return []
    // Al escribir se busca en todo el padrón, sin importar el grupo elegido
    const lista = grupoSelector.value && !busquedaArbitro.value.trim()
      ? arbitrosFiltrados.value.filter(a => String(a.id_grupo) === grupoSelector.value)
      : arbitrosFiltrados.value
    // minis: las sedes de mini de ese día · partidos: los del día, solo cuando se designa un mini
    const { minis = [], partidos: delDia = [], ...revisado } = disponibles.value
    const datos = { ...revisado, partidos: partidosPorPersona([...designaciones.value, ...delDia, ...minis], partido.value) }
    if (!conMerito.value) datos.dirigidos = null
    if (conMerito.value && pestanaSelector.value === 'merito' && merito.value) {
      return seccionesPorMerito(lista, datos, { merito: merito.value, parejas: parejas.value, anio: anioActual(), tipo: tipoMerito.value })
    }
    return seccionesPorPartidos(lista, datos)
  })

  // Sin los datos del orden de mérito no se ofrece la pestaña
  const pestanasSelector = computed(() => (conMerito.value && merito.value ? PESTANAS_SELECTOR : []))

  // "en diciembre", para los partidos que dirige en el mes
  const mesSelector = computed(() => {
    const fecha = parsearFecha(partido.value?.fecha)
    return fecha ? new Date(fecha).toLocaleDateString('es-AR', { month: 'long' }) : ''
  })
  const asambleaSelector = computed(() => merito.value?.asamblea || '')

  return { pestanaSelector, pestanasSelector, tipoMerito, mesSelector, asambleaSelector, grupoSelector, gruposSelector, seccionesSelector, cargandoSelector, errorSelector, disponibles }
}
