<template>
  <span class="d-inline-flex align-items-center gap-2">
    <input
      v-for="(_, i) in goles"
      :key="i"
      v-model="goles[i]"
      type="text"
      inputmode="numeric"
      maxlength="2"
      autocomplete="off"
      class="form-control casilla shadow-none"
      :class="{ 'order-3': i === 1 }"
      :aria-label="`Goles de ${nombreLugar(i ? partido.visitante : partido.local)}`"
      :disabled="disabled"
      @input="limpiar(i)"
      @focus="$event.target.select()"
    >
    <span class="order-2" aria-hidden="true">–</span>
  </span>
</template>

<script setup>
import { nombreLugar } from '@/utils/prode'

// Las dos casillas de goles. v-model: ['30', '25'] (texto; vacío = sin cargar)
const goles = defineModel({ type: Array, required: true })
defineProps({
  partido: { type: Object, required: true },
  disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['cambio'])

const limpiar = (i) => {
  goles.value[i] = String(goles.value[i]).replace(/\D/g, '')
  emit('cambio')
}
</script>

<style scoped>
.casilla { width: 52px; height: 44px; padding: 0; text-align: center; font-size: 1.1rem; font-weight: 700; }
</style>
