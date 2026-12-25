<template>
  <ModalBase :show="!!compra" :titulo="`Pedido #${compra?.id || ''}`" icono="bi-bag-check" color-icono="bg-danger-subtle text-danger" max-width="500px" @close="emit('close')">
    <form v-if="compra" id="formGestionarCompra" class="text-start" @submit.prevent="guardar">
      <p class="small mb-3"><strong>{{ compra.arbitro }}</strong> · {{ compra.fecha }}</p>

      <fieldset class="mb-3">
        <legend class="small fw-bold mb-2">Prendas que cambian</legend>
        <div v-for="p in compra.prendas" :key="p.id" class="form-check">
          <input :id="`prenda-${p.id}`" v-model="ids" type="checkbox" class="form-check-input shadow-none" :value="p.id">
          <label :for="`prenda-${p.id}`" class="form-check-label small text-break">{{ p.unidades }}x {{ p.nombre }} ({{ p.talle || '-' }}) · {{ estadoPedido(p.estado).etiqueta }}</label>
        </div>
      </fieldset>

      <label for="estado-compra" class="small fw-bold mb-1">Nuevo estado</label>
      <select id="estado-compra" v-model="estado" class="form-select shadow-none">
        <option value="" disabled>Elegí un estado</option>
        <option v-for="e in ESTADOS_PEDIDO" :key="e.clave" :value="e.clave">{{ e.etiqueta }}</option>
      </select>
      <small v-if="AYUDA[estado]" class="text-muted d-block mt-1">{{ AYUDA[estado] }}</small>

      <div v-if="estado === 'rechazado'" class="mt-3">
        <label for="motivo-rechazo-pedido" class="small fw-bold mb-1">Motivo del rechazo *</label>
        <textarea id="motivo-rechazo-pedido" v-model="motivo" rows="3" maxlength="300" class="form-control shadow-none" placeholder="Ej: No recibimos el comprobante de pago"></textarea>
        <small class="text-muted d-block mt-1">Lo ve en su panel y le llega como aviso y por email.</small>
      </div>
    </form>
    <template #footer="{ cerrar }">
      <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold w-100" :disabled="guardando" @click="cerrar">CANCELAR</button>
      <button type="submit" form="formGestionarCompra" class="btn btn-danger rounded-pill px-4 fw-bold w-100" :disabled="guardando || !valido">
        <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>GUARDAR
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import { ESTADOS_PEDIDO, estadoPedido } from '@/utils/indumentaria'

const props = defineProps({
  compra: { type: Object, default: null }, // null: cerrado
  guardando: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'guardar'])

const AYUDA = {
  'en proceso': 'Lo estás revisando. No se le avisa al árbitro.',
  aceptado: 'Queda para entregar. Se le avisa al árbitro. El stock ya se descontó cuando hizo el pedido.',
  entregado: 'Ya tiene la prenda. Se le avisa al árbitro. No cambia el stock.',
  rechazado: 'Las prendas vuelven al stock. Si después lo reactivás, se descuentan de nuevo.',
  cancelado: 'Las prendas vuelven al stock. No se le avisa al árbitro.',
}

const ids = ref([])
const estado = ref('')
const motivo = ref('')
watch(() => props.compra, (c) => {
  // Las ya rechazadas o canceladas no se tocan, salvo que sean las únicas
  ids.value = (c?.activas.length ? c.activas : c?.prendas || []).map(p => p.id)
  estado.value = ''
  motivo.value = ''
})

const valido = computed(() => ids.value.length > 0 && !!estado.value && (estado.value !== 'rechazado' || motivo.value.trim().length >= 5))
const guardar = () => {
  if (props.guardando || !valido.value) return
  emit('guardar', { ids: ids.value, estado: estado.value, ...(estado.value === 'rechazado' ? { motivo_rechazo: motivo.value.trim() } : {}) })
}
</script>
