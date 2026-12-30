<template>
  <div class="alert alert-warning small d-flex flex-wrap align-items-center gap-2 mb-0" role="alert">
    <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
    <span class="flex-grow-1">{{ mensaje }}</span>
    <button type="button" class="btn btn-sm btn-outline-dark fw-bold rounded-pill px-3" @click="emit('reintentar')">
      <i class="bi bi-arrow-clockwise me-1" aria-hidden="true"></i>Reintentar
    </button>
  </div>
</template>

<script setup>
// Falta una parte de los datos, pero la pantalla se puede seguir usando.
// Si no se pudo cargar nada, va EstadoError
defineProps({ mensaje: { type: String, required: true } })
const emit = defineEmits(['reintentar'])
</script>
