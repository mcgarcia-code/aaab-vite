<template>
  <div>
    <fieldset v-if="!soloPareja">
      <legend class="fs-6 fw-bold mb-1">¿Con quién vive?</legend>
      <div class="d-grid gap-2">
        <button v-for="(f, clave) in FAMILIAS" :key="clave" type="button" class="btn text-start" :class="con === clave ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="con === clave" @click="con = clave"><strong class="d-block">{{ f.nombre }}</strong><small>{{ f.que }}</small></button>
      </div>
    </fieldset>
    <fieldset v-if="tienePareja(con)" :class="{ 'mt-3': !soloPareja }">
      <legend class="fs-6 fw-bold mb-1">Su pareja, Ale, es</legend>
      <div class="d-flex flex-wrap gap-2">
        <button v-for="(p, clave) in PAREJAS" :key="clave" type="button" class="btn rounded-pill d-flex align-items-center gap-2" :class="pareja === clave ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="pareja === clave" @click="pareja = clave"><svg viewBox="-22 -104 44 44" width="36" height="36" aria-hidden="true"><PersonaCarrera :persona="p.persona" cara="feliz" /></svg>{{ p.nombre }}</button>
      </div>
    </fieldset>
  </div>
</template>

<script setup>
import PersonaCarrera from './PersonaCarrera.vue'
import { FAMILIAS, PAREJAS } from '@/utils/carrera/datos'
import { tienePareja } from '@/utils/carrera/vida'

defineProps({
  soloPareja: { type: Boolean, default: false } // para cambiarla después, sin mudar a nadie
})
const con = defineModel({ type: String, required: true })
const pareja = defineModel('pareja', { type: String, required: true })
</script>
