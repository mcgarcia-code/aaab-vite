<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Sanciones vigentes e históricas · Total: {{ filtradas.length }} {{ filtradas.length === 1 ? 'sanción' : 'sanciones' }}</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarSanciones" />
            <BotonHerramienta tipo="excel" :disabled="!filtradas.length" @click="exportarExcel" />
            <BotonHerramienta v-if="tienePermiso('cargar_sancion')" tipo="nuevo" texto="Nueva sanción" icono="bi-plus-circle" @click="$router.push('/panel-admin/tribunal/cargar-sancion')" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando sanciones" />

          <template v-else>
            <div class="row g-2 mb-1">
              <div class="col-12 col-md">
                <input v-model="busqueda" type="search" class="form-control shadow-none" placeholder="Buscar por árbitro, motivo, artículo o fecha" aria-label="Buscar por árbitro, motivo, artículo o fecha">
              </div>
              <div class="col-12 col-md-auto">
                <select v-model="anio" class="form-select shadow-none" aria-label="Filtrar por año">
                  <option value="">Todos los años</option>
                  <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
                </select>
              </div>
            </div>
            <p v-if="anio" class="small text-muted mb-3">Las que están en proceso o vigentes se muestran siempre, aunque sean de otro año.</p>

            <PestanasSeccion v-model="pestana" :pestanas="pestanas" class="my-3" />

            <ListaSanciones :sanciones="paginados" :error="errorCarga" @descargos="abierta = $event" @editar="enEdicion = $event" @antecedentes="conAntecedentes = $event" @eliminar="confirmarEliminar" @reintentar="cargarSanciones" />

            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>
        </div>
      </div>
    </div>

    <EditarSancion :sancion="enEdicion" @close="enEdicion = null" @guardada="enEdicion = null; cargarSanciones()" />
    <DescargosSancion :sancion="abierta" @close="abierta = null" @enviado="cargarSanciones" @resolver="abierta = null; enEdicion = $event" />

    <ModalBase :show="!!conAntecedentes" icono="manage_search" colorIcono="bg-warning-subtle text-warning-emphasis" maxWidth="640px" @close="conAntecedentes = null">
      <template #header>
        <span class="fw-bold fs-5">Antecedentes de {{ conAntecedentes?.arbitro }}</span>
      </template>
      <AntecedentesSanciones v-if="conAntecedentes" class="text-start" :sanciones="sanciones.filter(s => s.id_arbitro == conAntecedentes.id_arbitro)" />
    </ModalBase>
  </div>
</template>

<script setup>
import { computed, inject, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { api, listaDe } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import AntecedentesSanciones from '@/components/panel-admin/etica/AntecedentesSanciones.vue'
import DescargosSancion from '@/components/panel-admin/etica/DescargosSancion.vue'
import EditarSancion from '@/components/panel-admin/etica/EditarSancion.vue'
import ListaSanciones from '@/components/panel-admin/etica/ListaSanciones.vue'
import { crearPlanillaExcel, descargarLibroExcel, pintarCabeceraExcel } from '@/composables/useExcelPlanilla'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import { usePaginacion } from '@/composables/usePaginacion'
import { anioActual, conAnioActual } from '@/utils/anios'
import { fechaArg } from '@/utils/fechas'
import { PESTANAS_SANCIONES, anioSancion, coincideAnio, coincideTexto, estadoSancion, textoBuscable } from '@/utils/sanciones'

useHead({ title: 'Gestión de Sanciones | AAAB' })

const notificar = inject('notificar')
const toast = inject('toast')
const { tienePermiso } = useModulosAdmin()

// ============ DATOS ============
const sanciones = ref([])
const cargando = ref(false)
const errorCarga = ref(false)
const cargarSanciones = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'sanciones', action: 'obtenerSancionesPanel' }).catch(() => null)
  errorCarga.value = !res?.ok
  if (res?.ok) sanciones.value = listaDe(res).map(s => ({ ...s, _buscar: textoBuscable(s) }))
  cargando.value = false
}

// ============ FILTROS ============
const busqueda = ref('')
const anio = ref(anioActual())
const pestana = ref('todas')
const paginaActual = ref(1)

const anios = computed(() => conAnioActual(sanciones.value.map(anioSancion)))
// Las cantidades de las pestañas acompañan a la búsqueda y al año
const coincidentes = computed(() => sanciones.value.filter(s => coincideAnio(s, anio.value) && coincideTexto(s, busqueda.value)))
const pestanas = computed(() => PESTANAS_SANCIONES.map(({ clave, etiqueta, cumple }) => ({ clave, etiqueta, cantidad: coincidentes.value.filter(cumple).length })))
const filtradas = computed(() => coincidentes.value.filter(PESTANAS_SANCIONES.find(p => p.clave === pestana.value).cumple))
const { totalPaginas, paginados } = usePaginacion(filtradas, 25, paginaActual)

const hayFiltros = computed(() => !!busqueda.value.trim() || pestana.value !== 'todas' || anio.value !== anioActual())
const limpiarFiltros = () => {
  busqueda.value = ''
  pestana.value = 'todas'
  anio.value = anioActual()
}
watch([busqueda, anio, pestana], () => { paginaActual.value = 1 })

// ============ ACCIONES ============
const enEdicion = ref(null)
const abierta = ref(null) // la que tiene los descargos abiertos
const conAntecedentes = ref(null)

const confirmarEliminar = (s) => notificar({
  titulo: '¿Eliminar la sanción?',
  mensaje: `La sanción de ${s.arbitro} (Art. ${s.articulo}) deja de verse en el listado y en su legajo. Si no correspondía, conviene editarla y pasarla a Anulada: así queda el registro.`,
  tipo: 'danger',
  alConfirmar: async () => {
    const res = await api.post({ entity: 'sanciones', action: 'eliminarSancion', payload: { id: s.id } }).catch(() => null)
    toast(res?.ok
      ? { titulo: 'Eliminada', mensaje: 'La sanción se eliminó.', tipo: 'success' }
      : { titulo: 'No se pudo eliminar', mensaje: res?.message || 'Intentá de nuevo.', tipo: 'danger' })
    if (res?.ok) cargarSanciones()
  }
})

const exportarExcel = async () => {
  const { libro, hoja } = await crearPlanillaExcel('Sanciones')
  hoja.columns = [['ID', 8], ['Árbitro', 30], ['Artículo', 14], ['Motivo', 50], ['Sanción', 16], ['Desde', 14], ['Hasta', 14], ['Estado', 14]].map(([header, width]) => ({ header, key: header, width }))
  filtradas.value.forEach(s => hoja.addRow([s.id, s.arbitro, s.articulo, s.motivo, s.sancion, fechaArg(s.desde), s.es_indefinido == 1 ? 'Indefinido' : fechaArg(s.hasta), estadoSancion(s).texto]))
  pintarCabeceraExcel(hoja, 22)
  await descargarLibroExcel(libro, 'Sanciones_AAAB.xlsx')
}

const route = useRoute()
onMounted(() => {
  // Desde el pendiente del Inicio
  if (route.query.pendientes) pestana.value = 'descargos'
  cargarSanciones()
})
</script>
