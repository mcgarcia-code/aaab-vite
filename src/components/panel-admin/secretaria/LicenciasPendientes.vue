<template>
  <div v-if="licencias.length" class="alert alert-warning small py-2 px-3 m-3 m-md-0 mb-md-3" role="status">
    <div class="d-flex flex-wrap align-items-center gap-2">
      <i class="bi bi-hourglass-split"></i>
      <span class="flex-grow-1">
        <strong>{{ licencias.length }} {{ licencias.length === 1 ? 'licencia pendiente' : 'licencias pendientes' }} de respuesta.</strong>
      </span>
      <button v-if="licencias.length > VISIBLES" type="button" class="btn btn-sm btn-light border rounded-pill fw-bold px-3" :aria-expanded="abierto" @click="abierto = !abierto">
        {{ abierto ? 'Ver menos' : `Ver las ${licencias.length}` }}
      </button>
    </div>
    <ul class="list-group mt-2">
      <li v-for="l in visibles" :key="l.id" class="list-group-item d-flex flex-column flex-md-row align-items-md-center gap-2">
        <div class="flex-grow-1 text-break">
          <span class="fw-bold">{{ l.apellido }}, {{ l.nombre }}</span>
          <template v-if="esPedidoAnular(l)"> · Pide anular su licencia por tiempo indeterminado</template>
          <template v-else> · {{ textoFechas(l) }}</template>
          <span class="d-block text-muted">{{ textoMotivo(l.motivo) }} · Solicitada el {{ fechaArg(l.fecha_solicitud, '-') }}</span>
        </div>
        <div class="d-flex gap-2 flex-shrink-0">
          <button v-if="esPedidoAnular(l)" type="button" class="btn btn-sm btn-light border rounded-pill fw-bold px-3 flex-fill" @click="emit('revisar', l)">Revisar</button>
          <template v-else>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-pill fw-bold px-3 flex-fill" :disabled="!!procesando" @click="emit('rechazar', l)">Rechazar</button>
            <button type="button" class="btn btn-sm btn-success rounded-pill fw-bold px-3 flex-fill" :disabled="!!procesando" @click="emit('aprobar', l)">
              <span v-if="procesando === l.id" class="spinner-border spinner-border-sm me-1"></span>Aprobar
            </button>
          </template>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { fechaArg } from '@/utils/fechas'

// Licencias que esperan respuesta, arriba de la lista. Una indeterminada en pendiente es un pedido para
// anularla: aprobar o rechazar significaría lo contrario, así que se abre para revisarla.
const props = defineProps({
  licencias: { type: Array, required: true },
  textoFechas: { type: Function, required: true },
  textoMotivo: { type: Function, required: true },
  procesando: { type: Number, default: 0 } // id de la que se está guardando
})
const emit = defineEmits(['aprobar', 'rechazar', 'revisar'])

const VISIBLES = 3
const abierto = ref(false)
const visibles = computed(() => (abierto.value ? props.licencias : props.licencias.slice(0, VISIBLES)))
const esPedidoAnular = (l) => l.tiempo_indeterminado == 1
</script>
