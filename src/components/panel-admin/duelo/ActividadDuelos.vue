<template>
  <div>
    <PestanasSeccion v-model="periodo" :pestanas="PERIODOS" class="mb-3" aria-label="Período" />
    <EstadoCargando v-if="cargando" texto="Cargando la actividad" />
    <EstadoError v-else-if="!datos" @reintentar="cargar" />
    <template v-else>
      <dl class="row g-2 mb-4">
        <div v-for="r in resumen" :key="r.titulo" class="col-6 col-lg-3">
          <div class="border rounded-3 p-2 p-md-3 h-100">
            <dt class="small text-muted fw-normal">{{ r.titulo }}</dt>
            <dd class="fw-bold mb-0">{{ r.valor }}</dd>
          </div>
        </div>
      </dl>

      <h2 class="subtitulo-tarjeta mb-1">Preguntas que más se fallan</h2>
      <p class="small text-muted">Sirve para saber qué repasar en las reuniones.</p>
      <EstadoVacio v-if="!datos.preguntas.length" icono="bi-ui-checks-grid" titulo="Todavía no hay respuestas para comparar" />
      <ul v-else class="list-unstyled mb-0">
        <li v-for="p in datos.preguntas" :key="p.id" class="d-flex justify-content-between align-items-start gap-3 border-bottom py-2">
          <span class="text-break"><span class="text-muted small d-block">Regla {{ p.codigo }}</span>{{ p.texto }}</span>
          <span class="text-end text-nowrap"><strong class="d-block">{{ Math.round(p.mal * 100 / p.respuestas) }} % mal</strong><span class="small text-muted">{{ p.mal }} de {{ p.respuestas }}</span></span>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { PERIODOS } from '@/utils/duelo'

const props = defineProps({
  version: { type: Number, default: 0 } // sube al tocar Actualizar: vuelve a cargar sin perder lo elegido
})
const emit = defineEmits(['cargando'])

const periodo = ref('mes')
const datos = ref(null) // { jugados, participantes, esperando, anulados, preguntas }
const cargando = ref(true)
watch(cargando, v => emit('cargando', v), { immediate: true }) // el botón Actualizar está en la pantalla que la contiene
const cargar = async () => {
  const pedido = periodo.value
  cargando.value = true
  const res = await api.get({ entity: 'duelos_admin', action: 'obtenerActividadDuelos', payload: { periodo: pedido } })
  if (pedido !== periodo.value) return // ya eligió otro período
  datos.value = res.ok ? res.payload : null
  cargando.value = false
}
watch([periodo, () => props.version], cargar, { immediate: true })

const resumen = computed(() => [
  { titulo: 'Duelos terminados', valor: datos.value.jugados },
  { titulo: 'Árbitros que jugaron', valor: datos.value.participantes },
  { titulo: 'Esperando al rival, ahora', valor: datos.value.esperando },
  { titulo: 'Anulados', valor: datos.value.anulados }
])
</script>
