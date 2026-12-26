<template>
  <div class="small text-dark">
    <p class="m-0"><strong class="text-muted">Cargada el:</strong> {{ cargada ? fechaHoraArg(cargada) : 'Sin registrar' }}</p>
    <p class="m-0 mt-1"><strong class="text-muted">Aprobada el:</strong> {{ textoAprobada }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { fechaHoraArg } from '@/utils/fechas'

// Fecha de carga y de aprobación, igual en todos los modales de observaciones.
// Las aprobadas antes de que se guardara la fecha dicen "Sin registrar"
const props = defineProps({
  cargada: { type: String, default: '' },
  aprobada: { type: String, default: '' },
  estado: { type: String, default: 'pendiente' }
})
const textoAprobada = computed(() => {
  const estado = String(props.estado || 'pendiente').toLowerCase()
  if (estado === 'aprobada') return props.aprobada ? fechaHoraArg(props.aprobada) : 'Sin registrar'
  return estado === 'pendiente' ? 'Todavía no se aprobó' : 'No se aprobó'
})
</script>

<style scoped>
</style>
