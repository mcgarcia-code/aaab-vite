<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">{{ DESCRIPCIONES[pestana] }}</p>
          <BotonHerramienta tipo="actualizar" class="align-self-center" :cargando="cargando || (pestana === 'tabla' && cargandoTabla)" @click="actualizar" />
        </div>

        <div class="card-body p-3 bg-white">
          <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" llenar class="mb-3" aria-label="Prode" />
          <EstadoCargando v-if="cargando && (!datos || refrescando)" texto="Cargando el prode" />
          <EstadoError v-if="errorCarga && !cargando" @reintentar="actualizar" />
          <!-- Se oculta sin desarmarse: así no se pierde lo elegido -->
          <div v-if="datos && !errorCarga" v-show="!refrescando">
            <PronosticosProde v-if="pestana === 'pronosticos'" :key="armado" v-model:dia="dia" :datos="datos" :ahora="ahora" />
            <TablaProde v-else-if="pestana === 'tabla'" :version="version" @cargando="cargandoTabla = $event" />
            <ReglasProde v-else :config="datos.config" :cierra="datos.campeon.cierra" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import PronosticosProde from './PronosticosProde.vue'
import TablaProde from './TablaProde.vue'
import ReglasProde from './ReglasProde.vue'
import { diaInicial, diasDe, useHoraServidor } from '@/utils/prode'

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
const dia = ref('') // el día elegido se mantiene al actualizar
const armado = ref(0) // con datos nuevos se vuelven a armar los pronósticos
const version = ref(0)
const cargandoTabla = ref(false)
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
    dia.value ||= diaInicial(diasDe(res.payload.partidos), res.payload.ahora)
    armado.value++
  }
  cargando.value = false
}
onMounted(cargar)
const actualizando = ref(false)
const refrescando = computed(() => actualizando.value && pestana.value !== 'tabla') // esa pestaña muestra su propio cargando
const actualizar = async () => {
  version.value++
  actualizando.value = true
  await cargar()
  actualizando.value = false
}
</script>
