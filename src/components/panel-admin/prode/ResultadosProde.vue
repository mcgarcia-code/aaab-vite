<template>
  <div>
    <p class="small text-muted">
      Cargá cómo terminó cada partido y los puntos de todos se suman solos. La hora es la de Argentina: si la IHF la cambia, corregila antes de que empiece.
    </p>
    <DiasProde v-model="dia" :partidos="partidos" :ahora="ahora" :pendientes="pendiente" />
    <div class="row g-3">
      <div v-for="p in delDia" :key="p.id" class="col-12 col-lg-6">
        <!-- La clave cambia cuando cambia lo guardado, así las casillas arrancan con lo nuevo -->
        <PartidoAdmin :key="claveDe(p)" :partido="p" :ahora="ahora" @guardado="emit('guardado')" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import DiasProde from '@/components/comunes/prode/DiasProde.vue'
import PartidoAdmin from './PartidoAdmin.vue'
import { diaDe, diaInicial, diasDe, estadoActual } from '@/utils/prode'

const props = defineProps({
  partidos: { type: Array, required: true },
  ahora: { type: String, required: true }
})
const emit = defineEmits(['guardado'])

const dia = ref(diaInicial(diasDe(props.partidos), props.ahora))
const delDia = computed(() => props.partidos.filter(p => diaDe(p.inicio) === dia.value))
const pendiente = (p) => estadoActual(p, props.ahora) === 'jugando'
const claveDe = (p) => [p.local, p.visitante, p.inicio, p.hora_confirmada, p.goles_local, p.goles_visitante, p.penales].join('|')
</script>
