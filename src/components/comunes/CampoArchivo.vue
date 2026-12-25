<template>
  <div>
    <input ref="entrada" type="file" accept="image/*,application/pdf" class="d-none" :aria-label="etiqueta" @change="elegir">
    <button v-if="!modelValue" type="button" class="btn btn-light border rounded-pill fw-bold btn-sm px-3" :disabled="leyendo" @click="entrada?.click()">
      <span v-if="leyendo" class="spinner-border spinner-border-sm me-1"></span>
      <i v-else class="bi bi-paperclip me-1" aria-hidden="true"></i>{{ etiqueta }}
    </button>
    <div v-else class="d-flex align-items-center gap-2 border rounded-3 p-2">
      <i class="bi fs-4" :class="modelValue.type === 'application/pdf' ? 'bi-file-earmark-pdf text-danger' : 'bi-image text-secondary'" aria-hidden="true"></i>
      <span class="small fw-bold text-truncate flex-grow-1">{{ modelValue.name }}</span>
      <button type="button" class="btn btn-light btn-sm border rounded-pill px-3" @click="emit('update:modelValue', null)">Quitar</button>
    </div>
    <p v-if="error" class="small text-danger mt-1 mb-0" role="alert">{{ error }}</p>
    <p v-else-if="!modelValue" class="small text-muted mt-1 mb-0">{{ obligatorio ? 'Una' : 'Opcional: una' }} foto o un PDF de hasta 5 MB.</p>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { prepararArchivo } from '@/utils/imagenes'

// v-model: el archivo elegido (File, la foto ya achicada) o null
defineProps({
  modelValue: { type: Object, default: null },
  etiqueta: { type: String, default: 'Adjuntar archivo' },
  obligatorio: { type: Boolean, default: false } // solo cambia el texto: lo valida el formulario
})
const emit = defineEmits(['update:modelValue'])

const entrada = ref(null)
const leyendo = ref(false)
const error = ref('')

const elegir = async (evento) => {
  const elegido = evento.target.files?.[0]
  evento.target.value = ''
  if (!elegido) return
  error.value = ''
  leyendo.value = true
  try {
    emit('update:modelValue', await prepararArchivo(elegido))
  } catch (err) {
    error.value = err.message
  } finally {
    leyendo.value = false
  }
}
</script>

<style scoped>
</style>
