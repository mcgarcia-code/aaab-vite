<template>
  <TarjetaPartido :partido="partido">
    <template #estado>
      <span v-if="estado === 'terminado' && partido.puntos !== null" class="estado-pill" :class="partido.puntos ? 'estado-verde' : 'estado-gris'">{{ partido.puntos ? '+' : '' }}{{ partido.puntos }} {{ partido.puntos === 1 ? 'punto' : 'puntos' }}</span>
      <span v-else-if="estado === 'terminado'" class="estado-pill estado-gris">Terminado</span>
      <span v-else-if="estado === 'jugando'" class="estado-pill estado-ambar">Cerrado</span>
      <span v-else-if="estado === 'definir'" class="estado-pill estado-gris">A definir</span>
      <span v-else class="estado-pill estado-azul">Cierra {{ horaDe(partido.inicio) }}</span>
    </template>
    <template #centro>
      <CasillasGoles v-if="estado === 'abierto'" v-model="goles" :partido="partido" @cambio="programar" />
      <strong v-else-if="estado === 'terminado'" class="fs-5 text-nowrap">{{ partido.goles_local }} – {{ partido.goles_visitante }}</strong>
      <span v-else class="text-muted fw-bold">vs.</span>
    </template>

    <p class="small mb-0 mt-2 pie" role="status">
      <template v-if="estado === 'abierto'">
        <span v-if="aviso === 'guardando'" class="text-muted">Guardando...</span>
        <span v-else-if="aviso === 'error'" class="text-danger fw-bold">{{ mensajeError }} <button type="button" class="btn btn-link btn-sm p-0 align-baseline" @click="guardar">Reintentar</button></span>
        <span v-else-if="empateInvalido" class="text-danger fw-bold">En esta fase no hay empate: elegí quién gana</span>
        <span v-else-if="incompleto" class="text-warning-emphasis fw-bold">{{ partido.pronostico ? `Falta un número: sigue guardado ${partido.pronostico.join('–')}` : 'Te falta este pronóstico' }}</span>
        <span v-else class="text-success fw-bold"><i class="bi bi-check-circle-fill" aria-hidden="true"></i> Guardado</span>
      </template>
      <span v-else-if="estado === 'definir'" class="text-muted">Se habilita cuando se confirmen los equipos y el horario.</span>
      <template v-else>
        <template v-if="partido.penales">Ganó {{ nombreLugar(partido[partido.penales]) }} por penales. </template>
        <template v-if="partido.pronostico">Tu pronóstico: <strong>{{ partido.pronostico.join('–') }}</strong></template>
        <template v-else>No cargaste pronóstico</template>
        · <button type="button" class="btn btn-link btn-sm p-0 align-baseline" :aria-expanded="verDemas" @click="alternarDemas">{{ verDemas ? 'Ocultar' : 'Ver los demás' }}</button>
      </template>
    </p>

    <div v-if="verDemas" class="border-top mt-2 pt-2 small">
      <span v-if="cargandoDemas" class="text-muted">Cargando...</span>
      <span v-else-if="errorDemas" class="text-danger">No se pudieron cargar. <button type="button" class="btn btn-link btn-sm p-0 align-baseline" @click="cargarDemas">Reintentar</button></span>
      <span v-else-if="!demas.length" class="text-muted">Nadie cargó un pronóstico para este partido.</span>
      <ul v-else class="list-unstyled mb-0 demas">
        <li v-for="d in demas" :key="d.id" class="d-flex justify-content-between gap-2 py-1" :class="{ 'fw-bold': d.yo }">
          <span class="text-break">{{ d.yo ? 'Vos' : d.arbitro }}</span>
          <span class="text-nowrap">{{ d.goles.join('–') }}<span v-if="d.puntos !== null" class="text-muted ms-2">{{ d.puntos }} pts</span></span>
        </li>
      </ul>
    </div>
  </TarjetaPartido>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { api } from '@/api/api'
import CasillasGoles from '@/components/comunes/prode/CasillasGoles.vue'
import TarjetaPartido from '@/components/comunes/prode/TarjetaPartido.vue'
import { useGuardadoEnCola } from '@/composables/useGuardadoEnCola'
import { estadoActual, golesValidos, horaDe, nombreLugar } from '@/utils/prode'

const props = defineProps({
  partido: { type: Object, required: true },
  ahora: { type: String, required: true },
  // Función y no evento: tiene que llegar aunque se haya cambiado de día antes de que termine de guardarse
  alGuardar: { type: Function, required: true }
})

const estado = computed(() => estadoActual(props.partido, props.ahora))

// El pronóstico se guarda solo, un momento después de escribir los dos números
const goles = ref((props.partido.pronostico || ['', '']).map(String))
const numeros = computed(() => goles.value.map(golesValidos))
const incompleto = computed(() => numeros.value.includes(null))
const empateInvalido = computed(() => props.partido.sin_empate && !incompleto.value && numeros.value[0] === numeros.value[1])
const aviso = ref('') // '' | 'guardando' | 'error'
const mensajeError = ref('')

const { guardar: enviar } = useGuardadoEnCola(async () => {
  if (incompleto.value || empateInvalido.value) return null
  const enviados = [...numeros.value]
  const res = await api.post({
    entity: 'prode',
    action: 'guardarPronosticoProde',
    payload: { id_partido: props.partido.id, local: props.partido.local, visitante: props.partido.visitante, goles_local: enviados[0], goles_visitante: enviados[1] }
  })
  if (res.ok) props.alGuardar(enviados)
  return res
})

let espera = null
const guardar = async () => {
  clearTimeout(espera)
  espera = null
  aviso.value = 'guardando'
  const res = await enviar()
  if (espera) return // siguió escribiendo: se guarda enseguida
  aviso.value = res && !res.ok ? 'error' : ''
  mensajeError.value = res?.message || 'No se guardó.'
}
const programar = () => {
  clearTimeout(espera)
  espera = null
  if (incompleto.value || empateInvalido.value) {
    aviso.value = ''
    return
  }
  aviso.value = 'guardando'
  espera = setTimeout(guardar, 700)
}
// Si cambia de día o de pantalla antes de que se guarde, se guarda en ese momento
onBeforeUnmount(() => { if (espera) guardar() })

const verDemas = ref(false)
const demas = ref([])
const cargandoDemas = ref(false)
const errorDemas = ref(false)
const cargarDemas = async () => {
  cargandoDemas.value = true
  const res = await api.get({ entity: 'prode', action: 'obtenerPronosticosPartidoProde', payload: { id_partido: props.partido.id } })
  errorDemas.value = !res.ok
  demas.value = res.ok ? res.payload : []
  cargandoDemas.value = false
}
const alternarDemas = () => {
  verDemas.value = !verDemas.value
  if (verDemas.value) cargarDemas()
}
</script>

<style scoped>
.pie { min-height: 1.5em; }
.demas { max-height: 240px; overflow-y: auto; }
</style>
