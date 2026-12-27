<template>
  <li class="border rounded-3 p-3 bg-white">
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
      <div class="text-break">
        <button type="button" class="btn btn-link p-0 fw-bold text-reset text-start nombre" title="Ver todos sus pedidos" @click="emit('ver-arbitro', compra.arbitro)">{{ compra.arbitro || 'Sin nombre' }}</button>
        <div class="small text-muted">Pedido #{{ compra.id }} · {{ compra.fecha || 'Sin fecha' }}</div>
      </div>
      <div class="text-end">
        <div class="fw-bold">{{ pesos(compra.total) }}</div>
        <span v-if="compra.activas.length" class="estado-pill" :class="compra.debe > 0 ? 'estado-rojo' : 'estado-verde'">{{ textoPago }}</span>
      </div>
    </div>

    <ul class="list-unstyled mb-0">
      <li v-for="p in compra.prendas" :key="p.id" class="prenda py-2">
        <div class="d-flex justify-content-between align-items-center gap-2">
          <div class="small text-break">
            <strong>{{ p.unidades }}x {{ p.nombre }}</strong> ({{ p.talle || '-' }}) · {{ pesos(p.total) }}
            <span v-if="p.encargadas" class="text-muted">· {{ p.encargadas === p.unidades ? 'a encargar' : `${p.encargadas} a encargar` }}</span>
          </div>
          <span class="estado-pill flex-shrink-0" :class="estadoPedido(p.estado).clase">{{ estadoPedido(p.estado).etiqueta }}</span>
        </div>
        <div v-if="p.estado === 'rechazado' && p.motivo_rechazo" class="small text-muted text-break"><strong>Motivo:</strong> {{ p.motivo_rechazo }}</div>
      </li>
    </ul>

    <div v-if="compra.enRevision" class="alert alert-info d-flex flex-wrap justify-content-between align-items-center gap-2 small py-2 mt-2 mb-2">
      <div class="text-break">
        <strong>Informó una transferencia de {{ pesos(compra.informado.monto) }}</strong> del {{ fechaArg(compra.informado.fecha) }}<template v-if="compra.informado.comprobante"> · Operación {{ compra.informado.comprobante }}</template>
        <div v-if="compra.informado.descripcion">{{ compra.informado.descripcion }}</div>
        <div v-if="compra.informado.repetido" class="text-danger fw-bold">{{ compra.informado.repetido }}</div>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="emit('comprobante', compra)">Comprobante</button>
        <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" :disabled="ocupado" @click="emit('rechazar-pago', compra)">Rechazar</button>
        <button type="button" class="btn btn-success btn-sm rounded-pill fw-bold px-3" :disabled="ocupado" @click="emit('confirmar-pago', compra)">Confirmar pago</button>
      </div>
    </div>

    <div v-if="compra.devolver" class="d-flex flex-wrap justify-content-between align-items-center gap-2 small mb-2">
      <span><i class="bi bi-exclamation-triangle me-1" aria-hidden="true"></i>Pagó prendas que después se rechazaron o cancelaron: hay que devolver <strong>{{ pesos(compra.devolver) }}</strong></span>
      <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="ocupado" @click="emit('devuelto', compra)">Ya lo devolví</button>
    </div>

    <div class="d-flex flex-wrap justify-content-end gap-2 mt-2">
      <button v-if="compra.informado?.estado === 'confirmado' && !compra.debe" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="emit('comprobante', compra)">Comprobante</button>
      <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="ocupado" @click="emit('gestionar', compra)">Cambiar estado</button>
      <button v-if="compra.activas.length" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="ocupado" @click="emit('pago', compra)">{{ compra.debe > 0 ? 'Marcar pagado' : 'Quitar pago' }}</button>
      <button v-if="paso" type="button" class="btn btn-success btn-sm rounded-pill fw-bold px-3" :disabled="ocupado" @click="emit('avanzar', compra)">
        <span v-if="ocupado" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>{{ paso.texto }}<template v-if="paso.prendas.length < compra.activas.length"> ({{ paso.prendas.length }} de {{ compra.activas.length }})</template>
      </button>
    </div>
  </li>
</template>

<script setup>
import { computed } from 'vue'
import { fechaArg } from '@/utils/fechas'
import { estadoPedido, pesos, siguientePaso } from '@/utils/indumentaria'

const props = defineProps({
  compra: { type: Object, required: true }, // de agruparCompras
  ocupado: { type: Boolean, default: false }
})
const emit = defineEmits(['ver-arbitro', 'gestionar', 'pago', 'avanzar', 'devuelto', 'comprobante', 'confirmar-pago', 'rechazar-pago'])

const paso = computed(() => siguientePaso(props.compra))
const textoPago = computed(() => {
  const { debe, total, pagadoEl } = props.compra
  if (debe > 0) return debe < total ? `Debe ${pesos(debe)}` : 'Sin pagar'
  const medio = { efectivo: ' en efectivo', transferencia: ' por transferencia' }[props.compra.activas.find(p => p.pagado)?.medio_pago] || ''
  return pagadoEl ? `Pagado${medio} el ${pagadoEl}` : `Pagado${medio}`
})
</script>

<style scoped>
.nombre { text-decoration: none; }
.nombre:hover { text-decoration: underline; }
.prenda { border-top: 1px solid var(--o-borde, #e2e8f0); }
</style>
