<template>
  <ModalBase :show="!!alumno" :hay-cambios="hayCambios" icono="settings" colorIcono="bg-secondary-subtle text-secondary" maxWidth="480px" @close="emit('close')">
    <template #header>
      <div class="text-center">
        <span class="fw-bold fs-5">{{ conMatricula ? 'Meses, beca y matrícula' : 'Meses y beca' }}</span>
        <div v-if="alumno" class="text-muted small mt-1">{{ alumno.alumno }} · Curso {{ anio }}</div>
      </div>
    </template>

    <form v-if="alumno" class="row g-3 text-start" novalidate @submit.prevent="guardar">
      <div class="col-sm-6">
        <label for="condicionDesde" class="small fw-bold mb-1">Paga desde</label>
        <select id="condicionDesde" v-model="form.desde" class="form-select shadow-none">
          <option value="">El principio del curso</option>
          <option v-for="(m, i) in MESES" :key="m" :value="i + 1">{{ m }}</option>
        </select>
      </div>
      <div class="col-sm-6">
        <label for="condicionHasta" class="small fw-bold mb-1">Paga hasta</label>
        <select id="condicionHasta" v-model="form.hasta" class="form-select shadow-none">
          <option value="">{{ alumno.hasta < 12 ? `La baja (${MESES[alumno.hasta - 1].toLowerCase()})` : 'El final del curso' }}</option>
          <option v-for="(m, i) in MESES" :key="m" :value="i + 1">{{ m }}</option>
        </select>
      </div>
      <p class="col-12 small text-muted mb-0">Si entró con el curso empezado, elegí desde qué mes paga.</p>
      <div class="col-sm-6">
        <label for="condicionBeca" class="small fw-bold mb-1">Beca o descuento (%)</label>
        <input id="condicionBeca" v-model="form.beca" type="number" min="0" max="100" inputmode="decimal" class="form-control shadow-none" placeholder="0">
      </div>
      <div class="col-sm-6 d-flex align-items-end">
        <button v-if="Number(form.beca) > 0" type="button" class="btn btn-light border rounded-pill text-danger fw-bold w-100" @click="quitarBeca">Quitar beca</button>
        <button v-else type="button" class="btn btn-light border rounded-pill fw-bold w-100" @click="form.beca = 100">Beca completa</button>
      </div>
      <div v-if="conMatricula" class="col-12">
        <div class="form-check form-switch m-0">
          <input id="condicionMatricula" v-model="form.pagaMatricula" type="checkbox" role="switch" class="form-check-input">
          <label for="condicionMatricula" class="form-check-label small fw-bold">Paga la matrícula ({{ dinero(valores[alumno.modalidad][MATRICULA]) }})</label>
        </div>
      </div>
      <div class="col-12">
        <label for="condicionMotivo" class="small fw-bold mb-1">Motivo{{ Number(form.beca) > 0 ? ' *' : '' }}</label>
        <input id="condicionMotivo" v-model.trim="form.motivo" maxlength="255" class="form-control shadow-none">
      </div>
      <div v-if="cuenta.total" class="col-12">
        <div class="bg-body-tertiary rounded-3 p-3 small" role="status">
          {{ conMatricula ? 'Total de las cuotas' : 'Total del curso' }}: <strong class="text-nowrap">{{ dinero(cuenta.total) }}</strong>
          <template v-if="cuenta.paga < cuenta.total"> · Con el descuento paga <strong class="text-nowrap">{{ dinero(cuenta.paga) }}</strong>
            <span class="d-block text-muted mt-1">El valor de la cuota no cambia: el descuento se resta desde la última cuota hacia atrás.</span>
          </template>
          <span v-if="conMatricula" class="d-block text-muted mt-1">{{ form.pagaMatricula ? 'La matrícula se paga aparte: la beca no la descuenta.' : 'No paga la matrícula.' }}</span>
        </div>
      </div>
      <p v-if="alumno.beca > 0 && !(Number(form.beca) > 0)" class="col-12 small fw-bold mb-0" role="status">Al guardar se quita la beca y vuelve a pagar todas sus cuotas.</p>
      <p class="col-12 small text-muted mb-0">El cambio vale para las cuotas que todavía no están pagas.</p>
      <div v-if="error" class="col-12"><div class="alert alert-danger small py-2 mb-0" role="alert">{{ error }}</div></div>
    </form>

    <template #footer="{ cerrar }">
      <div class="w-100 d-flex justify-content-center gap-3">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-50" @click="cerrar">Cancelar</button>
        <button type="button" class="btn btn-danger rounded-pill px-3 fw-bold w-50" :disabled="guardando" @click="guardar">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar' }}
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, reactive, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { dinero } from '@/utils/aportes'
import { MATRICULA, totalConBeca } from '@/utils/cuotasCurso'
import { MESES } from '@/utils/fechas'

const props = defineProps({
  alumno: { type: Object, default: null },
  anio: { type: String, required: true },
  valores: { type: Object, required: true } // los de los dos cursos
})
const emit = defineEmits(['close', 'guardado'])
const toast = inject('toast')

const form = reactive({ desde: '', hasta: '', beca: '', motivo: '', pagaMatricula: true })
const error = ref('')
const guardando = ref(false)
const { hayCambios } = useCambiosSinGuardar(() => form, () => !!props.alumno)

watch(() => props.alumno, (a) => {
  if (a) Object.assign(form, { desde: a.desdeManual || '', hasta: a.hastaManual || '', beca: a.beca || '', motivo: a.motivo || '', pagaMatricula: !a.sinMatricula })
}, { immediate: true })
watch([form, () => props.alumno], () => { error.value = '' })

const conMatricula = computed(() => !!props.valores[props.alumno?.modalidad]?.[MATRICULA])
const cuenta = computed(() => totalConBeca(props.valores[props.alumno?.modalidad], form.desde || 1, form.hasta || props.alumno?.hasta || 12, Math.min(100, Math.max(0, Number(form.beca) || 0))))

const quitarBeca = () => {
  form.beca = ''
  form.motivo = ''
}

const validar = () => {
  const beca = Number(form.beca || 0)
  if (!(beca >= 0 && beca <= 100)) return 'El descuento va de 0 a 100.'
  if (beca > 0 && !form.motivo) return 'Indicá el motivo de la beca o el descuento.'
  if (form.desde && form.hasta && form.desde > form.hasta) return 'El primer mes no puede ser posterior al último.'
  return ''
}

const guardar = async () => {
  if (guardando.value) return
  error.value = validar()
  if (error.value) return
  guardando.value = true
  try {
    const res = await api.post({
      entity: 'pagos_curso_arbitro',
      action: 'guardarCondicionCuotasCurso',
      payload: { idAlumno: props.alumno.id, anio: Number(props.anio), desde: form.desde || null, hasta: form.hasta || null, beca: Number(form.beca || 0), motivo: form.motivo, sinMatricula: !form.pagaMatricula }
    })
    if (!res.ok) {
      error.value = res.message || 'No se pudo guardar.'
      return
    }
    toast({ titulo: 'Guardado', mensaje: props.alumno.alumno, tipo: 'success' })
    emit('guardado')
  } catch (err) {
    console.error('Error al guardar la beca:', err)
    error.value = 'Falló la conexión.'
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
</style>
