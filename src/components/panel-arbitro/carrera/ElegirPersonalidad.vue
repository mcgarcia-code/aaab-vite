<template>
  <div>
    <fieldset class="mb-4">
      <legend class="fs-6 fw-bold mb-1">¿Cómo es? Elegí {{ MAXIMO_RASGOS }} rasgos</legend>
      <div class="d-grid gap-2">
        <button v-for="(r, clave) in RASGOS" :key="clave" type="button" class="btn text-start" :class="rasgos.includes(clave) ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="rasgos.includes(clave)" :disabled="!rasgos.includes(clave) && rasgos.length >= MAXIMO_RASGOS" @click="alternar(clave)"><strong class="d-block">{{ r.nombre }}</strong><small>{{ r.que }}</small></button>
      </div>
    </fieldset>
    <fieldset>
      <legend class="fs-6 fw-bold mb-1">¿Con qué sueña?</legend>
      <div class="d-grid gap-2">
        <button v-for="(s, clave) in SUENIOS" :key="clave" type="button" class="btn text-start" :class="suenio === clave ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="suenio === clave" @click="suenio = clave"><strong class="d-block">{{ s.nombre }}</strong><small>{{ s.que }}</small></button>
      </div>
    </fieldset>
  </div>
</template>

<script setup>
import { MAXIMO_RASGOS, RASGOS, SUENIOS } from '@/utils/carrera/datos'

const rasgos = defineModel('rasgos', { type: Array, required: true })
const suenio = defineModel('suenio', { type: String, required: true })
const alternar = (clave) => {
  rasgos.value = rasgos.value.includes(clave) ? rasgos.value.filter(r => r !== clave) : [...rasgos.value, clave]
}
</script>
