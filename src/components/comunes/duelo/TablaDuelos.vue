<template>
  <div>
    <div class="d-flex flex-column flex-md-row justify-content-md-between gap-2 mb-3">
      <PestanasSeccion v-model="periodo" :pestanas="PERIODOS" aria-label="Período" />
      <PestanasSeccion v-model="vista" :pestanas="VISTAS" aria-label="Tabla" />
    </div>
    <EstadoCargando v-if="cargando" texto="Cargando la tabla" />
    <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
    <EstadoVacio v-else-if="!filas.length" icono="bi-trophy" titulo="No hay duelos terminados en este período" mensaje="La tabla se arma cuando los dos jugaron." />
    <TablaPorGrupos v-else-if="vista === 'grupos'" :filas="filas" />
    <template v-else>
      <div class="table-responsive border rounded">
        <table class="table align-middle mb-0 texto-085">
          <thead class="table-light">
            <tr>
              <th class="ps-3">#</th>
              <th>Árbitro</th>
              <th class="d-none d-md-table-cell">Grupo</th>
              <th class="text-end">Jugados</th>
              <th class="text-end">Ganados</th>
              <th class="text-end pe-3">Puntos</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in paginados" :key="f.id" :class="{ 'table-danger fw-bold': f.yo }">
              <td class="ps-3">{{ f.puesto }}</td>
              <td class="text-break">{{ f.arbitro }}{{ f.yo ? ' (vos)' : '' }} <i v-if="f.puesto === 1" class="bi bi-trophy-fill text-warning" title="Primer puesto" aria-hidden="true"></i></td>
              <td class="d-none d-md-table-cell">{{ f.grupo || 'Sin grupo' }}</td>
              <td class="text-end">{{ f.jugados }}</td>
              <td class="text-end">{{ f.ganados }}</td>
              <td class="text-end pe-3 fw-bold">{{ f.puntos }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
      <p class="small text-muted mt-3 mb-0">Con los mismos puntos va primero quien ganó más duelos.</p>
    </template>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { api } from '@/api/api'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import TablaPorGrupos from '@/components/comunes/prode/TablaPorGrupos.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { PERIODOS } from '@/utils/duelo'

// La misma tabla en los dos paneles; cada uno la pide a su entidad
const props = defineProps({
  admin: { type: Boolean, default: false },
  version: { type: Number, default: 0 } // sube al tocar Actualizar: vuelve a cargar sin perder lo elegido
})
const emit = defineEmits(['cargando'])

const VISTAS = [
  { clave: 'general', etiqueta: 'General' },
  { clave: 'grupos', etiqueta: 'Por grupo' }
]
const periodo = ref('mes')
const vista = ref('general')

const filas = ref([]) // [{ id, puesto, arbitro, grupo, yo, jugados, ganados, puntos }]
const { paginaActual, totalPaginas, paginados } = usePaginacion(filas, 25)
const cargando = ref(true)
watch(cargando, v => emit('cargando', v), { immediate: true }) // el botón Actualizar está en la pantalla que la contiene
const errorCarga = ref(false)
const cargar = async () => {
  const pedido = periodo.value
  cargando.value = true
  const res = await api.get({ entity: props.admin ? 'duelos_admin' : 'duelos', action: props.admin ? 'obtenerTablaDuelosAdmin' : 'obtenerTablaDuelos', payload: { periodo: pedido } })
  if (pedido !== periodo.value) return // ya eligió otro período
  errorCarga.value = !res.ok
  filas.value = res.ok ? res.payload : []
  cargando.value = false
}
watch(periodo, () => {
  paginaActual.value = 1
  cargar()
}, { immediate: true })
watch(() => props.version, cargar)
</script>
