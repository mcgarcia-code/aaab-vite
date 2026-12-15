<template>
  <i
    v-if="confirmacion && ESTADOS_CONFIRMACION[confirmacion.estado]"
    :class="['bi', ESTADOS_CONFIRMACION[confirmacion.estado].icono, ESTADOS_CONFIRMACION[confirmacion.estado].clase, 'marca-confirmacion']"
    :title="tituloConfirmacion(confirmacion)"
    :aria-label="tituloConfirmacion(confirmacion)"
    role="img"
  ></i>
</template>

<script setup>
import { ESTADOS_CONFIRMACION, tituloConfirmacion } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'

// Ícono al lado del nombre: ✔ confirmó, 👁 la vio sin confirmar, ⏳ todavía no la vio (solo partidos publicados)
defineProps({
  confirmacion: { type: Object, default: null }
})
</script>

<style scoped>
.marca-confirmacion {
  font-size: 0.8rem;
  margin-right: 4px;
  vertical-align: -1px;
}
</style>
