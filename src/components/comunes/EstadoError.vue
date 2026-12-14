<template>
  <div class="estado-error" role="alert">
    <span class="estado-icono">
      <i class="bi bi-wifi-off"></i>
    </span>
    <p class="estado-titulo">{{ titulo }}</p>
    <p v-if="mensaje" class="estado-mensaje">{{ mensaje }}</p>
    <button type="button" class="btn btn-outline-danger btn-sm fw-bold rounded-pill px-3 mt-2" @click="emit('reintentar')">
      <i class="bi bi-arrow-clockwise me-1"></i>Reintentar
    </button>
  </div>
</template>

<script setup>
// Estado "no se pudo cargar": para que un error no se confunda con una lista vacía
defineProps({
  titulo: { type: String, default: 'No se pudo cargar la información' },
  mensaje: { type: String, default: 'Revisá tu conexión a internet e intentá de nuevo.' }
})
const emit = defineEmits(['reintentar'])
</script>

<style scoped>
.estado-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 6px;
  padding: 32px 16px;
}

.estado-icono {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--o-rojo-fondo, #fef2f2);
  color: #dc2626;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  margin-bottom: 4px;
}

.estado-titulo {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--o-texto, #0f172a);
}

.estado-mensaje {
  margin: 0;
  font-size: 0.85rem;
  color: var(--o-texto-medio, #475569);
  max-width: 360px;
}
</style>
