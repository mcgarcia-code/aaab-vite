<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Pedidos de los coordinadores · Total: {{ solicitudesFiltradas.length }} {{ solicitudesFiltradas.length === 1 ? 'solicitud' : 'solicitudes' }}</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <!-- Botón Limpiar filtros -->
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />

            <!-- Botón Actualizar -->
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarSolicitudes" />

            <BotonDescargar :cargando="exportando" :disabled="!solicitudesFiltradas.length" :accion="exportarExcel" />

            <!-- Botón Agregar Solicitud -->
            <BotonHerramienta tipo="nuevo" texto="Agregar solicitud" icono="bi-plus-circle" @click="abrirModalNueva" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando solicitudes" />

          <template v-else>
            <div v-if="porVencer.length" class="alert alert-warning small py-2 px-3 d-flex flex-wrap align-items-center gap-2 mb-3" role="status">
              <i class="bi bi-hourglass-bottom"></i>
              <span class="flex-grow-1">
                <strong>{{ porVencer.length }} {{ porVencer.length === 1 ? 'solicitud vence' : 'solicitudes vencen' }} en los próximos {{ DIAS_AVISO_VENCIMIENTO }} días.</strong>
                {{ porVencer.length === 1 ? textoVence(porVencer[0]) + '.' : 'La primera: ' + textoVence(porVencer[0]).toLowerCase() + '.' }}
              </span>
              <button type="button" class="btn btn-sm btn-light border rounded-pill fw-bold px-3" @click="abrirRenovar(porVencer)">Ver y renovar</button>
            </div>

            <div class="barra-filtros mb-3">
              <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por árbitro, club o categoría" aria-label="Buscar por árbitro, club o categoría">
              <select v-model="filtros.tipo" class="form-select campo-filtro shadow-none" aria-label="Filtrar por tipo de solicitud">
                <option value="">Todos los pedidos</option>
                <option value="no_designar">No ser designado a club</option>
                <option value="no_designar_arbitro">No ser designado con árbitro</option>
              </select>
              <select v-model="filtros.rama" class="form-select campo-filtro shadow-none" aria-label="Filtrar por rama">
                <option value="">Todas las ramas</option>
                <option value="F">Femenina</option>
                <option value="M">Masculina</option>
              </select>
              <select v-model="filtros.anio" class="form-select campo-filtro shadow-none" aria-label="Filtrar por año">
                <option value="">Todos los años</option>
                <option v-for="a in aniosDisponibles" :key="a" :value="a">{{ a }}</option>
              </select>
            </div>

            <PestanasSeccion v-model="filtros.estado" :pestanas="pestanas" class="mb-3" />

            <ListaRegistros :filas="solicitudesPaginadas" :columnas="COLUMNAS" icono="bi-inbox" :vacio="solicitudes.length ? 'No hay solicitudes con esos filtros' : 'No hay solicitudes cargadas'" :error="errorCarga" @reintentar="cargarSolicitudes">
              <template #arbitro="{ fila: s }">
                <div class="fw-bold">{{ s.apellido }}, {{ s.nombre }}</div>
                <div class="text-muted small">#{{ s.id }}</div>
              </template>
              <template #pedido="{ fila: s }">
                <template v-if="esSolicitudPar(s)">
                  <div class="text-muted small">No ser designado con</div>
                  <div class="fw-semibold">{{ s.arbitro_par_apellido }}, {{ s.arbitro_par_nombre }}</div>
                </template>
                <template v-else>
                  <div class="text-muted small">No ser designado a</div>
                  <div class="fw-semibold">{{ s.club || '-' }}</div>
                  <div class="text-muted small">Rama {{ etiquetaRama(s.rama).toLowerCase() }} · {{ s.todas_categorias ? 'Todas las categorías' : s.categoria }}</div>
                </template>
              </template>
              <template #vigencia="{ fila: s }">{{ formatearFecha(s.fecha_desde) }} al {{ formatearFecha(s.fecha_hasta) }}</template>
              <template #estado="{ fila: s }"><span :class="claseEstado(s.estado)">{{ textoEstado(s.estado) }}</span></template>
              <template #acciones="{ fila: s }">
                <button v-if="renovables.has(s.id)" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Renovar la solicitud de ${s.nombre} ${s.apellido}`" @click="abrirRenovar([s])">Renovar</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Editar la solicitud de ${s.nombre} ${s.apellido}`" @click="abrirModalEditar(s)">Editar</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger px-3 solo-icono" title="Eliminar" :aria-label="`Eliminar la solicitud de ${s.nombre} ${s.apellido}`" @click="confirmarEliminar(s)"><i class="bi bi-trash" aria-hidden="true"></i></button>
              </template>
            </ListaRegistros>

            <!-- PAGINACIÓN -->
            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>
        </div>
      </div>

    </div>

    <RenovarSolicitudes :show="mostrarRenovar" :solicitudes="aRenovar" @close="mostrarRenovar = false" @renovadas="mostrarRenovar = false; cargarSolicitudes()" />

    <!-- MODAL AGREGAR / EDITAR SOLICITUD -->
    <ModalBase :show="mostrarModal" :hay-cambios="hayCambios" @close="cerrarModal" :icono="modoModal === 'editar' ? 'edit' : 'add_circle'" :colorIcono="modoModal === 'editar' ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'" maxWidth="700px">
      <template #header>
        <div class="text-center">
          <span class="fw-bold fs-5">{{ modoModal === 'editar' ? 'Editar Solicitud' : 'Nueva Solicitud Institucional' }}</span>
        </div>
      </template>

      <div class="d-flex flex-column gap-4">

        <!-- ÁRBITRO/S -->
        <div>
          <label class="form-label fw-bold small text-uppercase text-muted mb-2">
            Árbitro/s <span class="text-danger">*</span>
          </label>
          <input aria-label="Árbitro/s" v-model="filtroArbitro" class="form-control campo-filtro shadow-none mb-2" placeholder="Buscar árbitro por apellido o nombre">
          <div class="border rounded p-2 bg-light overflow-y-auto" style="max-height: 200px;">
            <div v-for="a in arbitrosFiltrados" :key="a.id" class="form-check">
              <input class="form-check-input shadow-none" type="checkbox" :id="'arb-'+a.id" :value="a.id" v-model="form.arbitros">
              <label class="form-check-label small" :for="'arb-'+a.id">{{ a.apellido }}, {{ a.nombre }}</label>
            </div>
            <p v-if="arbitrosFiltrados.length === 0" class="text-muted small m-0 text-center py-2">Sin resultados.</p>
          </div>
          <span class="text-muted texto-075">Podés marcar más de uno (por ejemplo, una pareja arbitral).</span>
        </div>

        <!-- TIPO DE SOLICITUD -->
        <div>
          <label class="form-label fw-bold small text-uppercase text-muted mb-2">Solicitud</label>
          <div class="d-flex flex-column flex-sm-row gap-2">
            <button type="button" class="btn btn-sm flex-fill text-start"
                    :class="form.tipo === 'no_designar' ? 'btn-danger text-white shadow-sm' : 'btn-light border'"
                    @click="form.tipo = 'no_designar'">
              No ser designado a un club
            </button>
            <button type="button" class="btn btn-sm flex-fill text-start"
                    :class="form.tipo === 'no_designar_arbitro' ? 'btn-danger text-white shadow-sm' : 'btn-light border'"
                    @click="form.tipo = 'no_designar_arbitro'">
              No ser designado con un árbitro
            </button>
          </div>
        </div>

        <!-- ÁRBITRO A EVITAR (solo tipo no_designar_arbitro) -->
        <div v-if="form.tipo === 'no_designar_arbitro'">
          <label class="form-label fw-bold small text-uppercase text-muted mb-2">
            Árbitro con el que no ser designado <span class="text-danger">*</span>
          </label>
          <input aria-label="Árbitro con el que no ser designado" v-model="filtroArbitroPar" class="form-control campo-filtro shadow-none mb-2" placeholder="Buscar árbitro por apellido o nombre">
          <div class="border rounded p-2 bg-light overflow-y-auto" style="max-height: 200px;">
            <div v-for="a in arbitrosParFiltrados" :key="'par-'+a.id" class="form-check">
              <input class="form-check-input shadow-none" type="radio" :id="'arbpar-'+a.id" :value="a.id" v-model="form.id_arbitro_par">
              <label class="form-check-label small" :for="'arbpar-'+a.id">{{ a.apellido }}, {{ a.nombre }}</label>
            </div>
            <p v-if="arbitrosParFiltrados.length === 0" class="text-muted small m-0 text-center py-2">Sin resultados.</p>
          </div>
          <span class="text-muted texto-075">No aplican club, rama ni categorías para este tipo de solicitud.</span>
        </div>

        <!-- CLUB (solo tipo no_designar) -->
        <div v-if="form.tipo === 'no_designar'">
          <label class="form-label fw-bold small text-uppercase text-muted mb-2">
            Club <span class="text-danger">*</span>
          </label>
          <select aria-label="Club" v-model="form.club_id" class="form-select form-select-sm shadow-none">
            <option value="">Seleccionar club...</option>
            <option v-for="c in clubes" :key="c.club_id" :value="c.club_id">{{ c.club_nombre }}</option>
          </select>
        </div>

        <!-- RAMA (solo tipo no_designar) -->
        <div v-if="form.tipo === 'no_designar'">
          <label class="form-label fw-bold small text-uppercase text-muted mb-2">
            Rama <span class="text-danger">*</span>
          </label>
          <div class="d-flex flex-wrap gap-2">
            <button type="button" class="btn btn-sm flex-fill"
                    :class="form.rama === 'F' ? 'btn-danger text-white shadow-sm' : 'btn-light border'"
                    @click="form.rama = 'F'">Femenina</button>
            <button type="button" class="btn btn-sm flex-fill"
                    :class="form.rama === 'M' ? 'btn-danger text-white shadow-sm' : 'btn-light border'"
                    @click="form.rama = 'M'">Masculina</button>
          </div>
        </div>

        <!-- CATEGORÍAS (solo tipo no_designar) -->
        <div v-if="form.tipo === 'no_designar'">
          <label class="form-label fw-bold small text-uppercase text-muted mb-2">Categorías</label>

          <div v-if="cargandoCategorias" class="text-center py-3">
            <span class="spinner-border spinner-border-sm text-danger"></span>
            <span class="text-muted small ms-2">Cargando categorías...</span>
          </div>

          <div v-else-if="!form.club_id || !form.rama" class="text-muted small bg-light border rounded p-2 text-center">
            Seleccioná primero un club y una rama.
          </div>

          <div v-else-if="categorias.length === 0" class="text-muted small bg-light border rounded p-2 text-center">
            No hay categorías para este club y rama.
          </div>

          <template v-else>
            <div class="form-check mb-2 border-bottom pb-2">
              <input class="form-check-input shadow-none" type="checkbox" id="cat-todas" v-model="form.todas_categorias">
              <label class="form-check-label small fw-bold text-danger" for="cat-todas">TODAS las categorías</label>
            </div>
            <div class="border rounded p-2 bg-light overflow-y-auto" :class="{ 'opacity-50': form.todas_categorias }" style="max-height: 180px;">
              <div v-for="c in categorias" :key="c.id" class="form-check">
                <input class="form-check-input shadow-none" type="checkbox" :id="'cat-'+c.id" :value="c.id" v-model="form.categorias" :disabled="form.todas_categorias">
                <label class="form-check-label small" :for="'cat-'+c.id">
                  {{ c.categoria }}<span v-if="c.div_nombre" class="text-muted"> — {{ c.div_nombre }}</span>
                </label>
              </div>
            </div>
          </template>
        </div>

        <!-- VIGENCIA -->
        <div>
          <label class="form-label fw-bold small text-uppercase text-muted mb-2">
            Vigencia de la solicitud <span class="text-danger">*</span>
          </label>
          <div class="row g-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1">Desde</label>
              <input aria-label="Desde" v-model="form.fecha_desde" type="date" class="form-control form-control-sm shadow-none">
            </div>
            <div class="col-6">
              <label class="form-label small text-muted mb-1">Hasta</label>
              <input aria-label="Hasta" v-model="form.fecha_hasta" type="date" class="form-control form-control-sm shadow-none">
            </div>
          </div>
          <span class="text-muted texto-075">Cuando se cumple la fecha "Hasta", la solicitud pasa a estado CUMPLIDA automáticamente.</span>
        </div>
      </div>

      <template #footer="{ cerrar }">
        <div class="d-flex flex-column flex-sm-row gap-2 justify-content-center w-100">
          <button @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 w-sm-auto">Cancelar</button>
          <button @click="guardarSolicitud" :disabled="guardando" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100 w-sm-auto d-flex align-items-center justify-content-center gap-2">
            <span v-if="guardando" class="spinner-border spinner-border-sm"></span>
            {{ modoModal === 'editar' ? 'Guardar cambios' : 'Guardar solicitud' }}
          </button>
        </div>
      </template>
    </ModalBase>

  </div>
</template>

<script setup>
import { hayFiltrosPuestos, pestanasPorEstado } from '@/utils/filtros'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { anioActual, conAnioActual } from '@/utils/anios'
import { ref, onMounted, computed, reactive, watch, inject } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { fechaArg } from '@/utils/fechas'
import { coincideEnTexto, normalizarTexto } from '@/utils/texto'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import RenovarSolicitudes from '@/components/panel-admin/secretaria/RenovarSolicitudes.vue'
import { DIAS_AVISO_VENCIMIENTO, idsRenovables, solicitudesPorVencer, textoVence } from '@/utils/solicitudesInstitucionales'
import { crearPlanillaExcel, pintarCabeceraExcel, pintarCeldaExcel, anchosColumnasExcel, descargarLibro } from '@/composables/useExcelPlanilla'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'

useHead({
  title: 'Solicitudes Institucionales | AAAB',
  meta: [{ name: 'description', content: 'Gestión de solicitudes institucionales de la AAAB.' }],
})

// Sistemas globales (mismos que usa toda la web)
const notificar = inject('notificar')
const toast = inject('toast')

// Wrapper para conservar la firma (mensaje, tipo) usada en este componente
const mostrarToast = (mensaje, tipo = 'success') => {
  toast({
    titulo: tipo === 'danger' ? 'Error' : 'Éxito',
    mensaje,
    tipo
  })
}

// ====================================================
//  ESTADO
// ====================================================
const cargando = ref(false)
const guardando = ref(false)
const solicitudes = ref([])
const arbitros = ref([])
const clubes = ref([])
const categorias = ref([])
const cargandoCategorias = ref(false)

const mostrarModal = ref(false)
const modoModal = ref('nuevo')
const filtroArbitro = ref('')
const filtroArbitroPar = ref('')
const solicitudEnEdicion = ref(null)

const paginaActual = ref(1)
const registrosPorPagina = 8

// ----------------------------------------------------
//  BUSCADOR, FILTROS Y PESTAÑAS
// ----------------------------------------------------
const COLUMNAS = [{ clave: 'arbitro', titulo: 'Árbitro' }, { clave: 'pedido', titulo: 'Pedido' }, { clave: 'vigencia', titulo: 'Vigencia' }]
const ESTADOS = [
  { clave: 'creado', etiqueta: 'Creadas' },
  { clave: 'vigente', etiqueta: 'Vigentes' },
  { clave: 'cumplida', etiqueta: 'Cumplidas' },
  { clave: 'borrado', etiqueta: 'Borradas', soloSiHay: true }
]
const filtros = reactive({ busqueda: '', tipo: '', rama: '', estado: '', anio: anioActual() })
const hayFiltros = computed(() => hayFiltrosPuestos(filtros, { anio: anioActual() }))
const limpiarFiltros = () => Object.assign(filtros, { busqueda: '', tipo: '', rama: '', estado: '', anio: anioActual() })

const formVacio = () => ({
  tipo: 'no_designar',
  arbitros: [],
  id_arbitro_par: null,
  club_id: '',
  rama: '',
  categorias: [],
  todas_categorias: false,
  fecha_desde: '',
  fecha_hasta: '',
})
const form = reactive(formVacio())

// Cuando editamos, el watch de club/rama no debe pisar las categorías ya cargadas
const cargandoDesdeEdicion = ref(false)
const { hayCambios } = useCambiosSinGuardar(form, () => mostrarModal.value && !cargandoDesdeEdicion.value)

// ====================================================
//  HELPERS
// ====================================================
const esSolicitudPar = (s) => s.tipo === 'no_designar_arbitro'

const etiquetaRama = (rama) => {
  if (rama === 'F') return 'Femenina'
  if (rama === 'M') return 'Masculina'
  if (rama === 'ambas') return 'Ambas'
  return '-'
}

const claseEstado = (estado) => {
  if (estado === 'creado') return 'estado-pill estado-ambar'
  if (estado === 'vigente') return 'estado-pill estado-vigente'
  if (estado === 'cumplida') return 'estado-pill estado-cumplida'
  if (estado === 'borrado') return 'estado-pill estado-borrado'
  return 'estado-pill estado-default'
}

const textoEstado = (estado) => ({ creado: 'Creada', vigente: 'Vigente', cumplida: 'Cumplida', borrado: 'Borrada' }[estado] || estado || '-')

const formatearFecha = (fecha) => fechaArg(fecha, '-')

// Extrae el año (AAAA) de una fecha 'AAAA-MM-DD ...'. Devuelve '' si no hay fecha.
const anioDeFecha = (f) => {
  if (!f) return ''
  const t = String(f).trim().slice(0, 10)
  return /^\d{4}-/.test(t) ? t.slice(0, 4) : ''
}

// Años presentes en las solicitudes (según vigencia: desde o hasta), ordenados descendente.
const aniosDisponibles = computed(() => {
  const set = new Set()
  solicitudes.value.forEach(s => {
    const aDesde = anioDeFecha(s.fecha_desde)
    const aHasta = anioDeFecha(s.fecha_hasta)
    if (aDesde) set.add(aDesde)
    if (aHasta) set.add(aHasta)
  })
  return conAnioActual(set)
})

// ====================================================
//  COMPUTED
// ====================================================
const arbitrosFiltrados = computed(() => {
  const q = normalizarTexto(filtroArbitro.value)
  if (!q) return arbitros.value
  return arbitros.value.filter(a =>
    normalizarTexto(a.apellido).includes(q) || normalizarTexto(a.nombre).includes(q)
  )
})

// Para el par: mismo listado pero excluyendo a los árbitros solicitantes ya elegidos.
const arbitrosParFiltrados = computed(() => {
  const q = normalizarTexto(filtroArbitroPar.value)
  return arbitros.value.filter(a => {
    if (form.arbitros.includes(a.id)) return false
    if (!q) return true
    return normalizarTexto(a.apellido).includes(q) || normalizarTexto(a.nombre).includes(q)
  })
})

// ----------------------------------------------------
//  APLICACIÓN DE FILTROS SOBRE LA TABLA
// ----------------------------------------------------
// Buscador, tipo, rama y año (por vigencia, desde o hasta)
const solicitudesBuscadas = computed(() => solicitudes.value.filter(s =>
  (!filtros.tipo || s.tipo === filtros.tipo) &&
  (!filtros.rama || s.rama === filtros.rama) &&
  (!filtros.anio || [s.fecha_desde, s.fecha_hasta].some(f => anioDeFecha(f) === filtros.anio)) &&
  coincideEnTexto([s.apellido, s.nombre, s.arbitro_par_apellido, s.arbitro_par_nombre, s.club, s.categoria, `#${s.id}`], filtros.busqueda)
))
const pestanas = computed(() => pestanasPorEstado(ESTADOS, solicitudesBuscadas.value, (s, estado) => s.estado === estado, filtros.estado))
const solicitudesFiltradas = computed(() => solicitudesBuscadas.value.filter(s => !filtros.estado || s.estado === filtros.estado))

// ----------------------------------------------------
//  VENCIMIENTOS Y RENOVACIÓN (sin importar los filtros)
// ----------------------------------------------------
const porVencer = computed(() => solicitudesPorVencer(solicitudes.value))
const renovables = computed(() => idsRenovables(solicitudes.value))
const mostrarRenovar = ref(false)
const aRenovar = ref([])
const abrirRenovar = (lista) => {
  aRenovar.value = [...lista]
  mostrarRenovar.value = true
}

// Excel de lo que se ve con los filtros puestos
const exportando = ref(false)
const exportarExcel = async (formato) => {
  exportando.value = true
  try {
    const { libro, hoja } = await crearPlanillaExcel('Solicitudes')
    hoja.addRow(['Árbitro', 'Solicitud', 'No ser designado con', 'Club', 'Rama', 'Categoría', 'Desde', 'Hasta', 'Estado'])
    pintarCabeceraExcel(hoja, 28)
    for (const s of solicitudesFiltradas.value) {
      const par = esSolicitudPar(s)
      const fila = hoja.addRow([
        `${s.apellido}, ${s.nombre}`,
        par ? 'No ser designado con árbitro' : 'No ser designado a club',
        par ? `${s.arbitro_par_apellido}, ${s.arbitro_par_nombre}` : '',
        par ? '' : (s.club || ''),
        par ? '' : etiquetaRama(s.rama),
        par ? '' : (s.todas_categorias ? 'Todas' : (s.categoria || '')),
        formatearFecha(s.fecha_desde), formatearFecha(s.fecha_hasta), (s.estado || '').toUpperCase()
      ])
      fila.eachCell({ includeEmpty: true }, (celda, col) => pintarCeldaExcel(celda, col === 9 && s.estado === 'vigente' ? 'verde' : '', { izquierda: col <= 4 }))
    }
    anchosColumnasExcel(hoja, [32, 30, 32, 28, 14, 26, 13, 13, 13])
    await descargarLibro(libro, 'Solicitudes_institucionales.xlsx', formato)
  } catch (error) {
    console.error('Excel de solicitudes', error)
    mostrarToast('No se pudo descargar el archivo', 'danger')
  } finally {
    exportando.value = false
  }
}

const { totalPaginas, paginados: solicitudesPaginadas } = usePaginacion(solicitudesFiltradas, registrosPorPagina, paginaActual)


// Al cambiar cualquier filtro, volvemos a la primera página
watch(filtros, () => {
  paginaActual.value = 1
})

// ====================================================
//  CARGA DE DATOS
// ====================================================
const errorCarga = ref(false)
const cargarSolicitudes = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({ entity: 'solicitudes', action: 'obtenerSolicitudes' })
    if (!res?.ok) throw new Error(res?.message)
    solicitudes.value = res.payload || []
  } catch (err) {
    console.error('Error al cargar solicitudes:', err)
    errorCarga.value = true
    mostrarToast('No se pudieron cargar las solicitudes', 'danger')
  } finally {
    cargando.value = false
  }
}

const cargarArbitros = async () => {
  try {
    const { payload } = await api.get({ entity: 'arbitros', action: 'getArbitros' })
    arbitros.value = payload || []
  } catch (err) {
    console.error('Error al cargar árbitros:', err)
  }
}

const cargarClubes = async () => {
  try {
    const { payload } = await api.get({ entity: 'clubes', action: 'obtenerClubes' })
    clubes.value = payload || []
  } catch (err) {
    console.error('Error al cargar clubes:', err)
  }
}

// Categorías linkeadas al club_id (+ rama). El back devuelve [{ id, categoria, division }]
const cargarCategorias = async () => {
  if (!form.club_id || !form.rama) {
    categorias.value = []
    return
  }
  cargandoCategorias.value = true
  try {
    const { payload } = await api.get({
      entity: 'equipos',
      action: 'obtenerEquiposDeClub',
      payload: { idClub: form.club_id, rama: form.rama, soloJuego: false }
    })
    categorias.value = payload || []
  } catch (err) {
    console.error('Error al cargar categorías:', err)
    categorias.value = []
    mostrarToast('No se pudieron cargar las categorías', 'danger')
  } finally {
    cargandoCategorias.value = false
  }
}

// Al cambiar club o rama, recargamos categorías y reseteamos la selección previa.
// Si venimos de "editar", no reseteamos (la selección viene de la solicitud).
watch(() => [form.club_id, form.rama], () => {
  if (cargandoDesdeEdicion.value) return
  if (form.tipo !== 'no_designar') return
  form.categorias = []
  form.todas_categorias = false
  cargarCategorias()
})

// ====================================================
//  MODAL ALTA / EDICIÓN
// ====================================================
const abrirModalNueva = () => {
  modoModal.value = 'nuevo'
  solicitudEnEdicion.value = null
  Object.assign(form, formVacio())
  filtroArbitro.value = ''
  filtroArbitroPar.value = ''
  categorias.value = []
  mostrarModal.value = true
}

const abrirModalEditar = async (solicitud) => {
  modoModal.value = 'editar'
  solicitudEnEdicion.value = solicitud
  filtroArbitro.value = ''

  filtroArbitroPar.value = ''
  cargandoDesdeEdicion.value = true
  // Modelo 1 fila = 1 solicitud: reconstruimos el form desde la fila única.
  Object.assign(form, {
    tipo: solicitud.tipo || 'no_designar',
    arbitros: solicitud.id_arbitro != null ? [solicitud.id_arbitro] : [],
    id_arbitro_par: solicitud.id_arbitro_par ?? null,
    club_id: solicitud.club_id || '',
    rama: solicitud.rama || '',
    categorias: (!solicitud.todas_categorias && solicitud.id_categoria != null) ? [solicitud.id_categoria] : [],
    todas_categorias: !!solicitud.todas_categorias,
    fecha_desde: solicitud.fecha_desde || '',
    fecha_hasta: solicitud.fecha_hasta || '',
  })

  mostrarModal.value = true
  // Solo cargamos categorías si es una solicitud por club/rama
  if (form.tipo === 'no_designar') {
    await cargarCategorias()
  }
  cargandoDesdeEdicion.value = false
}

const cerrarModal = () => {
  mostrarModal.value = false
}

const validarForm = () => {
  if (form.arbitros.length === 0) {
    mostrarToast('Seleccioná al menos un árbitro', 'danger')
    return false
  }
  if (form.tipo === 'no_designar_arbitro') {
    if (!form.id_arbitro_par) {
      mostrarToast('Seleccioná el árbitro con el que no ser designado', 'danger')
      return false
    }
    if (form.arbitros.includes(form.id_arbitro_par)) {
      mostrarToast('El árbitro a evitar no puede ser uno de los solicitantes', 'danger')
      return false
    }
  } else {
    if (!form.club_id) {
      mostrarToast('Seleccioná un club', 'danger')
      return false
    }
    if (!form.rama) {
      mostrarToast('Seleccioná una rama', 'danger')
      return false
    }
    if (!form.todas_categorias && form.categorias.length === 0) {
      mostrarToast('Seleccioná al menos una categoría o marcá TODAS', 'danger')
      return false
    }
  }
  if (!form.fecha_desde || !form.fecha_hasta) {
    mostrarToast('Completá el período de vigencia', 'danger')
    return false
  }
  if (form.fecha_hasta < form.fecha_desde) {
    mostrarToast('La fecha "Hasta" no puede ser anterior a "Desde"', 'danger')
    return false
  }
  return true
}

const seGuardo = (res) => !!res?.ok && res.payload?.success !== false

const guardarSolicitud = async () => {
  if (!validarForm()) return

  guardando.value = true
  const esEdicion = modoModal.value === 'editar'
  const esPar = form.tipo === 'no_designar_arbitro'
  const payload = {
    arbitros: form.arbitros,
    tipo: form.tipo,
    id_arbitro_par: esPar ? form.id_arbitro_par : null,
    club_id: esPar ? null : form.club_id,
    rama: esPar ? null : form.rama,
    todas_categorias: esPar ? false : form.todas_categorias,
    categorias: esPar ? [] : (form.todas_categorias ? [] : form.categorias),
    fecha_desde: form.fecha_desde,
    fecha_hasta: form.fecha_hasta,
  }
  if (esEdicion) payload.id = solicitudEnEdicion.value.id

  try {
    const res = await api.post({
      entity: 'solicitudes',
      action: esEdicion ? 'editarSolicitud' : 'crearSolicitud',
      payload
    })

    // El servidor contesta ok aunque no haya guardado: el resultado real viene en success
    if (seGuardo(res)) {
      mostrarToast(esEdicion ? 'Solicitud actualizada correctamente' : 'Solicitud guardada correctamente')
      cerrarModal()
      cargarSolicitudes()
    } else {
      mostrarToast(res?.payload?.mensaje || res?.message || 'No se pudo guardar la solicitud', 'danger')
    }
  } catch (err) {
    console.error('Error al guardar solicitud:', err)
    mostrarToast('Error al conectar con el servidor', 'danger')
  } finally {
    guardando.value = false
  }
}

// ====================================================
//  ELIMINAR
// ====================================================
const confirmarEliminar = (solicitud) => {
  notificar({
    titulo: '¿Eliminar Solicitud?',
    mensaje: 'La solicitud pasará a estado BORRADO y dejará de aplicarse.',
    tipo: 'danger',
    alConfirmar: async () => {
      const res = await api.post({
        entity: 'solicitudes',
        action: 'eliminarSolicitud',
        payload: { id: solicitud.id }
      })

      if (seGuardo(res)) {
        cargarSolicitudes()
        mostrarToast('Solicitud eliminada correctamente')
      } else {
        mostrarToast(res?.payload?.mensaje || res?.message || 'No se pudo eliminar la solicitud', 'danger')
      }
    }
  })
}

// ====================================================
//  PAGINACIÓN


// ====================================================
//  INIT
// ====================================================
onMounted(() => {
  cargarSolicitudes()
  cargarArbitros()
  cargarClubes()
})
</script>

<style scoped>
/* ====================================================
   ESTILOS GENERALES
   ==================================================== */

/* ====================================================
   TABLA SIN LÍNEAS
   ==================================================== */

</style>
