<template>
  <div class="d-flex gap-2 flex-shrink-0">
    <a
      v-for="m in manuales"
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
import { computed } from 'vue'
import { useAaabTv } from '@/composables/useAaabTv'

// Botón Ayuda de AAAB TV: abre el manual en PDF que corresponde al rol (public/manuales)
const props = defineProps({
  // En el panel admin se ofrecen los dos manuales
  ambos: { type: Boolean, default: false }
})

const { puedePublicar } = useAaabTv()

const MANUAL_OBSERVADORES = { archivo: 'manual-aaab-tv-observadores.pdf', titulo: 'el manual para observadores y coordinadores', etiqueta: 'Ayuda' }
const MANUAL_ARBITROS = { archivo: 'manual-aaab-tv-arbitros.pdf', titulo: 'el manual para árbitros', etiqueta: 'Ayuda' }

const manuales = computed(() => {
  if (props.ambos) {
    return [
      { ...MANUAL_OBSERVADORES, etiqueta: 'Manual observadores' },
      { ...MANUAL_ARBITROS, etiqueta: 'Manual árbitros' }
    ]
  }
  return [puedePublicar.value ? MANUAL_OBSERVADORES : MANUAL_ARBITROS]
})
</script>
