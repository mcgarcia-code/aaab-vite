<template>
  <div class="d-flex flex-wrap gap-2 flex-shrink-0">
    <a
      v-for="m in MANUALES"
      :key="m.archivo"
      :href="`/manuales/${m.archivo}`"
      target="_blank"
      rel="noopener"
      class="btn btn-sm btn-outline-secondary rounded-pill d-inline-flex align-items-center gap-1 text-nowrap"
      :title="`Abrir ${m.titulo} (PDF)`"
    >
      <i class="bi bi-question-circle" aria-hidden="true"></i>
      {{ m.etiqueta }}
    </a>
  </div>
</template>

<script setup>
// Ayuda de AAAB TV: los dos manuales en PDF (public/manuales), para todos los roles
const MANUALES = [
  { archivo: 'manual-aaab-tv-observadores.pdf', titulo: 'el manual para observadores y coordinadores', etiqueta: 'Manual observadores' },
  { archivo: 'manual-aaab-tv-arbitros.pdf', titulo: 'el manual para árbitros', etiqueta: 'Manual árbitros' }
]
</script>
