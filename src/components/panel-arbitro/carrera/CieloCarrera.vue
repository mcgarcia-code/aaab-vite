<template>
  <g v-if="luz === 'noche'">
    <g fill="#fff"><circle v-for="([x, y, r], i) in ESTRELLAS" :key="i" :cx="x" :cy="y" :r="r" /></g>
    <path d="M418 10a16 16 0 1 0 15 23a14 14 0 0 1-15-23z" fill="#fff3c4" />
  </g>
  <g v-else>
    <circle :cx="luz === 'dia' ? 420 : 60" :cy="luz === 'dia' ? 26 : 44" r="17" fill="#ffd95a" />
    <g fill="#ffffffb0"><ellipse cx="66" cy="24" rx="34" ry="11" /><ellipse cx="92" cy="16" rx="24" ry="12" /><ellipse cx="366" cy="38" rx="30" ry="9" /></g>
  </g>
</template>

<script setup>
defineProps({ luz: { type: String, required: true } }) // dia | tarde | noche
const ESTRELLAS = [[30, 28, 1.6], [96, 10, 1.3], [330, 14, 1.6], [458, 60, 1.3], [62, 54, 1], [380, 46, 1.2], [140, 26, 1.1]]
</script>
