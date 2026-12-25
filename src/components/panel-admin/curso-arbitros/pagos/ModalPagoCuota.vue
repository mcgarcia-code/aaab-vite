<template>
  <ModalBase :show="!!alumno" :hay-cambios="hayCambios" icono="account_balance_wallet" colorIcono="bg-success-subtle text-success" maxWidth="520px" @close="emit('close')">
    <template #header>
      <div class="text-center">
        <span class="fw-bold fs-5">{{ pago ? 'Modificar pago' : 'Registrar pago' }}</span>
        <div v-if="alumno" class="text-muted small mt-1">{{ alumno.alumno }} · Curso {{ anio }}</div>
      </div>
    </template>

    <form v-if="alumno" class="text-start" novalidate @submit.prevent="guardar">
      <fieldset class="mb-3">
        <legend class="small fw-bold mb-1">¿Qué cuotas paga? *</legend>
        <div class="d-flex flex-wrap gap-2">
          <button
            v-for="c in conDeuda"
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
        <div class="col-12">
          <span class="small fw-bold mb-1 d-block">¿Cómo pagó? *</span>
          <div class="btn-group w-100" role="group" aria-label="Medio de pago">
            <button
              v-for="m in MEDIOS_PAGO"
              :key="m.clave"
              type="button"
              class="btn fw-bold"
              :class="form.medio === m.clave ? 'btn-dark' : 'btn-outline-dark'"
              :aria-pressed="form.medio === m.clave"
              @click="form.medio = m.clave"
            >
              <i class="bi me-1" :class="m.icono" aria-hidden="true"></i>{{ m.etiqueta }}
            </button>
          </div>
        </div>
        <div class="col-6">
          <label for="cuotaMonto" class="small fw-bold mb-1">Monto *</label>
          <input id="cuotaMonto" v-model="form.monto" type="number" min="0.01" step="0.01" inputmode="decimal" class="form-control shadow-none" placeholder="Ej: 80000">
        </div>
        <div class="col-6">
          <label for="cuotaFecha" class="small fw-bold mb-1">Fecha del pago *</label>
          <input id="cuotaFecha" v-model="form.fecha" type="date" :max="hoyISO()" class="form-control shadow-none">
        </div>
        <div class="col-12">
          <label for="cuotaComprobante" class="small fw-bold mb-1">N° de comprobante</label>
          <input id="cuotaComprobante" v-model.trim="form.comprobante" maxlength="80" class="form-control shadow-none" placeholder="Opcional: recibo u operación">
        </div>
        <div class="col-12">
          <CampoArchivo v-model="archivo" :etiqueta="pago?.tiene_archivo ? 'Reemplazar comprobante' : 'Adjuntar comprobante'" />
        </div>
        <div class="col-12">
          <label for="cuotaObservacion" class="small fw-bold mb-1">Observación</label>
          <input id="cuotaObservacion" v-model.trim="form.descripcion" maxlength="255" class="form-control shadow-none" placeholder="Opcional">
        </div>
      </div>

      <p v-if="falta > 0" class="small text-muted mt-3 mb-0">Es un pago parcial: quedan <strong>{{ dinero(falta) }}</strong> de las cuotas elegidas.</p>
      <div v-if="error" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ error }}</div>
    </form>

    <template #footer="{ cerrar }">
      <div class="w-100 d-flex justify-content-center gap-3">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-50" @click="cerrar">Cancelar</button>
        <button type="button" class="btn btn-danger rounded-pill px-3 fw-bold w-50" :disabled="guardando" @click="guardar">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : pago ? 'Guardar cambios' : 'Registrar pago' }}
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
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { MEDIOS_PAGO, dinero, errorDePago } from '@/utils/aportes'
import { debeDe, errorDePagoCuota, sumar } from '@/utils/cuotasCurso'
import { MESES } from '@/utils/fechas'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

// alumno: { alumno, cuotas }, o null (cerrado). Para registrar es el de la planilla (con id);
// para modificar trae además "pago" y sus cuotas son las que debería sin ese pago
const props = defineProps({
  alumno: { type: Object, default: null },
  anio: { type: String, required: true }
})
const emit = defineEmits(['close', 'guardado'])
const toast = inject('toast')

const form = reactive({ meses: [], medio: '', monto: '', fecha: '', comprobante: '', descripcion: '' })
const archivo = ref(null)
const error = ref('')
const guardando = ref(false)
const { hayCambios } = useCambiosSinGuardar(() => ({ ...form, archivo: archivo.value?.name }), () => !!props.alumno)

const pago = computed(() => props.alumno?.pago || null)
// Si no cambian las cuotas ni el monto, se conserva lo que cubría aunque después cambiara el valor
const mismoReparto = computed(() => !!pago.value && Number(form.monto) === Number(pago.value.monto) && form.meses.join() === pago.value.meses.join())

const conDeuda = computed(() => (props.alumno?.cuotas || []).filter(c => c.debe > 0))
const elegirMeses = (meses) => {
  form.meses = [...meses].sort((a, b) => a - b)
  form.monto = debeDe(conDeuda.value, form.meses) || ''
}
const alternar = (mes) => elegirMeses(form.meses.includes(mes) ? form.meses.filter(m => m !== mes) : [...form.meses, mes])
const falta = computed(() => (Number(form.monto) > 0 && !mismoReparto.value ? sumar([debeDe(conDeuda.value, form.meses), -Number(form.monto)]) : 0))

watch(() => props.alumno, (a) => {
  if (!a) return
  archivo.value = null
  if (a.pago) {
    const { meses, medio, monto, fecha, comprobante, descripcion } = a.pago
    Object.assign(form, { meses: [...meses], medio, monto: Number(monto), fecha: fecha.slice(0, 10), comprobante: comprobante || '', descripcion: descripcion || '' })
    return
  }
  Object.assign(form, { medio: '', fecha: hoyISO(), comprobante: '', descripcion: '' })
  elegirMeses([]) // las elige quien registra el pago
}, { immediate: true })
watch([form, () => props.alumno], () => { error.value = '' })

const guardar = async () => {
  if (guardando.value) return
  error.value = mismoReparto.value ? errorDePago(form, hoyISO()) : errorDePagoCuota(form, conDeuda.value, hoyISO())
  if (error.value) return

  guardando.value = true
  try {
    const datos = new FormData()
    datos.append('payload', JSON.stringify({ ...form, monto: Number(form.monto), ...(pago.value ? { id: pago.value.id } : { idAlumno: props.alumno.id, anio: Number(props.anio) }) }))
    if (archivo.value) datos.append('archivo', archivo.value)
    const res = await api.postFile({ entity: 'pagos_curso_arbitro', action: pago.value ? 'modificarPagoCurso' : 'registrarPagoCurso', payload: datos })
    if (!res.ok) {
      error.value = res.message || 'No se pudo guardar el pago.'
      return
    }
    toast({ titulo: pago.value ? 'Pago modificado' : 'Pago registrado', mensaje: `${props.alumno.alumno}: ${dinero(form.monto)}.`, tipo: 'success' })
    emit('guardado')
  } catch (err) {
    console.error('Error al guardar el pago del curso:', err)
    error.value = 'Falló la conexión. Fijate en Pagos si quedó guardado antes de volver a intentar.'
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
</style>
