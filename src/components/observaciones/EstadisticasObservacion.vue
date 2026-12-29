<template>
  <div>
    <EstadoCargando v-if="cargando && !datos" texto="Cargando estadísticas" />

    <EstadoVacio v-else-if="error" icono="bi-exclamation-circle" titulo="No se pudieron cargar las estadísticas" :mensaje="error">
      <button type="button" class="btn btn-sm btn-light border fw-bold mt-2" @click="cargar">Reintentar</button>
    </EstadoVacio>

    <template v-else-if="datos">
      <p v-if="gestiona && !datos.editable" class="small text-muted mb-3">
        <i class="bi bi-lock" aria-hidden="true"></i> La observación ya no está pendiente: las estadísticas no se pueden cambiar.
      </p>

      <!-- Con un análisis vinculado -->
      <template v-if="analisis">
        <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
          <div class="small">
            <div class="fw-bold text-dark">{{ analisis.partido || 'Partido' }}</div>
            <div class="text-muted">
              Análisis de AAAB TV<template v-if="analisis.fecha"> · {{ fechaArg(analisis.fecha) }}</template>
              · {{ estadisticas.situaciones.length }} {{ estadisticas.situaciones.length === 1 ? 'situación' : 'situaciones' }}
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-outline-dark rounded-pill fw-bold ms-auto d-flex align-items-center gap-1"
                  :disabled="generando || !estadisticas.situaciones.length" @click="descargarPdf">
            <span v-if="generando" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
            <i v-else class="bi bi-file-earmark-pdf" aria-hidden="true"></i>
            Descargar PDF
          </button>
        </div>

        <!-- Acá se ven el resumen y las situaciones comentadas; el detalle completo está en el PDF -->
        <div v-if="estadisticas.situaciones.length" class="alert alert-info d-flex align-items-start gap-2 small py-2 px-3 mb-3" role="note">
          <i class="bi bi-file-earmark-pdf fs-6" aria-hidden="true"></i>
          <span>
            <strong>Descargá el PDF</strong> para ver cada situación numerada con su decisión (correcta o incorrecta),
            la sanción aplicada y la que correspondía. Acá se muestran el resumen y solo las situaciones con comentario.
          </span>
        </div>

        <ResumenClips v-if="estadisticas.situaciones.length" :clips="estadisticas.situaciones" titulo="Estadísticas del partido"
                      icono="bi-clipboard-data" con-tramos solo-lectura unidad="situación" unidades="situaciones" />
        <EstadoVacio v-else icono="bi-clipboard" titulo="Sin situaciones" mensaje="El análisis vinculado no tiene situaciones marcadas." />

        <!-- Comentarios que dejó el observador en cada situación -->
        <section v-if="comentadas.length" class="card card-body shadow-sm border-light-subtle rounded-3 p-3" aria-label="Comentarios de las situaciones">
          <h2 class="h6 fw-bold mb-3 d-flex align-items-center gap-2">
            <i class="bi bi-chat-left-text text-danger" aria-hidden="true"></i> Comentarios de las situaciones
          </h2>
          <ul class="list-unstyled d-flex flex-column gap-2 mb-0">
            <li v-for="(c, i) in comentadas" :key="c.id ?? i" class="border-start border-3 ps-2" :style="{ borderColor: colorTag(c.color).solido + ' !important' }">
              <div class="d-flex flex-wrap align-items-center gap-2 small">
                <span v-if="numeros[c.id]" class="estado-pill estado-gris fw-bold">Clip {{ numeros[c.id] }}</span>
                <span class="fw-bold minuto">{{ c.momento === null ? '—' : formatearTiempo(c.momento) }}<template v-if="PARTES_PARTIDO[c.parte]"> · {{ PARTES_PARTIDO[c.parte].corto }}</template></span>
                <span class="estado-pill pill-larga" :style="{ background: colorTag(c.color).fondo, color: colorTag(c.color).texto }">{{ c.etiqueta }}</span>
                <span v-if="c.decision" class="estado-pill" :class="DECISIONES[c.decision].clase">{{ DECISIONES[c.decision].etiqueta }}</span>
              </div>
              <p class="small mb-0 mt-1 texto-comentario">{{ c.comentario }}</p>
            </li>
          </ul>
        </section>

        <AvisoSinValorar v-if="datos.editable" :tags="analisis.tags || []" despues />

        <div v-if="datos.editable" class="d-flex flex-wrap gap-2 mt-3">
          <button type="button" class="btn btn-sm btn-light border fw-bold" :disabled="ocupado" @click="vincular(analisis.idEvento)">
            <i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Actualizar con el análisis
          </button>
          <button type="button" class="btn btn-sm btn-light border fw-bold" :disabled="ocupado" @click="abrirEleccion">
            <i class="bi bi-arrow-left-right" aria-hidden="true"></i> Elegir otro análisis
          </button>
          <button type="button" class="btn btn-sm btn-link text-danger fw-bold ms-sm-auto" :disabled="ocupado" @click="confirmarQuitar">
            <i class="bi bi-x-circle" aria-hidden="true"></i> Quitar
          </button>
        </div>
      </template>

      <!-- Sin análisis -->
      <EstadoVacio v-else-if="!datos.editable" icono="bi-clipboard-data" titulo="Sin estadísticas"
                   :mensaje="datos.papel === 'arbitro' ? 'El observador no compartió estadísticas de este partido.' : 'Esta observación no tiene un análisis de AAAB TV vinculado.'" />
      <p v-else-if="!eligiendo" class="small text-muted mb-0">
        Vinculá el análisis que hiciste de este partido en AAAB TV. Los árbitros ven las estadísticas cuando la observación está aprobada.
      </p>

      <!-- Elegir un análisis propio -->
      <div v-if="datos.editable && (eligiendo || !analisis)" class="mt-3">
        <EstadoCargando v-if="cargandoAnalisis" texto="Buscando tus análisis" />
        <p v-else-if="errorAnalisis" class="small text-danger mb-0">{{ errorAnalisis }}</p>
        <p v-else-if="!misAnalisis.length" class="small text-muted mb-0">
          No tenés análisis con situaciones marcadas. Hacelo en AAAB TV (Estudio, en el panel de árbitro) y volvé acá.
        </p>
        <div v-else class="d-flex flex-column flex-sm-row gap-2">
          <label for="analisis-observacion" class="visually-hidden">Análisis del partido</label>
          <select id="analisis-observacion" v-model="eleccion" class="form-select form-select-sm">
            <option value="" disabled>Elegí un análisis…</option>
            <option v-for="a in misAnalisis" :key="a.id" :value="a.id">
              {{ a.partido || 'Sin nombre' }}{{ a.modo === MODO_UNIFICADO ? ' (partido completo)' : '' }}{{ a.fecha ? ' · ' + fechaArg(a.fecha) : '' }} · {{ a.cantidadTags }} {{ a.cantidadTags === 1 ? 'situación' : 'situaciones' }}
            </option>
          </select>
          <button type="button" class="btn btn-sm btn-danger rounded-pill fw-bold px-3 text-nowrap" :disabled="!eleccion || ocupado" @click="vincular(eleccion)">
            <span v-if="ocupado" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
            Vincular
          </button>
          <button v-if="analisis" type="button" class="btn btn-sm btn-light border fw-bold" @click="eligiendo = false">Cancelar</button>
        </div>
        <AvisoSinValorar v-if="eleccion" :id-evento="eleccion" />
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import ResumenClips from '@/components/panel-arbitro/aaab-tv/ResumenClips.vue'
import { obtenerEstadisticas, vincularAnalisis, quitarAnalisis, listarMisAnalisis } from '@/api/observacionesEstadisticas'
import AvisoSinValorar from '@/components/observaciones/AvisoSinValorar.vue'
import { estadisticasDeTags, numerosDeClips, colorTag, formatearTiempo, DECISIONES, PARTES_PARTIDO, MODO_UNIFICADO } from '@/utils/aaabTv'
import { fechaArg } from '@/utils/fechas'
import { usePdfEstadisticas } from '@/composables/usePdfEstadisticas'

// Solapa "Estadísticas" del detalle de una observación: el análisis de AAAB TV que vinculó el observador.
// Qué puede hacer cada uno lo decide el servidor (como en Recortes)
const props = defineProps({
  idEvaluacion: { type: [Number, String], required: true },
  observador: { type: String, default: '' }
})
const toast = inject('toast')
const notificar = inject('notificar')

const datos = ref(null)
const cargando = ref(false)
const error = ref('')
const ocupado = ref(false)

const eligiendo = ref(false)
const eleccion = ref('')
const misAnalisis = ref([])
const cargandoAnalisis = ref(false)
const errorAnalisis = ref('')

const analisis = computed(() => datos.value?.analisis || null)
const gestiona = computed(() => ['coordinacion', 'observador'].includes(datos.value?.papel))
const estadisticas = computed(() => estadisticasDeTags(analisis.value?.tags || [], analisis.value?.sincronizacion ?? null))
const comentadas = computed(() => estadisticas.value.situaciones.filter(c => c.comentario))
// El N° de cada clip, el mismo del Análisis y del PDF
const numeros = computed(() => numerosDeClips(analisis.value?.tags))

const { generando, descargarPdfEstadisticas } = usePdfEstadisticas()

const cargarMisAnalisis = async () => {
  cargandoAnalisis.value = true
  const res = await listarMisAnalisis()
  cargandoAnalisis.value = false
  if (res?.ok) {
    misAnalisis.value = res.payload
    errorAnalisis.value = ''
  } else {
    errorAnalisis.value = res?.message || 'No se pudieron cargar tus análisis.'
  }
}

const cargar = async () => {
  cargando.value = true
  const res = await obtenerEstadisticas(Number(props.idEvaluacion))
  cargando.value = false
  if (!res?.ok) {
    if (!datos.value) error.value = res?.message || 'Intentá de nuevo en un rato.'
    return
  }
  datos.value = res.payload
  error.value = ''
  if (res.payload?.editable && !res.payload?.analisis) cargarMisAnalisis()
}
watch(() => props.idEvaluacion, () => {
  datos.value = null
  eligiendo.value = false
  eleccion.value = ''
  cargar()
}, { immediate: true })

const abrirEleccion = () => {
  eligiendo.value = true
  eleccion.value = ''
  if (!misAnalisis.value.length) cargarMisAnalisis()
}

const vincular = async (idEvento) => {
  if (!idEvento) return
  ocupado.value = true
  const res = await vincularAnalisis(Number(props.idEvaluacion), idEvento)
  ocupado.value = false
  if (!res?.ok) return toast({ tipo: 'danger', titulo: 'No se pudo vincular', mensaje: res?.message || 'Intentá de nuevo.' })
  datos.value = { ...datos.value, analisis: res.payload }
  eligiendo.value = false
  toast({ tipo: 'success', titulo: 'Estadísticas actualizadas', mensaje: 'La observación ya tiene las estadísticas del análisis.' })
}

const confirmarQuitar = () => notificar({
  tipo: 'danger',
  titulo: 'Quitar estadísticas',
  mensaje: 'La observación deja de tener las estadísticas. Tu análisis en AAAB TV no se borra.',
  alConfirmar: async () => {
    ocupado.value = true
    const res = await quitarAnalisis(Number(props.idEvaluacion))
    ocupado.value = false
    if (!res?.ok) return toast({ tipo: 'danger', titulo: 'No se pudo quitar', mensaje: res?.message || 'Intentá de nuevo.' })
    datos.value = { ...datos.value, analisis: null }
    cargarMisAnalisis()
  }
})

const descargarPdf = async () => {
  const res = await descargarPdfEstadisticas({
    partido: analisis.value.partido,
    fecha: analisis.value.fecha,
    observador: props.observador,
    estadisticas: estadisticas.value,
    numeros: numeros.value
  })
  if (!res?.ok) toast({ tipo: 'danger', titulo: 'No se pudo generar el PDF', mensaje: res?.message || 'Intentá de nuevo.' })
}
</script>

<style scoped>
.minuto { font-variant-numeric: tabular-nums; }
.texto-comentario { white-space: pre-wrap; overflow-wrap: anywhere; }
/* Nombres de situación largos: bajan de renglón dentro de la píldora en vez de salirse de la pantalla */
.pill-larga { max-width: 100%; white-space: normal; text-align: left; }
</style>
