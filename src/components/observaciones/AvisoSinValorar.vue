<template>
  <div v-if="cantidad" class="alert alert-warning small py-2 px-3 mt-2 mb-0 d-flex align-items-start gap-2" role="status">
    <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
    <span>
      {{ cantidad === 1 ? 'Este análisis tiene 1 situación sin valorar' : `Este análisis tiene ${cantidad} situaciones sin valorar` }}:
      no cuentan en el porcentaje de correctas. Valoralas en AAAB TV (panel de árbitro, Estudio → Revisar evento){{ despues ? ' y después tocá “Actualizar con el análisis”' : '' }}.
    </span>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { obtenerMiAnalisis } from '@/api/observacionesEstadisticas'
import { sinValorar } from '@/utils/aaabTv'

// Aviso al elegir un análisis para la observación: cuántas situaciones todavía no tienen decisión.
// idEvento: el análisis elegido (se lee del usuario). tags: los del análisis ya vinculado (no se pide nada).
// despues: la observación ya existe y se puede actualizar con el análisis
const props = defineProps({
  idEvento: { type: String, default: '' },
  tags: { type: Array, default: null },
  despues: { type: Boolean, default: false }
})

const cantidad = ref(0)

watch(() => [props.idEvento, props.tags], async () => {
  if (props.tags) {
    cantidad.value = sinValorar(props.tags)
    return
  }
  cantidad.value = 0
  if (!props.idEvento) return
  const pedido = props.idEvento
  const res = await obtenerMiAnalisis(pedido)
  if (pedido === props.idEvento && res?.ok && res.payload) cantidad.value = sinValorar(res.payload.tags || [])
}, { immediate: true })
</script>
