<template>
  <ModalBase :show="!!pedido" :titulo="pedido?.devolucion ? 'Devolver la plata' : pedido?.informado ? 'Confirmar pago' : 'Marcar pagado'" icono="account_balance_wallet" colorIcono="bg-success-subtle text-success" maxWidth="420px" @close="emit('close')">
    <form v-if="pedido" id="formMedioPago" class="text-start" novalidate @submit.prevent="guardar">
      <p class="mb-3 text-center"><strong>{{ pedido.compra.arbitro }}</strong> · Pedido #{{ pedido.compra.id }} · {{ pesos(pedido.monto) }}</p>
      <label for="fechaPagoPedido" class="small fw-bold mb-1">{{ pedido.devolucion ? '¿Qué día se lo devolviste? *' : '¿Qué día pagó? *' }}</label>
      <input id="fechaPagoPedido" v-model="fecha" type="date" :max="hoyISO()" class="form-control shadow-none">
      <span class="small text-muted d-block mt-1 mb-3">Cuenta en el balance de ese mes.</span>
      <p v-if="pedido.informado" class="small mb-0">Confirmalo si ya viste la transferencia en la cuenta. Se le avisa al árbitro.</p>
      <template v-else>
      <span class="small fw-bold d-block mb-1">{{ pedido.devolucion ? '¿Cómo se lo devolviste? *' : '¿Cómo pagó? *' }}</span>
      <div class="btn-group w-100" role="group" aria-label="Efectivo o transferencia">
        <button v-for="m in MEDIOS_PAGO" :key="m.clave" type="button" class="btn fw-bold" :class="medio === m.clave ? 'btn-dark' : 'btn-outline-dark'" :aria-pressed="medio === m.clave" @click="medio = m.clave">{{ m.etiqueta }}</button>
      </div>
      </template>
      <p v-if="pedido.devolucion" class="small text-muted mt-3 mb-0">Se carga solo como egreso en Ingresos y egresos.</p>
      <div v-if="error" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ error }}</div>
    </form>
    <template #footer="{ cerrar }">
      <div class="w-100 d-flex justify-content-center gap-3">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-50" @click="cerrar">Cancelar</button>
        <button type="submit" form="formMedioPago" class="btn btn-success rounded-pill px-3 fw-bold w-50" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : pedido?.informado ? 'Confirmar pago' : 'Guardar' }}
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, watch } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import { MEDIOS_PAGO, errorDePago } from '@/utils/aportes'
import { pesos } from '@/utils/indumentaria'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

// pedido: { compra, monto, devolucion, informado } o null (cerrado). informado: la transferencia que avisó el árbitro.
// Emite "guardar" con { medio, fecha }
const props = defineProps({
  pedido: { type: Object, default: null },
  guardando: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'guardar'])

const medio = ref('')
const fecha = ref('')
const error = ref('')
watch(() => props.pedido, () => {
  medio.value = props.pedido?.informado ? 'transferencia' : ''
  fecha.value = props.pedido?.informado?.fecha || hoyISO()
  error.value = ''
})

const guardar = () => {
  if (props.guardando) return
  error.value = errorDePago({ medio: medio.value, monto: props.pedido.monto, fecha: fecha.value }, hoyISO())
  if (!error.value) emit('guardar', { medio: medio.value, fecha: fecha.value })
}
</script>

<style scoped>
</style>
