<template>
  <div class="juego mx-auto">
    <div class="d-flex justify-content-between align-items-center fw-bold">
      <span>Pregunta {{ actual.indice + 1 }} de {{ actual.total }}</span>
      <span class="fs-4 reloj" :class="{ 'text-danger': segundos <= 5 }" role="timer">{{ segundos }} s</span>
    </div>
    <div class="progress my-3" aria-hidden="true">
      <div class="progress-bar bg-danger" :style="{ width: `${restante / actual.segundos / 10}%` }"></div>
    </div>

    <!-- La clave hace que cada pregunta arranque de cero -->
    <fieldset :key="actual.indice" :disabled="enviando || restante <= 0">
      <PreguntaCuestionario :texto="actual.pregunta.texto" :opciones="actual.opciones" :elegidas="elegidas" ayuda="Puede haber más de una respuesta correcta: marcá todas." @alternar="alternar" />
    </fieldset>

    <div v-if="error" class="alert alert-warning small" role="alert">
      {{ error }} El reloj sigue corriendo.
    </div>
    <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="enviando || (!elegidas.length && restante > 0)" @click="responder">
      <span v-if="enviando" class="spinner-border spinner-border-sm me-1"></span>{{ error ? 'Reintentar' : ultima ? 'Terminar' : 'Siguiente' }}
    </button>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { api } from '@/api/api'
import PreguntaCuestionario from '@/components/comunes/cuestionario/PreguntaCuestionario.vue'

const props = defineProps({
  inicial: { type: Object, required: true } // { id_duelo, indice, total, segundos, restante_ms, pregunta, opciones }
})
const emit = defineEmits(['fin', 'cerrado'])

const actual = ref(props.inicial)
const ultima = computed(() => actual.value.indice + 1 >= actual.value.total)
const elegidas = ref([])
const alternar = (id) => {
  elegidas.value = elegidas.value.includes(id) ? elegidas.value.filter(x => x !== id) : [...elegidas.value, id]
}

// El tiempo que vale es el del servidor: acá se cuenta desde lo que dijo que quedaba.
// Con Date.now sigue bien aunque el celular se bloquee en el medio
let termina = 0
const restante = ref(0)
const segundos = computed(() => Math.ceil(restante.value / 1000))
const mostrar = (pregunta) => {
  actual.value = pregunta
  elegidas.value = []
  termina = Date.now() + pregunta.restante_ms
  restante.value = pregunta.restante_ms
}
mostrar(props.inicial)

const enviando = ref(false)
const error = ref('')
const responder = async () => {
  if (enviando.value) return
  enviando.value = true
  const res = await api.post({ entity: 'duelos', action: 'responderDuelo', payload: { id_duelo: actual.value.id_duelo, indice: actual.value.indice, seleccion: elegidas.value } })
  enviando.value = false
  if (desmontado) return
  if (!res.ok) {
    error.value = res.message || 'No se pudo guardar la respuesta.'
    return
  }
  error.value = ''
  if (res.payload.fin) emit('fin', actual.value.id_duelo)
  else if (res.payload.indice === actual.value.indice) emit('cerrado', 'Se terminó el plazo para jugarlo.')
  else mostrar(res.payload)
}

// Cuando se termina el tiempo se manda lo que haya marcado. Si falla, queda el botón Reintentar
let agotada = -1
const reloj = setInterval(() => {
  restante.value = Math.max(0, termina - Date.now())
  if (restante.value > 0 || agotada === actual.value.indice || enviando.value) return
  agotada = actual.value.indice
  responder()
}, 200)
let desmontado = false
onBeforeUnmount(() => {
  desmontado = true
  clearInterval(reloj)
})
</script>

<style scoped>
.juego { max-width: 680px; }
.reloj { font-variant-numeric: tabular-nums; }
.progress { height: 10px; }
.progress-bar { transition: width 0.2s linear; }
</style>
