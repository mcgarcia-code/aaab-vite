<template>
  <div v-if="categorias.length" class="d-flex flex-wrap gap-1">
    <span v-for="c in categorias" :key="c.categoria" class="badge rounded-pill text-bg-light border fw-semibold categoria" :title="`${c.categoria}: ${c.cantidad} ${c.cantidad === 1 ? 'partido' : 'partidos'}`">
      {{ c.categoria }} <span class="text-muted">{{ c.cantidad }}</span>
    </span>
  </div>
  <span v-else class="text-muted">—</span>
</template>

<script setup>
// Las categorías en las que más partidos tuvo la persona (el back manda las 3 primeras)
defineProps({
  categorias: { type: Array, default: () => [] }
})
</script>

<style scoped>
.categoria {
  max-width: 100%;
  white-space: normal;
  text-align: left;
}
</style>
