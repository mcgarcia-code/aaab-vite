<template>
  <ModalBase :show="show" :hay-cambios="hayCambios" icono="bi-bank" colorIcono="bg-success-subtle text-success" maxWidth="520px" @close="emit('close')">
    <template #header>
      <div class="text-center">
        <span class="fw-bold fs-5">Informar un pago</span>
        <div class="text-muted small mt-1">{{ esCurso ? `Curso ${anio}` : compra ? `Pedido de indumentaria #${compra.id}` : 'Aportes' }}</div>
      </div>
    </template>

    <form v-if="show" class="text-start" novalidate @submit.prevent="enviar">
      <h3 class="paso">1. Transferí a esta cuenta</h3>
      <DatosCuentaCobro :cuenta="cuenta" class="mb-3" />

      <h3 class="paso">2. Contanos qué pagaste</h3>
      <fieldset v-if="esCurso" class="mb-3">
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
      <div v-else class="border rounded-3 p-3 mb-3 d-flex justify-content-between align-items-center gap-2 flex-wrap">
        <div>
          <span class="small text-muted d-block">{{ compra ? 'Total a transferir' : 'Te falta pagar' }}</span>
          <strong class="text-danger">{{ dinero(compra ? compra.debe : saldo) }}</strong>
        </div>
        <button v-if="!compra" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="form.monto = saldo">Pagué todo</button>
      </div>

      <div class="row g-3">
        <div v-if="!compra" class="col-6">
          <label for="informadoMonto" class="small fw-bold mb-1">Monto *</label>
          <input id="informadoMonto" v-model="form.monto" type="number" min="0.01" step="0.01" inputmode="decimal" class="form-control shadow-none" placeholder="Ej: 80000">
          <span v-if="!esCurso" class="small text-muted">Puede ser una parte</span>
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
      <p v-if="aFavor > 0" class="alert alert-warning small py-2 mt-3 mb-0">Es más de lo que debés: si entró ese monto, te quedan {{ dinero(aFavor) }} a favor.</p>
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
import { ref, reactive, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import CampoArchivo from '@/components/comunes/CampoArchivo.vue'
import DatosCuentaCobro from '@/components/comunes/pagos/DatosCuentaCobro.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { dinero, errorDePago } from '@/utils/aportes'
import { debeDe, errorDePagoCuota } from '@/utils/cuotasCurso'
import { MESES } from '@/utils/fechas'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

// Curso: cuotas (las que debe y no están en revisión) y anio. Aportes: saldo (lo que debe y no está en revisión).
// Indumentaria: compra { id, debe }, se paga siempre el total
const props = defineProps({
  show: Boolean,
  cuenta: { type: Object, required: true },
  cuotas: { type: Array, default: null },
  anio: { type: Number, default: null },
  saldo: { type: Number, default: 0 },
  compra: { type: Object, default: null }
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
  Object.assign(form, { meses: [], monto: props.compra?.debe || '', fecha: hoyISO(), comprobante: '', descripcion: '' })
  archivo.value = null
}, { immediate: true })
watch([form, archivo, () => props.show], () => { error.value = '' })

const esCurso = computed(() => !!props.cuotas)
const aFavor = computed(() => (esCurso.value || props.compra ? 0 : Math.round((Number(form.monto) - props.saldo) * 100) / 100))

const alternar = (mes) => {
  form.meses = (form.meses.includes(mes) ? form.meses.filter(m => m !== mes) : [...form.meses, mes]).sort((a, b) => a - b)
  form.monto = debeDe(props.cuotas, form.meses) || ''
}

const enviar = async () => {
  if (enviando.value) return
  const pago = { ...form, medio: 'transferencia' }
  error.value = (esCurso.value ? errorDePagoCuota(pago, props.cuotas, hoyISO()) : errorDePago(pago, hoyISO())) || (archivo.value ? '' : 'Adjuntá el comprobante de la transferencia.')
  if (error.value) return
  enviando.value = true
  try {
    const datos = new FormData()
    const { meses, ...comun } = form
    const propio = esCurso.value ? { meses, anio: props.anio } : props.compra ? { id_compra: props.compra.id } : {}
    datos.append('payload', JSON.stringify({ ...comun, monto: Number(form.monto), ...propio }))
    datos.append('archivo', archivo.value)
    const [entity, action] = esCurso.value ? ['pagos_informados', 'informarPagoCurso'] : props.compra ? ['pagos_informados_indumentaria', 'informarPagoPedido'] : ['pagos_informados_aportes', 'informarAporte']
    const res = await api.postFile({ entity, action, payload: datos })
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
