<template>
  <article class="border rounded-3 p-3 bg-white h-100" :class="{ argentina: [partido.local, partido.visitante].includes('ARG') }">
    <div class="d-flex justify-content-between align-items-start gap-2 small text-muted mb-2">
      <span>
        {{ nombreFase(partido) }} · <strong>{{ horaDe(partido.inicio) }} h</strong><template v-if="!partido.hora_confirmada"> (a confirmar)</template> · {{ partido.sede }}
        <span v-if="partido.multiplicador > 1" class="badge text-bg-danger ms-1">Vale x{{ partido.multiplicador }}</span>
      </span>
      <span class="flex-shrink-0"><slot name="estado"></slot></span>
    </div>
    <div class="cruce">
      <EquipoProde :codigo="partido.local" :lugar="partido.local_ref" />
      <div class="text-center"><slot name="centro"><span class="text-muted fw-bold">vs.</span></slot></div>
      <EquipoProde :codigo="partido.visitante" :lugar="partido.visitante_ref" derecha />
    </div>
    <slot></slot>
  </article>
</template>

<script setup>
import EquipoProde from './EquipoProde.vue'
import { nombreFase, horaDe } from '@/utils/prode'

// Partido del prode: fase, hora argentina, sede y equipos. Slots: estado (arriba a la derecha), centro (goles) y el pie
defineProps({
  partido: { type: Object, required: true }
})
</script>

<style scoped>
.cruce { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 10px; }
.argentina { border-color: #38bdf8 !important; box-shadow: 0 0 0 1px #38bdf8; }
</style>
