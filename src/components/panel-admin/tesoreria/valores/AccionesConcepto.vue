<template>
  <button v-if="fila.admiteSubconceptos" type="button" class="btn btn-light btn-sm border rounded-pill px-3 solo-icono" title="Agregar subconcepto" :aria-label="`Agregar subconcepto a ${fila.etiqueta}`" @click="emit('sub', fila)"><i class="bi bi-plus-lg" aria-hidden="true"></i></button>
  <template v-if="fila.editable">
    <button type="button" class="btn btn-light btn-sm border rounded-pill px-3 solo-icono" title="Cambiar el nombre" :aria-label="`Cambiar el nombre de ${fila.etiqueta}`" @click="emit('renombrar', fila)"><i class="bi bi-pencil" aria-hidden="true"></i></button>
    <button v-if="fila.eliminable" type="button" class="btn btn-light btn-sm border rounded-pill text-danger px-3 solo-icono" title="Eliminar" :aria-label="`Eliminar ${fila.etiqueta}`" @click="emit('eliminar', fila)"><i class="bi bi-trash" aria-hidden="true"></i></button>
  </template>
  <button v-if="fila.motivoFijo" type="button" class="btn btn-light btn-sm border rounded-pill text-muted px-3 solo-icono" :title="fila.motivoFijo" :aria-label="`Por qué no se puede eliminar ${fila.etiqueta}`" @click="toast({ titulo: 'No se puede eliminar', mensaje: fila.motivoFijo, tipo: 'info' })"><i class="bi bi-lock" aria-hidden="true"></i></button>
</template>

<script setup>
import { inject } from 'vue'

// Botones de los conceptos creados a mano (los del sistema no se renombran ni se eliminan;
// los que usa el cálculo de aportes se renombran, pero no se eliminan: llevan un candado con el motivo)
defineProps({ fila: { type: Object, required: true } })
const emit = defineEmits(['sub', 'renombrar', 'eliminar'])
const toast = inject('toast')
</script>

<style scoped>
</style>
