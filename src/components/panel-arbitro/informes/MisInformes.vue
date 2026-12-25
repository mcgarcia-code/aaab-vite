<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Revisá y editá tus informes · Total: {{ informesFiltrados.length }} registros</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerInformes" />
          </div>
        </div>

        <div class="card-body p-0 p-md-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando tus informes" />

          <template v-else>
            <div v-if="!errorCarga" class="p-3 p-md-0 mb-md-3">
              <div class="row g-2 mb-3">
                <div class="col-12 col-md">
                  <input v-model="busqueda" type="search" class="form-control shadow-none" placeholder="Buscar por equipo, implicado, categoría, torneo o fecha" aria-label="Buscar por equipo, implicado, categoría, torneo o fecha">
                </div>
                <div class="col-12 col-md-auto">
                  <select v-model="anio" class="form-select shadow-none" aria-label="Filtrar por año">
                    <option value="">Todos los años</option>
                    <option v-for="a in aniosDisponibles" :key="a" :value="a">{{ a }}</option>
                  </select>
                </div>
              </div>
              <PestanasSeccion v-model="pestana" :pestanas="pestanas" />
            </div>

            <!-- TABLA (Solo Escritorio) -->
            <div class="d-none d-md-block table-responsive border rounded shadow-sm tabla-sin-lineas">
              <table class="table table-hover align-middle mb-0 text-nowrap tabla-fija solo-escritorio texto-075 tabla-layout-fijo">
                <thead class="table-light">
                  <tr>
                    <th class="py-3 text-center text-uppercase text-muted col-fija col-id" style="width: 50px;">ID</th>
                    <th class="py-3 text-center text-uppercase text-muted col-fija col-acciones" style="width: 160px;">Acciones</th>
                    <th class="py-3 text-center text-uppercase text-muted col-fija col-fecha" style="width: 110px;">Fecha</th>
                    <th class="py-3 text-uppercase text-muted" style="width: 220px;">Encuentro</th>
                    <th class="py-3 text-uppercase text-muted" style="width: 130px;">Categoría</th>
                    <th class="py-3 text-uppercase text-muted" style="width: 180px;">Torneo</th>
                    <th class="py-3 text-uppercase text-muted" style="width: 160px;">Implicado</th>
                    <th class="py-3 text-uppercase text-muted" style="width: 140px;">Sanción</th>
                    <th class="py-3 text-center text-uppercase text-muted" style="width: 120px;">Estado</th>
                    <th class="py-3 text-center pe-3 text-uppercase text-muted" style="width: 140px;">Cargado</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="inf in informesPaginados" :key="inf.id">
                    <td class="text-center text-muted fw-bold font-monospace col-fija col-id">{{ inf.id }}</td>
                    <td class="text-center col-fija col-acciones">
                      <div class="d-flex justify-content-center gap-1">
                        <button @click="verDetalle(inf)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-secondary" title="Ver detalle">
                          <i class="bi bi-eye texto-16px"></i>
                        </button>
                        <button
                          @click="descargarPDF(inf)"
                          class="btn btn-light btn-sm border shadow-sm rounded p-1 text-danger"
                          title="Descargar PDF"
                          :disabled="descargandoId === inf.id"
                        >
                          <span v-if="descargandoId === inf.id" class="spinner-border spinner-border-sm" style="width:14px;height:14px;"></span>
                          <i v-else class="bi bi-file-earmark-pdf texto-16px"></i>
                        </button>
                        <button
                          v-if="puedeEditar(inf)"
                          @click="abrirEdicion(inf)"
                          class="btn btn-light btn-sm border shadow-sm rounded p-1 text-dark"
                          title="Editar"
                        >
                          <i class="bi bi-pencil texto-16px"></i>
                        </button>
                        <button
                          v-if="puedeAnular(inf)"
                          @click="pedirAnular(inf)"
                          class="btn btn-light btn-sm border shadow-sm rounded p-1 text-danger"
                          title="Anular informe"
                        >
                          <i class="bi bi-slash-circle texto-16px"></i>
                        </button>
                      </div>
                    </td>
                    <td class="text-center fw-bold col-fija col-fecha">{{ formatearFecha(inf.fecha_partido) }}</td>
                    <td class="fw-bold text-uppercase text-dark text-truncate" :title="inf.encuentro" style="max-width: 220px;">
                      {{ inf.encuentro }}
                      <span v-if="!esAutor(inf)" class="badge bg-secondary-subtle text-secondary border ms-1 text-lowercase fw-normal" style="font-size:0.65rem;">{{ etiquetaOrigen(inf) }}</span>
                    </td>
                    <td class="text-dark text-truncate" :title="inf.categoria" style="max-width: 130px;">{{ inf.categoria || '-' }}</td>
                    <td class="text-dark text-truncate" :title="etiquetaTorneo(inf.torneo)" style="max-width: 180px;">{{ etiquetaTorneo(inf.torneo) }}</td>
                    <td class="text-dark text-truncate" :title="inf.implicado" style="max-width: 160px;">{{ inf.implicado }}</td>
                    <td class="text-dark text-truncate" :title="inf.sancion" style="max-width: 140px;">{{ inf.sancion }}</td>
                    <td class="text-center">
                      <span :class="claseEstadoInforme(inf.estado)">{{ etiquetaEstadoInforme(inf.estado) }}</span>
                    </td>
                    <td class="text-center pe-3 text-muted">{{ formatearFechaHora(inf.creado_en) }}</td>
                  </tr>
                  <tr v-if="informesPaginados.length === 0">
                    <td colspan="10" class="border-0 bg-white">
                      <EstadoVacio icono="bi-file-earmark-text" :error="errorCarga" @reintentar="obtenerInformes" v-bind="textoVacio" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- CARDS (Solo Celular) -->
            <div class="d-md-none p-3 bg-light">
              <div v-for="inf in informesPaginados" :key="'mob-'+inf.id" class="card shadow-sm mb-3 border-light-subtle rounded-3">

                <div class="card-header bg-white border-bottom-0 pb-1 px-3 pt-3 d-flex justify-content-between align-items-start rounded-top-3">
                  <div class="text-dark fw-bold text-uppercase texto-105 lh-12">
                    {{ inf.encuentro }}
                    <span v-if="!esAutor(inf)" class="badge bg-secondary-subtle text-secondary border ms-1 text-lowercase fw-normal align-middle" style="font-size:0.65rem;">{{ etiquetaOrigen(inf) }}</span>
                  </div>
                  <div class="small text-muted fw-bold text-end">
                    #{{ inf.id }}<br>
                    {{ formatearFecha(inf.fecha_partido) }}
                    <div class="mt-1">
                      <span :class="claseEstadoInforme(inf.estado)">{{ etiquetaEstadoInforme(inf.estado) }}</span>
                    </div>
                  </div>
                </div>

                <div class="card-body pt-0 px-3 pb-3">
                  <div class="bg-light p-2 rounded border mt-2 border-light-subtle">
                    <p class="m-0 text-dark small"><strong class="text-muted">Torneo:</strong> {{ etiquetaTorneo(inf.torneo) }}</p>
                    <p class="m-0 text-dark small mt-1"><strong class="text-muted">Implicado:</strong> {{ inf.implicado }}</p>
                    <p class="m-0 text-dark small mt-1"><strong class="text-muted">Sanción:</strong> {{ inf.sancion }}</p>
                    <p v-if="inf.delegado_tecnico" class="m-0 text-dark small mt-1"><strong class="text-muted">Delegado técnico:</strong> {{ inf.delegado_tecnico }}</p>
                    <p class="m-0 text-dark small mt-1">
                      <strong class="text-muted">Categoría:</strong>
                      <span class="badge bg-secondary ms-1">{{ inf.categoria || '-' }}</span>
                    </p>
                    <div class="d-flex justify-content-end mt-2 border-top border-secondary-subtle pt-2">
                      <span class="text-muted small">Cargado: {{ formatearFechaHora(inf.creado_en) }}</span>
                    </div>
                  </div>

                  <div class="d-flex gap-2 mt-3">
                    <button @click="verDetalle(inf)" class="btn btn-sm btn-outline-secondary flex-grow-1 shadow-sm d-flex justify-content-center align-items-center gap-1 fw-bold">
                      <i class="bi bi-eye texto-18px"></i> Ver detalle
                    </button>
                    <button
                      @click="descargarPDF(inf)"
                      class="btn btn-sm btn-outline-danger shadow-sm px-3 d-flex justify-content-center align-items-center gap-1 fw-bold"
                      :disabled="descargandoId === inf.id"
                      title="Descargar PDF"
                    >
                      <span v-if="descargandoId === inf.id" class="spinner-border spinner-border-sm"></span>
                      <i v-else class="bi bi-file-earmark-pdf texto-18px"></i>
                    </button>
                    <button
                      v-if="puedeEditar(inf)"
                      @click="abrirEdicion(inf)"
                      class="btn btn-sm btn-outline-secondary shadow-sm px-3 d-flex justify-content-center align-items-center"
                      title="Editar"
                    >
                      <i class="bi bi-pencil texto-18px"></i>
                    </button>
                    <button
                      v-if="puedeAnular(inf)"
                      @click="pedirAnular(inf)"
                      class="btn btn-sm btn-outline-danger shadow-sm px-3 d-flex justify-content-center align-items-center"
                      title="Anular informe"
                    >
                      <i class="bi bi-slash-circle texto-18px"></i>
                    </button>
                  </div>
                </div>
              </div>

              <div v-if="informesPaginados.length === 0" class="bg-white rounded-3 shadow-sm border mt-3">
                <EstadoVacio icono="bi-file-earmark-text" :error="errorCarga" @reintentar="obtenerInformes" v-bind="textoVacio" />
              </div>
            </div>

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

<style scoped>
/* ====================================================
   ESTILOS GENERALES
   ==================================================== */

/* Inputs de solo lectura: sin borde azul de foco */
.input-readonly { cursor: default; }
.input-readonly:focus { border-color: var(--o-borde, #dee2e6); box-shadow: none; }

.min-w-0 { min-width: 0; }

/* ====================================================
   TABLA CON COLUMNAS FIJAS Y SIN LÍNEAS
   ==================================================== */

@media (min-width: 768px) {  .col-acciones { left: 50px; min-width: 160px !important; max-width: 160px !important; }
  .col-fecha    {
    left: 210px;
    min-width: 110px !important;
    max-width: 110px !important;
    box-shadow: 4px 0 8px -4px rgba(0,0,0,0.1);
  }
}

</style>
