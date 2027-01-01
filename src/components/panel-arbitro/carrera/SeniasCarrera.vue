<template>
  <div>
    <p class="text-muted mb-2">Gestoforma {{ indice + 1 }} de {{ CANTIDAD }}</p>
    <PreguntaArbitral :key="indice" :pregunta="preguntas[indice]" @lista="seguir" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import PreguntaArbitral from './PreguntaArbitral.vue'
import { SENIAS, preguntaDeSenia } from '@/utils/carrera/preguntasPartido'

// Practicar gestoformas frente al espejo
const emit = defineEmits(['senia', 'fin']) // senia: si acertó cada una. fin: cuántas acertó

const CANTIDAD = 5
const preguntas = Object.keys(SENIAS).map(s => [Math.random(), s]).sort((a, b) => a[0] - b[0]).slice(0, CANTIDAD).map(([, s]) => preguntaDeSenia(s))
const indice = ref(0)
let bien = 0
const seguir = (acerto) => {
  if (acerto) bien++
  emit('senia', acerto)
  if (indice.value + 1 < CANTIDAD) indice.value++
  else emit('fin', bien)
}
</script>
