<template>
  <!-- Pasa a Regular a mano a dados de alta: desde 2027 lo hace solo el sistema cuando pagan -->
  <ModalBase :show="show" :hay-cambios="false" @close="emit('close')" icono="how_to_reg" colorIcono="bg-danger-subtle text-danger" maxWidth="560px">
    <template #header>
      <span class="fw-bold fs-5">Pasar a Regular</span>
    </template>
    <div class="text-start">
      <template v-if="cursos.length > 1">
        <label for="comienzo-curso" class="form-label small fw-bold text-dark">¿De qué curso? *</label>
        <select id="comienzo-curso" v-model="curso" class="form-select mb-3">
          <option value="" disabled>Elegir…</option>
          <option v-for="c in cursos" :key="c.clave" :value="c.clave">{{ c.etiqueta }} ({{ c.alumnos.length }})</option>
        </select>
      </template>
      <p v-else-if="cursos.length" class="fw-bold mb-2">{{ cursos[0].etiqueta }}</p>

      <template v-if="delCurso.length">
        <p class="small text-muted mb-2">Desde el curso 2027, quien paga pasa a Regular automáticamente. Elegí acá solo a quien no tiene que pagar, por ejemplo por una beca completa. {{ elegidos.length }} de {{ delCurso.length }} elegidos.</p>
        <div class="d-flex flex-column gap-1 mb-3 lista">
          <label v-for="l in delCurso" :key="l.id" class="fila d-flex align-items-center gap-2 small">
            <input v-model="elegidos" class="form-check-input m-0 flex-shrink-0" type="checkbox" :value="l.id">
            <span class="fw-bold text-dark text-break">{{ l.apellido }}, {{ l.nombre }}</span>
          </label>
        </div>
        <div class="form-text">Pasan a Regular, figuran en asistencia y exámenes, y les llega "Ya sos alumno/a regular" por notificación y email.</div>
      </template>
    </div>
    <template #footer="{ cerrar }">
      <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
      <button type="button" @click="guardar" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando || !elegidos.length">
        <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
        Pasar a Regular{{ elegidos.length ? ` (${elegidos.length})` : '' }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { cursosConAlta } from '@/utils/legajosCurso'

const props = defineProps({
  show: { type: Boolean, default: false },
  alumnos: { type: Array, required: true }, // legajos en estado alta
})
const emit = defineEmits(['close', 'guardado'])
const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))

const curso = ref('')
const elegidos = ref([])
const guardando = ref(false)

const cursos = computed(() => cursosConAlta(props.alumnos))
const delCurso = computed(() => cursos.value.find(c => c.clave === curso.value)?.alumnos || [])

// Con un solo curso ya queda elegido; con más de uno se elige, porque el anual y el intensivo no empiezan juntos
watch(() => props.show, (abierto) => {
  if (abierto) curso.value = cursos.value.length === 1 ? cursos.value[0].clave : ''
})
watch([() => props.show, delCurso], () => { elegidos.value = [] })

const guardar = async () => {
  guardando.value = true
  const res = await api.post({ entity: 'legajos_curso_arbitro', action: 'cambiarEstadoCursoLote', payload: { ids: elegidos.value, estado: 'regular', motivo: '' } })
  guardando.value = false
  if (!res?.ok) {
    notificar({ titulo: 'Error', mensaje: res?.message || 'No se pudo guardar', tipo: 'danger' })
    return
  }
  const n = res.payload.cambiados
  toast({ titulo: 'Listo', mensaje: `${n} ${n === 1 ? 'alumno pasó' : 'alumnos pasaron'} a Regular.`, tipo: 'success' })
  emit('guardado')
  emit('close')
}
</script>

<style scoped>
.lista { max-height: 300px; overflow-y: auto; }
.fila { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 10px; padding: 8px 12px; cursor: pointer; }
</style>
