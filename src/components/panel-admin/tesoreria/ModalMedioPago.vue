<template>
  <ModalBase :show="!!pedido" :titulo="pedido?.devolucion ? 'Devolver la plata' : 'Marcar pagado'" icono="account_balance_wallet" colorIcono="bg-success-subtle text-success" maxWidth="420px" @close="emit('close')">
    <div v-if="pedido" class="text-center">
      <p class="mb-3"><strong>{{ pedido.compra.arbitro }}</strong> · Pedido #{{ pedido.compra.id }} · {{ pesos(pedido.monto) }}</p>
      <span class="small fw-bold d-block mb-2">{{ pedido.devolucion ? '¿Cómo se lo devolviste?' : '¿Cómo pagó?' }}</span>
      <div class="d-flex gap-2">
        <button v-for="m in MEDIOS_PAGO" :key="m.clave" type="button" class="btn btn-outline-dark fw-bold w-50" :disabled="guardando" @click="emit('elegir', m.clave)">{{ m.etiqueta }}</button>
      </div>
      <p v-if="pedido.devolucion" class="small text-muted mt-3 mb-0">Se carga solo como egreso de hoy en Ingresos y egresos.</p>
    </div>
  </ModalBase>
</template>

<script setup>
import ModalBase from '@/components/ModalBase.vue'
import { MEDIOS_PAGO } from '@/utils/aportes'
import { pesos } from '@/utils/indumentaria'

// pedido: { compra, monto, devolucion } o null (cerrado). Emite "elegir" con efectivo o transferencia
defineProps({
  pedido: { type: Object, default: null },
  guardando: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'elegir'])
</script>

<style scoped>
</style>
