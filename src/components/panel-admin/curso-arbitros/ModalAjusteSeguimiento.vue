<template>
  <!-- Ajuste manual de una columna del seguimiento (asistencia, mini, teórico final, práctico o físico) -->
  <ModalBase :show="!!ajuste" :hay-cambios="hayCambios" @close="emit('close')" icono="edit_note" colorIcono="bg-danger-subtle text-danger" maxWidth="480px" :z-index="zIndex">
    <template #header>
      <div v-if="ajuste" class="text-center w-100">
        <span class="fw-bold fs-5">{{ def.etiqueta }}</span>
        <div class="text-muted small mt-1 text-uppercase">{{ ajuste.fila.alumno.apellido }}, {{ ajuste.fila.alumno.nombre }}</div>
      </div>
    </template>
    <div v-if="ajuste" class="text-start">
      <div class="caja-calculado small mb-3">
        <span class="text-muted">Calculado por el sistema:</span>
        <strong class="ms-1">{{ textoValor(calculado) }}</strong>
        <div v-if="manualActual" class="mt-1 text-muted">
          Hoy está ajustado a mano en <strong class="text-dark">{{ textoValor(manualActual.valor) }}</strong>
          <template v-if="manualActual.responsable"> por {{ manualActual.responsable }}</template>
          <template v-if="manualActual.fecha"> el {{ fechaHoraDMA(manualActual.fecha) }}</template>.
        </div>
      </div>

      <template v-if="def.tipo === 'porcentaje'">
        <label for="ajuste-porcentaje" class="form-label small fw-bold text-dark">Porcentaje (mínimo para aprobar: {{ ASISTENCIA_MINIMA }}%)</label>
        <div class="input-group mb-3">
          <input id="ajuste-porcentaje" v-model="valor" type="number" min="0" max="100" step="1" class="form-control" :class="{ 'is-invalid': intento && !valorValido }">
          <span class="input-group-text">%</span>
        </div>
      </template>
      <div v-else class="d-flex flex-column gap-2 mb-3" role="radiogroup" :aria-label="def.etiqueta">
        <label v-for="clave in ['aprobado', 'desaprobado', 'pendiente']" :key="clave" class="opcion-ajuste d-flex align-items-center gap-2" :class="{ activa: valor === clave }">
          <input v-model="valor" class="form-check-input m-0" type="radio" :value="clave">
          <span class="estado-pill" :class="RESULTADOS[clave].clase">{{ RESULTADOS[clave].etiqueta }}</span>
        </label>
      </div>

      <label for="ajuste-motivo" class="form-label small fw-bold text-dark">Motivo</label>
      <textarea id="ajuste-motivo" v-model.trim="motivo" rows="2" maxlength="255" class="form-control" :class="{ 'is-invalid': intento && motivo.length < 3 }" placeholder="Ej.: fue a 2 encuentros que no se cargaron"></textarea>
      <div class="form-text">El ajuste reemplaza al valor calculado en la planilla, la ficha, el tablero y lo que ve el alumno. Queda en el historial.</div>
    </div>
    <template #footer="{ cerrar }">
      <div class="d-flex flex-column flex-sm-row gap-2 w-100">
        <button v-if="manualActual" type="button" class="btn btn-outline-secondary rounded-pill px-3 fw-bold w-100" :disabled="guardando" @click="guardar(null)">Volver al automático</button>
        <button v-else type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100" @click="cerrar">Cancelar</button>
        <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando" @click="guardar(valor)">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
          Guardar
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { CAMPOS_MANUALES, RESULTADOS } from '@/composables/useSeguimientoCurso'
import { ASISTENCIA_MINIMA } from '@/composables/useAsistenciaCurso'
import { fechaHoraDMA } from '@/utils/fechas'

const props = defineProps({
  // { fila (de armarSeguimiento), campo: clases | mini | final | practico | fisico } o null
  ajuste: { type: Object, default: null },
  zIndex: { type: [Number, String], default: undefined },
})
const emit = defineEmits(['close', 'guardado'])
const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))

const valor = ref('')
const motivo = ref('')
const intento = ref(false)
const guardando = ref(false)

const def = computed(() => CAMPOS_MANUALES[props.ajuste?.campo] || {})
const manualActual = computed(() => props.ajuste?.fila.manual?.[props.ajuste.campo] || null)
const valorActual = computed(() => {
  const f = props.ajuste?.fila
  if (!f) return null
  if (props.ajuste.campo === 'clases') return f.asistencia.porcentaje
  if (props.ajuste.campo === 'mini') return f.mini.porcentaje
  return f[props.ajuste.campo]
})
const calculado = computed(() => (manualActual.value ? manualActual.value.calculado : valorActual.value))

watch(() => props.ajuste, (a) => {
  if (!a) return
  intento.value = false
  valor.value = valorActual.value === null || valorActual.value === undefined ? '' : String(valorActual.value)
  motivo.value = manualActual.value?.motivo || ''
}, { immediate: true })

const hayCambios = computed(() => !!props.ajuste && (String(valor.value) !== String(valorActual.value ?? '') || motivo.value !== (manualActual.value?.motivo || '')))
const valorValido = computed(() => {
  if (def.value.tipo !== 'porcentaje') return Boolean(RESULTADOS[valor.value])
  const n = Number(valor.value)
  return valor.value !== '' && !isNaN(n) && n >= 0 && n <= 100
})

const textoValor = (v) => {
  if (v === null || v === undefined || v === '') return 'sin datos'
  return def.value.tipo === 'porcentaje' ? `${Number(v)}%` : RESULTADOS[v]?.etiqueta || v
}

const guardar = async (nuevo) => {
  if (nuevo !== null) {
    intento.value = true
    if (!valorValido.value || motivo.value.length < 3) {
      notificar({ titulo: 'Faltan datos', mensaje: motivo.value.length < 3 ? 'Indicá el motivo del ajuste.' : 'Revisá el valor.', tipo: 'danger' })
      return
    }
  }
  guardando.value = true
  const res = await api.post({
    entity: 'ficha_curso_arbitro',
    action: 'guardarSeguimientoManualCurso',
    payload: { idAlumno: props.ajuste.fila.alumno.id, campo: props.ajuste.campo, valor: nuevo, motivo: motivo.value },
  })
  guardando.value = false
  if (!res?.ok) {
    notificar({ titulo: 'Error', mensaje: res?.message || 'No se pudo guardar el ajuste', tipo: 'danger' })
    return
  }
  toast({ titulo: 'Guardado', mensaje: nuevo === null ? `${def.value.etiqueta}: vuelve a calcularse solo.` : `${def.value.etiqueta}: ${textoValor(nuevo)} (a mano).`, tipo: 'success' })
  emit('guardado')
  emit('close')
}
</script>

<style scoped>
.caja-calculado { background: var(--o-superficie, #f8fafc); border: 1px solid var(--o-borde, #e2e8f0); border-radius: 10px; padding: 8px 12px; }
.opcion-ajuste { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; padding: 10px 12px; cursor: pointer; }
.opcion-ajuste.activa { border-color: #dc2626; background: var(--o-rojo-fondo, #fef2f2); }
</style>
