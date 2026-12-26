<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div v-if="!jugando" class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">{{ DESCRIPCIONES[idResultado ? 'resultado' : vista || pestana] }}</p>
          <BotonHerramienta tipo="actualizar" class="align-self-center" :cargando="cargando || (pestana === 'tabla' && cargandoTabla)" @click="actualizar" />
        </div>

        <div class="card-body p-3 bg-white">
          <JugarDuelo v-if="jugando" :inicial="jugando" @fin="alTerminar" @cerrado="alCerrarse" />
          <ResultadoDuelo v-else-if="idResultado" :key="idResultado" :id-duelo="idResultado" @volver="cerrarResultado" @revancha="pedirRevancha" />
          <NuevoDuelo v-else-if="vista === 'nuevo'" :rival="rivalElegido" @empezar="jugando = $event" @cancelar="vista = ''" />
          <template v-else>
            <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" llenar class="mb-3" aria-label="Duelo de reglamento" />
            <EstadoCargando v-if="cargando && (!datos || refrescando)" texto="Cargando los duelos" />
            <EstadoError v-if="errorCarga && !cargando" @reintentar="actualizar" />
            <!-- Se oculta sin desarmarse: así no se pierde lo elegido -->
            <div v-if="datos && !errorCarga" v-show="!refrescando">
              <ListaDuelos v-if="pestana === 'duelos'" :datos="datos" :ocupado="ocupado" @desafiar="desafiar()" @jugar="confirmarJugar" @rechazar="confirmarRechazo" @ver="verResultado" />
              <TablaDuelos v-else-if="pestana === 'tabla'" :version="version" @cargando="cargandoTabla = $event" />
              <ReglasDuelo v-else v-model:recibe="datos.recibe" />
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import TablaDuelos from '@/components/comunes/duelo/TablaDuelos.vue'
import JugarDuelo from './JugarDuelo.vue'
import ListaDuelos from './ListaDuelos.vue'
import NuevoDuelo from './NuevoDuelo.vue'
import ReglasDuelo from './ReglasDuelo.vue'
import ResultadoDuelo from './ResultadoDuelo.vue'
import { textoFormato } from '@/utils/duelo'

useHead({ title: 'Duelo de reglamento | AAAB' })
const route = useRoute()
const router = useRouter()
const toast = inject('toast')
const notificar = inject('notificar')

const DESCRIPCIONES = {
  duelos: 'Desafiá a un compañero con las mismas preguntas',
  tabla: 'Posiciones del mes y del año',
  reglas: 'Cómo se juega y cómo se suman los puntos',
  nuevo: 'Elegí a quién desafiar y cómo',
  resultado: 'Cómo les fue a los dos'
}

const pestana = ref('duelos')
const vista = ref('') // '' | 'nuevo'
const jugando = ref(null) // la pregunta con la que arranca, mientras juega
const datos = ref(null) // { ahora, recibe, resumen, duelos }
const version = ref(0)
const cargandoTabla = ref(false)
const cargando = ref(true)
const errorCarga = ref(false)

const PESTANAS = computed(() => [
  { clave: 'duelos', etiqueta: 'Duelos', icono: 'bi-lightning-charge', cantidad: datos.value?.duelos.filter(d => d.me_toca).length || null },
  { clave: 'tabla', etiqueta: 'Tabla', icono: 'bi-trophy' },
  { clave: 'reglas', etiqueta: 'Reglas', icono: 'bi-info-circle' }
])

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'duelos', action: 'obtenerDuelos', payload: {} })
  errorCarga.value = !res.ok
  if (res.ok) {
    datos.value = res.payload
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

const rivalElegido = ref('')
const desafiar = (idRival = '') => {
  rivalElegido.value = idRival
  vista.value = 'nuevo'
}

// El resultado tiene su propia dirección (/duelo/7): así "atrás" vuelve a la lista y no sale del juego
const idResultado = computed(() => Number(route.params.idDuelo) || 0)
const verResultado = (d) => router.push({ name: 'DueloArbitro', params: { idDuelo: d.id } })
const cerrarResultado = () => router.replace({ name: 'DueloArbitro', params: { idDuelo: '' } })
const pedirRevancha = (idRival) => {
  desafiar(idRival)
  cerrarResultado()
}

// El reloj corre desde que se ve la primera pregunta: se pregunta antes de empezar
const ocupado = ref(false)
const confirmarJugar = (d) => notificar({
  titulo: d.empece ? 'Seguir el duelo' : 'Empezar el duelo',
  mensaje: `${textoFormato(d)}. El reloj empieza a correr cuando aceptás.`,
  tipo: 'warning',
  textoConfirmar: d.empece ? 'Seguir' : 'Empezar',
  textoCancelar: 'Todavía no',
  alConfirmar: () => jugar(d)
})
const jugar = async (d) => {
  if (ocupado.value) return
  ocupado.value = true
  const res = await api.post({ entity: 'duelos', action: 'jugarDuelo', payload: { id_duelo: d.id } })
  ocupado.value = false
  if (!res.ok) {
    toast({ titulo: 'No se pudo abrir el duelo', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
    cargar()
  } else if (res.payload.fin) alTerminar(d.id)
  else jugando.value = res.payload
}

const confirmarRechazo = (d) => notificar({
  titulo: 'Rechazar el duelo',
  mensaje: `Se anula el desafío de ${d.rival.nombre} y nadie suma puntos.`,
  tipo: 'warning',
  textoConfirmar: 'Rechazar',
  alConfirmar: async () => {
    ocupado.value = true
    const res = await api.post({ entity: 'duelos', action: 'rechazarDuelo', payload: { id_duelo: d.id } })
    ocupado.value = false
    if (!res.ok) toast({ titulo: 'No se rechazó', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
    cargar()
  }
})

// Si jugó segundo ya se sabe el resultado; si desafió, hay que esperar al rival
const alTerminar = async (idDuelo) => {
  jugando.value = null
  vista.value = ''
  pestana.value = 'duelos'
  await cargar()
  const duelo = datos.value?.duelos.find(d => d.id === idDuelo)
  if (duelo?.estado === 'terminado') verResultado(duelo)
  else if (duelo) toast({ titulo: 'Listo, ya jugaste', mensaje: `Le avisamos a ${duelo.rival.nombre}. Cuando juegue, ven el resultado.`, tipo: 'success' })
}
const alCerrarse = (mensaje) => {
  jugando.value = null
  vista.value = ''
  toast({ titulo: 'El duelo se cerró', mensaje, tipo: 'warning' })
  cargar()
}
</script>
