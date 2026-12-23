<template>
  <div>
    <label :for="idInput" class="zona-clips w-100" :class="{ 'is-dragover': arrastrando, deshabilitada: subiendo }"
           @dragover.prevent="arrastrando = true" @dragleave.prevent="arrastrando = false" @drop.prevent="soltar">
      <input :id="idInput" type="file" accept="video/*" multiple class="d-none" :disabled="subiendo" @change="elegir">
      <i class="bi bi-camera-video icono-zona" aria-hidden="true"></i>
      <span class="fw-bold text-dark">Arrastrá los clips o hacé clic para elegirlos</span>
      <span class="small text-muted">Clips ya recortados (de AAAB TV o de los recortes del análisis), hasta {{ MAX_CLIP_MB }} MB cada uno.</span>
    </label>
    <!-- O directo desde un análisis de AAAB TV: se recortan acá, con el comentario de cada clip -->
    <button v-if="conAnalisis" type="button" class="btn btn-sm btn-outline-danger fw-bold rounded-pill mt-2" :disabled="subiendo || !lugar" @click="eligiendoAnalisis = true">
      <i class="bi bi-camera-reels" aria-hidden="true"></i> Agregar clips de mi análisis de AAAB TV
    </button>
    <ClipsDelAnalisis v-if="conAnalisis" :mostrar="eligiendoAnalisis" :lugar="lugar" :id-analisis="idAnalisis"
                      @cerrar="eligiendoAnalisis = false" @agregar="agregarDelAnalisis" />

    <ol v-if="modelValue.length" class="list-unstyled mt-3 mb-0 d-flex flex-column gap-2">
      <li v-for="(c, i) in modelValue" :key="c.clave" class="card card-body p-2 p-md-3 border-light-subtle shadow-sm">
        <div class="d-flex align-items-center gap-2 mb-2">
          <span class="estado-pill estado-gris flex-shrink-0">Clip {{ existentes + i + 1 }}</span>
          <span class="small fw-semibold text-truncate">{{ c.archivo.name }}</span>
          <span class="small text-muted flex-shrink-0">{{ megas(c.archivo.size) }} MB</span>
          <button v-if="!subiendo" type="button" class="btn btn-link btn-sm text-danger p-0 ms-auto fw-bold" :aria-label="`Quitar el clip ${existentes + i + 1}`" @click="quitar(i)">
            <i class="bi bi-x-lg" aria-hidden="true"></i> Quitar
          </button>
        </div>
        <label :for="`${idInput}-com-${c.clave}`" class="visually-hidden">Comentario del clip {{ existentes + i + 1 }}</label>
        <textarea :id="`${idInput}-com-${c.clave}`" v-model="c.comentario" rows="2" :maxlength="MAX_COMENTARIO" class="form-control form-control-sm"
                  :disabled="subiendo" placeholder="Comentario para los árbitros (qué mirar en este clip)"></textarea>
        <div v-if="c.error" class="small text-danger mt-1"><i class="bi bi-exclamation-circle" aria-hidden="true"></i> {{ c.error }}</div>
      </li>
    </ol>

    <div v-if="subiendo" class="mt-3" role="status">
      <div class="small text-muted mb-1">Subiendo clips a la VPS… {{ Math.round(progreso * 100) }}%. No cierres esta pantalla.</div>
      <div class="progress" style="height: 8px">
        <div class="progress-bar bg-danger" :style="{ width: progreso * 100 + '%' }"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import ClipsDelAnalisis from '@/components/observaciones/ClipsDelAnalisis.vue'
import { AAAB_TV_CON_SERVIDOR } from '@/api/aaabTvEventos'
import { MAX_CLIP_MB, MAX_CLIPS, MAX_COMENTARIO, problemaDeArchivo, subirClipsObservacion } from '@/api/observacionesClips'

// Clips nuevos para una observación: se eligen los archivos y se escribe un comentario para cada uno.
// v-model: [{ clave, archivo, comentario, error }]. El padre llama a subir(idEvaluacion) cuando ya tiene
// el id de la observación (después de guardarla, o enseguida si ya existe)
const props = defineProps({
  modelValue: { type: Array, required: true },
  // Clips que ya tiene la observación (para no pasar el máximo)
  existentes: { type: Number, default: 0 },
  // Análisis de AAAB TV propuesto al agregar clips desde un análisis (el elegido para las estadísticas)
  idAnalisis: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])
const toast = inject('toast')

const idInput = `clips-obs-${Math.random().toString(36).slice(2, 8)}`
const arrastrando = ref(false)
const subiendo = ref(false)
const progreso = ref(0)
let siguienteClave = 1

// Agregar clips desde un análisis propio (lee los eventos del servicio Go)
const conAnalisis = AAAB_TV_CON_SERVIDOR
const eligiendoAnalisis = ref(false)
const lugar = computed(() => Math.max(0, MAX_CLIPS - props.existentes - props.modelValue.length))

const megas = (bytes) => Math.max(0.1, Math.round(bytes / 104857.6) / 10)

// Orden por nombre de archivo, con los números como números ("02-…" antes de "10-…"): las descargas del
// análisis empiezan con el número del clip, y Windows no entrega los archivos elegidos en orden
const compararPorNombre = (x, y) => x.archivo.name.localeCompare(y.archivo.name, 'es', { numeric: true, sensitivity: 'base' })

const agregar = (archivos) => {
  const nuevos = []
  const rechazados = []
  for (const archivo of archivos) {
    const problema = problemaDeArchivo(archivo)
    if (problema) rechazados.push(`${archivo.name}: ${problema}`)
    else nuevos.push({ clave: siguienteClave++, archivo, comentario: '', error: '' })
  }
  const lugar = Math.max(0, MAX_CLIPS - props.existentes - props.modelValue.length)
  if (nuevos.length > lugar) rechazados.push(`Una observación puede tener hasta ${MAX_CLIPS} clips.`)
  if (rechazados.length) toast({ tipo: 'warning', titulo: 'Algunos archivos no se agregaron', mensaje: rechazados.join(' ') })
  if (nuevos.length && lugar) emit('update:modelValue', [...props.modelValue, ...nuevos.slice(0, lugar)].sort(compararPorNombre))
}
// Clips recortados de un análisis, cada uno con el comentario que tenía ([{ archivo, comentario }])
const agregarDelAnalisis = (items) => {
  const nuevos = items.slice(0, lugar.value).map(({ archivo, comentario }) => ({
    clave: siguienteClave++, archivo, comentario: String(comentario || '').slice(0, MAX_COMENTARIO), error: ''
  }))
  emit('update:modelValue', [...props.modelValue, ...nuevos].sort(compararPorNombre))
  eligiendoAnalisis.value = false
  toast({ tipo: 'success', titulo: 'Clips agregados', mensaje: `${nuevos.length === 1 ? 'Se sumó 1 clip' : `Se sumaron ${nuevos.length} clips`} del análisis. Revisá el comentario de cada uno.` })
}

const elegir = (e) => {
  agregar([...(e.target.files || [])])
  e.target.value = ''
}
const soltar = (e) => {
  arrastrando.value = false
  if (!subiendo.value) agregar([...(e.dataTransfer?.files || [])])
}
const quitar = (i) => emit('update:modelValue', props.modelValue.filter((_, j) => j !== i))

// Sube todos a la observación. Los que fallan quedan en la lista con su error, para reintentar
const subir = async (idEvaluacion) => {
  if (!props.modelValue.length) return { ok: true, subidos: 0, fallidos: [] }
  subiendo.value = true
  progreso.value = 0
  const lista = props.modelValue.map(c => ({ ...c, error: '' }))
  const res = await subirClipsObservacion(idEvaluacion, lista, (f) => { progreso.value = f })
  subiendo.value = false
  const conError = new Map(res.fallidos.map(f => [f.indice, f.message]))
  emit('update:modelValue', lista.map((c, i) => ({ ...c, error: conError.get(i) || '' })).filter(c => c.error))
  return res
}

defineExpose({ subir, subiendo })
</script>

<style scoped>
.zona-clips {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  text-align: center;
  padding: 28px 16px;
  border: 2px dashed var(--o-borde, #cbd5e1);
  border-radius: 12px;
  background: var(--o-superficie, #f8fafc);
  cursor: pointer;
  transition: 0.2s;
}
.zona-clips:hover, .zona-clips.is-dragover { border-color: #dc2626; background: var(--o-rojo-fondo, #fff8f8); }
.zona-clips.deshabilitada { opacity: 0.6; pointer-events: none; }
.icono-zona { font-size: 34px; color: var(--o-texto-suave, #94a3b8); }
</style>
