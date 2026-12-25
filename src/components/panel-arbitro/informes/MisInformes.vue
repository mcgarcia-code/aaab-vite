<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Revisá y editá tus informes · Total: {{ informesFiltrados.length }} {{ informesFiltrados.length === 1 ? 'informe' : 'informes' }}</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerInformes" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando tus informes" />

          <template v-else>
            <div v-if="!errorCarga" class="mb-3">
              <div class="barra-filtros mb-3">
                <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por equipo, implicado, categoría, torneo o fecha" aria-label="Buscar por equipo, implicado, categoría, torneo o fecha">
                <select v-model="anio" class="form-select campo-filtro shadow-none" aria-label="Filtrar por año">
                  <option value="">Todos los años</option>
                  <option v-for="a in aniosDisponibles" :key="a" :value="a">{{ a }}</option>
                </select>
              </div>
              <PestanasSeccion v-model="pestana" :pestanas="pestanas" />
            </div>

            <EstadoVacio v-if="!informesPaginados.length" icono="bi-file-earmark-text" :error="errorCarga" v-bind="textoVacio" @reintentar="obtenerInformes" />
            <ListaRegistros v-else :filas="informesPaginados" :columnas="COLUMNAS" vacio="">
              <template #encuentro="{ fila: inf }">
                <div class="fw-bold">{{ inf.encuentro }}</div>
                <div class="text-muted small">#{{ inf.id }} · {{ formatearFecha(inf.fecha_partido) }}</div>
                <div class="text-muted small">{{ [inf.categoria, etiquetaTorneo(inf.torneo)].filter(t => t && t !== '-').join(' · ') }}</div>
                <div v-if="!esAutor(inf)" class="text-muted small">{{ etiquetaOrigen(inf) }}</div>
              </template>
              <template #implicado="{ fila: inf }">
                <div>{{ inf.implicado }}</div>
                <div class="text-muted small">{{ inf.sancion }}</div>
                <div v-if="inf.delegado_tecnico" class="text-muted small">Delegado técnico: {{ inf.delegado_tecnico }}</div>
              </template>
              <template #cargado="{ fila: inf }"><span class="text-muted small">Cargado el {{ formatearFechaHora(inf.creado_en) }}</span></template>
              <template #estado="{ fila: inf }"><span :class="claseEstadoInforme(inf.estado)">{{ etiquetaEstadoInforme(inf.estado) }}</span></template>
              <template #acciones="{ fila: inf }">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver el informe ${inf.id}`" @click="verDetalle(inf)">Ver</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="descargandoId === inf.id" :aria-label="`Descargar el PDF del informe ${inf.id}`" @click="descargarPDF(inf)"><span v-if="descargandoId === inf.id" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>PDF</button>
                <button v-if="puedeEditar(inf)" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Editar el informe ${inf.id}`" @click="abrirEdicion(inf)">Editar</button>
                <button v-if="puedeAnular(inf)" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold text-danger px-3" :aria-label="`Anular el informe ${inf.id}`" @click="pedirAnular(inf)">Anular</button>
              </template>
            </ListaRegistros>

            <!-- PAGINACIÓN -->
            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>

        </div>
      </div>
    </div>

    <!-- ==========================================
         MODAL DETALLE
         ========================================== -->
    <ModalBase :show="mostrarDetalle" @close="cerrarDetalle" titulo="Detalle del informe" icono="description" colorIcono="bg-danger text-white" maxWidth="640px">
      <DetalleInforme v-if="informeSel" :informe="informeSel" :descargando-archivo="descargandoArchivo" @descargar="descargarArchivo">
        <template #aviso>
          <div v-if="!esAutor(informeSel)" class="alert alert-secondary small py-2 px-3 d-flex align-items-start gap-2 mb-3">
            <i class="bi bi-info-circle-fill mt-1"></i>
            <span v-if="cargadoPorExterno(informeSel)">Este informe fue cargado por la AAAB (administración) sobre un partido tuyo. Podés verlo y descargarlo, pero no modificarlo.</span>
            <span v-else>Este informe lo cargó tu compañero de designación. Podés verlo y descargarlo, pero solo quien lo cargó puede modificarlo.</span>
          </div>
        </template>
      </DetalleInforme>

      <template #footer>
        <button @click="cerrarDetalle" class="btn btn-light border rounded-pill px-4 fw-bold flex-grow-1">Cerrar</button>
      </template>
    </ModalBase>

    <!-- Edición: formulario y guardado en ModalEditarInforme -->
    <ModalEditarInforme :show="mostrarEdicion" :informe="informeEdit" con-datos-partido @close="cerrarEdicion" />

    <!-- ==========================================
         MODAL: CONFIRMAR ANULACIÓN
         ========================================== -->
    <ModalBase :show="mostrarConfirmAnular" @close="cerrarAnular" titulo="Anular informe" icono="block" colorIcono="bg-danger text-white" maxWidth="480px">
      <div class="text-center">
        <p class="text-dark mb-1">¿Seguro que querés anular este informe?</p>
        <p class="text-muted small mb-0" v-if="infoAAnular">
          #{{ infoAAnular.id }} — {{ infoAAnular.encuentro }}
        </p>
        <div class="alert alert-warning py-2 px-3 mt-3 mb-0 small">
          <i class="bi bi-exclamation-triangle me-1"></i>
          El informe quedará fuera del circuito y no llegará al coordinador. Solo se pueden anular informes en estado creado.
        </div>
      </div>
      <template #footer>
        <button @click="cerrarAnular" class="btn btn-light rounded-pill px-4 fw-bold flex-grow-1">Cancelar</button>
        <button @click="confirmarAnular" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm flex-grow-1" :disabled="anulando">
          <span v-if="anulando" class="spinner-border spinner-border-sm me-1"></span> Anular
        </button>
      </template>
    </ModalBase>

  </div>
</template>

<script setup>
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { anioActual, conAnioActual } from '@/utils/anios'
import { ref, onMounted, computed, inject, watch } from 'vue'
import { coincideEnTexto } from '@/utils/texto'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { PESTANAS_MIS_INFORMES, etiquetaTorneo, etiquetaEstadoInforme, claseEstadoInforme } from '@/utils/informes'
import { useDescargasInforme } from '@/composables/useDescargasInforme'
import { fechaArg, fechaHoraArg } from '@/utils/fechas'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import DetalleInforme from '@/components/comunes/informes/DetalleInforme.vue'
import ModalEditarInforme from '@/components/comunes/informes/ModalEditarInforme.vue'

useHead({
  title: 'Mis Informes | AAAB',
  meta: [
    { name: 'description', content: 'Consultá y editá los informes de partido que cargaste.' },
    { property: 'og:title', content: 'Mis Informes | AAAB' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' }
  ],
})

const toast = inject('toast')

// es_autor lo marca el backend: true si el usuario cargó el informe.
// Si no viene (retrocompat), asumimos que es propio.
const esAutor = (inf) => inf.es_autor === undefined || inf.es_autor === true || inf.es_autor === 1

// Distingue el origen de un informe que no cargó el usuario:
//  - cargado_por_externo (admin/rol alto): "cargado por AAAB"
//  - si no, fue la pareja de designación: "de mi pareja"
const cargadoPorExterno = (inf) => inf.cargado_por_externo === true || inf.cargado_por_externo === 1
const etiquetaOrigen = (inf) => (cargadoPorExterno(inf) ? 'cargado por AAAB' : 'de mi pareja')

// El árbitro solo puede editar SU informe mientras no fue resuelto.
// Los informes de la pareja se ven pero no se editan.
const puedeEditar = (inf) => esAutor(inf) && (inf.estado === 'creado' || inf.estado === 'pendiente')

// El árbitro solo puede anular SU informe mientras esté en 'creado'
const puedeAnular = (inf) => esAutor(inf) && inf.estado === 'creado'

/* ====================================================
   ESTADO GLOBAL DE LA TABLA
   ==================================================== */
const informes = ref([])
const cargando = ref(false)

const COLUMNAS = [
  { clave: 'encuentro', titulo: 'Partido' },
  { clave: 'implicado', titulo: 'Implicado y sanción' }, { clave: 'cargado', titulo: 'Carga' }
]
const busqueda = ref('')
const anio = ref(anioActual())
const pestana = ref('todos')

const paginaActual = ref(1)
const registrosPorPagina = 10

/* ====================================================
   FECHAS
   ==================================================== */
const formatearFecha = (fecha) => fechaArg(fecha, 'S/F')

const formatearFechaHora = (fechaHora) => fechaHoraArg(fechaHora, '-')

/* ====================================================
   FILTROS Y PAGINACIÓN
   ==================================================== */
const aniosDisponibles = computed(() => {
  const anios = new Set()
  informes.value.forEach(inf => {
    const anio = (inf.fecha_partido || '').substring(0, 4)
    if (anio) anios.add(anio)
  })
  return conAnioActual(anios)
})

const coincidentes = computed(() => informes.value.filter(inf =>
  (!anio.value || (inf.fecha_partido || '').substring(0, 4) === anio.value)
  && coincideEnTexto([formatearFecha(inf.fecha_partido), inf.encuentro, inf.implicado, inf.categoria, etiquetaTorneo(inf.torneo), `#${inf.id}`], busqueda.value)
))
const pestanas = computed(() => PESTANAS_MIS_INFORMES.map(({ clave, etiqueta, cumple }) => ({ clave, etiqueta, cantidad: coincidentes.value.filter(cumple).length })))
const informesFiltrados = computed(() => coincidentes.value.filter(PESTANAS_MIS_INFORMES.find(p => p.clave === pestana.value).cumple))

const hayFiltros = computed(() => !!busqueda.value.trim() || pestana.value !== 'todos' || anio.value !== anioActual())
const textoVacio = computed(() => informes.value.length
  ? { titulo: 'No hay informes con esos filtros' }
  : { titulo: 'Todavía no cargaste ningún informe', mensaje: 'Podés cargar informes desde Designaciones.' })

const { totalPaginas, paginados: informesPaginados } = usePaginacion(informesFiltrados, registrosPorPagina, paginaActual)

const limpiarFiltros = () => {
  busqueda.value = ''
  pestana.value = 'todos'
  anio.value = anioActual()
}

watch([busqueda, anio, pestana], () => { paginaActual.value = 1 })

/* ====================================================
   CARGA DE DATOS
   ==================================================== */
const errorCarga = ref(false)
const obtenerInformes = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({ entity: 'informes', action: 'obtenerMisInformes' })
    if ((res && res.ok) || (res && res.success)) {
      informes.value = (res.payload || []).sort((a, b) => b.id - a.id)
    } else {
      informes.value = []
      errorCarga.value = true
    }
  } catch (err) {
    console.error('Error al cargar mis informes:', err)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

/* ====================================================
   DETALLE
   ==================================================== */
const mostrarDetalle = ref(false)
const informeSel = ref(null)
const verDetalle = (inf) => { informeSel.value = inf; mostrarDetalle.value = true }
const cerrarDetalle = () => { mostrarDetalle.value = false; informeSel.value = null }

// Descargas del informe (adjuntos y PDF): compartidas con las otras pantallas de informes
const { descargandoArchivo, descargarArchivo, descargandoId, descargarPDF } = useDescargasInforme({ etiquetaEstado: etiquetaEstadoInforme, toast })

/* ====================================================
   ANULACIÓN (por el propio árbitro, solo si está en 'creado')
   ==================================================== */
const mostrarConfirmAnular = ref(false)
const infoAAnular = ref(null)
const anulando = ref(false)

const pedirAnular = (inf) => {
  if (!puedeAnular(inf)) {
    toast({ titulo: 'No permitido', mensaje: 'Solo se pueden anular informes en estado creado.', tipo: 'warning' })
    return
  }
  infoAAnular.value = inf
  mostrarConfirmAnular.value = true
}

const cerrarAnular = () => { mostrarConfirmAnular.value = false; infoAAnular.value = null }

// Desde el modal de detalle: cerramos el detalle y abrimos la confirmación
const confirmarAnular = async () => {
  if (!infoAAnular.value) return
  const inf = infoAAnular.value
  anulando.value = true
  try {
    const res = await api.post({
      entity: 'informes',
      action: 'cambiarEstadoInforme',
      payload: { id_informe: inf.id, estado: 'anulado' }
    })
    if (res.ok || res.success) {
      const idx = informes.value.findIndex(i => i.id === inf.id)
      if (idx !== -1) informes.value[idx].estado = 'anulado'
      cerrarAnular()
      toast({ titulo: 'Informe anulado', mensaje: 'Tu informe fue anulado correctamente.', tipo: 'success' })
    } else {
      toast({ titulo: 'No se pudo anular', mensaje: (res && res.message) || 'El informe no pudo anularse.', tipo: 'danger' })
    }
  } catch (err) {
    console.error('Error al anular informe:', err)
    toast({ titulo: 'Error', mensaje: err.message || 'Fallo de conexión al anular.', tipo: 'danger' })
  } finally {
    anulando.value = false
  }
}

/* ====================================================
   EDICIÓN (el formulario y el guardado están en ModalEditarInforme)
   ==================================================== */
const mostrarEdicion = ref(false)
const informeEdit = ref(null)
const abrirEdicion = (inf) => { informeEdit.value = inf; mostrarEdicion.value = true }
const cerrarEdicion = () => { mostrarEdicion.value = false; informeEdit.value = null }

onMounted(obtenerInformes)
</script>
