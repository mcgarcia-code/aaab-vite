<template>
  <div>
    <dl class="row g-2 mb-3">
      <div v-for="r in resumen" :key="r.titulo" class="col-6 col-lg-3">
        <div class="border rounded-3 p-2 p-md-3 h-100">
          <dt class="small text-muted fw-normal">{{ r.titulo }}</dt>
          <dd class="fw-bold mb-0">{{ r.valor }}</dd>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="border rounded-3 p-2 p-md-3 h-100">
          <dt class="small text-muted fw-normal">Tu campeón</dt>
          <dd class="fw-bold mb-0">
            <EquipoProde v-if="campeonCerrado && campeon" :codigo="campeon" />
            <span v-else-if="campeonCerrado">No elegiste</span>
            <select v-else :value="campeon" class="form-select campo-filtro shadow-none mt-1" aria-label="Tu campeón" :disabled="guardandoCampeon" @change="guardarCampeon">
              <option value="" disabled>Elegir</option>
              <option v-for="e in equiposOrdenados" :key="e.codigo" :value="e.codigo">{{ e.nombre }}</option>
            </select>
          </dd>
        </div>
      </div>
    </dl>
    <p class="small text-muted mb-2">Los horarios son de Argentina.<template v-if="!campeonCerrado"> El campeón se puede elegir hasta el {{ nombreDia(diaDe(datos.campeon.cierra)).toLowerCase() }} a las {{ horaDe(datos.campeon.cierra) }} h.</template></p>

    <DiasProde v-model="dia" :partidos="datos.partidos" :ahora="ahora" :pendientes="falta" />
    <div class="row g-3">
      <div v-for="p in delDia" :key="p.id" class="col-12 col-lg-6">
        <PartidoArbitro :partido="p" :ahora="ahora" :al-guardar="goles => { p.pronostico = goles }" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, inject } from 'vue'
import { api } from '@/api/api'
import DiasProde from '@/components/comunes/prode/DiasProde.vue'
import EquipoProde from '@/components/comunes/prode/EquipoProde.vue'
import PartidoArbitro from './PartidoArbitro.vue'
import { diaDe, diaInicial, diasDe, equiposOrdenados, estadoActual, horaDe, nombreDia } from '@/utils/prode'

const props = defineProps({
  datos: { type: Object, required: true },
  ahora: { type: String, required: true }
})
const toast = inject('toast')

const datos = reactive(props.datos)
const dia = ref(diaInicial(diasDe(datos.partidos), datos.ahora))
const delDia = computed(() => datos.partidos.filter(p => diaDe(p.inicio) === dia.value))
const falta = (p) => estadoActual(p, props.ahora) === 'abierto' && !p.pronostico

const resumen = computed(() => {
  const { puntos, puesto, participantes } = datos.resumen
  return [
    { titulo: 'Tus puntos', valor: puntos },
    { titulo: 'Tu puesto', valor: puesto ? `${puesto}.º de ${participantes}` : 'Todavía no jugaste' },
    { titulo: 'Pronósticos por cargar', valor: datos.partidos.filter(falta).length }
  ]
})

const campeon = ref(datos.campeon.equipo || '')
const campeonCerrado = computed(() => props.ahora >= datos.campeon.cierra)
const guardandoCampeon = ref(false)
const guardarCampeon = async (evento) => {
  const equipo = evento.target.value
  guardandoCampeon.value = true
  const res = await api.post({ entity: 'prode', action: 'guardarCampeonProde', payload: { equipo } })
  guardandoCampeon.value = false
  if (res.ok) {
    campeon.value = equipo
    datos.campeon.equipo = equipo
    toast({ titulo: 'Campeón guardado', mensaje: 'Lo podés cambiar hasta que empiece el primer partido.', tipo: 'success' })
  } else {
    evento.target.value = campeon.value
    toast({ titulo: 'No se guardó el campeón', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
  }
}
</script>
