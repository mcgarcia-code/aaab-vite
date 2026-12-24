<template>
  <div class="timeline-card shadow-sm" :class="{ 'card-rechazada': mini.rechazada, 'card-suspendida': mini.suspendido }">
    <div class="d-flex justify-content-between align-items-start flex-wrap gap-1 mb-1">
      <span class="fw-bold text-dark text-uppercase text-break">{{ mini.local }}</span>
      <span class="badge text-bg-primary">Mini</span>
    </div>
    <p v-if="mini.suspendido" class="small fw-bold text-danger mb-2" role="status"><i class="bi bi-slash-circle me-1"></i>Encuentro suspendido: no tenés que presentarte.</p>
    <div class="small mb-1"><i class="bi bi-clock me-1"></i>{{ [String(mini.horario || '').slice(0, 5) || 'Horario a confirmar', mini.hasta].filter(Boolean).join(' a ') }}</div>
    <div class="small mb-1 text-break">
      <i class="bi bi-geo-alt me-1"></i><strong>{{ mini.cancha }}</strong><template v-if="direccion"> · {{ direccion }}
        <a :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}`" target="_blank" rel="noopener noreferrer" class="fw-bold text-danger text-nowrap">Ver mapa</a></template>
    </div>
    <div v-if="mini.companeros.length" class="small mb-1"><i class="bi bi-people me-1"></i><strong>Con:</strong> {{ mini.companeros.join(' · ') }}</div>
    <details class="small">
      <summary>{{ mini.equipos.length }} equipos</summary>
      <div v-for="(e, i) in mini.equipos" :key="i">{{ e.nombre }} <span class="text-muted">{{ ramasEquipo(e) }}</span></div>
    </details>

    <div v-if="mini.rechazada" class="mt-2 pt-2 border-top small">
      <span class="estado-pill estado-rojo">Rechazada</span> {{ etiquetaMotivo(mini.rechazo_motivo) }}
    </div>
    <div v-else-if="acciones && !mini.suspendido" class="mt-2 pt-2 border-top">
      <span v-if="mini.confirmado" class="estado-pill estado-verde d-inline-flex align-items-center gap-1 mb-2"><i class="bi bi-check-circle-fill"></i> Confirmada el {{ mini.confirmado }}</span>
      <div class="d-flex flex-wrap gap-2">
        <button v-if="!mini.confirmado" type="button" class="btn btn-sm btn-success fw-bold" :disabled="confirmando" @click="emit('confirmar', mini)">
          <span v-if="confirmando" class="spinner-border spinner-border-sm me-1"></span><i v-else class="bi bi-check-lg me-1"></i>Confirmo que voy
        </button>
        <button type="button" class="btn btn-sm btn-outline-danger fw-bold" @click="emit('rechazar', mini)"><i class="bi bi-slash-circle me-1"></i>Rechazar designación</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { ramasEquipo } from '@/utils/designacionesMini'
import { etiquetaMotivo } from '@/utils/motivosRechazo'

// Designación de mini en Mis designaciones (la tarjeta usa los estilos .timeline-card de esa pantalla)
const props = defineProps({
  mini: { type: Object, required: true },
  acciones: { type: Boolean, default: false },
  confirmando: { type: Boolean, default: false }
})
const emit = defineEmits(['confirmar', 'rechazar'])
const direccion = computed(() => [props.mini.cj_domicilio, props.mini.cj_localidad].filter(Boolean).join(', ').trim())
</script>
