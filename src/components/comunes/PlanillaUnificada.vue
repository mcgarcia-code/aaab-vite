<template>
  <KeepAlive>
    <component
      :is="pestana === 'observaciones' ? PlanillaGeneralObservaciones : PlanillaGeneral"
      :key="pestana"
      v-model:grupo="grupo"
      v-model:busqueda="busqueda"
      v-model:solo-activos="soloActivos"
      :modo="modo"
      @ficha="arbitroFicha = $event"
    >
      <template #pestanas>
        <PestanasSeccion v-if="pestanas.length > 1" :model-value="pestana" :pestanas="pestanas" class="mt-3" @update:model-value="elegirPestana" />
      </template>
    </component>
  </KeepAlive>

  <FichaArbitro :arbitro="arbitroFicha" :modo="modo" :ve-general="veGeneral" :ve-observaciones="veObservaciones" @close="arbitroFicha = null" />
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import PlanillaGeneral from '@/components/comunes/PlanillaGeneral.vue'
import PlanillaGeneralObservaciones from '@/components/comunes/PlanillaGeneralObservaciones.vue'
import FichaArbitro from '@/components/comunes/FichaArbitro.vue'
import { usePermisos } from '@/composables/usePermisos'

// Planilla general con dos pestañas: General (asambleas, recuperatorios y reuniones) y Observaciones.
// La usan el panel admin y el de coordinadores. El grupo, la búsqueda y "Solo activos" se mantienen al cambiar de pestaña.
const props = defineProps({
  modo: { type: String, default: 'admin', validator: v => ['admin', 'coordinador'].includes(v) }
})

const route = useRoute()
const router = useRouter()
const { tienePermiso } = usePermisos()

const grupo = ref(null)
const busqueda = ref('')
const soloActivos = ref(false)
const arbitroFicha = ref(null)

// En el admin cada pestaña tiene su permiso; el coordinador ve las dos
const veGeneral = computed(() => props.modo === 'coordinador' || tienePermiso('planilla_arbitros'))
const veObservaciones = computed(() => props.modo === 'coordinador' || tienePermiso('planilla_observaciones'))
const pestanas = computed(() => [
  ...(veGeneral.value ? [{ clave: 'general', etiqueta: 'General', icono: 'bi-table' }] : []),
  ...(veObservaciones.value ? [{ clave: 'observaciones', etiqueta: 'Observaciones', icono: 'bi-clipboard2-data' }] : [])
])

// La pestaña va en la URL (?pestana=observaciones)
const pestana = computed(() =>
  (pestanas.value.find(p => p.clave === route.query.pestana) || pestanas.value[0])?.clave || 'general')
const elegirPestana = (clave) => router.replace({ query: { ...route.query, pestana: clave } })
</script>
