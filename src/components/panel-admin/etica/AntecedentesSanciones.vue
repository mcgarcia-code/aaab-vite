<template>
  <p v-if="!sanciones.length" class="small text-muted mb-0">No tiene sanciones anteriores.</p>
  <ul v-else class="list-unstyled mb-0">
    <li v-for="s in sanciones" :key="s.id" class="fila">
      <div class="text-break">
        <div class="fw-semibold">Art. {{ s.articulo }} · {{ s.sancion }}</div>
        <div class="small text-muted texto-pre-line">{{ s.motivo }}</div>
        <div class="small text-muted">{{ periodoSancion(s) || `Cargada el ${fechaArg(s.fecha_carga, '-')}` }}</div>
      </div>
      <span class="estado-pill flex-shrink-0" :class="estadoSancion(s).clase">{{ estadoSancion(s).texto }}</span>
    </li>
  </ul>
</template>

<script setup>
import { fechaArg } from '@/utils/fechas'
import { estadoSancion, periodoSancion } from '@/utils/sanciones'

// Sanciones de una persona, en lista. Se usa en el listado y al cargar una nueva
defineProps({ sanciones: { type: Array, required: true } })
</script>

<style scoped>
.fila { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; padding: 0.65rem 0; border-bottom: 1px solid var(--o-borde, #e2e8f0); }
.fila:last-child { padding-bottom: 0; border-bottom: 0; }
</style>
