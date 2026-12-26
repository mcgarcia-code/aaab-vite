<template>
  <div>
    <span class="form-label d-block fw-bold small text-dark mb-1">Tipo de observación *</span>
    <div class="d-flex flex-wrap gap-3" role="radiogroup" aria-label="Tipo de observación">
      <label v-for="t in TIPOS_OBSERVACION" :key="t.clave" class="d-flex align-items-center gap-2">
        <input v-model="tipo" type="radio" class="form-check-input shadow-none mt-0" :name="nombre" :value="t.clave" :disabled="disabled">
        {{ t.etiqueta }}
      </label>
    </div>
  </div>
</template>

<script setup>
import { useId } from 'vue'
import { TIPOS_OBSERVACION } from '@/utils/observaciones'

// LH, ayudante o coordinador: define qué se le paga en Aportes a quien hizo la observación
const tipo = defineModel({ type: String, default: '' })
defineProps({ disabled: { type: Boolean, default: false } })
const nombre = useId()
</script>

<style scoped>
</style>
