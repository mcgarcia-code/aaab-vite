<template>
  <div v-if="consultando" class="small text-muted">
    <span class="spinner-border spinner-border-sm me-1"></span>Revisando si tiene partidos en esas fechas...
  </div>
  <div v-else-if="error" class="small text-muted"><i class="bi bi-exclamation-circle me-1"></i>No se pudo revisar si tiene partidos en esas fechas.</div>
  <div v-else-if="designaciones.length" class="alert alert-warning small mb-0 py-2 px-3" role="alert">
    <strong>Ya tiene {{ designaciones.length }} {{ designaciones.length === 1 ? 'designación' : 'designaciones' }} en esas fechas.</strong>
    {{ aclaracion }}
    <ul class="mb-0 mt-1 ps-3 lista">
      <li v-for="d in designaciones" :key="d.tipo + d.id">{{ etiquetaDesignacion(d) }}</li>
    </ul>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { obtenerDesignacionesEnFechas } from '@/api/licencias'
import { etiquetaDesignacion } from '@/utils/avisoLicencias'

// Aviso dentro del formulario de licencia o de sanción: partidos y mini que la persona ya tiene en esas fechas
const props = defineProps({
  idArbitro: { type: [Number, String], default: '' },
  desde: { type: String, default: '' },
  hasta: { type: String, default: '' },
  indeterminado: { type: Boolean, default: false },
  aclaracion: { type: String, default: 'La licencia no las saca: hay que buscar reemplazo desde Designaciones.' }
})

const designaciones = ref([])
const consultando = ref(false)
const error = ref(false)
let pedido = 0

watch(() => [props.idArbitro, props.desde, props.hasta, props.indeterminado], async ([idArbitro, desde, hasta, indeterminado]) => {
  const actual = ++pedido
  designaciones.value = []
  error.value = false
  consultando.value = false
  if (!idArbitro || (!indeterminado && (!desde || (hasta && hasta < desde)))) return
  consultando.value = true
  const lista = await obtenerDesignacionesEnFechas({ idArbitro, desde, hasta, indeterminado })
  if (actual !== pedido) return // cambió la persona o la fecha mientras respondía
  consultando.value = false
  error.value = lista === null
  designaciones.value = lista || []
}, { immediate: true })
</script>

<style scoped>
.lista { max-height: 160px; overflow-y: auto; }
</style>
