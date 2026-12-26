<template>
  <EstadoCargando v-if="cargando" texto="Cargando participantes" />
  <div v-else>
    <PestanasSeccion v-if="filas.length" v-model="vista" :pestanas="VISTAS" class="mb-3" aria-label="Tabla" />
    <TablaPorGrupos v-if="vista === 'grupos' && filas.length" :filas="filas" />
    <template v-else>
      <div class="barra-filtros mb-3">
        <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por árbitro" aria-label="Buscar por árbitro">
        <span class="small text-muted">{{ filas.length }} {{ filas.length === 1 ? 'participante' : 'participantes' }}</span>
      </div>
      <ListaRegistros :filas="paginados" :columnas="COLUMNAS" icono="bi-people" :error="errorCarga" :vacio="busqueda ? 'Nadie coincide con la búsqueda' : 'Todavía no juega nadie'" @reintentar="cargar">
        <template #arbitro="{ fila: f }"><span class="fw-bold">{{ f.puesto }}.º {{ f.arbitro }}</span></template>
        <template #grupo="{ fila: f }">{{ f.grupo || 'Sin grupo' }}</template>
        <template #estado="{ fila: f }"><span class="estado-pill" :class="f.activo ? 'estado-verde' : 'estado-gris'">{{ f.activo ? 'Activo' : 'Inactivo' }}</span></template>
        <template #pronosticos="{ fila: f }"><span class="d-lg-none text-muted">Pronósticos: </span>{{ f.pronosticos }}</template>
        <template #campeon="{ fila: f }"><span class="d-lg-none text-muted">Campeón: </span>{{ f.campeon ? 'Elegido' : 'Sin elegir' }}</template>
        <template #puntos="{ fila: f }"><span class="d-lg-none text-muted">Puntos: </span><strong>{{ f.puntos }}</strong></template>
      </ListaRegistros>
      <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { api } from '@/api/api'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import TablaPorGrupos from '@/components/comunes/prode/TablaPorGrupos.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { coincideEnTexto } from '@/utils/texto'

const props = defineProps({
  version: { type: Number, default: 0 } // sube al tocar Actualizar: vuelve a cargar sin perder lo elegido
})
const emit = defineEmits(['cargando'])

const COLUMNAS = [
  { clave: 'arbitro', titulo: 'Árbitro' },
  { clave: 'grupo', titulo: 'Grupo' },
  { clave: 'pronosticos', titulo: 'Pronósticos' },
  { clave: 'campeon', titulo: 'Campeón' },
  { clave: 'puntos', titulo: 'Puntos' }
]

const VISTAS = [
  { clave: 'general', etiqueta: 'General' },
  { clave: 'grupos', etiqueta: 'Por grupo' }
]
const vista = ref('general')

const filas = ref([])
const cargando = ref(true)
watch(cargando, v => emit('cargando', v), { immediate: true }) // el botón Actualizar está en la pantalla que la contiene
const errorCarga = ref(false)
const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'prode_admin', action: 'obtenerParticipantesProde', payload: {} })
  errorCarga.value = !res.ok
  filas.value = res.ok ? res.payload : []
  cargando.value = false
}
watch(() => props.version, cargar, { immediate: true })

const busqueda = ref('')
const visibles = computed(() => filas.value.filter(f => coincideEnTexto([f.arbitro], busqueda.value)))
const { paginaActual, totalPaginas, paginados } = usePaginacion(visibles, 25)
</script>
