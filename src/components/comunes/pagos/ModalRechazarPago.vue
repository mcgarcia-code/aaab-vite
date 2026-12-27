<template>
  <ModalBase :show="!!pago" icono="block" colorIcono="bg-danger-subtle text-danger" maxWidth="440px" @close="emit('close')">
    <template #header><div class="text-center"><span class="fw-bold fs-5">Rechazar pago</span></div></template>
    <form v-if="pago" class="text-start" novalidate @submit.prevent="rechazar">
      <p>{{ pago.persona }}: <strong>{{ dinero(pago.monto) }}</strong> del {{ fechaArg(pago.fecha) }}. Se le avisa y puede volver a informarlo.</p>
      <label for="motivoRechazo" class="small fw-bold mb-1">Motivo (lo va a leer) *</label>
      <input id="motivoRechazo" v-model.trim="motivo" maxlength="255" class="form-control shadow-none" placeholder="Ej: la transferencia no figura en la cuenta">
      <div v-if="error" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ error }}</div>
    </form>
    <template #footer="{ cerrar }">
      <div class="w-100 d-flex justify-content-center gap-3">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-50" @click="cerrar">Cancelar</button>
        <button type="button" class="btn btn-danger rounded-pill px-3 fw-bold w-50" :disabled="rechazando" @click="rechazar">
          <span v-if="rechazando" class="spinner-border spinner-border-sm me-1"></span>{{ rechazando ? 'Rechazando...' : 'Rechazar pago' }}
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { dinero } from '@/utils/aportes'
import { fechaArg } from '@/utils/fechas'

// Rechaza una transferencia que se informó desde la web. pago: { id, persona, monto, fecha } o null (cerrado)
const props = defineProps({
  pago: { type: Object, default: null },
  entity: { type: String, required: true },
  accion: { type: String, required: true }
})
const emit = defineEmits(['close', 'rechazado'])
const toast = inject('toast')

const motivo = ref('')
const error = ref('')
const rechazando = ref(false)
watch(() => props.pago, () => {
  motivo.value = ''
  error.value = ''
})

const rechazar = async () => {
  if (rechazando.value) return
  error.value = motivo.value.length < 3 ? 'Indicá el motivo del rechazo.' : ''
  if (error.value) return
  rechazando.value = true
  const res = await api.post({ entity: props.entity, action: props.accion, payload: { id: props.pago.id, motivo: motivo.value } })
  rechazando.value = false
  if (!res.ok) {
    error.value = res.message || 'No se pudo rechazar el pago.'
    return
  }
  toast({ titulo: 'Pago rechazado', mensaje: `Se le avisó a ${props.pago.persona}.`, tipo: 'success' })
  emit('rechazado')
}
</script>

<style scoped>
</style>
