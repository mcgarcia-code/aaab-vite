<template>
  <ModalBase :show="show" :hay-cambios="hayCambios" titulo="Saldo inicial" icono="account_balance_wallet" colorIcono="bg-danger-subtle text-danger" maxWidth="440px" @close="emit('close')">
    <form id="formSaldoInicial" class="text-start" novalidate @submit.prevent="guardar">
      <p class="small text-muted">Cuánto hay al {{ diaInicioBalance }}, antes de cualquier movimiento de ese día. Se puede corregir hasta que cierres {{ nombreMesInicio }}.</p>
      <div v-for="c in CUENTAS" :key="c.clave" class="mb-3">
        <label :for="`inicio-${c.clave}`" class="small fw-bold mb-1">{{ c.etiqueta }} *</label>
        <input :id="`inicio-${c.clave}`" v-model="form[c.clave]" type="number" min="0" step="0.01" inputmode="decimal" class="form-control shadow-none" placeholder="Si no hay, poné 0">
      </div>
      <div v-if="error" class="alert alert-danger small py-2 mb-0" role="alert">{{ error }}</div>
    </form>
    <template #footer="{ cerrar }">
      <div class="w-100 d-flex justify-content-center gap-3">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-50" @click="cerrar">Cancelar</button>
        <button type="submit" form="formSaldoInicial" class="btn btn-danger rounded-pill px-3 fw-bold w-50" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar' }}
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, reactive, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { diaInicioBalance, nombreMesInicio } from '@/utils/balance'

const props = defineProps({
  show: { type: Boolean, default: false },
  inicio: { type: Object, default: null } // null: todavía no se cargó
})
const emit = defineEmits(['close', 'guardado'])
const toast = inject('toast')

const CUENTAS = [
  { clave: 'efectivo', etiqueta: 'Efectivo, en pesos' },
  { clave: 'transferencia', etiqueta: 'Banco, en pesos' },
  { clave: 'dolares', etiqueta: 'Dólares' }
]
const form = reactive({ efectivo: '', transferencia: '', dolares: '' })
const error = ref('')
const guardando = ref(false)
const { hayCambios } = useCambiosSinGuardar(() => ({ ...form }), () => props.show)
watch(() => props.show, () => {
  for (const { clave } of CUENTAS) form[clave] = props.inicio ? Number(props.inicio[clave]) : ''
  error.value = ''
})

const guardar = async () => {
  if (guardando.value) return
  error.value = CUENTAS.some(c => form[c.clave] === '' || !(Number(form[c.clave]) >= 0)) ? 'Completá los tres saldos. Si no hay, poné 0.' : ''
  if (error.value) return
  guardando.value = true
  const res = await api.post({ entity: 'balance', action: 'guardarInicioBalance', payload: { efectivo: Number(form.efectivo), transferencia: Number(form.transferencia), dolares: Number(form.dolares) } })
  guardando.value = false
  if (!res.ok) {
    error.value = res.message || 'No se pudo guardar el saldo inicial.'
    return
  }
  toast({ titulo: 'Saldo inicial guardado', mensaje: 'El balance ya lo toma.', tipo: 'success' })
  emit('guardado')
}
</script>

<style scoped>
</style>
