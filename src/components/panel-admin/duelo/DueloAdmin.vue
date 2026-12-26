<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">{{ pestana === 'tabla' ? 'Posiciones de los duelos entre árbitros' : 'Cuánto se juega y qué preguntas se fallan más' }}</p>
          <BotonHerramienta tipo="actualizar" class="align-self-center" :cargando="cargando" @click="version++" />
        </div>
        <div class="card-body p-3 bg-white">
          <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" class="mb-3" aria-label="Duelo de reglamento" />
          <TablaDuelos v-if="pestana === 'tabla'" :version="version" admin @cargando="cargando = $event" />
          <ActividadDuelos v-else :version="version" @cargando="cargando = $event" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useHead } from '@unhead/vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import TablaDuelos from '@/components/comunes/duelo/TablaDuelos.vue'
import ActividadDuelos from './ActividadDuelos.vue'

useHead({ title: 'Duelo de reglamento | AAAB' })

const PESTANAS = [
  { clave: 'tabla', etiqueta: 'Tabla', icono: 'bi-trophy' },
  { clave: 'actividad', etiqueta: 'Actividad', icono: 'bi-activity' }
]
const pestana = ref('tabla')
const cargando = ref(true)
const version = ref(0) // al actualizar se vuelve a cargar la pestaña abierta
</script>
