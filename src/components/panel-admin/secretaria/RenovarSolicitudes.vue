<template>
  <ModalBase :show="show" titulo="Renovar solicitudes" icono="bi-arrow-repeat" color-icono="bg-success-subtle text-success" max-width="640px" @close="emit('close')">
    <p class="text-muted small">
      Se crea una solicitud igual que sigue a continuación de la anterior. La original queda como historial.
    </p>
    <div class="mb-3">
      <label for="renovar-hasta" class="form-label small fw-bold text-dark mb-1">Nueva fecha hasta *</label>
      <input id="renovar-hasta" v-model="hasta" type="date" :min="minimo" class="form-control shadow-none" :class="{ 'is-invalid': error }">
      <div class="invalid-feedback">{{ error }}</div>
    </div>
    <div v-if="solicitudes.length > 1" class="form-check mb-2">
      <input id="renovar-todas" type="checkbox" class="form-check-input" :checked="todas" @change="elegidas = todas ? [] : solicitudes.map(s => s.id)">
      <label for="renovar-todas" class="form-check-label small fw-bold">Elegir todas</label>
    </div>
    <ul class="list-group small lista">
      <li v-for="s in solicitudes" :key="s.id" class="list-group-item d-flex align-items-start gap-2">
        <input v-if="solicitudes.length > 1" :id="`renovar-${s.id}`" v-model="elegidas" type="checkbox" class="form-check-input flex-shrink-0" :value="s.id">
        <label :for="`renovar-${s.id}`" class="flex-grow-1 text-break">
          <span class="fw-bold">{{ s.apellido }}, {{ s.nombre }}</span>
          <span class="d-block">{{ textoSolicitud(s) }}</span>
          <span class="d-block text-muted">{{ textoVence(s) }} · la nueva rige desde el {{ fechaArg(inicioRenovacion(s)) }}</span>
        </label>
      </li>
    </ul>

    <template #footer>
      <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold w-100" :disabled="enviando || !elegidas.length" @click="renovar">
        <span v-if="enviando" class="spinner-border spinner-border-sm me-1"></span>
        {{ elegidas.length ? `Renovar ${elegidas.length} ${elegidas.length === 1 ? 'solicitud' : 'solicitudes'}` : 'Elegí cuáles renovar' }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { fechaArg } from '@/utils/fechas'
import { hastaSugerida, inicioRenovacion, textoSolicitud, textoVence } from '@/utils/solicitudesInstitucionales'

const props = defineProps({
  show: { type: Boolean, default: false },
  solicitudes: { type: Array, required: true }
})
const emit = defineEmits(['close', 'renovadas'])
const toast = inject('toast')

const elegidas = ref([])
const hasta = ref('')
const error = ref('')
const enviando = ref(false)

const todas = computed(() => elegidas.value.length === props.solicitudes.length)
// La fecha nueva tiene que alcanzar a la que empieza más tarde
const minimo = computed(() => props.solicitudes.filter(s => elegidas.value.includes(s.id)).map(s => inicioRenovacion(s)).sort().at(-1) || '')

watch(() => props.show, (abierto) => {
  if (!abierto) return
  elegidas.value = props.solicitudes.map(s => s.id)
  hasta.value = hastaSugerida(props.solicitudes)
  error.value = ''
})

const renovar = async () => {
  if (enviando.value || !elegidas.value.length) return
  error.value = !hasta.value ? 'Elegí la fecha.' : hasta.value < minimo.value ? `Tiene que ser desde el ${fechaArg(minimo.value)}.` : ''
  if (error.value) return
  enviando.value = true
  const res = await api.post({ entity: 'solicitudes', action: 'renovarSolicitudes', payload: { ids: elegidas.value, fecha_hasta: hasta.value } })
  enviando.value = false
  if (!res?.ok) {
    toast({ titulo: 'No se pudo renovar', mensaje: res?.message || 'Intentá de nuevo.', tipo: 'danger' })
    return
  }
  const { renovadas } = res.payload
  toast(renovadas
    ? { titulo: 'Listo', mensaje: `${renovadas === 1 ? 'Se renovó 1 solicitud' : `Se renovaron ${renovadas} solicitudes`} hasta el ${fechaArg(hasta.value)}.`, tipo: 'success' }
    : { titulo: 'Sin cambios', mensaje: 'Ya estaban renovadas.', tipo: 'warning' })
  emit('renovadas')
}
</script>

<style scoped>
.lista { max-height: 42vh; overflow-y: auto; }
</style>
