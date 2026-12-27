<template>
  <ModalBase :show="!!persona" :hay-cambios="hayCambios" icono="account_balance_wallet" colorIcono="bg-success-subtle text-success" maxWidth="520px" @close="emit('close')">
    <template #header>
      <div class="text-center">
        <span class="fw-bold fs-5">{{ informado ? 'Confirmar pago' : alArbitro ? 'Pagar al árbitro' : 'Registrar pago' }}</span>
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
        <button v-if="alArbitro || persona.saldo > 0" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="form.monto = Math.abs(persona.saldo)">{{ alArbitro ? 'Pagarle todo' : 'Paga todo' }}</button>
      </div>

      <div class="row g-3">
        <div v-if="informado" class="col-12">
          <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="verComprobante = true"><i class="bi bi-receipt me-1" aria-hidden="true"></i>Ver el comprobante</button>
          <p class="small text-muted mt-2 mb-0">Informó {{ dinero(informado.monto) }}. Si entró otro monto, corregilo antes de confirmar.</p>
        </div>
        <div v-else class="col-12">
          <span class="small fw-bold mb-1 d-block">{{ alArbitro ? '¿Cómo se le paga? *' : '¿Cómo pagó? *' }}</span>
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
        <div v-if="!informado" class="col-12">
          <CampoArchivo v-model="archivo" etiqueta="Adjuntar comprobante" />
        </div>
        <div class="col-12">
          <label for="pagoObservacion" class="small fw-bold mb-1">Observación</label>
          <input id="pagoObservacion" v-model.trim="form.descripcion" maxlength="255" class="form-control shadow-none" placeholder="Opcional">
        </div>
        <div v-if="!informado" class="col-12">
          <div class="form-check form-switch mb-0">
            <input id="pagoNotificar" v-model="form.notificar" type="checkbox" class="form-check-input">
            <label for="pagoNotificar" class="form-check-label small fw-bold">Avisarle que se registró el pago</label>
          </div>
        </div>
      </div>

      <p v-if="saldoFinal !== null" class="small text-muted mt-3 mb-0">
        Con este pago queda en <strong :class="estadoSaldo(saldoFinal).clase">{{ dinero(Math.abs(saldoFinal)) }}</strong> ({{ estadoSaldo(saldoFinal).texto.toLowerCase() }}).
      </p>
      <div v-if="mesCerrado" class="alert alert-warning small py-2 mt-3 mb-0" role="status">
        {{ mesCerrado }} ya está cerrado: el pago se carga con la fecha de hoy y queda anotado que transfirió el {{ fechaArg(form.fecha) }}.
      </div>
      <div v-if="error" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ error }}</div>
      <div v-if="repetido" class="alert alert-warning small py-2 mt-3 mb-0" role="alert">
        <template v-if="yaInformado">Informó desde la web una transferencia de {{ dinero(yaInformado) }} que falta verificar. Si es la misma, confirmala en «Pagos a verificar» para no cargarla dos veces. Si es otro pago, tocá «Registrar igual».</template>
        <template v-else>Ya hay un pago igual: misma persona, fecha, monto y medio. Si es otro pago, tocá «Registrar igual».</template>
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
  <VisorArchivo
    :show="verComprobante && !!informado"
    :id="informado?.id || 0"
    entity="pagos_informados_aportes"
    accion="verComprobanteAporteInformado"
    icono="bi-receipt"
    :titulo="`Comprobante de ${persona?.arbitro || ''}`"
    :nombre="`comprobante-informado-${informado?.id || ''}`"
    :z-index="1080"
    @close="verComprobante = false"
  />
</template>

<script setup>
import { ref, reactive, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import CampoArchivo from '@/components/comunes/CampoArchivo.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { MEDIOS_PAGO, dinero, errorDePago, estadoSaldo, nombreMes } from '@/utils/aportes'
import { fechaArg } from '@/utils/fechas'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

// persona: { id, arbitro, saldo, alArbitro } o null (cerrado). alArbitro: la asociación le paga de su saldo a favor. Para confirmar una transferencia que informó el árbitro trae además
// "informado" y "ultimoCierre" (último mes cerrado, "2026-11"). Emite "guardado" cuando el pago quedó registrado.
const props = defineProps({ persona: { type: Object, default: null } })
const emit = defineEmits(['close', 'guardado'])
const toast = inject('toast')

const formVacio = () => ({ medio: '', monto: '', fecha: hoyISO(), comprobante: '', descripcion: '', notificar: true })
const form = reactive(formVacio())
const archivo = ref(null) // foto o PDF del comprobante
const informado = computed(() => props.persona?.informado || null)
const alArbitro = computed(() => !!props.persona?.alArbitro)
const verComprobante = ref(false)
const mesCerrado = computed(() => {
  const mes = form.fecha.slice(0, 7)
  if (!informado.value || !mes || !(mes <= (props.persona.ultimoCierre || ''))) return ''
  const nombre = nombreMes(mes)
  return nombre.charAt(0).toUpperCase() + nombre.slice(1)
})
const error = ref('')
const repetido = ref(false)
const yaInformado = ref(0) // monto de la transferencia que informó y falta verificar
const guardando = ref(false)

const { hayCambios } = useCambiosSinGuardar(() => ({ ...form, archivo: archivo.value?.name }), () => !!props.persona)

watch(() => props.persona, () => {
  Object.assign(form, formVacio())
  if (informado.value) {
    const { monto, fecha, comprobante, descripcion } = informado.value
    Object.assign(form, { medio: 'transferencia', monto: Number(monto), fecha, comprobante: comprobante || '', descripcion: descripcion || '' })
  }
  archivo.value = null
  verComprobante.value = false
  error.value = ''
  repetido.value = false
})
// Si cambia algún dato, el aviso de pago repetido ya no corresponde
watch(form, () => {
  error.value = ''
  repetido.value = false
})

const saldoFinal = computed(() => (Number(form.monto) > 0 ? props.persona.saldo + Number(form.monto) * (alArbitro.value ? 1 : -1) : null))
const textoBoton = computed(() => {
  if (guardando.value) return 'Guardando...'
  if (informado.value) return 'Confirmar pago'
  return repetido.value ? 'Registrar igual' : 'Registrar pago'
})

const enviar = (confirmado) => {
  const payload = { ...form, monto: Number(form.monto) }
  if (informado.value) return api.post({ entity: 'pagos_informados_aportes', action: 'confirmarAporteInformado', payload: { ...payload, id: informado.value.id } })
  const datos = new FormData()
  datos.append('payload', JSON.stringify({ ...payload, id_arbitro: props.persona.id, al_arbitro: alArbitro.value, repetido: confirmado }))
  if (archivo.value) datos.append('archivo', archivo.value)
  return api.postFile({ entity: 'tesoreria', action: 'registrarPago', payload: datos })
}

const guardar = async (confirmado = false) => {
  if (guardando.value) return
  error.value = errorDePago(form, hoyISO())
  if (!error.value && alArbitro.value && saldoFinal.value > 0.004) error.value = `Tiene a favor ${dinero(-props.persona.saldo)}: no se le puede pagar más que eso.`
  if (error.value) return

  guardando.value = true
  try {
    const res = await enviar(confirmado)
    if (res.ok && res.payload?.success) {
      toast({ titulo: informado.value ? 'Pago confirmado' : 'Pago registrado', mensaje: `${props.persona.arbitro}: ${dinero(form.monto)}.`, tipo: 'success' })
      emit('guardado')
    } else if (res.payload?.repetido) {
      yaInformado.value = res.payload.informado || 0
      repetido.value = true
    } else error.value = res.message || 'No se pudo registrar el pago.'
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
