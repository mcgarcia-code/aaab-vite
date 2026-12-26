<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">

    <div class="card shadow border-0 mb-4 w-100 mx-auto radio-12 overflow-hidden">

      <!-- ENCABEZADO -->
      <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
        <p class="seccion-descripcion">Observaciones del curso de árbitros · Total: {{ observacionesFiltradas.length }} {{ observacionesFiltradas.length === 1 ? 'observación' : 'observaciones' }}</p>

        <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
          <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />

          <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />

          <BotonHerramienta tipo="nuevo" texto="Nueva observación" @click="abrirNueva" />
        </div>
      </div>

      <div class="card-body bg-white p-3">

        <!-- SPINNER DE CARGA -->
        <EstadoCargando v-if="cargando" texto="Cargando observaciones" />
        <EstadoError v-else-if="errorCarga" @reintentar="cargar" />

        <template v-else>
          <div class="barra-filtros mb-3">
            <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por aspirante, categoría o encuentro" aria-label="Buscar por aspirante, categoría o encuentro">
            <select v-model="anio" class="form-select campo-filtro shadow-none" aria-label="Filtrar por año">
              <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
            </select>
          </div>

          <PestanasSeccion v-model="estado" :pestanas="pestanas" class="mb-3" />

          <ListaRegistros :filas="observacionesPaginadas" :columnas="COLUMNAS" :vacio="observaciones.length ? 'No hay observaciones con esos filtros' : 'No cargaste observaciones del curso este año'">
            <template #aspirante="{ fila: obs }">
              <div class="fw-bold">{{ obs.apellido }}, {{ obs.nombre }}</div>
              <div class="text-muted small">{{ [fechaArg(obs.fecha_partido), MODALIDADES_CURSO[obs.modalidad_curso]?.etiqueta].filter(Boolean).join(' · ') }}</div>
            </template>
            <template #encuentro="{ fila: obs }">
              <div class="fw-semibold">{{ obs.encuentro }}</div>
              <div class="text-muted small">{{ obs.categoria || '-' }}</div>
            </template>
            <template #estado="{ fila: obs }">
              <span :class="estadoDe(obs).clase">{{ estadoDe(obs).etiqueta }}</span>
              <i v-if="obs.motivo_revision" class="bi bi-chat-left-text text-muted ms-1" title="Tiene comentarios de la revisión" role="img" aria-label="Tiene comentarios de la revisión"></i>
            </template>
            <template #acciones="{ fila: obs }">
              <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver la observación de ${obs.nombre} ${obs.apellido}`" @click="detalle = obs">Ver</button>
              <template v-if="esPendiente(obs)">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Editar la observación de ${obs.nombre} ${obs.apellido}`" @click="abrirEditar(obs)">Editar</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger px-3 solo-icono" title="Borrar" :aria-label="`Borrar la observación de ${obs.nombre} ${obs.apellido}`" @click="confirmarEliminar(obs)"><i class="bi bi-trash" aria-hidden="true"></i></button>
              </template>
            </template>
          </ListaRegistros>

          <!-- PAGINACIÓN -->
          <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
        </template>
      </div>
    </div>

    <!-- MODAL: VER DETALLE -->
    <ModalBase :show="!!detalle" @close="detalle = null" titulo="Detalle de la Observación" icono="visibility" colorIcono="bg-secondary text-white" maxWidth="800px">
      <div v-if="detalle" class="text-start">
        <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div>
            <p class="m-0 fw-bold small text-dark">Observación #{{ detalle.id }}</p>
            <p class="m-0 text-muted small">{{ fechaArg(detalle.fecha_partido) }} — Curso de Árbitros</p>
          </div>
          <span class="align-self-center" :class="estadoDe(detalle).clase">{{ estadoDe(detalle).etiqueta }}</span>
        </div>

        <div class="bg-light p-3 rounded border mb-3 border-secondary-subtle">
          <p class="m-0 small text-dark"><strong class="text-muted">Aspirante:</strong> {{ detalle.apellido }}, {{ detalle.nombre }} ({{ MODALIDADES_CURSO[detalle.modalidad_curso]?.etiqueta }})</p>
          <p class="m-0 small text-dark mt-1"><strong class="text-muted">Observador:</strong> {{ detalle.observador || '-' }}</p>
          <p class="m-0 small text-dark mt-1"><strong class="text-muted">Categoría:</strong> {{ detalle.categoria || '-' }}</p>
          <p class="m-0 small text-dark mt-1"><strong class="text-muted">Encuentro:</strong> {{ detalle.encuentro }}</p>
          <FechasObservacion class="mt-1" :cargada="detalle.cargada_el" :aprobada="detalle.fecha_revision" :estado="detalle.estado_revision" />
        </div>

        <!-- Comentario de la revisión -->
        <div v-if="detalle.motivo_revision" class="alert py-2 px-3 small mb-3" :class="estadoDe(detalle).alerta">
          <div class="fw-bold mb-1"><i class="bi bi-chat-left-text me-1"></i>{{ detalle.estado_revision === 'rechazada' ? 'Motivo de rechazo' : 'Comentarios de la revisión' }}</div>
          <div class="texto-pre-line">{{ detalle.motivo_revision }}</div>
        </div>

        <!-- Comentarios -->
        <div class="border rounded p-3">
          <h6 class="fw-bold text-dark small text-uppercase mb-3 d-flex align-items-center gap-1">
            <i class="bi bi-chat-left-text"></i> Comentarios
          </h6>
          <template v-for="c in CAMPOS_OBSERVACION_CURSO" :key="c.clave">
            <div v-if="detalle[c.columna]" class="mb-3">
              <div class="fw-bold small" :class="c.clave === 'aspectosAMejorar' ? 'text-danger' : 'text-dark'">{{ c.etiqueta }}</div>
              <div class="small text-muted texto-pre-line">{{ detalle[c.columna] }}</div>
            </div>
          </template>
          <div v-if="!CAMPOS_OBSERVACION_CURSO.some(c => detalle[c.columna])" class="text-center py-3 text-muted small">
            Esta observación no tiene comentarios cargados.
          </div>
        </div>

        <!-- Acciones (dentro del cuerpo para que se vean también en mobile) -->
        <div class="d-flex flex-column flex-sm-row gap-2 mt-4">
          <button v-if="esPendiente(detalle)" @click="editarDesdeDetalle" class="btn btn-danger rounded-pill px-4 fw-bold order-1 order-sm-2 flex-sm-grow-1">Editar</button>
          <button @click="detalle = null" class="btn btn-light border rounded-pill px-4 fw-bold order-2 order-sm-1 flex-sm-grow-1">Cerrar</button>
        </div>
      </div>
    </ModalBase>

    <ModalObservacionCurso v-model:show="mostrarModal" :observacion="seleccionada" es-observador @guardado="alGuardar" />
  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, computed, watch, onMounted, inject } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { pestanasPorEstado } from '@/utils/filtros'
import { usePaginacion } from '@/composables/usePaginacion'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import ModalObservacionCurso from '@/components/ModalObservacionCurso.vue'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { CAMPOS_OBSERVACION_CURSO, ESTADOS_REVISION_OBSERVACION } from '@/composables/useObservacionesCurso'
import { conAnioActual, anioActual } from '@/utils/anios'
import FechasObservacion from '@/components/observaciones/FechasObservacion.vue'
import { fechaArg } from '@/utils/fechas'
import { coincideEnTexto } from '@/utils/texto'

useHead({ title: 'Observaciones del Curso | AAAB' })

const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))

const anio = ref(Number(anioActual()))
const anios = computed(() => conAnioActual().map(Number))
const observaciones = ref([])
const cargando = ref(false)
const errorCarga = ref(false)
const busqueda = ref('')
const detalle = ref(null)
const mostrarModal = ref(false)
const seleccionada = ref(null)

// Solo se pueden editar o borrar mientras están pendientes de revisión
const estadoDe = (o) => ESTADOS_REVISION_OBSERVACION[o?.estado_revision] || ESTADOS_REVISION_OBSERVACION.pendiente
const esPendiente = (o) => (o?.estado_revision || 'pendiente') === 'pendiente'


const COLUMNAS = [{ clave: 'aspirante', titulo: 'Aspirante' }, { clave: 'encuentro', titulo: 'Encuentro' }]
const ESTADOS = [{ clave: 'pendiente', etiqueta: 'Pendientes' }, { clave: 'aprobada', etiqueta: 'Aprobadas' }, { clave: 'rechazada', etiqueta: 'Rechazadas' }]
const estado = ref('')
const enEstado = (o, clave) => (o.estado_revision || 'pendiente') === clave
const observacionesBuscadas = computed(() => observaciones.value.filter(o =>
  coincideEnTexto([o.apellido, o.nombre, o.categoria, o.encuentro, fechaArg(o.fecha_partido)], busqueda.value)
))
const pestanas = computed(() => pestanasPorEstado(ESTADOS, observacionesBuscadas.value, enEstado, estado.value))
const observacionesFiltradas = computed(() => observacionesBuscadas.value.filter(o => !estado.value || enEstado(o, estado.value)))

const hayFiltros = computed(() => !!busqueda.value.trim() || !!estado.value || anio.value !== Number(anioActual()))
const limpiarFiltros = () => {
  busqueda.value = ''
  estado.value = ''
  anio.value = Number(anioActual())
}

// Paginación
const paginaActual = ref(1)
const registrosPorPagina = 10
const { totalPaginas, paginados: observacionesPaginadas } = usePaginacion(observacionesFiltradas, registrosPorPagina, paginaActual)
watch([busqueda, estado], () => { paginaActual.value = 1 })

const cargar = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({ entity: 'observaciones_curso_arbitro', action: 'obtenerMisObservacionesRealizadasCurso', payload: { anio: anio.value } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar tus observaciones')
    observaciones.value = res.payload || []
    paginaActual.value = 1
  } catch {
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

watch(anio, cargar)

const abrirNueva = () => {
  seleccionada.value = null
  mostrarModal.value = true
}

const abrirEditar = (o) => {
  seleccionada.value = o
  mostrarModal.value = true
}

const editarDesdeDetalle = () => {
  const o = detalle.value
  detalle.value = null
  abrirEditar(o)
}

const alGuardar = async (f) => {
  const anioObs = Number(String(f.fechaPartido).substring(0, 4))
  if (anioObs !== anio.value) anio.value = anioObs
  else await cargar()
}

const confirmarEliminar = (o) => {
  notificar({
    titulo: '¿Borrar observación?',
    mensaje: `${o.apellido}, ${o.nombre} · ${o.encuentro} (${fechaArg(o.fecha_partido)}).`,
    tipo: 'danger',
    alConfirmar: async () => {
      try {
        const res = await api.post({ entity: 'observaciones_curso_arbitro', action: 'eliminarObservacionCurso', payload: { id: o.id } })
        if (!res?.ok) throw new Error(res?.message || 'No se pudo borrar la observación')
        toast({ titulo: 'Borrada', mensaje: 'La observación se borró.', tipo: 'success' })
        await cargar()
      } catch (e) {
        toast({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
      }
    },
  })
}

onMounted(cargar)
</script>
