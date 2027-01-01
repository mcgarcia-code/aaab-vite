<template>
  <fieldset>
    <legend class="fs-6 fw-bold mb-1">¿Con quién vive?</legend>
    <div class="d-grid gap-2">
      <button v-for="(f, clave) in FAMILIAS" :key="clave" type="button" class="btn text-start" :class="con === clave ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="con === clave" @click="con = clave"><strong class="d-block">{{ f.nombre }}</strong><small>{{ f.que }}</small></button>
    </div>
  </fieldset>
</template>

<script setup>
import { FAMILIAS } from '@/utils/carrera/datos'

const con = defineModel({ type: String, required: true })
</script>
