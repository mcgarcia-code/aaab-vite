<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Informes arbitrales · Total: {{ informesFiltrados.length }} {{ informesFiltrados.length === 1 ? 'informe' : 'informes' }}</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />

            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerInformes" />

            <BotonDescargar :disabled="!informesFiltrados.length" :accion="exportarExcel" />

            <BotonHerramienta tipo="nuevo" texto="Cargar informe" icono="bi-file-earmark-plus" @click="abrirModalCarga" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando informes" />

          <template v-else>
            <div class="barra-filtros mb-3">
              <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por equipo, árbitro, implicado o fecha" aria-label="Buscar por equipo, árbitro, implicado o fecha">
              <select v-model="filtros.torneo" class="form-select campo-filtro shadow-none" aria-label="Filtrar por torneo">
                <option value="">Todos los torneos</option>
                <option v-for="t in opcionesTorneo" :key="t.valor" :value="t.valor">{{ t.etiqueta }}</option>
              </select>
              <select v-model="filtros.anio" class="form-select campo-filtro shadow-none" aria-label="Filtrar por año">
                <option value="">Todos los años</option>
                <option v-for="a in aniosDisponibles" :key="a" :value="a">{{ a }}</option>
              </select>
            </div>

            <PestanasSeccion v-model="pestana" :pestanas="pestanas" class="mb-3" />

            <ListaRegistros :filas="informesPaginados" :columnas="COLUMNAS" icono="bi-clipboard-check" :error="errorCarga" :vacio="informes.length ? 'No hay informes con esos filtros' : 'Todavía no hay informes cargados'" @reintentar="obtenerInformes">
              <template #encuentro="{ fila: inf }">
                <div class="fw-bold">{{ inf.encuentro }}</div>
                <div class="text-muted small">#{{ inf.id }} · {{ formatearFecha(inf.fecha_partido) }}</div>
                <div class="text-muted small">{{ [inf.categoria, etiquetaTorneo(inf.torneo)].filter(t => t && t !== '-').join(' · ') }}</div>
                <div v-if="inf.delegado_tecnico" class="text-muted small">Delegado técnico: {{ inf.delegado_tecnico }}</div>
              </template>
              <template #implicado="{ fila: inf }">{{ inf.implicado }}</template>
              <template #arbitros="{ fila: inf }">
                <div>{{ inf.arbitros || '-' }}</div>
                <div class="text-muted small">Cargado el {{ formatearFechaHora(inf.creado_en) }}</div>
              </template>
              <template #larry="{ fila: inf }">
                <div class="form-check form-switch d-inline-flex align-items-center gap-2 m-0">
                  <input class="form-check-input m-0" type="checkbox" role="switch" :checked="!!inf.cargado_larry" :disabled="guardandoLarry === inf.id" :aria-label="`Informe ${inf.id} cargado en Larry`" @change="toggleLarry(inf, $event)">
                  <span class="small fw-bold" :class="inf.cargado_larry ? 'text-success' : 'text-muted'"><span class="d-lg-none">Cargado en Larry: </span>{{ inf.cargado_larry ? 'Sí' : 'No' }}</span>
                </div>
              </template>
              <template #estado="{ fila: inf }"><span :class="claseEstadoInforme(inf.estado)">{{ etiquetaEstadoInforme(inf.estado) }}</span></template>
              <template #acciones="{ fila: inf }">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver el informe ${inf.id}`" @click="verDetalle(inf)">Ver</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="descargandoId === inf.id" :aria-label="`Descargar el PDF del informe ${inf.id}`" @click="descargarPDF(inf)"><span v-if="descargandoId === inf.id" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>PDF</button>
                <button v-if="inf.estado === 'creado' || inf.estado === 'pendiente'" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Editar el informe ${inf.id}`" @click="editarDesdeTabla(inf)">Editar</button>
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
    <ModalBase :show="mostrarDetalle" :hay-cambios="hayCambiosEdicion" @close="cerrarDetalle" titulo="Detalle del informe" icono="description" colorIcono="bg-danger text-white" maxWidth="640px">
      <DetalleInforme v-if="informeSel" :informe="informeSel" :descargando-archivo="descargandoArchivo" @descargar="descargarArchivo">
        <template #motivo>
          <div v-if="!modoEdicion" class="border rounded p-2 bg-light small text-break texto-preformateado">{{ informeSel.motivo_descripcion }}</div>
          <textarea aria-label="Motivo y descripción"
            v-else
            v-model="formAdmin.motivo_descripcion"
            class="form-control shadow-none"
            rows="5"
            placeholder="Motivo y descripción del informe"
          ></textarea>
        </template>
        <template #cargado="{ etiquetaCargado, textoCargado }">
          <!-- Cambiar estado (solo en modo edición y si el informe no fue resuelto) -->
          <div class="col-12" v-if="modoEdicion">
            <label class="form-label small fw-bold text-muted mb-1">Estado del informe</label>
            <select aria-label="Estado del informe" v-model="formAdmin.estado" class="form-select form-select-sm shadow-none">
              <option value="creado">Creado</option>
              <option value="pendiente">Pendiente (necesita corrección)</option>
              <option value="aprobado">Aprobado</option>
              <option value="desestimado">Desestimado</option>
              <option value="anulado">Anulado</option>
            </select>
            <small class="text-muted d-block mt-1">
              Al pasar a <strong>Pendiente</strong>, <strong>Aprobado</strong> o <strong>Desestimado</strong> se le avisa por email al árbitro que cargó el informe.
              Si lo pasás a <strong>Anulado</strong>, el informe deja de aparecer en la tabla.
            </small>
          </div>

          <div class="col-6"><DatoDetalle :etiqueta="etiquetaCargado" :valor="textoCargado" /></div>
          <div class="col-6"><DatoDetalle etiqueta="Cargado en Larry" :valor="informeSel.cargado_larry ? 'Sí' : 'No'" /></div>

          <!-- COORDINADOR/ES DEL GRUPO (para contacto desde admin) -->
          <div class="col-12">
            <label class="form-label small fw-bold text-muted mb-1">
              <i class="bi bi-person-badge me-1"></i>Coordinador del grupo
            </label>
            <div v-if="informeSel.coordinadores && informeSel.coordinadores.length" class="d-flex flex-column gap-1">
              <div
                v-for="(co, idx) in informeSel.coordinadores"
                :key="idx"
                class="border rounded p-2 bg-light small d-flex flex-column flex-sm-row justify-content-between gap-1"
              >
                <span class="fw-bold text-dark text-break">{{ co.nombre || 'Coordinador' }}</span>
                <a
                  v-if="co.email"
                  :href="`mailto:${co.email}`"
                  class="text-danger fw-bold text-break text-decoration-none d-flex align-items-center gap-1"
                >
                  <i class="bi bi-envelope-fill"></i>{{ co.email }}
                </a>
                <span v-else class="text-muted">Sin email</span>
              </div>
            </div>
            <div v-else class="border rounded p-2 bg-light small text-muted">
              Sin coordinador asignado al grupo.
            </div>
          </div>
        </template>
      </DetalleInforme>

      <template #footer>
        <!-- Modo edición: guardar / cancelar -->
        <template v-if="modoEdicion">
          <button
            @click="guardarCambiosAdmin"
            class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm flex-grow-1 d-flex align-items-center justify-content-center gap-1"
            :disabled="guardandoAdmin"
          >
            <span v-if="guardandoAdmin" class="spinner-border spinner-border-sm"></span>
            <i v-else class="bi bi-floppy texto-18px"></i> Guardar cambios
          </button>
          <button @click="cancelarEdicionAdmin" class="btn btn-light border rounded-pill px-4 fw-bold flex-grow-1" :disabled="guardandoAdmin">Cancelar</button>
        </template>

        <!-- Modo lectura: solo cerrar (PDF y editar están en las acciones de la tabla) -->
        <template v-else>
          <button @click="cerrarDetalle" class="btn btn-light border rounded-pill px-4 fw-bold flex-grow-1">Cerrar</button>
        </template>
      </template>
    </ModalBase>

    <!-- Modal compartido de carga de informe -->
    <ModalCargarInforme :show="mostrarCarga" @close="cerrarModalCarga" @cargado="obtenerInformes" />

  </div>
</template>

<script setup>
import { hayFiltrosPuestos } from '@/utils/filtros'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { anioActual, conAnioActual } from '@/utils/anios'
import { ref, onMounted, computed, reactive, inject, watch } from 'vue'
import { useRoute } from 'vue-router'
import { coincideEnTexto } from '@/utils/texto'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { OPCIONES_TORNEO, PESTANAS_INFORMES, etiquetaTorneo, etiquetaEstadoInforme, claseEstadoInforme } from '@/utils/informes'
import { crearPlanillaExcel, descargarLibro, pintarCabeceraExcel } from '@/composables/useExcelPlanilla'
import { useDescargasInforme } from '@/composables/useDescargasInforme'
import { fechaArg, fechaHoraArg } from '@/utils/fechas'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import DetalleInforme from '@/components/comunes/informes/DetalleInforme.vue'
import DatoDetalle from '@/components/comunes/informes/DatoInforme.vue'
import ModalCargarInforme from '@/components/ModalCargarInforme.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'

useHead({
  title: 'Informes | AAAB',
  meta: [{ name: 'description', content: 'Panel de administración de informes de partidos.' }],
})

const toast = inject('toast')

/* ====================================================
   CATÁLOGOS
   ==================================================== */
const opcionesTorneo = OPCIONES_TORNEO

/* Estados (píldoras) — en admin llegan creado, pendiente, aprobado y desestimado */

/* ====================================================
   ESTADO GLOBAL DE LA TABLA
   ==================================================== */
const informes = ref([])
const cargando = ref(false)
const guardandoLarry = ref(null)

const COLUMNAS = [
  { clave: 'encuentro', titulo: 'Partido' },
  { clave: 'implicado', titulo: 'Implicado' }, { clave: 'arbitros', titulo: 'Árbitros' },
  { clave: 'larry', titulo: 'En Larry' }
]
const filtros = reactive({ busqueda: '', anio: anioActual(), torneo: '' })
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

// Las cantidades de las pestañas acompañan a los filtros
const coincidentes = computed(() => informes.value.filter(inf =>
  (!filtros.anio || (inf.fecha_partido || '').substring(0, 4) === filtros.anio) &&
  (!filtros.torneo || inf.torneo === filtros.torneo) &&
  coincideEnTexto([formatearFecha(inf.fecha_partido), inf.encuentro, inf.arbitros, inf.implicado, inf.categoria, `#${inf.id}`], filtros.busqueda)
))
const pestanas = computed(() => PESTANAS_INFORMES.map(({ clave, etiqueta, cumple }) => ({ clave, etiqueta, cantidad: coincidentes.value.filter(cumple).length })))
const informesFiltrados = computed(() => coincidentes.value.filter(PESTANAS_INFORMES.find(p => p.clave === pestana.value).cumple))

const { totalPaginas, paginados: informesPaginados } = usePaginacion(informesFiltrados, registrosPorPagina, paginaActual)

const hayFiltros = computed(() => hayFiltrosPuestos(filtros, { anio: anioActual() }) || pestana.value !== 'todos')
const limpiarFiltros = () => { Object.keys(filtros).forEach(key => filtros[key] = ''); filtros.anio = anioActual(); pestana.value = 'todos' }

watch([filtros, pestana], () => { paginaActual.value = 1 }, { deep: true })

/* ====================================================
   CARGA DE DATOS
   ==================================================== */
const errorCarga = ref(false)
const obtenerInformes = async () => {
  errorCarga.value = false
  cargando.value = true
  try {
    const res = await api.get({ entity: 'informes', action: 'obtenerInformesAdmin' })
    if ((res && res.ok) || (res && res.success)) {
      informes.value = (res.payload || []).sort((a, b) => b.id - a.id)
    } else {
      informes.value = []
      errorCarga.value = true
    }
  } catch {
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

/* ====================================================
   CHECKBOX CARGADO EN LARRY
   ==================================================== */
const toggleLarry = async (inf, event) => {
  const nuevoValor = event.target.checked ? 1 : 0
  guardandoLarry.value = inf.id
  try {
    const res = await api.post({
      entity: 'informes',
      action: 'marcarCargadoLarry',
      payload: { id_informe: inf.id, cargado_larry: nuevoValor }
    })
    if (res.ok || res.success) {
      inf.cargado_larry = nuevoValor
    } else {
      throw new Error((res.payload && res.payload.mensaje) ? res.payload.mensaje : 'Error del servidor')
    }
  } catch (err) {
    // Revertir el checkbox visual
    event.target.checked = !!inf.cargado_larry
    toast({ titulo: 'Error', mensaje: err.message || 'No se pudo actualizar.', tipo: 'danger' })
  } finally {
    guardandoLarry.value = null
  }
}

/* ====================================================
   DETALLE
   ==================================================== */
const mostrarDetalle = ref(false)
const informeSel = ref(null)
const verDetalle = (inf) => { informeSel.value = inf; modoEdicion.value = false; mostrarDetalle.value = true }
const cerrarDetalle = () => { mostrarDetalle.value = false; informeSel.value = null; modoEdicion.value = false }

// Abrir el modal directamente en modo edición desde el botón de la tabla.
const editarDesdeTabla = (inf) => {
  informeSel.value = inf
  mostrarDetalle.value = true
  abrirEdicionAdmin()
}

/* ====================================================
   EDICIÓN DESDE ADMIN (motivo/descripción + estado)
   Disponible mientras el informe esté 'creado' o 'pendiente'.
   ==================================================== */
const modoEdicion = ref(false)
const guardandoAdmin = ref(false)
const formAdmin = reactive({ motivo_descripcion: '', estado: '' })
const { hayCambios: hayCambiosEdicion } = useCambiosSinGuardar(formAdmin, () => mostrarDetalle.value && modoEdicion.value)

const abrirEdicionAdmin = () => {
  if (!informeSel.value) return
  formAdmin.motivo_descripcion = informeSel.value.motivo_descripcion || ''
  formAdmin.estado = informeSel.value.estado || 'creado'
  modoEdicion.value = true
}

const cancelarEdicionAdmin = () => {
  modoEdicion.value = false
}

const guardarCambiosAdmin = async () => {
  const inf = informeSel.value
  if (!inf) return
  if (!formAdmin.motivo_descripcion.trim()) {
    toast({ titulo: 'Falta el motivo', mensaje: 'El motivo y descripción no puede quedar vacío.', tipo: 'warning' })
    return
  }

  guardandoAdmin.value = true
  try {
    const estadoCambio = formAdmin.estado !== inf.estado

    // 1) Guardar motivo/descripción (y demás datos que exige el backend)
    const fd = new FormData()
    fd.append('id_informe', inf.id)
    fd.append('torneo', inf.torneo || '')
    fd.append('implicado', inf.implicado || '')
    fd.append('sancion', inf.sancion || '')
    fd.append('institucion', inf.institucion || '')
    fd.append('institucion_nombre', inf.institucion_nombre || '')
    fd.append('motivo_descripcion', formAdmin.motivo_descripcion.trim())
    fd.append('archivos_eliminar', JSON.stringify([]))

    const resEdit = await api.postFile({
      entity: 'informes',
      action: 'actualizarInforme',
      payload: fd
    })
    if (!(resEdit.ok || resEdit.success)) {
      throw new Error((resEdit.payload && resEdit.payload.mensaje) ? resEdit.payload.mensaje : 'No se pudo guardar el motivo.')
    }
    inf.motivo_descripcion = formAdmin.motivo_descripcion.trim()

    // 2) Si cambió el estado, lo actualizamos aparte (dispara el email al árbitro)
    if (estadoCambio) {
      const resEstado = await api.post({
        entity: 'informes',
        action: 'cambiarEstadoInforme',
        payload: { id_informe: inf.id, estado: formAdmin.estado }
      })
      if (!(resEstado.ok || resEstado.success)) {
        throw new Error((resEstado.payload && resEstado.payload.mensaje) ? resEstado.payload.mensaje : 'No se pudo cambiar el estado.')
      }
      inf.estado = formAdmin.estado
    }

    // Si se anuló, el informe ya no debe figurar en la tabla de admin.
    if (estadoCambio && formAdmin.estado === 'anulado') {
      informes.value = informes.value.filter(i => i.id !== inf.id)
      cerrarDetalle()
      toast({ titulo: 'Informe anulado', mensaje: 'El informe fue anulado y quitado de la lista.', tipo: 'success' })
      return
    }

    modoEdicion.value = false
    toast({ titulo: 'Informe actualizado', mensaje: 'Se guardaron los cambios.', tipo: 'success' })
  } catch (err) {
    console.error('Error al guardar cambios admin:', err)
    toast({ titulo: 'Error', mensaje: err.message || 'No se pudo guardar.', tipo: 'danger' })
  } finally {
    guardandoAdmin.value = false
  }
}

// Descargas del informe (adjuntos y PDF): compartidas con las otras pantallas de informes
const { descargandoArchivo, descargarArchivo, descargandoId, descargarPDF } = useDescargasInforme({ etiquetaEstado: etiquetaEstadoInforme, toast })

/* ====================================================
   CARGAR INFORME (modal compartido)
   ==================================================== */
const mostrarCarga = ref(false)
const abrirModalCarga = () => { mostrarCarga.value = true }
const cerrarModalCarga = () => { mostrarCarga.value = false }

// Baja lo que se está viendo (pestaña y filtros)
const exportarExcel = async (formato) => {
  const { libro, hoja } = await crearPlanillaExcel('Informes')
  hoja.columns = [['ID', 8], ['Fecha', 13], ['Encuentro', 36], ['Categoría', 18], ['Torneo', 26], ['Implicado', 26], ['Institución', 26], ['Sanción', 26], ['Motivo', 60], ['Árbitros', 34], ['Delegado técnico', 24], ['Estado', 15], ['Cargado en Larry', 12], ['Fecha de carga', 18]].map(([header, width]) => ({ header, key: header, width }))
  informesFiltrados.value.forEach(i => hoja.addRow([
    i.id, formatearFecha(i.fecha_partido), i.encuentro, i.categoria, etiquetaTorneo(i.torneo), i.implicado, i.institucion_nombre, i.sancion,
    i.motivo_descripcion, i.arbitros, i.delegado_tecnico, etiquetaEstadoInforme(i.estado), i.cargado_larry ? 'SÍ' : 'NO', formatearFechaHora(i.creado_en)
  ]))
  pintarCabeceraExcel(hoja, 30)
  await descargarLibro(libro, 'Informes_AAAB.xlsx', formato)
}

const route = useRoute()
onMounted(() => {
  // Desde el pendiente del Inicio: lo pendiente de cualquier año (el contador cuenta todos los años)
  if (route.query.pendientes) { filtros.anio = ''; pestana.value = 'creados' }
  obtenerInformes()
})
</script>

<style scoped>
/* ====================================================
   ESTILOS GENERALES
   ==================================================== */
.form-switch .form-check-input:checked {
  background-color: #198754;
  border-color: #198754;
}

</style>
