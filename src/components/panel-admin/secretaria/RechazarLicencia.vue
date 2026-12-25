<template>
  <ModalBase :show="!!licencia" titulo="Rechazar licencia" icono="bi-x-circle" max-width="480px" @close="emit('close')">
    <form v-if="licencia" id="formRechazarLicencia" class="text-start" @submit.prevent="confirmar">
      <p class="small mb-3"><strong>{{ licencia.apellido }}, {{ licencia.nombre }}</strong> · {{ fechas }}</p>
      <label for="motivo-rechazo-licencia" class="small fw-bold mb-1">Motivo del rechazo *</label>
      <textarea id="motivo-rechazo-licencia" v-model="motivo" rows="3" maxlength="300" class="form-control shadow-none" placeholder="Ej: No enviaste el certificado médico"></textarea>
      <small class="text-muted d-block mt-1">Lo ve en su panel y le llega como aviso y por email.</small>
    </form>
    <template #footer="{ cerrar }">
      <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold w-100" :disabled="guardando" @click="cerrar">CANCELAR</button>
      <button type="submit" form="formRechazarLicencia" class="btn btn-danger rounded-pill px-4 fw-bold w-100" :disabled="guardando || motivo.trim().length < 5">
        <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>RECHAZAR
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, watch } from 'vue'
import ModalBase from '@/components/ModalBase.vue'

const props = defineProps({
  licencia: { type: Object, default: null }, // null: cerrado
  fechas: { type: String, default: '' },
  guardando: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'confirmar'])

const motivo = ref('')
watch(() => props.licencia, () => { motivo.value = '' })

const confirmar = () => {
  if (props.guardando || motivo.value.trim().length < 5) return
  emit('confirmar', motivo.value.trim())
}
</script>
