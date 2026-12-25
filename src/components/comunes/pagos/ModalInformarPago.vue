<template>
  <ModalBase :show="show" :hay-cambios="hayCambios" icono="bi-bank" colorIcono="bg-success-subtle text-success" maxWidth="520px" @close="emit('close')">
    <template #header>
      <div class="text-center">
        <span class="fw-bold fs-5">Informar un pago</span>
        <div class="text-muted small mt-1">Curso {{ anio }}</div>
      </div>
    </template>

    <form v-if="show" class="text-start" novalidate @submit.prevent="enviar">
      <h3 class="paso">1. Transferí a esta cuenta</h3>
      <DatosCuentaCobro :cuenta="cuenta" class="mb-3" />

      <h3 class="paso">2. Contanos qué pagaste</h3>
      <fieldset class="mb-3">
        <legend class="small fw-bold mb-1">¿Qué cuotas pagaste? *</legend>
        <div class="d-flex flex-wrap gap-2">
          <button
            v-for="c in cuotas"
            :key="c.mes"
            type="button"
            class="btn btn-sm text-start px-3"
            :class="form.meses.includes(c.mes) ? 'btn-dark' : 'btn-outline-dark'"
            :aria-pressed="form.meses.includes(c.mes)"
            @click="alternar(c.mes)"
          >
            <span class="fw-bold d-block">{{ MESES[c.mes - 1] }}</span>
            <span class="small">{{ dinero(c.debe) }}</span>
          </button>
        </div>
      </fieldset>

      <div class="row g-3">
        <div class="col-6">
          <label for="informadoMonto" class="small fw-bold mb-1">Monto *</label>
          <input id="informadoMonto" v-model="form.monto" type="number" min="0.01" step="0.01" inputmode="decimal" class="form-control shadow-none" placeholder="Ej: 80000">
        </div>
        <div class="col-6">
          <label for="informadoFecha" class="small fw-bold mb-1">Fecha *</label>
          <input id="informadoFecha" v-model="form.fecha" type="date" :max="hoyISO()" class="form-control shadow-none">
        </div>
        <div class="col-12">
          <label for="informadoNumero" class="small fw-bold mb-1">N° de operación</label>
          <input id="informadoNumero" v-model.trim="form.comprobante" maxlength="80" class="form-control shadow-none" placeholder="Opcional: figura en el comprobante">
        </div>
        <div class="col-12">
          <span class="small fw-bold mb-1 d-block">Comprobante *</span>
          <CampoArchivo v-model="archivo" etiqueta="Adjuntar comprobante" obligatorio />
        </div>
        <div class="col-12">
          <label for="informadoObservacion" class="small fw-bold mb-1">Observación</label>
          <input id="informadoObservacion" v-model.trim="form.descripcion" maxlength="255" class="form-control shadow-none" placeholder="Opcional">
        </div>
      </div>
      <p class="small text-muted mt-3 mb-0">Queda en revisión hasta que verifiquemos que entró la transferencia. Te avisamos cuando esté confirmado.</p>
      <div v-if="error" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ error }}</div>
    </form>

    <template #footer="{ cerrar }">
      <div class="w-100 d-flex justify-content-center gap-3">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-50" @click="cerrar">Cancelar</button>
        <button type="button" class="btn btn-danger rounded-pill px-3 fw-bold w-50" :disabled="enviando" @click="enviar">
          <span v-if="enviando" class="spinner-border spinner-border-sm me-1"></span>{{ enviando ? 'Enviando...' : 'Informar pago' }}
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, reactive, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import CampoArchivo from '@/components/comunes/CampoArchivo.vue'
import DatosCuentaCobro from '@/components/comunes/pagos/DatosCuentaCobro.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { dinero } from '@/utils/aportes'
import { debeDe, errorDePagoCuota } from '@/utils/cuotasCurso'
import { MESES } from '@/utils/fechas'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

// cuotas: las que debe y no están en revisión
const props = defineProps({
  show: Boolean,
  cuenta: { type: Object, required: true },
  cuotas: { type: Array, required: true },
  anio: { type: Number, required: true }
})
const emit = defineEmits(['close', 'informado'])
const toast = inject('toast')

const form = reactive({ meses: [], monto: '', fecha: '', comprobante: '', descripcion: '' })
const archivo = ref(null)
const error = ref('')
const enviando = ref(false)
const { hayCambios } = useCambiosSinGuardar(() => ({ ...form, archivo: archivo.value?.name }), () => props.show)

watch(() => props.show, (abierto) => {
  if (!abierto) return
  Object.assign(form, { meses: [], monto: '', fecha: hoyISO(), comprobante: '', descripcion: '' })
  archivo.value = null
}, { immediate: true })
watch([form, archivo, () => props.show], () => { error.value = '' })

const alternar = (mes) => {
  form.meses = (form.meses.includes(mes) ? form.meses.filter(m => m !== mes) : [...form.meses, mes]).sort((a, b) => a - b)
  form.monto = debeDe(props.cuotas, form.meses) || ''
}

const enviar = async () => {
  if (enviando.value) return
  error.value = errorDePagoCuota({ ...form, medio: 'transferencia' }, props.cuotas, hoyISO()) || (archivo.value ? '' : 'Adjuntá el comprobante de la transferencia.')
  if (error.value) return
  enviando.value = true
  try {
    const datos = new FormData()
    datos.append('payload', JSON.stringify({ ...form, monto: Number(form.monto), anio: props.anio }))
    datos.append('archivo', archivo.value)
    const res = await api.postFile({ entity: 'pagos_informados', action: 'informarPagoCurso', payload: datos })
    if (!res.ok) {
      error.value = res.message || 'No se pudo informar el pago.'
      return
    }
    toast({ titulo: 'Pago informado', mensaje: 'Queda en revisión. Te avisamos cuando esté confirmado.', tipo: 'success' })
    emit('informado')
  } catch (err) {
    console.error('Error al informar el pago:', err)
    error.value = 'Falló la conexión. Fijate si quedó en revisión antes de volver a intentar.'
  } finally {
    enviando.value = false
  }
}
</script>

<style scoped>
.paso { font-size: 0.95rem; font-weight: 700; margin-bottom: 0.5rem; }
</style>
