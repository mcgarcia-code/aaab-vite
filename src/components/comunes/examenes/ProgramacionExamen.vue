<template>
  <div class="row g-3">
    <div class="col-6">
      <label :for="`${id}-cantidad`" class="form-label small fw-bold">Cantidad de preguntas *</label>
      <input :id="`${id}-cantidad`" v-model.number="programacion.cantidadPreguntas" type="number" min="1" max="100" class="form-control" :class="{ 'is-invalid': errorCantidad }">
      <div class="invalid-feedback">{{ errorCantidad }}</div>
    </div>
    <div class="col-6">
      <label :for="`${id}-tiempo`" class="form-label small fw-bold">Tiempo (minutos) *</label>
      <input :id="`${id}-tiempo`" v-model.number="programacion.tiempoLimiteMin" type="number" min="1" max="180" class="form-control" :class="{ 'is-invalid': errorTiempo }">
      <div class="invalid-feedback">{{ errorTiempo }}</div>
    </div>
    <div class="col-12">
      <SelectorReglas :id="`${id}-reglas`" v-model="programacion.reglas" :reglas="reglas" :excluidas="excluidas" requerido :invalido="!programacion.reglas.length" />
    </div>
  </div>
</template>

<script setup>
import { computed, watchEffect } from 'vue'
import SelectorReglas from '@/components/comunes/SelectorReglas.vue'

// Cómo es el examen teórico online de los árbitros: cantidad de preguntas, tiempo y reglas.
// v-model: { cantidadPreguntas, tiempoLimiteMin, reglas } · v-model:valida: si se puede guardar así
const props = defineProps({
  reglas: { type: Array, default: () => [] },     // [{ codigo, cantidad }]
  excluidas: { type: Array, default: () => [] },
  id: { type: String, default: 'examen' }
})
const programacion = defineModel({ type: Object, required: true })
const valida = defineModel('valida', { type: Boolean, default: false })

const entre = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const disponibles = computed(() => props.reglas
  .filter(r => programacion.value.reglas.includes(r.codigo))
  .reduce((total, r) => total + r.cantidad, 0))

const errorCantidad = computed(() => {
  const { cantidadPreguntas, reglas } = programacion.value
  if (!entre(cantidadPreguntas, 1, 100)) return 'Entre 1 y 100.'
  return reglas.length && cantidadPreguntas > disponibles.value ? `Hay solo ${disponibles.value} preguntas.` : ''
})
const errorTiempo = computed(() => (entre(programacion.value.tiempoLimiteMin, 1, 180) ? '' : 'Entre 1 y 180.'))

watchEffect(() => {
  valida.value = programacion.value.reglas.length > 0 && !errorCantidad.value && !errorTiempo.value
})
</script>
