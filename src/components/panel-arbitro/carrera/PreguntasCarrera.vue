<template>
  <EstadoCargando v-if="cargando" texto="Buscando preguntas en el catálogo" />
  <EstadoError v-else-if="!preguntas.length" @reintentar="cargar" />
  <div v-else-if="examen && !empezo">
    <p>Es de supervivencia: responde hasta equivocarse, con {{ SEGUNDOS }} segundos por pregunta. Cada una suma a la nota: con 4 saca un {{ notaTeorico(4) }} y con 6, un {{ notaTeorico(6) }}.</p>
    <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="arrancar">Empezar el examen</button>
  </div>
  <div v-else>
    <template v-if="examen">
      <div class="d-flex justify-content-between fw-bold"><span>{{ seguidas }} bien</span><span v-if="!revision" role="timer">{{ Math.ceil(restante) }} s</span></div>
      <div class="progress my-2" aria-hidden="true"><div class="progress-bar bg-danger" :style="{ width: `${restante / SEGUNDOS * 100}%` }"></div></div>
    </template>
    <template v-if="!revision">
      <p v-if="repaso.length" class="text-muted mb-2">Pregunta {{ indice + 1 }} de {{ preguntas.length }}</p>
      <PreguntaCuestionario :key="actual.id" :texto="actual.texto" :opciones="actual.opciones" :elegidas="elegidas" ayuda="Puede haber más de una respuesta correcta: marcá todas." @alternar="alternar" />
      <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="!elegidas.length" @click="responder">Responder</button>
    </template>
    <template v-else>
      <p class="fs-5 fw-bold mb-2" role="status">{{ revision.bien ? '¡Bien!' : revision.tarde ? 'Se acabó el tiempo' : actual.opciones.some(o => o.es_correcta && elegidas.includes(o.id)) ? 'Casi: van todas las correctas y ninguna de más' : 'No era esa' }}</p>
      <p class="fw-bold">{{ actual.texto }}</p>
      <ul class="list-unstyled d-grid gap-2">
        <li v-for="o in actual.opciones" :key="o.id" class="border rounded-3 p-2 d-flex gap-2" :class="{ 'border-success': o.es_correcta, 'border-danger': !o.es_correcta && elegidas.includes(o.id) }">
          <i class="bi" :class="o.es_correcta ? 'bi-check-circle-fill text-success' : elegidas.includes(o.id) ? 'bi-x-circle-fill text-danger' : 'bi-circle text-muted'" aria-hidden="true"></i>
          <span>{{ o.texto }}<span v-if="o.es_correcta" class="visually-hidden"> (correcta)</span></span>
        </li>
      </ul>
      <p class="small text-muted">Regla {{ actual.codigo }}</p>
      <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="seguir">{{ termina ? 'Listo' : 'Siguiente' }}</button>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import PreguntaCuestionario from '@/components/comunes/cuestionario/PreguntaCuestionario.vue'
import { estaBien, notaTeorico } from '@/utils/carrera/vida'

// La pregunta del día (una sola) o el teórico de la temporada (hasta equivocarse)
const props = defineProps({
  examen: { type: Boolean, default: false },
  repaso: { type: Array, default: () => [] } // id de las que falló: se repasan de a TANDA
})
const emit = defineEmits(['respuesta', 'fin']) // fin: cuántas respondió bien

const SEGUNDOS = 45
const MAXIMO = 12
const TANDA = 5
const preguntas = ref([])
const cargando = ref(true)
const indice = ref(0)
const elegidas = ref([])
const revision = ref(null) // { bien, tarde } después de responder
const seguidas = ref(0)
const empezo = ref(false)
const actual = computed(() => preguntas.value[indice.value])
const termina = computed(() => indice.value + 1 >= preguntas.value.length || (!props.repaso.length && (!props.examen || !revision.value?.bien)))

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'carrera', action: 'obtenerPreguntasCarrera', payload: props.repaso.length ? { ids: props.repaso.slice(0, TANDA) } : { cantidad: props.examen ? MAXIMO : 1 } })
  preguntas.value = res.ok ? res.payload : []
  cargando.value = false
}
onMounted(cargar)

const alternar = (id) => {
  elegidas.value = elegidas.value.includes(id) ? elegidas.value.filter(x => x !== id) : [...elegidas.value, id]
}
const corregir = (tarde) => {
  clearInterval(reloj)
  const bien = !tarde && estaBien(actual.value, elegidas.value)
  if (bien) seguidas.value++
  revision.value = { bien, tarde }
  emit('respuesta', { id: actual.value.id, bien })
}
const responder = () => corregir(false)

const restante = ref(SEGUNDOS)
let reloj = 0
const correrReloj = () => {
  const hasta = Date.now() + SEGUNDOS * 1000
  restante.value = SEGUNDOS
  clearInterval(reloj)
  reloj = setInterval(() => {
    restante.value = Math.max(0, (hasta - Date.now()) / 1000)
    if (!restante.value) corregir(true)
  }, 200)
}
const arrancar = () => {
  empezo.value = true
  correrReloj()
}
const seguir = () => {
  if (termina.value) {
    emit('fin', seguidas.value)
    return
  }
  indice.value++
  elegidas.value = []
  revision.value = null
  if (props.examen) correrReloj()
}
onBeforeUnmount(() => clearInterval(reloj))
</script>

<style scoped>
.progress { height: 10px; }
</style>
