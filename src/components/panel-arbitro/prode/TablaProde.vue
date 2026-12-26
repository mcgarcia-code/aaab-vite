<template>
  <EstadoCargando v-if="cargando" texto="Cargando la tabla" />
  <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
  <EstadoVacio v-else-if="!filas.length" icono="bi-trophy" titulo="Todavía no juega nadie" mensaje="La tabla se arma con quienes cargaron al menos un pronóstico." />
  <template v-else>
    <PestanasSeccion v-model="vista" :pestanas="VISTAS" class="mb-3" aria-label="Tabla" />
    <TablaPorGrupos v-if="vista === 'grupos'" :filas="filas" />
    <template v-else>
      <ol v-if="podio.length === 3" class="podio list-unstyled mb-3">
        <li v-for="f in podio" :key="f.id" :class="{ primero: f.puesto === 1 }">
          <strong class="d-block fs-4">{{ f.puesto }}.º</strong>
          <span class="d-block text-break">{{ f.yo ? 'Vos' : f.arbitro }}</span>
          <span class="d-block small">{{ f.puntos }} puntos</span>
        </li>
      </ol>

      <div class="barra-filtros mb-3">
        <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por árbitro" aria-label="Buscar por árbitro">
      </div>
      <p v-if="miFila" class="small mb-2">Vas <strong>{{ miFila.puesto }}.º</strong> con <strong>{{ miFila.puntos }} puntos</strong>.</p>

      <EstadoVacio v-if="!visibles.length" icono="bi-search" titulo="Nadie coincide con la búsqueda" />
      <div v-else class="table-responsive border rounded">
        <table class="table align-middle mb-0 texto-085">
          <thead class="table-light">
            <tr>
              <th class="ps-3">#</th>
              <th>Árbitro</th>
              <th class="d-none d-md-table-cell">Campeón</th>
              <th class="text-end">Exactos</th>
              <th class="text-end d-none d-md-table-cell">Ganadores acertados</th>
              <th class="text-end pe-3">Puntos</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in paginados" :key="f.id" :class="{ 'table-danger fw-bold': f.yo }">
              <td class="ps-3">{{ f.puesto }}</td>
              <td class="text-break">{{ f.arbitro }}{{ f.yo ? ' (vos)' : '' }}</td>
              <td class="d-none d-md-table-cell">{{ f.campeon ? nombreLugar(f.campeon) : '-' }}</td>
              <td class="text-end">{{ f.exactos }}</td>
              <td class="text-end d-none d-md-table-cell">{{ f.aciertos }}</td>
              <td class="text-end pe-3 fw-bold">{{ f.puntos }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
      <p class="small text-muted mt-3 mb-0">Con los mismos puntos va primero quien tenga más exactos y después más ganadores acertados.</p>
    </template>
  </template>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { api } from '@/api/api'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import TablaPorGrupos from '@/components/comunes/prode/TablaPorGrupos.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { nombreLugar } from '@/utils/prode'
import { coincideEnTexto } from '@/utils/texto'

const props = defineProps({
  version: { type: Number, default: 0 } // sube al tocar Actualizar: vuelve a cargar sin perder lo elegido
})
const emit = defineEmits(['cargando'])

const VISTAS = [
  { clave: 'general', etiqueta: 'General' },
  { clave: 'grupos', etiqueta: 'Por grupo' }
]
const vista = ref('general')

const filas = ref([]) // [{ id, puesto, arbitro, grupo, yo, puntos, exactos, aciertos, campeon }]
const cargando = ref(true)
watch(cargando, v => emit('cargando', v), { immediate: true }) // el botón Actualizar está en la pantalla que la contiene
const errorCarga = ref(false)
const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'prode', action: 'obtenerTablaProde', payload: {} })
  errorCarga.value = !res.ok
  if (res.ok) filas.value = res.payload
  cargando.value = false
}
watch(() => props.version, cargar, { immediate: true })

// Recién con puntos: antes todos están iguales. El primero va en el medio
const podio = computed(() => (filas.value[0]?.puntos ? [filas.value[1], filas.value[0], filas.value[2]].filter(Boolean) : []))
const miFila = computed(() => filas.value.find(f => f.yo && f.puntos))

const busqueda = ref('')
const visibles = computed(() => filas.value.filter(f => coincideEnTexto([f.arbitro], busqueda.value)))
const { paginaActual, totalPaginas, paginados } = usePaginacion(visibles, 25)
</script>

<style scoped>
.podio { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: end; gap: 8px; text-align: center; }
.podio li { padding: 12px 8px; border-radius: 10px 10px 0 0; background: #0f172a; color: #fff; }
.podio .primero { padding: 22px 8px 26px; background: #dc2626; }
</style>
