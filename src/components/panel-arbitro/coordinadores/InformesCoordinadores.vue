<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Informes de los árbitros · Total: {{ informesFiltrados.length }} {{ informesFiltrados.length === 1 ? 'informe' : 'informes' }}</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />

            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerInformes" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando informes" />
          <EstadoError v-else-if="errorCarga" @reintentar="obtenerInformes" />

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

            <PestanasSeccion v-model="filtros.estado" :pestanas="pestanas" class="mb-3" />

            <ListaRegistros :filas="informesPaginados" :columnas="COLUMNAS" icono="bi-clipboard-x" vacio="No hay informes con esos filtros">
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
              <template #estado="{ fila: inf }"><span :class="claseEstadoInforme(inf.estado)">{{ etiquetaEstadoInforme(inf.estado) }}</span></template>
              <template #acciones="{ fila: inf }">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver el informe ${inf.id}`" @click="verDetalle(inf)">Ver</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="descargandoId === inf.id" :aria-label="`Descargar el PDF del informe ${inf.id}`" @click="descargarPDF(inf)"><span v-if="descargandoId === inf.id" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>PDF</button>
                <button v-if="inf.estado === 'creado' || inf.estado === 'pendiente'" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Editar el informe ${inf.id}`" @click="abrirEdicion(inf)">Editar</button>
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
        <template #despues>
          <!-- Cambio de estado (siempre editable: se puede revertir) -->
          <div class="mt-4 pt-3 border-top">
            <label class="form-label small fw-bold text-dark mb-1">Actualizar estado del informe</label>
            <select aria-label="Actualizar estado del informe" v-model="nuevoEstado" class="form-select form-select-sm shadow-none fw-bold">
              <option value="creado">Creado</option>
              <option value="pendiente">Pendiente de correción</option>
              <option value="aprobado">Aprobar informe</option>
              <option value="desestimado">Desestimar informe</option>
              <option value="anulado">Anular informe</option>
            </select>
            <p class="text-muted small mt-2 mb-0">
              <i class="bi bi-info-circle me-1"></i>Aprobados y desestimados pasan al panel de administración. Los anulados quedan fuera del circuito. Podés revertir el estado si hace falta.
            </p>
          </div>
        </template>
      </DetalleInforme>

      <template #footer>
        <button @click="cerrarDetalle" class="btn btn-light border rounded-pill px-4 fw-bold flex-grow-1" :disabled="procesando">
          Cancelar
        </button>
        <button @click="guardarEstado" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm flex-grow-1" :disabled="procesando || nuevoEstado === informeSel.estado">
          <span v-if="procesando" class="spinner-border spinner-border-sm me-1"></span>
          Guardar
        </button>
      </template>
    </ModalBase>

    <!-- Edición: formulario y guardado en ModalEditarInforme -->
    <ModalEditarInforme :show="mostrarEdicion" :informe="informeEdit" @close="cerrarEdicion" />

  </div>
</template>

<script setup>
import { hayFiltrosPuestos, pestanasPorEstado } from '@/utils/filtros'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { anioActual, conAnioActual } from '@/utils/anios'
import { ref, onMounted, computed, reactive, inject, watch } from 'vue'
import { coincideEnTexto } from '@/utils/texto'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { OPCIONES_TORNEO, etiquetaTorneo, etiquetaEstadoInforme, claseEstadoInforme } from '@/utils/informes'
import { useDescargasInforme } from '@/composables/useDescargasInforme'
import { fechaArg, fechaHoraArg } from '@/utils/fechas'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import DetalleInforme from '@/components/comunes/informes/DetalleInforme.vue'
import ModalEditarInforme from '@/components/comunes/informes/ModalEditarInforme.vue'

useHead({
  title: 'Informes de mi grupo | AAAB',
  meta: [{ name: 'description', content: 'Gestión de informes de partidos de los grupos coordinados.' }],
})

const toast = inject('toast')

/* ====================================================
   CATÁLOGOS
   ==================================================== */
const opcionesTorneo = OPCIONES_TORNEO

/* ====================================================
   ESTADO GLOBAL DE LA TABLA
   ==================================================== */
const informes = ref([])
const cargando = ref(false)
const errorCarga = ref(false)
const procesando = ref(false)

const COLUMNAS = [
  { clave: 'encuentro', titulo: 'Partido' },
  { clave: 'implicado', titulo: 'Implicado' }, { clave: 'arbitros', titulo: 'Árbitros' }
]
const ESTADOS = [
  { clave: 'creado', etiqueta: 'Creados' },
  { clave: 'pendiente', etiqueta: 'Pendientes' },
  { clave: 'aprobado', etiqueta: 'Aprobados' },
  { clave: 'desestimado', etiqueta: 'Desestimados' },
  { clave: 'anulado', etiqueta: 'Anulados', soloSiHay: true }
]
const filtros = reactive({ busqueda: '', anio: anioActual(), estado: '', torneo: '' })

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

const enEstado = (inf, estado) => (inf.estado || 'creado').toLowerCase() === estado
const informesBuscados = computed(() => informes.value.filter(inf =>
  (!filtros.anio || (inf.fecha_partido || '').substring(0, 4) === filtros.anio) &&
  (!filtros.torneo || inf.torneo === filtros.torneo) &&
  coincideEnTexto([formatearFecha(inf.fecha_partido), inf.encuentro, inf.arbitros, inf.implicado, inf.categoria, `#${inf.id}`], filtros.busqueda)
))
const pestanas = computed(() => pestanasPorEstado(ESTADOS, informesBuscados.value, enEstado, filtros.estado, 'Todos'))
const informesFiltrados = computed(() => informesBuscados.value.filter(inf => !filtros.estado || enEstado(inf, filtros.estado)))

const { totalPaginas, paginados: informesPaginados } = usePaginacion(informesFiltrados, registrosPorPagina, paginaActual)

const hayFiltros = computed(() => hayFiltrosPuestos(filtros, { anio: anioActual() }))
const limpiarFiltros = () => { Object.keys(filtros).forEach(key => filtros[key] = ''); filtros.anio = anioActual() }

watch(filtros, () => { paginaActual.value = 1 }, { deep: true })

/* ====================================================
   CARGA DE DATOS
   ==================================================== */
const obtenerInformes = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({ entity: 'informes', action: 'obtenerInformesCoordinador' })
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
   DETALLE + CAMBIO DE ESTADO
   ==================================================== */
const mostrarDetalle = ref(false)
const informeSel = ref(null)
const nuevoEstado = ref('creado')

const verDetalle = (inf) => {
  informeSel.value = inf
  nuevoEstado.value = inf.estado || 'creado'
  mostrarDetalle.value = true
}
const cerrarDetalle = () => { mostrarDetalle.value = false; informeSel.value = null }

// Descargas del informe (adjuntos y PDF): compartidas con las otras pantallas de informes
const { descargandoArchivo, descargarArchivo, descargandoId, descargarPDF } = useDescargasInforme({ etiquetaEstado: etiquetaEstadoInforme, toast })

// El coordinador puede pasar el informe a: creado, pendiente, aprobado o anulado
const guardarEstado = async () => {
  if (!informeSel.value || nuevoEstado.value === informeSel.value.estado) return
  const inf = informeSel.value
  const estado = nuevoEstado.value

  procesando.value = true
  try {
    const res = await api.post({
      entity: 'informes',
      action: 'cambiarEstadoInforme',
      payload: { id_informe: inf.id, estado }
    })
    if (res.ok || res.success) {
      inf.estado = estado
      cerrarDetalle()
      toast({
        titulo: 'Estado actualizado',
        mensaje: mensajeEstado(estado),
        tipo: (estado === 'aprobado' || estado === 'desestimado') ? 'success' : (estado === 'anulado' ? 'secondary' : 'info')
      })
    } else {
      throw new Error((res.payload && res.payload.mensaje) ? res.payload.mensaje : 'Error del servidor')
    }
  } catch (err) {
    toast({ titulo: 'Error', mensaje: err.message || 'No se pudo actualizar el informe.', tipo: 'danger' })
  } finally {
    procesando.value = false
  }
}

const mensajeEstado = (estado) => {
  if (estado === 'aprobado') return 'El informe fue aprobado y pasó al panel de administración.'
  if (estado === 'desestimado') return 'El informe fue desestimado y pasó al panel de administración.'
  if (estado === 'anulado') return 'El informe fue anulado y queda fuera del circuito.'
  if (estado === 'pendiente') return 'El informe quedó pendiente de revisión.'
  return 'El informe volvió al estado creado.'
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
