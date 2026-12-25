<template>
  <div class="d-flex flex-column flex-lg-row align-items-lg-center gap-2 gap-lg-3 px-3 py-2">
    <div class="flex-grow-1 min-w-0 d-flex justify-content-between align-items-baseline gap-3">
      <span class="text-break" :class="{ 'fw-bold': !fila.esHijo }">{{ fila.etiqueta }}</span>
      <strong v-if="fila.estado === 'definido'" class="text-nowrap">{{ valor }}</strong>
      <span v-else :class="['estado-pill flex-shrink-0', fila.estado === 'exenta' ? 'estado-gris' : 'estado-ambar']">{{ valor }}</span>
    </div>
    <div class="d-flex flex-wrap gap-2 flex-shrink-0">
      <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Editar el valor de ${fila.etiqueta}`" @click="emit('editar', fila)">Editar</button>
      <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Historial de ${fila.etiqueta}`" @click="emit('historial', fila)">Historial</button>
      <slot name="mas"></slot>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { dinero, porcentaje } from '@/utils/aportes'

// Un concepto con su valor vigente. fila: { etiqueta, clave, valor, estado: 'definido' | 'exenta' | 'sin_definir', esHijo }
const props = defineProps({ fila: { type: Object, required: true } })
const emit = defineEmits(['editar', 'historial'])

const valor = computed(() => {
  const { estado, clave, valor } = props.fila
  if (estado === 'exenta') return 'Exenta'
  if (estado === 'sin_definir') return 'Sin valor'
  return clave === 'porcentaje_aporte' ? porcentaje(valor) : dinero(valor)
})
</script>

<style scoped>
.min-w-0 { min-width: 0; }
</style>
