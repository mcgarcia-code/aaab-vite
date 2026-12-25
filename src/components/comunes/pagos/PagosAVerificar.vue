<template>
  <div>
    <p class="small text-muted mb-3">Transferencias que informaron {{ textos.quienes }}. Fijate en el banco si entraron: recién cuando las confirmás quedan pagas.</p>
    <ListaRegistros :filas="pendientes" :columnas="textos.columnas" icono="bi-check2-circle" vacio="No hay pagos para verificar" @reintentar="emit('cambio')">
      <template #persona="{ fila: p }">
        <span class="fw-bold d-block">{{ p.persona }}</span>
        <span v-if="tipo === 'curso'" class="small text-muted">Curso {{ p.anio }}</span>
      </template>
      <template #cuotas="{ fila: p }"><span class="d-lg-none text-muted">Cuotas: </span>{{ nombresMeses(p.meses) }}</template>
      <template #saldo="{ fila: p }"><span class="d-lg-none text-muted">Saldo de hoy: </span><span :class="estadoSaldo(p.saldo).clase">{{ dinero(Math.abs(p.saldo)) }}</span> <span class="small text-muted">{{ estadoSaldo(p.saldo).texto }}</span></template>
      <template #fecha="{ fila: p }">
        <div><span class="d-lg-none text-muted">Transferido el </span>{{ fechaArg(p.fecha) }}</div>
        <div v-if="p.comprobante" class="text-muted small">Operación {{ p.comprobante }}</div>
        <div v-if="p.descripcion" class="text-muted small">{{ p.descripcion }}</div>
        <div v-if="p.repetido" class="text-danger small fw-bold">{{ p.repetido }}</div>
      </template>
      <template #monto="{ fila: p }"><strong class="text-nowrap">{{ dinero(p.monto) }}</strong></template>
      <template #acciones="{ fila: p }">
        <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver el comprobante de ${p.persona}`" @click="visto = p">Comprobante</button>
        <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" :aria-label="`Rechazar el pago de ${p.persona}`" @click="abrirRechazo(p)">Rechazar</button>
        <button type="button" class="btn btn-success btn-sm rounded-pill fw-bold px-3" :aria-label="`Confirmar el pago de ${p.persona}`" @click="emit('confirmar', p)">Confirmar</button>
      </template>
    </ListaRegistros>

    <template v-if="rechazados.length">
      <h2 class="titulo-bloque mt-4">Rechazados en los últimos 60 días</h2>
      <ul class="list-unstyled border rounded-3 mb-0">
        <li v-for="r in rechazados" :key="r.id" class="fila d-flex justify-content-between align-items-center gap-3 p-3 small">
          <div class="text-break">
            <span class="fw-bold d-block">{{ r.persona }} · {{ dinero(r.monto) }}</span>
            <span class="text-muted">{{ r.meses.length ? `${nombresMeses(r.meses)} ${r.anio}. ` : '' }}Motivo: {{ r.motivo }}. {{ fechaArg(r.fecha_revision) }}{{ r.revisor ? `, ${r.revisor}` : '' }}</span>
          </div>
          <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3 flex-shrink-0" :aria-label="`Ver el comprobante de ${r.persona}`" @click="visto = r">Comprobante</button>
        </li>
      </ul>
    </template>

    <VisorArchivo
      :show="!!visto"
      :id="visto?.id || 0"
      :entity="textos.entity"
      :accion="textos.verComprobante"
      icono="bi-receipt"
      :titulo="`Comprobante de ${visto?.persona || ''}`"
      :nombre="`comprobante-informado-${visto?.id || ''}`"
      @close="visto = null"
    />

    <ModalBase :show="!!aRechazar" icono="block" colorIcono="bg-danger-subtle text-danger" maxWidth="440px" @close="aRechazar = null">
      <template #header><div class="text-center"><span class="fw-bold fs-5">Rechazar pago</span></div></template>
      <form v-if="aRechazar" class="text-start" novalidate @submit.prevent="rechazar">
        <p>{{ aRechazar.persona }}: <strong>{{ dinero(aRechazar.monto) }}</strong> del {{ fechaArg(aRechazar.fecha) }}. Se le avisa y puede volver a informarlo.</p>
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
import { ref, computed, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import { dinero, estadoSaldo } from '@/utils/aportes'
import { nombresMeses } from '@/utils/cuotasCurso'
import { fechaArg } from '@/utils/fechas'

// Emite "confirmar" con el pago (la pantalla abre su formulario) y "cambio" al rechazar.
// tipo: "curso" (cuotas de los alumnos) o "aportes" (árbitros)
const props = defineProps({
  tipo: { type: String, default: 'curso' },
  pendientes: { type: Array, required: true },
  rechazados: { type: Array, required: true }
})
const emit = defineEmits(['confirmar', 'cambio'])
const toast = inject('toast')

const columnas = (persona, detalle) => [persona, detalle, { clave: 'fecha', titulo: 'Transferencia' }, { clave: 'monto', titulo: 'Monto' }]
const TIPOS = {
  curso: {
    quienes: 'los alumnos',
    entity: 'pagos_informados',
    verComprobante: 'verComprobanteInformado',
    rechazar: 'rechazarPagoInformado',
    columnas: columnas({ clave: 'persona', titulo: 'Alumno' }, { clave: 'cuotas', titulo: 'Cuotas' })
  },
  aportes: {
    quienes: 'los árbitros',
    entity: 'pagos_informados_aportes',
    verComprobante: 'verComprobanteAporteInformado',
    rechazar: 'rechazarAporteInformado',
    columnas: columnas({ clave: 'persona', titulo: 'Árbitro' }, { clave: 'saldo', titulo: 'Saldo de hoy' })
  }
}
const textos = computed(() => TIPOS[props.tipo])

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
    const res = await api.post({ entity: textos.value.entity, action: textos.value.rechazar, payload: { id: aRechazar.value.id, motivo: motivo.value } })
    if (!res.ok) {
      error.value = res.message || 'No se pudo rechazar el pago.'
      return
    }
    toast({ titulo: 'Pago rechazado', mensaje: `Se le avisó a ${aRechazar.value.persona}.`, tipo: 'success' })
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
