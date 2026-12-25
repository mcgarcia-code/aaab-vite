<template>
  <div>
    <p class="small text-muted mb-3">Transferencias que informaron los alumnos. Fijate en el banco si entraron: recién cuando las confirmás quedan pagas.</p>
    <ListaRegistros :filas="pendientes" :columnas="COLUMNAS" icono="bi-check2-circle" vacio="No hay pagos para verificar" @reintentar="emit('cambio')">
      <template #alumno="{ fila: p }">
        <span class="fw-bold d-block">{{ p.alumno }}</span>
        <span class="small text-muted">Curso {{ p.anio }}</span>
      </template>
      <template #cuotas="{ fila: p }"><span class="d-lg-none text-muted">Cuotas: </span>{{ nombresMeses(p.meses) }}</template>
      <template #fecha="{ fila: p }">
        <div><span class="d-lg-none text-muted">Transferido el </span>{{ fechaArg(p.fecha) }}</div>
        <div v-if="p.comprobante" class="text-muted small">Operación {{ p.comprobante }}</div>
        <div v-if="p.descripcion" class="text-muted small">{{ p.descripcion }}</div>
        <div v-if="p.repetido" class="text-danger small fw-bold">{{ p.repetido }}</div>
      </template>
      <template #monto="{ fila: p }"><strong class="text-nowrap">{{ dinero(p.monto) }}</strong></template>
      <template #acciones="{ fila: p }">
        <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver el comprobante de ${p.alumno}`" @click="visto = p">Comprobante</button>
        <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" :aria-label="`Rechazar el pago de ${p.alumno}`" @click="abrirRechazo(p)">Rechazar</button>
        <button type="button" class="btn btn-success btn-sm rounded-pill fw-bold px-3" :aria-label="`Confirmar el pago de ${p.alumno}`" @click="emit('confirmar', { alumno: p.alumno, cuotas: p.cuotas, informado: p })">Confirmar</button>
      </template>
    </ListaRegistros>

    <template v-if="rechazados.length">
      <h2 class="titulo-bloque mt-4">Rechazados en los últimos 60 días</h2>
      <ul class="list-unstyled border rounded-3 mb-0">
        <li v-for="r in rechazados" :key="r.id" class="fila d-flex justify-content-between align-items-center gap-3 p-3 small">
          <div class="text-break">
            <span class="fw-bold d-block">{{ r.alumno }} · {{ dinero(r.monto) }}</span>
            <span class="text-muted">{{ nombresMeses(r.meses) }} {{ r.anio }}. Motivo: {{ r.motivo }}. {{ fechaArg(r.fecha_revision) }}{{ r.revisor ? `, ${r.revisor}` : '' }}</span>
          </div>
          <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3 flex-shrink-0" :aria-label="`Ver el comprobante de ${r.alumno}`" @click="visto = r">Comprobante</button>
        </li>
      </ul>
    </template>

    <VisorArchivo
      :show="!!visto"
      :id="visto?.id || 0"
      entity="pagos_informados"
      accion="verComprobanteInformado"
      icono="bi-receipt"
      :titulo="`Comprobante de ${visto?.alumno || ''}`"
      :nombre="`comprobante-informado-${visto?.id || ''}`"
      @close="visto = null"
    />

    <ModalBase :show="!!aRechazar" icono="block" colorIcono="bg-danger-subtle text-danger" maxWidth="440px" @close="aRechazar = null">
      <template #header><div class="text-center"><span class="fw-bold fs-5">Rechazar pago</span></div></template>
      <form v-if="aRechazar" class="text-start" novalidate @submit.prevent="rechazar">
        <p>{{ aRechazar.alumno }}: <strong>{{ dinero(aRechazar.monto) }}</strong> del {{ fechaArg(aRechazar.fecha) }}. Se le avisa y puede volver a informarlo.</p>
        <label for="motivoRechazo" class="small fw-bold mb-1">Motivo (lo va a leer) *</label>
        <input id="motivoRechazo" v-model.trim="motivo" maxlength="255" class="form-control shadow-none" placeholder="Ej: la transferencia no figura en la cuenta">
        <div v-if="error" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ error }}</div>
      </form>
      <template #footer="{ cerrar }">
        <div class="w-100 d-flex justify-content-center gap-3">
          <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-50" @click="cerrar">Cancelar</button>
          <button type="button" class="btn btn-danger rounded-pill px-3 fw-bold w-50" :disabled="rechazando" @click="rechazar">
            <span v-if="rechazando" class="spinner-border spinner-border-sm me-1"></span>{{ rechazando ? 'Rechazando...' : 'Rechazar pago' }}
          </button>
        </div>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import { dinero } from '@/utils/aportes'
import { nombresMeses } from '@/utils/cuotasCurso'
import { fechaArg } from '@/utils/fechas'

// Emite "confirmar" con el pago y las cuotas que debe el alumno (abre el formulario) y "cambio" al rechazar
defineProps({
  pendientes: { type: Array, required: true },
  rechazados: { type: Array, required: true }
})
const emit = defineEmits(['confirmar', 'cambio'])
const toast = inject('toast')

const COLUMNAS = [
  { clave: 'alumno', titulo: 'Alumno' },
  { clave: 'cuotas', titulo: 'Cuotas' },
  { clave: 'fecha', titulo: 'Transferencia' },
  { clave: 'monto', titulo: 'Monto' }
]

const visto = ref(null)
const aRechazar = ref(null)
const motivo = ref('')
const error = ref('')
const rechazando = ref(false)

const abrirRechazo = (p) => {
  motivo.value = ''
  error.value = ''
  aRechazar.value = p
}

const rechazar = async () => {
  if (rechazando.value) return
  error.value = motivo.value.length < 3 ? 'Indicá el motivo del rechazo.' : ''
  if (error.value) return
  rechazando.value = true
  try {
    const res = await api.post({ entity: 'pagos_informados', action: 'rechazarPagoInformado', payload: { id: aRechazar.value.id, motivo: motivo.value } })
    if (!res.ok) {
      error.value = res.message || 'No se pudo rechazar el pago.'
      return
    }
    toast({ titulo: 'Pago rechazado', mensaje: `Se le avisó a ${aRechazar.value.alumno}.`, tipo: 'success' })
    aRechazar.value = null
    emit('cambio')
  } catch (err) {
    console.error('Error al rechazar el pago informado:', err)
    error.value = 'Falló la conexión.'
  } finally {
    rechazando.value = false
  }
}
</script>

<style scoped>
.titulo-bloque { font-size: 1rem; font-weight: 700; margin-bottom: 0.75rem; }
.fila + .fila { border-top: 1px solid var(--bs-border-color); }
</style>
