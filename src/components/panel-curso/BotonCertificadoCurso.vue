<template>
  <!-- Descarga del certificado de aprobación del curso (solo alumnos aprobados) -->
  <button type="button" class="btn btn-sm fw-bold" :class="clase" :disabled="descargando" @click="descargar">
    <span v-if="descargando" class="spinner-border spinner-border-sm me-1"></span>
    <i v-else class="bi bi-file-earmark-pdf me-1"></i>Descargar mi certificado
  </button>
</template>

<script setup>
import { ref, inject } from 'vue'
import { api } from '@/api/api'

defineProps({
  clase: { type: String, default: 'btn-outline-success' },
})
const toast = inject('toast', null)
const descargando = ref(false)

const descargar = async () => {
  descargando.value = true
  try {
    await api.getFile({ entity: 'certificado_curso_arbitro', action: 'descargarCertificadoCurso', payload: {} }, 'certificado_curso_arbitros.pdf')
  } catch (e) {
    toast?.({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    descargando.value = false
  }
}
</script>
