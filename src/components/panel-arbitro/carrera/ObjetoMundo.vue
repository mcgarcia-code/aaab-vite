<template>
  <!-- Algo que se puede tocar en la escena. El dibujo va en el slot; si no está disponible, no se ve -->
  <g v-if="objeto" class="objeto" role="button" tabindex="0" :aria-label="objeto.nombre" @click.stop="mundo.tocar(id)" @keydown.enter.prevent="mundo.tocar(id)" @keydown.space.prevent="mundo.tocar(id)">
    <rect :x="objeto.x - 34" :y="objeto.y - Math.max(objeto.alto, 60)" width="68" :height="Math.max(objeto.alto, 60)" fill="transparent" />
    <g class="dibujo"><slot /></g>
  </g>
</template>

<script setup>
import { computed, inject } from 'vue'

const props = defineProps({ id: { type: String, required: true } })
const mundo = inject('mundoCarrera') // { tocar(id), objetos }
const objeto = computed(() => mundo.objetos.value.find(o => o.id === props.id))
</script>

<style scoped>
.objeto { cursor: pointer; outline: none; }
.objeto:focus-visible .dibujo { filter: drop-shadow(0 0 2px #fff) drop-shadow(0 0 3px #ffc93c); }
@media (hover: hover) { .objeto:hover .dibujo { filter: drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 3px #ffc93c); } }
</style>
