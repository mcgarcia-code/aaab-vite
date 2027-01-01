<template>
  <div>
    <p class="fw-bold mb-2">{{ pregunta.texto }}</p>
    <div :class="pregunta.clase === 'senia' ? 'senias' : 'd-grid gap-2'">
      <button v-for="(o, i) in pregunta.opciones" :key="o" type="button" class="btn" :class="[clase(o), pregunta.clase === 'senia' ? 'p-1' : 'text-start']" :disabled="!!elegida" :aria-label="pregunta.clase === 'senia' ? `Gestoforma ${i + 1}${elegida ? `: ${SENIAS[o].nombre}` : ''}` : undefined" @click="elegir(o)">
        <template v-if="pregunta.clase === 'senia'"><SeniaArbitro :clave="o" /><small class="d-block mt-1">{{ elegida ? SENIAS[o].nombre : i + 1 }}</small></template>
        <template v-else>{{ SANCIONES[o] }}</template>
      </button>
    </div>
    <div v-if="elegida" class="mt-3">
      <p role="status"><strong>{{ bien ? '¡Bien!' : 'No era esa.' }}</strong> {{ explicacion }}</p>
      <button ref="boton" type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="emit('lista', bien)">Seguir</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import SeniaArbitro from './SeniaArbitro.vue'
import { SANCIONES, SENIAS } from '@/utils/carrera/preguntasPartido'

// Después de silbar bien: qué gestoforma va o qué sanción corresponde
const props = defineProps({
  pregunta: { type: Object, required: true } // { clase: 'senia' | 'sancion', texto, opciones, correcta, porque }
})
const emit = defineEmits(['lista']) // lista: si acertó

const elegida = ref('')
const boton = ref(null)
const bien = computed(() => elegida.value === props.pregunta.correcta)
const explicacion = computed(() => {
  const { clase, correcta, porque } = props.pregunta
  return [!bien.value && clase === 'sancion' ? `Correspondía: ${SANCIONES[correcta].toLowerCase()}.` : '', !bien.value && clase === 'senia' ? 'La correcta está en verde.' : '', porque].filter(Boolean).join(' ')
})
const clase = (o) => !elegida.value ? 'btn-outline-secondary' : o === props.pregunta.correcta ? 'btn-success' : o === elegida.value ? 'btn-danger' : 'btn-outline-secondary'
const elegir = async (o) => {
  elegida.value = o
  await nextTick()
  boton.value?.focus({ preventScroll: true })
}
</script>

<style scoped>
.senias { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.btn:disabled { opacity: 1; }
</style>
