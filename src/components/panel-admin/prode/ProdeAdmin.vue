<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">{{ DESCRIPCIONES[pestana] }}</p>
          <BotonHerramienta tipo="actualizar" class="align-self-center" :cargando="cargando || (pestana === 'participantes' && cargandoLista)" @click="actualizar" />
        </div>

        <div class="card-body p-3 bg-white">
          <PestanasSeccion v-model="pestana" :pestanas="pestanas" class="mb-3" aria-label="Prode" />
          <EstadoCargando v-if="cargando && (!datos || refrescando)" texto="Cargando el prode" />
          <EstadoError v-if="errorCarga && !cargando" @reintentar="actualizar" />
          <!-- Se oculta sin desarmarse: así no se pierde lo elegido -->
          <div v-if="datos && !errorCarga" v-show="!refrescando">
            <ResultadosProde v-if="pestana === 'resultados'" :partidos="datos.partidos" :ahora="ahora" @guardado="alGuardar" />
            <CrucesProde v-else-if="pestana === 'cruces'" :datos="datos" @guardado="alGuardar" />
            <ParticipantesProde v-else-if="pestana === 'participantes'" :version="version" @cargando="cargandoLista = $event" />
            <PuntosProde v-else :config="datos.config" :cerrada="datos.config_cerrada" @guardado="alGuardar" />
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
import ResultadosProde from './ResultadosProde.vue'
import CrucesProde from './CrucesProde.vue'
import ParticipantesProde from './ParticipantesProde.vue'
import PuntosProde from './PuntosProde.vue'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import { estadoActual, useHoraServidor } from '@/utils/prode'

useHead({ title: 'Prode Mundial 2027 | AAAB' })

const DESCRIPCIONES = {
  resultados: 'Cómo terminó cada partido y a qué hora se juega',
  cruces: 'En qué puesto terminó cada equipo: con eso se arman los partidos que siguen',
  participantes: 'Quiénes juegan y cuántos pronósticos cargaron',
  puntos: 'Cuánto vale cada acierto'
}

const pestana = ref('resultados')
const datos = ref(null) // { ahora, partidos, posiciones, grupos, segunda_fase, config, config_cerrada }
const version = ref(0) // al actualizar también se vuelve a cargar la lista de participantes
const cargandoLista = ref(false)
const cargando = ref(true)
const errorCarga = ref(false)
const { ahora, sincronizar } = useHoraServidor()
const { cargarPendientes } = useModulosAdmin()

const pestanas = computed(() => [
  { clave: 'resultados', etiqueta: 'Resultados', icono: 'bi-clipboard-check', cantidad: datos.value?.partidos.filter(p => estadoActual(p, ahora.value) === 'jugando').length || null },
  { clave: 'cruces', etiqueta: 'Cruces', icono: 'bi-diagram-3' },
  { clave: 'participantes', etiqueta: 'Participantes', icono: 'bi-people' },
  { clave: 'puntos', etiqueta: 'Puntos', icono: 'bi-sliders' }
])

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'prode_admin', action: 'obtenerProdeAdmin', payload: {} })
  errorCarga.value = !res.ok
  if (res.ok) {
    sincronizar(res.payload.ahora)
    datos.value = res.payload
  }
  cargando.value = false
}
onMounted(cargar)
const actualizando = ref(false)
const refrescando = computed(() => actualizando.value && pestana.value !== 'participantes') // esa pestaña muestra su propio cargando
const actualizar = async () => {
  version.value++
  actualizando.value = true
  await cargar()
  actualizando.value = false
}

// Un resultado o un puesto pueden completar otros partidos: se vuelve a traer todo
const alGuardar = async () => {
  await cargar()
  cargarPendientes()
}
</script>
