<template>
  <div>
    <EstadoCargando v-if="cargando && !datos" texto="Cargando clips" />

    <EstadoVacio v-else-if="error" icono="bi-exclamation-circle" titulo="No se pudieron cargar los clips" :mensaje="error">
      <button type="button" class="btn btn-sm btn-light border fw-bold mt-2" @click="cargar">Reintentar</button>
    </EstadoVacio>

    <template v-else-if="datos">
      <p v-if="gestiona && !datos.editable" class="small text-muted mb-3">
        <i class="bi bi-lock" aria-hidden="true"></i> La observación ya no está pendiente: los clips no se pueden cambiar.
      </p>

      <EstadoVacio v-if="!datos.clips.length && !datos.editable" icono="bi-camera-video-off" titulo="Sin recortes"
                   mensaje="Esta observación no tiene clips de video." />

      <ol v-else class="list-unstyled d-flex flex-column gap-3 mb-0">
        <li v-for="(c, i) in datos.clips" :key="c.id" class="card card-body p-2 p-md-3 border-light-subtle shadow-sm">
          <div class="row g-3">
            <div class="col-12 col-md-6">
              <video v-if="c.procesado && c.urlVideo" :src="c.urlVideo" :poster="c.urlMiniatura || undefined" controls preload="metadata"
                     playsinline class="w-100 rounded-3 bg-dark video-clip" :aria-label="`Clip ${i + 1}`"></video>
              <div v-else class="w-100 rounded-3 bg-dark text-white d-flex flex-column align-items-center justify-content-center gap-1 p-3 video-clip">
                <template v-if="c.errorProceso">
                  <i class="bi bi-exclamation-triangle-fill text-warning fs-4" aria-hidden="true"></i>
                  <span class="small text-center">No se pudo procesar este clip.<template v-if="datos.editable"> Borralo y subilo de nuevo.</template></span>
                </template>
                <template v-else>
                  <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                  <span class="small">Procesando el clip…</span>
                </template>
              </div>
            </div>

            <div class="col-12 col-md-6 d-flex flex-column">
              <div class="d-flex align-items-center gap-2 mb-2">
                <span class="estado-pill estado-gris">Clip {{ i + 1 }}</span>
                <button v-if="datos.editable" type="button" class="btn btn-link btn-sm text-danger p-0 ms-auto fw-bold"
                        :disabled="ocupado === c.id" @click="confirmarBorrar(c, i)">
                  <i class="bi bi-trash3" aria-hidden="true"></i> Borrar
                </button>
              </div>

              <!-- Comentario para los árbitros -->
              <form v-if="editando === c.id" novalidate @submit.prevent="guardarComentario(c)">
                <label :for="`com-${c.id}`" class="visually-hidden">Comentario del clip {{ i + 1 }}</label>
                <textarea :id="`com-${c.id}`" v-model="texto" rows="4" :maxlength="MAX_COMENTARIO" class="form-control form-control-sm"></textarea>
                <div class="d-flex gap-2 mt-2">
                  <button type="submit" class="btn btn-sm btn-dark fw-bold" :disabled="ocupado === c.id">Guardar</button>
                  <button type="button" class="btn btn-sm btn-light border fw-bold" @click="editando = null">Cancelar</button>
                </div>
              </form>
              <template v-else>
                <p class="small mb-1 texto-pre-line">{{ c.comentario || 'Sin comentario.' }}</p>
                <div v-if="datos.editable" class="d-flex gap-3">
                  <button type="button" class="btn btn-link btn-sm p-0 fw-bold" @click="abrirEdicion(c)">
                    <i class="bi bi-pencil" aria-hidden="true"></i> Editar comentario
                  </button>
                  <button v-if="c.comentario" type="button" class="btn btn-link btn-sm p-0 fw-bold text-danger" :disabled="ocupado === c.id"
                          @click="confirmarQuitarComentario(c, i)">
                    <i class="bi bi-x-circle" aria-hidden="true"></i> Quitar comentario
                  </button>
                </div>
              </template>

              <!-- Sugerencia de la coordinación para el observador (los árbitros no la ven) -->
              <div v-if="c.sugerencia && sugiriendo !== c.id" class="alert alert-warning py-2 px-3 small mt-2 mb-0">
                <div class="fw-bold mb-1"><i class="bi bi-lightbulb" aria-hidden="true"></i> Sugerencia de la coordinación</div>
                <div class="texto-pre-line">{{ c.sugerencia }}</div>
                <div v-if="esObservador" class="mt-1 text-muted">Al editar el comentario, la sugerencia se da por atendida.</div>
              </div>
              <form v-if="sugiriendo === c.id" class="mt-2" novalidate @submit.prevent="guardarSugerencia(c)">
                <label :for="`sug-${c.id}`" class="form-label small fw-bold mb-1">Sugerencia para el observador</label>
                <textarea :id="`sug-${c.id}`" v-model="texto" rows="3" :maxlength="MAX_COMENTARIO" class="form-control form-control-sm"
                          placeholder="Ej: el clip arranca tarde; conviene mostrar desde el pase"></textarea>
                <div class="d-flex gap-2 mt-2">
                  <button type="submit" class="btn btn-sm btn-dark fw-bold" :disabled="ocupado === c.id">Enviar</button>
                  <button type="button" class="btn btn-sm btn-light border fw-bold" @click="sugiriendo = null">Cancelar</button>
                </div>
              </form>
              <div v-else-if="datos.puedeSugerir" class="d-flex gap-3 mt-2">
                <button type="button" class="btn btn-link btn-sm p-0 fw-bold" @click="abrirSugerencia(c)">
                  <i class="bi bi-lightbulb" aria-hidden="true"></i> {{ c.sugerencia ? 'Cambiar sugerencia' : 'Sugerir cambio' }}
                </button>
                <button v-if="c.sugerencia" type="button" class="btn btn-link btn-sm p-0 fw-bold text-secondary" :disabled="ocupado === c.id"
                        @click="quitarSugerencia(c)">Quitar sugerencia</button>
              </div>
            </div>
          </div>
        </li>
      </ol>

      <!-- Agregar clips mientras está pendiente -->
      <section v-if="datos.editable" class="mt-3" aria-label="Agregar clips">
        <h3 class="small fw-bold text-muted mb-2">Agregar clips</h3>
        <ClipsNuevosObservacion ref="nuevos" v-model="clipsNuevos" :existentes="datos.clips.length" />
        <button v-if="clipsNuevos.length" type="button" class="btn btn-sm btn-danger rounded-pill fw-bold px-3 mt-2"
                :disabled="nuevos?.subiendo" @click="subirNuevos">
          <i class="bi bi-cloud-arrow-up" aria-hidden="true"></i> Subir {{ clipsNuevos.length === 1 ? 'el clip' : `los ${clipsNuevos.length} clips` }}
        </button>
      </section>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, inject, watch, onBeforeUnmount } from 'vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import ClipsNuevosObservacion from '@/components/observaciones/ClipsNuevosObservacion.vue'
import { listarClips, editarComentario, sugerirCambio, borrarClip, MAX_COMENTARIO } from '@/api/observacionesClips'

// Recortes de una observación: los ve cada uno según su papel, que decide el servidor
// (coordinación y observador gestionan mientras está pendiente; árbitros y coordinador de grupo solo miran)
const props = defineProps({
  idEvaluacion: { type: [Number, String], required: true }
})
const emit = defineEmits(['cantidad'])
const toast = inject('toast')
const notificar = inject('notificar')

const datos = ref(null)
const cargando = ref(false)
const error = ref('')
const ocupado = ref(null)
const editando = ref(null)
const sugiriendo = ref(null)
const texto = ref('')
const clipsNuevos = ref([])
const nuevos = ref(null)

const gestiona = computed(() => ['coordinacion', 'observador'].includes(datos.value?.papel))
const esObservador = computed(() => datos.value?.papel === 'observador')

// Mientras haya clips procesándose, se vuelve a pedir la lista cada tanto
const ESPERA_REVISION_MS = 20000
let temporizador = null
const programarRevision = () => {
  clearTimeout(temporizador)
  if (datos.value?.clips.some(c => !c.procesado && !c.errorProceso)) temporizador = setTimeout(cargar, ESPERA_REVISION_MS)
}
onBeforeUnmount(() => clearTimeout(temporizador))

const cargar = async () => {
  cargando.value = true
  const res = await listarClips(Number(props.idEvaluacion))
  cargando.value = false
  if (res?.ok) {
    datos.value = { ...res.payload, clips: res.payload?.clips || [] }
    error.value = ''
    emit('cantidad', datos.value.clips.length)
    programarRevision()
  } else if (!datos.value) {
    error.value = res?.message || 'Intentá de nuevo en un rato.'
  }
}
watch(() => props.idEvaluacion, () => {
  datos.value = null
  clipsNuevos.value = []
  cargar()
}, { immediate: true })

// Reemplaza un clip actualizado en la lista
const actualizar = (clip) => {
  datos.value.clips = datos.value.clips.map(c => (c.id === clip.id ? clip : c))
}

const abrirEdicion = (c) => {
  sugiriendo.value = null
  editando.value = c.id
  texto.value = c.comentario || ''
}
const guardarComentario = async (c) => {
  ocupado.value = c.id
  const res = await editarComentario(c.id, texto.value)
  ocupado.value = null
  if (!res?.ok) return toast({ tipo: 'danger', titulo: 'No se pudo guardar', mensaje: res?.message || 'Intentá de nuevo.' })
  actualizar(res.payload)
  editando.value = null
}

// Borra solo el comentario: el clip queda
const confirmarQuitarComentario = (c, i) => notificar({
  tipo: 'danger',
  titulo: 'Quitar comentario',
  mensaje: `Se borra el comentario del clip ${i + 1}. El clip sigue en la observación.`,
  alConfirmar: async () => {
    ocupado.value = c.id
    const res = await editarComentario(c.id, '')
    ocupado.value = null
    if (!res?.ok) return toast({ tipo: 'danger', titulo: 'No se pudo quitar', mensaje: res?.message || 'Intentá de nuevo.' })
    actualizar(res.payload)
  }
})

const abrirSugerencia = (c) => {
  editando.value = null
  sugiriendo.value = c.id
  texto.value = c.sugerencia || ''
}
const guardarSugerencia = async (c) => {
  if (!texto.value.trim()) return toast({ tipo: 'warning', titulo: 'Falta la sugerencia', mensaje: 'Escribí qué tiene que cambiar el observador.' })
  ocupado.value = c.id
  const res = await sugerirCambio(c.id, texto.value)
  ocupado.value = null
  if (!res?.ok) return toast({ tipo: 'danger', titulo: 'No se pudo enviar', mensaje: res?.message || 'Intentá de nuevo.' })
  actualizar(res.payload)
  sugiriendo.value = null
  toast({ tipo: 'success', titulo: 'Sugerencia enviada', mensaje: 'Le llega un aviso al observador.' })
}
const quitarSugerencia = async (c) => {
  ocupado.value = c.id
  const res = await sugerirCambio(c.id, null)
  ocupado.value = null
  if (!res?.ok) return toast({ tipo: 'danger', titulo: 'No se pudo quitar', mensaje: res?.message || 'Intentá de nuevo.' })
  actualizar(res.payload)
}

const confirmarBorrar = (c, i) => notificar({
  tipo: 'danger',
  titulo: 'Borrar clip',
  mensaje: `Se borra el clip ${i + 1} de la observación, con su comentario.`,
  alConfirmar: async () => {
    ocupado.value = c.id
    const res = await borrarClip(c.id)
    ocupado.value = null
    if (!res?.ok) return toast({ tipo: 'danger', titulo: 'No se pudo borrar', mensaje: res?.message || 'Intentá de nuevo.' })
    datos.value.clips = datos.value.clips.filter(x => x.id !== c.id)
    emit('cantidad', datos.value.clips.length)
  }
})

const subirNuevos = async () => {
  const res = await nuevos.value.subir(Number(props.idEvaluacion))
  if (res.subidos) toast({ tipo: 'success', titulo: res.subidos === 1 ? 'Clip subido' : 'Clips subidos', mensaje: 'Se están procesando: en un rato se pueden ver.' })
  if (res.fallidos.length) toast({ tipo: 'danger', titulo: 'Algunos clips no se subieron', mensaje: 'Quedaron en la lista con el error: podés reintentar.' })
  cargar()
}
</script>

<style scoped>
.video-clip { aspect-ratio: 16 / 9; object-fit: contain; }
</style>
