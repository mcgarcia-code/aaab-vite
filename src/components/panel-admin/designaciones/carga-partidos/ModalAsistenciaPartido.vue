<template>
  <!-- Asistencia al partido: quién no se presentó (partidos publicados que ya se jugaron) -->
  <ModalBase :show="!!partido" :hay-cambios="hayCambios" @close="emit('close')" icono="person_off" colorIcono="bg-danger-subtle text-danger" maxWidth="560px">
    <template #header>
      <div v-if="partido" class="text-center w-100">
        <span class="fw-bold fs-5">Asistencia al partido</span>
        <div class="text-muted small mt-1">{{ partido.local }} vs. {{ partido.visitante }} · {{ fechaCorta(partido.fecha) }}</div>
      </div>
    </template>
    <div v-if="partido" class="text-start">
      <p class="small text-muted mb-3">Tildá a quien <strong>no se presentó</strong>. Queda en el reparto y en su historial, y se le avisa por notificación.
        Si conseguiste un reemplazo: primero marcá al que faltó y después cambialo por el reemplazo en la planilla.</p>
      <div v-if="partido.ausenciasReemplazados?.length" class="caja-reemplazados mb-3 small">
        <div class="fw-bold text-danger mb-1"><i class="bi bi-person-x-fill me-1"></i>No se presentaron y fueron reemplazados</div>
        <div v-for="r in partido.ausenciasReemplazados" :key="r.columna + r.idPersona" class="text-dark">
          {{ r.nombre || 'Persona borrada' }} <span class="text-muted">· {{ r.lugar }}<template v-if="r.motivo"> · {{ r.motivo }}</template></span>
        </div>
      </div>
      <div class="d-flex flex-column gap-2">
        <div v-for="l in lugares" :key="l.columna" class="fila-asistencia" :class="{ ausente: filas[l.columna].ausente }">
          <label class="d-flex align-items-center gap-2 m-0">
            <input v-model="filas[l.columna].ausente" class="form-check-input m-0 flex-shrink-0" type="checkbox">
            <span class="min-w-0 flex-grow-1">
              <span class="d-block text-muted texto-chico">{{ l.etiqueta }}</span>
              <span class="fw-bold text-dark text-break">{{ l.nombre(partido) }}</span>
            </span>
            <span v-if="filas[l.columna].ausente" class="estado-pill estado-rojo flex-shrink-0">No se presentó</span>
          </label>
          <input
            v-if="filas[l.columna].ausente"
            v-model.trim="filas[l.columna].motivo"
            type="text"
            maxlength="255"
            class="form-control form-control-sm mt-2"
            placeholder="Motivo (opcional): ej. no avisó, avisó tarde…"
            :aria-label="'Motivo de ' + l.nombre(partido)"
          >
          <div v-if="partido.ausencias?.[l.columna]?.marcadoPor" class="texto-chico text-muted mt-1">
            Marcado por {{ partido.ausencias[l.columna].marcadoPor }}<template v-if="partido.ausencias[l.columna].fecha"> el {{ partido.ausencias[l.columna].fecha }}</template>
          </div>
        </div>
      </div>
    </div>
    <template #footer="{ cerrar }">
      <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">CANCELAR</button>
      <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando" @click="guardar">
        <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
        GUARDAR
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { LUGARES_ASISTENCIA } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'

const props = defineProps({
  // Partido (de la lista de Partidos) o null
  partido: { type: Object, default: null },
})
// guardado: devuelve { ausencias, ausenciasReemplazados } del partido para actualizar la fila sin recargar
const emit = defineEmits(['close', 'guardado'])
const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))

const lugares = computed(() => (props.partido ? LUGARES_ASISTENCIA.filter(l => props.partido[l.columna]) : []))
const filas = ref({})
const original = ref('')
const guardando = ref(false)

const estadoActual = () => JSON.stringify(filas.value)
watch(() => props.partido, (p) => {
  if (!p) return
  filas.value = Object.fromEntries(LUGARES_ASISTENCIA.map(l => [l.columna, {
    ausente: Boolean(p.ausencias?.[l.columna]),
    motivo: p.ausencias?.[l.columna]?.motivo || '',
  }]))
  original.value = estadoActual()
}, { immediate: true })
const hayCambios = computed(() => !!props.partido && estadoActual() !== original.value)

const fechaCorta = (f) => (f ? String(f).slice(0, 10).split('-').reverse().join('/') : '')

const guardar = async () => {
  if (!hayCambios.value) {
    emit('close')
    return
  }
  guardando.value = true
  const res = await api.post({
    entity: 'designaciones',
    action: 'guardarAusenciasPartido',
    payload: { idPartido: props.partido.id, ausencias: lugares.value.map(l => ({ columna: l.columna, ...filas.value[l.columna] })) },
  })
  guardando.value = false
  if (!res?.ok) {
    notificar({ titulo: 'Error', mensaje: res?.message || 'No se pudo guardar la asistencia', tipo: 'danger' })
    return
  }
  const cantidad = Object.keys(res.payload?.ausencias || {}).length
  toast({ titulo: 'Guardado', mensaje: cantidad ? `${cantidad} no se ${cantidad === 1 ? 'presentó' : 'presentaron'}.` : 'Todos se presentaron.', tipo: 'success' })
  emit('guardado', { ausencias: res.payload?.ausencias || {}, ausenciasReemplazados: res.payload?.ausenciasReemplazados || [] })
  emit('close')
}
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.texto-chico { font-size: 0.75rem; }
.fila-asistencia { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; padding: 10px 12px; }
.fila-asistencia label { cursor: pointer; }
.caja-reemplazados { border: 1px dashed var(--o-rojo-borde, #fecaca); border-radius: 10px; padding: 8px 12px; background: var(--o-rojo-fondo, #fef2f2); }
.fila-asistencia.ausente { border-color: #dc2626; background: var(--o-rojo-fondo, #fef2f2); }
</style>
