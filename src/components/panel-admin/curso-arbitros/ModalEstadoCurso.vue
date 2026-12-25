<template>
  <!-- Cambiar estado / nota final del alumno (mismas reglas que Legajos del curso) -->
  <ModalBase :show="!!legajo" :hay-cambios="hayCambios" @close="emit('close')" icono="swap_horiz" colorIcono="bg-danger-subtle text-danger" maxWidth="540px" :z-index="zIndex">
    <template #header>
      <span class="fw-bold fs-5">Estado y nota final</span>
    </template>
    <div v-if="legajo" class="text-start">
      <p class="mb-2 text-dark">
        <strong class="text-uppercase">{{ legajo.apellido }}, {{ legajo.nombre }}</strong>
        <span class="text-muted"> · DNI {{ legajo.dni }}</span>
      </p>
      <p class="small mb-3">
        Estado actual:
        <span class="estado-pill" :class="ESTADOS_CURSO[legajo.estado]?.clase || 'estado-gris'">{{ ESTADOS_CURSO[legajo.estado]?.etiqueta || legajo.estado }}</span>
      </p>

      <div class="etiqueta-grupo">Nota final</div>
      <div class="d-flex flex-column gap-2 mb-3" role="radiogroup" aria-label="Nota final">
        <label v-for="op in NOTA" :key="op.estado" class="opcion-estado d-flex align-items-center gap-2" :class="{ activa: nuevoEstado === op.estado }">
          <input v-model="nuevoEstado" class="form-check-input m-0" type="radio" :value="op.estado">
          <span class="estado-pill" :class="op.clase">{{ op.etiqueta }}</span>
        </label>
      </div>
      <div class="etiqueta-grupo">Otro estado</div>
      <select v-model="nuevoEstado" class="form-select mb-3" aria-label="Otro estado">
        <option value="" disabled>Elegir…</option>
        <option v-for="clave in OTROS" :key="clave" :value="clave">{{ ESTADOS_CURSO[clave].etiqueta }}</option>
      </select>

      <div v-if="nuevoEstado === 'aprobado'" class="alert alert-info small py-2">Va a ver en su panel el acceso para registrarse como árbitro y podrá descargar su certificado.</div>
      <div v-if="nuevoEstado === 'reinscripcion'" class="alert alert-info small py-2">La reinscripción lo pasa al curso de este año.</div>

      <label for="estado-motivo" class="form-label small fw-bold text-dark">Observación {{ requiereMotivo ? '*' : '(opcional, la ve el aspirante)' }}</label>
      <textarea id="estado-motivo" v-model.trim="motivo" rows="3" maxlength="500" class="form-control" :class="{ 'is-invalid': intento && requiereMotivo && motivo.length < 3 }"></textarea>
      <div class="form-text">Si cambia el estado o la observación, se le avisa por notificación y email.</div>
    </div>
    <template #footer="{ cerrar }">
      <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
      <button type="button" @click="guardar" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando || !nuevoEstado">
        <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
        Guardar
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { ESTADOS_CURSO } from '@/composables/useCursoArbitro'

const props = defineProps({
  // Legajo (de la ficha): { id, apellido, nombre, dni, estado, motivo_estado } o null
  legajo: { type: Object, default: null },
  zIndex: { type: [Number, String], default: undefined },
})
const emit = defineEmits(['close', 'guardado'])
const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))

const NOTA = [
  { estado: 'aprobado', etiqueta: 'Aprobó el curso', clase: 'estado-verde' },
  { estado: 'desaprobado', etiqueta: 'Desaprobó el curso', clase: 'estado-rojo' },
  { estado: 'regular', etiqueta: 'Pendiente (regular)', clase: 'estado-gris' },
]
const OTROS = ['inscripto', 'alta', 'reinscripcion', 'baja', 'rechazado']

const nuevoEstado = ref('')
const motivo = ref('')
const intento = ref(false)
const guardando = ref(false)

watch(() => props.legajo, (l) => {
  if (!l) return
  nuevoEstado.value = l.estado
  motivo.value = l.motivo_estado || ''
  intento.value = false
}, { immediate: true })

const requiereMotivo = computed(() => nuevoEstado.value === 'baja' || nuevoEstado.value === 'rechazado')
const hayCambios = computed(() => !!props.legajo && (nuevoEstado.value !== props.legajo.estado || motivo.value !== (props.legajo.motivo_estado || '')))

const guardar = async () => {
  intento.value = true
  if (requiereMotivo.value && motivo.value.length < 3) {
    notificar({ titulo: 'Falta el motivo', mensaje: 'Indicá el motivo de la baja o del rechazo.', tipo: 'danger' })
    return
  }
  if (!hayCambios.value) {
    emit('close')
    return
  }
  guardando.value = true
  const res = await api.post({ entity: 'legajos_curso_arbitro', action: 'cambiarEstadoCurso', payload: { id: props.legajo.id, estado: nuevoEstado.value, motivo: motivo.value } })
  guardando.value = false
  if (!res?.ok) {
    notificar({ titulo: 'Error', mensaje: res?.message || 'No se pudo guardar el estado', tipo: 'danger' })
    return
  }
  toast({ titulo: 'Guardado', mensaje: `Estado: ${ESTADOS_CURSO[nuevoEstado.value]?.etiqueta}.`, tipo: 'success' })
  emit('guardado')
  emit('close')
}
</script>

<style scoped>
.etiqueta-grupo { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; color: var(--o-texto-suave, #64748b); margin-bottom: 6px; }
.opcion-estado { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; padding: 8px 12px; cursor: pointer; }
.opcion-estado.activa { border-color: #dc2626; background: var(--o-rojo-fondo, #fef2f2); }
</style>
