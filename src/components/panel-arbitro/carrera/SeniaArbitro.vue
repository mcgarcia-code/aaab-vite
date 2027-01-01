<template>
  <!-- Quien arbitra, de frente y de la cintura para arriba, haciendo una gestoforma de SENIAS -->
  <svg viewBox="-64 -122 128 100" aria-hidden="true">
    <path d="M-10-66H10Q16-65 15-57L13-24H-13L-15-57Q-16-65-10-66Z" fill="#22202b" />
    <path d="M-10-66H10Q16-65 15.400-58H-15.400Q-16-65-10-66Z" fill="#f4c430" />
    <path d="M-5-66L0-59L5-66Z" fill="#e5b08a" />
    <circle cy="-80" r="14" fill="#e5b08a" />
    <circle cx="-5" cy="-79" r="1.800" fill="#221a1a" /><circle cx="5" cy="-79" r="1.800" fill="#221a1a" />
    <path d="M-4-72Q0-70 4-72" stroke="#7a2b2b" stroke-width="1.600" fill="none" stroke-linecap="round" />
    <path d="M-14.500-80C-16-98 16-98 14.500-80C11-88-10-89-14.500-80Z" fill="#3a2618" />
    <g v-for="b in brazos" :key="b.x">
      <path :d="`M${b.x}-59L${b.codo}L${b.mano}`" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round" />
      <path :d="`M${b.x}-59L${b.codo}L${b.mano}`" stroke="#d99f78" stroke-width="6.500" fill="none" stroke-linecap="round" stroke-linejoin="round" />
      <path :d="`M${b.x}-59L${b.manga}`" stroke="#f4c430" stroke-width="9" fill="none" stroke-linecap="round" />
      <g :transform="`translate(${b.mano}) rotate(${b.giro})`" fill="#e5b08a" stroke="#9c6844" stroke-width=".8">
        <rect v-if="b.forma === 'abierta'" x="-2" y="-2.800" width="13" height="5.600" rx="2.800" />
        <g v-else-if="b.forma === 'palma'"><rect v-for="d in 4" :key="d" x="3" :y="-7 + d * 2.600" width="8.500" height="2.400" rx="1.200" /><rect x="-3" y="-5" width="8" height="10.500" rx="3" /></g>
        <g v-else-if="b.forma === 'dedos'"><rect x="3" y="-4" width="11" height="2.800" rx="1.400" transform="rotate(-12)" /><rect x="3" y="1.200" width="11" height="2.800" rx="1.400" transform="rotate(12)" /><circle r="5" /></g>
        <rect v-else-if="b.forma === 'caida'" x="-2" y="-2.800" width="12" height="5.600" rx="2.800" transform="rotate(70)" />
        <circle v-else-if="b.forma === 'punio'" r="5.200" />
      </g>
    </g>
    <g v-if="senia.te" fill="#e5b08a" stroke="#9c6844" stroke-width=".8"><rect x="22" y="-64" width="6" height="18" rx="3" /><rect x="13" y="-68" width="24" height="6" rx="3" /></g>
    <rect v-if="senia.tarjeta" x="-30" y="-116" width="12" height="16" rx="1.500" :fill="senia.tarjeta" stroke="#7d6400" stroke-width=".8" />
    <path v-for="f in senia.flechas || []" :key="f" :d="f" stroke="#dc2626" stroke-width="2.600" fill="none" stroke-linecap="round" marker-end="url(#puntaSenia)" />
    <defs><marker id="puntaSenia" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#dc2626" /></marker></defs>
  </svg>
</template>

<script setup>
import { computed } from 'vue'
import { SENIAS } from '@/utils/carrera/preguntasPartido'

const props = defineProps({
  clave: { type: String, required: true } // de SENIAS
})
const senia = computed(() => SENIAS[props.clave])
// El brazo que no hace nada cuelga al costado
const brazos = computed(() => [['izq', -13, 0], ['der', 13, 1]].map(([lado, x, i]) => {
  const [codo, mano] = senia.value[lado] || [[x * 1.6, -44], [x * 1.55, -28]]
  return {
    x, codo, mano, forma: senia.value[lado] ? senia.value.manos[i] : 'punio',
    manga: [x + (codo[0] - x) * 0.6, -59 + (codo[1] + 59) * 0.6],
    giro: Math.atan2(mano[1] - codo[1], mano[0] - codo[0]) * 180 / Math.PI
  }
}))
</script>

<style scoped>
svg { display: block; width: 100%; max-height: 190px; border-radius: 10px; background: #e3edf7; }
</style>
