<template>
  <EstadoCargando v-if="cargando" texto="Cargando compañeros" />
  <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
  <form v-else class="formulario" @submit.prevent="empezar">
    <div class="mb-4">
      <label for="rival-duelo" class="form-label fw-bold">¿A quién desafiás?</label>
      <SelectBuscador id="rival-duelo" v-model="idRival" :opciones="opciones" placeholder="Elegí a alguien" placeholder-busqueda="Buscar por nombre o grupo" :invalido="intento && idRival === ''" />
      <p v-if="intento && idRival === ''" class="small text-danger mb-0 mt-1">Elegí a quién desafiar.</p>
      <p v-else-if="ocupado" class="small text-danger mb-0 mt-1">Con {{ ocupado.nombre }} ya jugaste hoy o tenés un duelo sin terminar. Es un duelo por día con la misma persona.</p>
    </div>

    <fieldset v-for="g in grupos" :key="g.clave" class="mb-4">
      <legend class="fs-6 fw-bold">{{ g.titulo }}</legend>
      <div class="d-flex flex-wrap gap-2">
        <template v-for="o in g.opciones" :key="o">
          <input :id="`${g.clave}-${o}`" v-model="valores[g.clave]" type="radio" class="btn-check" :name="g.clave" :value="o">
          <label :for="`${g.clave}-${o}`" class="btn btn-outline-danger fw-bold px-4">{{ o }}{{ g.unidad }}</label>
        </template>
      </div>
    </fieldset>

    <p class="small text-muted">
      Dura como mucho {{ duracionMaxima(valores.cantidad, valores.segundos) }}. Jugás primero, apenas tocás Empezar. Después le llega el aviso a tu rival, que tiene {{ HORAS_PARA_JUGAR }} horas para responder las mismas preguntas.
    </p>
    <div class="d-flex gap-2">
      <button type="button" class="btn btn-light border rounded-pill fw-bold px-4" :disabled="enviando" @click="emit('cancelar')">Cancelar</button>
      <button type="submit" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="enviando || !!ocupado">
        <span v-if="enviando" class="spinner-border spinner-border-sm me-1"></span>{{ enviando ? 'Preparando...' : 'Empezar' }}
      </button>
    </div>
  </form>
</template>

<script setup>
import { ref, reactive, computed, inject, onMounted } from 'vue'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import SelectBuscador from '@/components/comunes/SelectBuscador.vue'
import { CANTIDADES, duracionMaxima, HORAS_PARA_JUGAR, TIEMPOS } from '@/utils/duelo'

const props = defineProps({
  rival: { type: [String, Number], default: '' } // id, si viene de pedir revancha
})
const emit = defineEmits(['empezar', 'cancelar'])
const toast = inject('toast')

const grupos = [
  { clave: 'cantidad', titulo: '¿Cuántas preguntas?', opciones: CANTIDADES, unidad: '' },
  { clave: 'segundos', titulo: '¿Cuánto tiempo por pregunta?', opciones: TIEMPOS, unidad: ' s' }
]
const valores = reactive({ cantidad: 5, segundos: 30 })

const AL_AZAR = 0
const rivales = ref([]) // [{ id, nombre, grupo, disponible }]
const idRival = ref('')
const opciones = computed(() => [
  { valor: AL_AZAR, etiqueta: 'Cualquiera', detalle: 'Se elige al azar' },
  ...rivales.value.map(r => ({ valor: r.id, etiqueta: r.nombre, detalle: [r.grupo, r.disponible ? '' : 'mañana pueden volver a jugar'].filter(Boolean).join(' · ') }))
])
const ocupado = computed(() => rivales.value.find(r => r.id === idRival.value && !r.disponible))

const cargando = ref(true)
const errorCarga = ref(false)
const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'duelos', action: 'obtenerRivalesDuelo', payload: {} })
  errorCarga.value = !res.ok
  rivales.value = res.ok ? res.payload : []
  if (rivales.value.some(r => r.id === props.rival)) idRival.value = props.rival
  cargando.value = false
}
onMounted(cargar)

const intento = ref(false)
const enviando = ref(false)
const empezar = async () => {
  intento.value = true
  if (idRival.value === '' || ocupado.value || enviando.value) return
  enviando.value = true
  const res = await api.post({ entity: 'duelos', action: 'crearDuelo', payload: { id_rival: idRival.value, ...valores } })
  enviando.value = false
  if (res.ok) emit('empezar', res.payload)
  else toast({ titulo: 'No se pudo empezar', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
}
</script>

<style scoped>
.formulario { max-width: 560px; }
</style>
