<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">{{ DESCRIPCIONES[pestana] }}</p>
          <BotonHerramienta tipo="actualizar" class="align-self-center" :cargando="cargando" @click="cargar" />
        </div>

        <div class="card-body p-3 bg-white">
          <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" llenar class="mb-3" aria-label="Prode" />
          <EstadoCargando v-if="cargando && !datos" texto="Cargando el prode" />
          <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
          <template v-else-if="datos">
            <PronosticosProde v-if="pestana === 'pronosticos'" :key="version" :datos="datos" :ahora="ahora" />
            <TablaProde v-else-if="pestana === 'tabla'" :key="`t${version}`" />
            <ReglasProde v-else :config="datos.config" :cierra="datos.campeon.cierra" />
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import PronosticosProde from './PronosticosProde.vue'
import TablaProde from './TablaProde.vue'
import ReglasProde from './ReglasProde.vue'
import { useHoraServidor } from '@/utils/prode'

useHead({ title: 'Prode Mundial 2027 | AAAB' })

const PESTANAS = [
  { clave: 'pronosticos', etiqueta: 'Pronósticos', icono: 'bi-pencil-square' },
  { clave: 'tabla', etiqueta: 'Tabla', icono: 'bi-trophy' },
  { clave: 'reglas', etiqueta: 'Reglas', icono: 'bi-info-circle' }
]
const DESCRIPCIONES = {
  pronosticos: 'Marcá tus resultados hasta que empiece cada partido',
  tabla: 'Posiciones de todos los que juegan',
  reglas: 'Cómo se juega y cómo se suman los puntos'
}

const pestana = ref('pronosticos')
const datos = ref(null) // { ahora, partidos, campeon, config, resumen }
const version = ref(0) // al actualizar se vuelven a armar las pantallas con lo nuevo
const cargando = ref(true)
const errorCarga = ref(false)
const { ahora, sincronizar } = useHoraServidor()

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'prode', action: 'obtenerProde', payload: {} })
  errorCarga.value = !res.ok
  if (res.ok) {
    sincronizar(res.payload.ahora)
    datos.value = res.payload
    version.value++
  }
  cargando.value = false
}
onMounted(cargar)
</script>
