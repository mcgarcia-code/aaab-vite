<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">

    <div class="card shadow border-0 mb-4 w-100 mx-auto radio-12 overflow-hidden">

      <!-- ENCABEZADO -->
      <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
        <p class="seccion-descripcion">Devoluciones de tus partidos</p>

        <div class="d-flex flex-wrap gap-2 align-items-center mt-2 mt-md-0">
          <div class="d-flex align-items-center gap-1">
            <label class="text-muted small text-nowrap mb-0">Año:</label>
            <select aria-label="Año" v-model="filtroAnio" class="form-select campo-filtro shadow-none" style="min-width: 110px;">
              <option value="">Todos</option>
              <option v-for="anio in aniosDisponibles" :key="anio" :value="anio">{{ anio }}</option>
            </select>
          </div>
          <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerObservaciones" />
        </div>
      </div>

      <div class="card-body bg-white p-0">

        <!-- SPINNER -->
        <EstadoCargando v-if="cargando" texto="Cargando observaciones" />

        <template v-else>
          <!-- AVISO -->
          <div class="px-3 px-md-4 pt-3">
            <p class="text-muted small mb-0">
              <i class="bi bi-info-circle me-1"></i>
              Solo se muestran los partidos observados con la observación aprobada. Podés ver los comentarios del observador.
            </p>
          </div>

          <!-- SIN DATOS -->
          <EstadoVacio v-if="observacionesFiltradas.length === 0" :error="errorCarga" @reintentar="obtenerObservaciones" icono="bi-clipboard-check"
                       titulo="Sin observaciones en este período"
                       mensaje="No tenés partidos observados aprobados en el período seleccionado." />

          <!-- TARJETAS -->
          <div v-else class="p-3 p-md-4">
            <div class="row g-3">
              <div v-for="obs in observacionesFiltradas" :key="obs.id" class="col-12 col-md-6 col-xl-4">
                <div class="card h-100 shadow-sm border-light-subtle">
                  <div class="card-body p-3 d-flex flex-column">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-2 border-bottom pb-2">
                      <div class="min-w-0">
                        <div class="text-dark fw-bold small mb-1">
                          <i class="bi bi-calendar3 me-1 text-muted"></i>{{ formatearFecha(obs.fecha_partido) }}
                        </div>
                        <div class="text-muted small text-truncate" style="max-width: 220px;">{{ nombreTorneo(obs) || 'Observación' }}</div>
                      </div>
                      <!-- Categorías largas bajan de renglón dentro de la etiqueta -->
                      <span class="badge bg-secondary text-wrap text-end categoria-obs">{{ categoriaObs(obs) }}</span>
                    </div>

                    <div class="text-dark small mb-2 flex-grow-1">
                      <div class="fw-bold">{{ obs.equipo_local }} vs {{ obs.equipo_visitante }}</div>
                      <div class="text-muted mt-1"><i class="bi bi-tag me-1"></i>Categoría: {{ categoriaObs(obs) }}</div>
                      <div class="text-muted mt-1"><i class="bi bi-person-badge me-1"></i>Observador: {{ obs.observador }}</div>
                    </div>

                    <button class="btn btn-sm btn-outline-danger w-100 fw-bold d-flex align-items-center justify-content-center gap-1"
                            @click="verDetalle(obs)" :disabled="cargandoDetalleId === obs.id">
                      <span v-if="cargandoDetalleId === obs.id" class="spinner-border spinner-border-sm"></span>
                      <i v-else class="bi bi-eye texto-16px"></i>
                      Ver detalle
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- ==========================================
         MODAL: DETALLE (sin nota / puntaje)
         ========================================== -->
    <ModalBase :show="mostrarDetalle" @close="cerrarDetalle" titulo="Detalle de la Observación" icono="visibility" colorIcono="bg-secondary text-white" maxWidth="760px">
      <div v-if="detalle" class="text-start">
        <!-- Datos básicos: día, partido, categoría, observador -->
        <div class="bg-light p-3 rounded border mb-3 border-secondary-subtle">
          <p class="m-0 small text-dark"><strong class="text-muted">Día:</strong> {{ formatearFecha(detalle.fecha_partido) }}</p>
          <p class="m-0 small text-dark mt-1"><strong class="text-muted">Competencia:</strong> {{ nombreTorneo(detalle) || '-' }}</p>
          <p class="m-0 small text-dark mt-1"><strong class="text-muted">Categoría:</strong> {{ categoriaObs(detalle) }}</p>
          <p class="m-0 small text-dark mt-1"><strong class="text-muted">Partido:</strong> {{ detalle.equipo_local }} vs {{ detalle.equipo_visitante }}</p>
          <p class="m-0 small text-dark mt-1"><strong class="text-muted">Observador:</strong> {{ detalle.observador }}</p>
          <FechasObservacion class="mt-1" :cargada="detalle.creado_en" :aprobada="detalle.aprobada_el" :estado="detalle.estado" />
        </div>

        <!-- Solapas: Comentarios y Recortes (clips de video del observador) -->
        <PestanasSeccion
          v-if="pestanasDetalle.length > 1"
          v-model="solapa"
          class="mb-2"
          :pestanas="pestanasDetalle"
        />

        <div v-if="OBSERVACIONES_CON_CLIPS && solapa === 'recortes'" class="border rounded p-3">
          <ClipsObservacion :id-evaluacion="detalle.id" />
        </div>
        <!-- Estadísticas: el análisis de AAAB TV vinculado a la observación -->
        <div v-if="OBSERVACIONES_CON_ESTADISTICAS && solapa === 'estadisticas'" class="border rounded p-3">
          <EstadisticasObservacion :id-evaluacion="detalle.id" :observador="detalle.observador || ''" />
        </div>

        <!-- Comentarios (Comment sheet). El árbitro NO ve puntajes ni valoraciones. -->
        <div v-show="solapa === 'comentarios'" class="border rounded p-3">

          <!-- Comentario por categoría -->
          <div v-if="comentariosCategoria.length">
            <div v-for="(c, idx) in comentariosCategoria" :key="'com-' + idx" class="mb-3">
              <div class="fw-bold small text-dark">{{ c.categoria }}</div>
              <div class="small text-muted texto-pre-line">{{ c.comentario }}</div>
            </div>
          </div>

          <!-- Prioridades de mejora -->
          <div v-if="detalle.prioridad_mejora_1 || detalle.prioridad_mejora_2 || detalle.prioridad_mejora_resto" class="mt-2 pt-2 border-top">
            <div class="fw-bold small text-dark mb-1">Prioridades de mejora</div>
            <div v-if="detalle.prioridad_mejora_1" class="small text-muted mb-1"><strong>1.</strong> {{ detalle.prioridad_mejora_1 }}</div>
            <div v-if="detalle.prioridad_mejora_2" class="small text-muted mb-1"><strong>2.</strong> {{ detalle.prioridad_mejora_2 }}</div>
            <div v-if="detalle.prioridad_mejora_resto" class="small text-muted mb-1 texto-pre-line">{{ detalle.prioridad_mejora_resto }}</div>
          </div>

          <!-- Influencia en el resultado -->
          <div v-if="detalle.influencia_resultado_comentarios" class="mt-2 pt-2 border-top">
            <div class="fw-bold small text-dark mb-1">Influencia en el resultado</div>
            <div class="small text-muted texto-pre-line">{{ detalle.influencia_resultado_comentarios }}</div>
          </div>

          <div v-if="!tieneComentarios" class="text-center py-3 text-muted small">
            El observador no dejó comentarios en esta observación.
          </div>
        </div>

        <!-- Acciones (mobile-first) -->
        <div class="d-flex mt-4">
          <button @click="cerrarDetalle" class="btn btn-light border rounded-pill px-4 fw-bold w-100">Cerrar</button>
        </div>
      </div>
      <EstadoCargando v-else texto="Cargando observación" />
    </ModalBase>

  </div>
</template>

<script setup>
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { anioActual, conAnioActual } from '@/utils/anios'
import { ref, computed, onMounted, inject } from 'vue'
import FechasObservacion from '@/components/observaciones/FechasObservacion.vue'
import { categoriaObs, nombreDeTorneo } from '@/utils/observaciones'
import { fechaArg } from '@/utils/fechas'
import { api } from '@/api/api'
import { auth } from '@/api/auth'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ClipsObservacion from '@/components/observaciones/ClipsObservacion.vue'
import { OBSERVACIONES_CON_CLIPS } from '@/api/observacionesClips'
import EstadisticasObservacion from '@/components/observaciones/EstadisticasObservacion.vue'
import { OBSERVACIONES_CON_ESTADISTICAS } from '@/api/observacionesEstadisticas'

const toast = inject('toast')

useHead({
  title: 'Mis Observaciones | AAAB',
  meta: [{ name: 'description', content: 'Observaciones aprobadas de tus partidos.' }]
})

const observaciones = ref([])
const cargando = ref(false)
const filtroAnio = ref(anioActual())

// Torneos: se resuelve id -> nombre (reemplaza la competencia que venía del Excel)
const torneos = ref([])

const obtenerTorneos = async () => {
  try {
    const res = await api.getCacheado({ entity: 'observaciones', action: 'obtenerTorneos' })
    if ((res.ok || res.success) && Array.isArray(res.payload)) torneos.value = res.payload
  } catch (error) {
    console.error('Error pidiendo torneos:', error)
  }
}

// Devuelve el nombre del torneo a partir del id guardado en la observación.
// Cadena vacía si no hay match, para respetar el fallback ('Observación') de la tarjeta.
const nombreTorneo = (o) => nombreDeTorneo(torneos.value, o, '')

const formatearFecha = (fecha) => fechaArg(fecha, 'S/F')

// Categoría del partido con fallback a la categoría de edad del Excel.

const aniosDisponibles = computed(() => {
  const set = new Set()
  observaciones.value.forEach(o => {
    const anio = (o.fecha_partido || '').substring(0, 4)
    if (anio) set.add(anio)
  })
  return conAnioActual(set)
})

// El backend (obtenerRendimientoArbitro) ya devuelve SOLO las observaciones aprobadas
// del árbitro, y no incluye la columna `estado`. Por eso acá solo filtramos por año.
const observacionesFiltradas = computed(() =>
  filtroAnio.value
    ? observaciones.value.filter(o => (o.fecha_partido || '').substring(0, 4) === filtroAnio.value)
    : observaciones.value
)

// -------------------- DETALLE --------------------
const mostrarDetalle = ref(false)
const detalle = ref(null)
const cargandoDetalleId = ref(null)

const comentariosCategoria = computed(() => {
  if (!detalle.value || !Array.isArray(detalle.value.items)) return []
  return detalle.value.items
    .filter(it => it.tipo === 'categoria' && it.comentario)
    .map(it => ({ categoria: it.categoria, comentario: it.comentario }))
})

const tieneComentarios = computed(() => {
  if (!detalle.value) return false
  return comentariosCategoria.value.length > 0
    || !!detalle.value.prioridad_mejora_1
    || !!detalle.value.prioridad_mejora_2
    || !!detalle.value.prioridad_mejora_resto
    || !!detalle.value.influencia_resultado_comentarios
})

// Solapa del detalle: comentarios o recortes (los clips de video)
const solapa = ref('comentarios')
// Solapas del detalle, iguales a las de Mis observaciones. El árbitro no ve puntajes.
const pestanasDetalle = [
  { clave: 'comentarios', etiqueta: 'Comentarios', icono: 'bi-chat-left-text' },
  ...(OBSERVACIONES_CON_CLIPS ? [{ clave: 'recortes', etiqueta: 'Recortes', icono: 'bi-camera-video' }] : []),
  ...(OBSERVACIONES_CON_ESTADISTICAS ? [{ clave: 'estadisticas', etiqueta: 'Estadísticas', icono: 'bi-clipboard-data' }] : [])
]

const verDetalle = async (obs) => {
  cargandoDetalleId.value = obs.id
  detalle.value = null
  solapa.value = 'comentarios'
  try {
    const res = await api.get({ entity: 'observaciones', action: 'obtenerEvaluacion', payload: { id: obs.id } })
    if ((res.ok || res.success) && res.payload) {
      // Resguardo en cliente: el árbitro observado NO ve ninguna nota.
      // El backend ya recorta el puntaje; acá quitamos puntaje y valoración de los ítems,
      // y cualquier puntaje/promedio de la cabecera. Solo quedan los comentarios.
      const limpio = { ...obs, ...res.payload }
      if (Array.isArray(limpio.items)) {
        limpio.items = limpio.items.map(it => {
          const copia = { ...it }
          delete copia.puntaje
          delete copia.valoracion
          return copia
        })
      }
      delete limpio.puntaje_final
      delete limpio.promedio_categorias
      detalle.value = limpio
      mostrarDetalle.value = true
    } else {
      toast({ titulo: 'Error', mensaje: 'No se pudo cargar el detalle.', tipo: 'danger' })
    }
  } catch (e) {
    console.error('verDetalle:', e)
    toast({ titulo: 'Error', mensaje: 'Fallo al cargar el detalle.', tipo: 'danger' })
  } finally {
    cargandoDetalleId.value = null
  }
}

const cerrarDetalle = () => {
  mostrarDetalle.value = false
  detalle.value = null
}

// -------------------- CARGA --------------------
const errorCarga = ref(false)
const obtenerObservaciones = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const idArbitro = auth.user?.id ?? auth.usuario?.id ?? null
    const res = await api.get({
      entity: 'observaciones',
      action: 'obtenerRendimientoArbitro',
      payload: idArbitro ? { idArbitro } : {}
    })
    observaciones.value = ((res.ok || res.success) && Array.isArray(res.payload)) ? res.payload : []
    errorCarga.value = !(res.ok || res.success)
  } catch (error) {
    console.error('Error al obtener observaciones:', error)
    errorCarga.value = true
    observaciones.value = []
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  obtenerObservaciones()
  obtenerTorneos()
})
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.categoria-obs { max-width: 60%; line-height: 1.25; }
</style>
