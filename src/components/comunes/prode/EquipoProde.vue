<template>
  <span class="equipo" :class="{ derecha, 'text-muted': !codigo }">
    <img v-if="codigo" :src="`/banderas/${codigo}.png`" class="bandera" width="28" height="19" alt="" loading="lazy">
    <span class="nombre">{{ nombreLugar(codigo || lugar) }}</span>
  </span>
</template>

<script setup>
import { nombreLugar } from '@/utils/prode'

// Bandera y nombre de un equipo del prode, o el lugar que todavía no se conoce ("1.º grupo A")
defineProps({
  codigo: { type: String, default: null },
  lugar: { type: String, default: '' },
  derecha: { type: Boolean, default: false }
})
</script>

<style scoped>
.equipo { display: flex; align-items: center; gap: 8px; min-width: 0; font-weight: 700; line-height: 1.2; }
.equipo.text-muted { font-weight: 600; font-size: 0.85rem; }
.derecha { flex-direction: row-reverse; text-align: right; }
.bandera { flex-shrink: 0; width: 28px; height: 19px; object-fit: cover; border-radius: 3px; border: 1px solid var(--bs-border-color); }
.nombre { min-width: 0; overflow-wrap: break-word; }
@media (max-width: 575.98px) {
  .equipo { flex-direction: column; align-items: flex-start; gap: 4px; font-size: 0.9rem; }
  .derecha { align-items: flex-end; }
}
</style>
