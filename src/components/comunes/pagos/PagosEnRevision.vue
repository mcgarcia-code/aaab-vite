<template>
  <ul v-if="informados.length" class="list-unstyled d-flex flex-column gap-2 mb-3">
    <li v-for="i in informados" :key="i.id" class="alert small mb-0" :class="i.estado === 'pendiente' ? 'alert-warning' : 'alert-danger'">
      <strong>{{ i.estado === 'pendiente' ? 'Pago en revisión' : 'Pago no confirmado' }}:</strong>
      {{ dinero(i.monto) }}{{ i.meses.length ? ` de ${nombresMeses(i.meses).toLowerCase()}` : '' }}, transferido el {{ fechaArg(i.fecha) }}.
      <span v-if="i.estado === 'rechazado'" class="d-block">Motivo: {{ i.motivo }}. Si corresponde, volvé a informarlo.</span>
      <div class="d-flex flex-wrap gap-2 mt-2">
        <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="visto = i">Ver comprobante</button>
        <template v-if="i.estado === 'pendiente'">
          <button v-if="aCancelar !== i.id" type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" @click="aCancelar = i.id">Cancelar</button>
          <button v-else type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3" :disabled="cancelando" @click="cancelar(i)">
            <span v-if="cancelando" class="spinner-border spinner-border-sm me-1"></span>¿Seguro? Sí, cancelar
          </button>
        </template>
      </div>
    </li>
  </ul>
  <VisorArchivo
    :show="!!visto"
    :id="visto?.id || 0"
    :entity="acciones.entity"
    :accion="acciones.verComprobante"
    icono="bi-receipt"
    titulo="Comprobante que enviaste"
    nombre="comprobante"
    @close="visto = null"
  />
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { api } from '@/api/api'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import { dinero } from '@/utils/aportes'
import { nombresMeses } from '@/utils/cuotasCurso'
import { fechaArg } from '@/utils/fechas'

// Lo que informó la persona y todavía no está confirmado. Emite "cambio" al cancelar uno
const props = defineProps({
  informados: { type: Array, required: true },
  tipo: { type: String, default: 'curso' } // "curso" o "aportes"
})
const emit = defineEmits(['cambio'])
const toast = inject('toast')

const acciones = computed(() => (props.tipo === 'aportes'
  ? { entity: 'pagos_informados_aportes', verComprobante: 'verMiComprobanteAporte', cancelar: 'cancelarAporteInformado' }
  : { entity: 'pagos_informados', verComprobante: 'verMiComprobanteInformado', cancelar: 'cancelarPagoInformado' }))

const visto = ref(null)
const aCancelar = ref(null)
const cancelando = ref(false)

const cancelar = async (i) => {
  cancelando.value = true
  try {
    const res = await api.post({ entity: acciones.value.entity, action: acciones.value.cancelar, payload: { id: i.id } })
    if (res.ok) toast({ titulo: 'Pago cancelado', mensaje: 'Ya no está en revisión.', tipo: 'success' })
    else toast({ titulo: 'No se pudo cancelar', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
    emit('cambio')
  } catch (err) {
    console.error('Error al cancelar el pago informado:', err)
    toast({ titulo: 'No se pudo cancelar', mensaje: 'Falló la conexión.', tipo: 'danger' })
  } finally {
    cancelando.value = false
    aCancelar.value = null
  }
}
</script>

<style scoped>
</style>
