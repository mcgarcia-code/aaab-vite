<template>
  <ModalBase :show="!!persona" :hay-cambios="hayCambios" icono="account_balance_wallet" colorIcono="bg-success-subtle text-success" maxWidth="520px" @close="emit('close')">
    <template #header>
      <div class="text-center">
        <span class="fw-bold fs-5">Registrar pago</span>
        <div v-if="persona" class="text-muted small mt-1">{{ persona.arbitro }}</div>
      </div>
    </template>

    <form v-if="persona" id="formPago" class="text-start" novalidate @submit.prevent="guardar()">
      <div class="border rounded-3 p-3 mb-3 d-flex justify-content-between align-items-center gap-2 flex-wrap">
        <div>
          <span class="small text-muted d-block">Saldo de hoy</span>
          <strong :class="estadoSaldo(persona.saldo).clase">{{ dinero(Math.abs(persona.saldo)) }}</strong>
          <span class="small text-muted ms-1">{{ estadoSaldo(persona.saldo).texto }}</span>
        </div>
        <button v-if="persona.saldo > 0" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="form.monto = persona.saldo">Paga todo</button>
      </div>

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
          <label for="pagoMonto" class="small fw-bold mb-1">Monto *</label>
          <input id="pagoMonto" v-model="form.monto" type="number" min="0.01" step="0.01" inputmode="decimal" class="form-control shadow-none" placeholder="Ej: 15000">
        </div>
        <div class="col-6">
          <label for="pagoFecha" class="small fw-bold mb-1">Fecha del pago *</label>
          <input id="pagoFecha" v-model="form.fecha" type="date" :max="hoyISO()" class="form-control shadow-none">
        </div>
        <div class="col-12">
          <label for="pagoComprobante" class="small fw-bold mb-1">N° de comprobante</label>
          <input id="pagoComprobante" v-model.trim="form.comprobante" maxlength="80" class="form-control shadow-none" placeholder="Opcional: recibo u operación">
        </div>
        <div class="col-12">
          <CampoArchivo v-model="archivo" etiqueta="Adjuntar comprobante" />
        </div>
        <div class="col-12">
          <label for="pagoObservacion" class="small fw-bold mb-1">Observación</label>
          <input id="pagoObservacion" v-model.trim="form.descripcion" maxlength="255" class="form-control shadow-none" placeholder="Opcional">
        </div>
        <div class="col-12">
          <div class="form-check form-switch mb-0">
            <input id="pagoNotificar" v-model="form.notificar" type="checkbox" class="form-check-input">
            <label for="pagoNotificar" class="form-check-label small fw-bold">Avisarle que se registró el pago</label>
          </div>
        </div>
      </div>

      <p v-if="saldoFinal !== null" class="small text-muted mt-3 mb-0">
        Con este pago queda en <strong :class="estadoSaldo(saldoFinal).clase">{{ dinero(Math.abs(saldoFinal)) }}</strong> ({{ estadoSaldo(saldoFinal).texto.toLowerCase() }}).
      </p>
      <div v-if="error" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ error }}</div>
      <div v-if="repetido" class="alert alert-warning small py-2 mt-3 mb-0" role="alert">
        Ya hay un pago igual: misma persona, fecha, monto y medio. Si es otro pago, tocá «Registrar igual».
      </div>
    </form>

    <template #footer="{ cerrar }">
      <div class="w-100 d-flex justify-content-center gap-3">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-50" @click="cerrar">Cancelar</button>
        <button type="button" class="btn btn-danger rounded-pill px-3 fw-bold w-50" :disabled="guardando" @click="guardar(repetido)">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ textoBoton }}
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
import { MEDIOS_PAGO, dinero, errorDePago, estadoSaldo } from '@/utils/aportes'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

// persona: { id, arbitro, saldo } o null (cerrado). Emite "guardado" cuando el pago quedó registrado.
const props = defineProps({ persona: { type: Object, default: null } })
const emit = defineEmits(['close', 'guardado'])
const toast = inject('toast')

const formVacio = () => ({ medio: '', monto: '', fecha: hoyISO(), comprobante: '', descripcion: '', notificar: true })
const form = reactive(formVacio())
const archivo = ref(null) // foto o PDF del comprobante
const error = ref('')
const repetido = ref(false)
const guardando = ref(false)

const { hayCambios } = useCambiosSinGuardar(() => ({ ...form, archivo: archivo.value?.name }), () => !!props.persona)

watch(() => props.persona, () => {
  Object.assign(form, formVacio())
  archivo.value = null
  error.value = ''
  repetido.value = false
})
// Si cambia algún dato, el aviso de pago repetido ya no corresponde
watch(form, () => {
  error.value = ''
  repetido.value = false
})

const saldoFinal = computed(() => (Number(form.monto) > 0 ? props.persona.saldo - Number(form.monto) : null))
const textoBoton = computed(() => {
  if (guardando.value) return 'Guardando...'
  return repetido.value ? 'Registrar igual' : 'Registrar pago'
})

const guardar = async (confirmado = false) => {
  if (guardando.value) return
  error.value = errorDePago(form, hoyISO())
  if (error.value) return

  guardando.value = true
  try {
    const datos = new FormData()
    datos.append('payload', JSON.stringify({ ...form, monto: Number(form.monto), id_arbitro: props.persona.id, repetido: confirmado }))
    if (archivo.value) datos.append('archivo', archivo.value)
    const res = await api.postFile({ entity: 'tesoreria', action: 'registrarPago', payload: datos })
    if (res.ok && res.payload?.success) {
      toast({ titulo: 'Pago registrado', mensaje: `${props.persona.arbitro}: ${dinero(form.monto)}.`, tipo: 'success' })
      emit('guardado')
    } else if (res.payload?.repetido) repetido.value = true
    else error.value = res.message || 'No se pudo registrar el pago.'
  } catch (err) {
    console.error('Error al registrar el pago:', err)
    error.value = 'Falló la conexión. Fijate en Pagos si quedó registrado antes de volver a intentar.'
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
</style>
