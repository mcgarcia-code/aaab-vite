<template>
  <button v-if="fila.admiteSubconceptos" type="button" class="btn btn-light btn-sm border rounded-pill px-3 solo-icono" title="Agregar subconcepto" :aria-label="`Agregar subconcepto a ${fila.etiqueta}`" @click="emit('sub', fila)"><i class="bi bi-plus-lg" aria-hidden="true"></i></button>
  <template v-if="fila.editable">
    <button type="button" class="btn btn-light btn-sm border rounded-pill px-3 solo-icono" title="Cambiar el nombre" :aria-label="`Cambiar el nombre de ${fila.etiqueta}`" @click="emit('renombrar', fila)"><i class="bi bi-pencil" aria-hidden="true"></i></button>
    <button v-if="fila.eliminable" type="button" class="btn btn-light btn-sm border rounded-pill text-danger px-3 solo-icono" title="Eliminar" :aria-label="`Eliminar ${fila.etiqueta}`" @click="emit('eliminar', fila)"><i class="bi bi-trash" aria-hidden="true"></i></button>
  </template>
</template>

<script setup>
// Botones de los conceptos creados a mano (los del sistema no se renombran ni se eliminan;
// los que usa el cálculo de aportes se renombran, pero no se eliminan)
defineProps({ fila: { type: Object, required: true } })
const emit = defineEmits(['sub', 'renombrar', 'eliminar'])
</script>

<style scoped>
</style>
