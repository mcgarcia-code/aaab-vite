<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Observaciones de los aspirantes · {{ observacionesFiltradas.length }} observaciones de partidos {{ anio ? 'en ' + anio : 'de todos los años' }}</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <select v-model="anio" class="form-select shadow-sm border-secondary-subtle fw-semibold text-uppercase text-dark control-barra" style="width: 110px;" aria-label="Año">
              <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
              <option :value="0">TODOS</option>
            </select>
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarObservaciones" />
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="excel" :cargando="generandoExcel" :disabled="!observacionesFiltradas.length" @click="exportarExcel" />
            <BotonHerramienta tipo="nuevo" texto="Nueva observación" icono="bi-plus-square" @click="abrirNueva" />
          </div>
        </div>

        <div class="bg-light p-3 border-bottom">
          <div class="row g-2">
            <div class="col-12 col-md-4"><input aria-label="Buscar aspirante, encuentro u observador" v-model="filtros.texto" class="form-control form-control-sm shadow-none" placeholder="BUSCAR ASPIRANTE, ENCUENTRO U OBSERVADOR..."></div>
            <div class="col-6 col-md-2">
              <select aria-label="Filtrar por modalidad" v-model="filtros.modalidad" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                <option value="">CURSO</option>
                <option v-for="(m, clave) in MODALIDADES_CURSO" :key="clave" :value="clave">{{ m.corta.toUpperCase() }}</option>
              </select>
            </div>
            <div class="col-6 col-md-2">
              <select v-model="filtros.tipo" class="form-select form-select-sm shadow-none text-uppercase text-dark" aria-label="Tipo">
                <option value="">TIPO</option>
                <option v-for="(t, clave) in TIPOS_OBSERVACION_CURSO" :key="clave" :value="clave">{{ t.etiqueta.toUpperCase() }}</option>
              </select>
            </div>
          </div>
        </div>

        <div class="card-body p-0 p-md-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando observaciones" />
          <template v-else>
            <PestanasSeccion v-model="pestana" :pestanas="pestanas" class="px-3 px-md-0 pt-3 pt-md-0 mb-3" />
            <div class="d-none d-md-block table-responsive planilla-scroll border rounded shadow-sm">
              <table class="table table-hover align-middle mb-0 text-nowrap" style="font-size: 0.8rem;">
                <thead class="table-light">
                  <tr>
                    <th class="py-3 ps-3 text-center text-uppercase text-muted">Acciones</th>
                    <th class="py-3 text-uppercase text-muted">Fecha</th>
                    <th class="py-3 text-uppercase text-muted">Aspirante</th>
                    <th class="py-3 text-center text-uppercase text-muted">Curso</th>
                    <th class="py-3 text-center text-uppercase text-muted">Tipo</th>
                    <th class="py-3 text-uppercase text-muted">Encuentro</th>
                    <th class="py-3 text-uppercase text-muted">Categoría</th>
                    <th class="py-3 text-uppercase text-muted">Observador</th>
                    <th class="py-3 text-center text-uppercase text-muted">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="o in paginadas" :key="o.id">
                    <td class="ps-3 text-center">
                      <div class="d-flex justify-content-center gap-1">
                        <button @click="abrirVer(o)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-success" title="Ver y revisar" aria-label="Ver y revisar">
                          <i class="bi bi-eye texto-16px"></i>
                        </button>
                        <button @click="abrirEditar(o)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-dark" title="Editar" aria-label="Editar">
                          <i class="bi bi-pencil texto-16px"></i>
                        </button>
                        <button @click="confirmarEliminar(o)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-danger" title="Borrar" aria-label="Borrar">
                          <i class="bi bi-trash texto-16px"></i>
                        </button>
                      </div>
                    </td>
                    <td class="fw-bold text-dark">{{ fechaDMA(o.fecha_partido) }}</td>
                    <td class="fw-bold text-dark text-uppercase"><button type="button" class="boton-nombre" title="Ver ficha" @click="fichaId = o.id_alumno">{{ o.apellido }}, {{ o.nombre }}</button></td>
                    <td class="text-center"><span class="badge" :class="MODALIDADES_CURSO[o.modalidad_curso]?.clase">{{ MODALIDADES_CURSO[o.modalidad_curso]?.corta }}</span></td>
                    <td class="text-center"><span class="badge" :class="claseTipo(o)">{{ etiquetaTipo(o) }}</span></td>
                    <td class="text-dark">{{ o.encuentro }}</td>
                    <td class="text-dark">{{ o.categoria || '-' }}</td>
                    <td class="text-dark">{{ o.observador || '-' }}</td>
                    <td class="text-center"><span :class="estadoDe(o).clase">{{ estadoDe(o).etiqueta }}</span></td>
                  </tr>
                  <tr v-if="!observacionesFiltradas.length">
                    <td colspan="9" class="text-center py-5 text-muted border-0">
                      <i class="bi bi-search d-block fs-1 mb-2 opacity-50"></i>
                      <span class="fw-bold">No hay observaciones para mostrar.</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="d-md-none p-3 bg-light">
              <div v-for="o in paginadas" :key="'m-' + o.id" class="card shadow-sm mb-3 border-light-subtle rounded-3">
                <div class="card-body p-3 small text-dark">
                  <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                    <button type="button" class="boton-nombre fw-bold text-uppercase" @click="fichaId = o.id_alumno">{{ o.apellido }}, {{ o.nombre }} <i class="bi bi-chevron-right small"></i></button>
                    <span class="flex-shrink-0" :class="estadoDe(o).clase">{{ estadoDe(o).etiqueta }}</span>
                  </div>
                  <div><span class="badge me-1" :class="claseTipo(o)">{{ etiquetaTipo(o) }}</span>{{ fechaDMA(o.fecha_partido) }} · {{ o.encuentro }}</div>
                  <div v-if="o.observador" class="text-muted">Observador/a: {{ o.observador }}</div>
                  <div v-if="o.categoria" class="text-muted">{{ o.categoria }}</div>
                  <div class="d-flex gap-2 mt-3">
                    <button @click="abrirVer(o)" class="btn btn-sm btn-outline-success flex-fill fw-bold"><i class="bi bi-eye me-1"></i> Ver y revisar</button>
                    <button @click="abrirEditar(o)" class="btn btn-sm btn-outline-secondary flex-fill fw-bold"><i class="bi bi-pencil me-1"></i> Editar</button>
                    <button @click="confirmarEliminar(o)" class="btn btn-sm btn-outline-danger fw-bold" aria-label="Borrar"><i class="bi bi-trash3"></i></button>
                  </div>
                </div>
              </div>
              <div v-if="!observacionesFiltradas.length" class="text-center p-4 bg-white rounded-3 shadow-sm border text-muted fw-bold">
                No hay observaciones para mostrar.
              </div>
            </div>
            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>
        </div>
      </div>
    </div>

    <ModalObservacionCurso v-model:show="mostrarModal" :observacion="seleccionada" @guardado="alGuardar" />

    <ModalBase :show="!!verObservacion" :hay-cambios="mostrarMotivoRechazo && !!motivoRechazo" mensaje-cambios="Escribiste un motivo de rechazo que todavía no guardaste. Si salís se pierde." @close="verObservacion = null" icono="visibility" colorIcono="bg-success-subtle text-success" maxWidth="720px">
      <template #header>
        <div v-if="verObservacion" class="text-center w-100">
          <span class="fw-bold fs-5 text-uppercase">{{ verObservacion.apellido }}, {{ verObservacion.nombre }}</span>
          <div class="text-muted small mt-1">{{ MODALIDADES_CURSO[verObservacion.modalidad_curso]?.etiqueta }}</div>
        </div>
      </template>
      <div v-if="verObservacion" class="text-start">
        <div class="row g-2 mb-3 small">
          <div class="col-6 col-md-3">
            <div class="dato-etiqueta">Fecha</div>
            <div class="fw-bold text-dark">{{ fechaDMA(verObservacion.fecha_partido) }}</div>
          </div>
          <div class="col-6 col-md-5">
            <div class="dato-etiqueta">Encuentro</div>
            <div class="fw-bold text-dark text-break">{{ verObservacion.encuentro }}</div>
          </div>
          <div class="col-6 col-md-4">
            <div class="dato-etiqueta">Categoría</div>
            <div class="fw-bold text-dark text-break">{{ verObservacion.categoria || '-' }}</div>
          </div>
          <div class="col-6 col-md-12">
            <div class="dato-etiqueta">Observador/a</div>
            <div class="fw-bold text-dark text-break">{{ verObservacion.observador || '-' }}</div>
          </div>
        </div>
        <div class="alert small py-2 mb-3 d-flex flex-wrap align-items-center gap-2" :class="estadoDe(verObservacion).alerta">
          <span :class="estadoDe(verObservacion).clase">{{ estadoDe(verObservacion).etiqueta }}</span>
          <span v-if="verObservacion.revisado_por">por {{ verObservacion.revisado_por }} · {{ fechaHoraDMA(verObservacion.fecha_revision) }}</span>
          <span v-else-if="(verObservacion.estado_revision || 'pendiente') === 'pendiente'">El aspirante todavía no la ve.</span>
          <div v-if="verObservacion.motivo_revision" class="w-100"><strong>Motivo:</strong> {{ verObservacion.motivo_revision }}</div>
        </div>
        <div class="d-flex flex-column gap-2">
          <template v-for="c in CAMPOS_OBSERVACION_CURSO" :key="c.clave">
            <div v-if="verObservacion[c.columna]" class="bloque-comentario">
              <div class="detalle-titulo" :class="c.clave === 'aspectosAMejorar' ? 'text-danger' : 'text-dark'"><i :class="['bi', c.icono, 'me-1']"></i>{{ c.etiqueta }}</div>
              <div class="detalle-texto">{{ verObservacion[c.columna] }}</div>
            </div>
          </template>
          <div v-if="!CAMPOS_OBSERVACION_CURSO.some(c => verObservacion[c.columna])" class="small text-muted fst-italic">Sin comentarios.</div>
        </div>

        <!-- REVISIÓN -->
        <div class="revision mt-3 p-3">
          <div class="dato-etiqueta mb-2">Revisión</div>
          <div class="d-flex flex-column flex-sm-row gap-2">
            <button type="button" class="btn btn-success fw-bold flex-fill" :disabled="revisando || verObservacion.estado_revision === 'aprobada'" @click="revisar('aprobada')">
              <i class="bi bi-check-lg me-1"></i> Aprobar
            </button>
            <button type="button" class="btn btn-outline-danger fw-bold flex-fill" :disabled="revisando || verObservacion.estado_revision === 'rechazada'" @click="mostrarMotivoRechazo = !mostrarMotivoRechazo">
              <i class="bi bi-x-lg me-1"></i> Rechazar
            </button>
            <button v-if="verObservacion.estado_revision !== 'pendiente'" type="button" class="btn btn-outline-secondary fw-bold flex-fill" :disabled="revisando" @click="revisar('pendiente')">
              <i class="bi bi-arrow-counterclockwise me-1"></i> Volver a pendiente
            </button>
          </div>
          <div v-if="mostrarMotivoRechazo" class="mt-2">
            <label for="motivo-rechazo" class="form-label small fw-bold text-dark">Motivo del rechazo *</label>
            <textarea id="motivo-rechazo" v-model.trim="motivoRechazo" rows="2" maxlength="500" class="form-control" :placeholder="verObservacion.tipo === 'amistoso' ? 'Queda guardado en la observación' : 'Se le avisa a quien hizo la observación'"></textarea>
            <button type="button" class="btn btn-danger btn-sm rounded-pill px-3 fw-bold mt-2" :disabled="revisando || motivoRechazo.length < 3" @click="revisar('rechazada')">
              <span v-if="revisando" class="spinner-border spinner-border-sm me-1"></span> Confirmar rechazo
            </button>
          </div>
        </div>
      </div>
      <template #footer="{ cerrar }">
        <button type="button" @click="editarDesdeVer" class="btn btn-outline-secondary rounded-pill px-4 fw-bold w-100 mb-2 mb-sm-0">EDITAR</button>
        <button type="button" @click="cerrar" class="btn btn-danger rounded-pill px-4 fw-bold w-100">CERRAR</button>
      </template>
    </ModalBase>

    <!-- FICHA DEL ALUMNO -->
    <FichaAlumnoCurso :id-alumno="fichaId" pestana-inicial="observaciones" @close="fichaId = null" />
  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { crearPlanillaExcel, descargarLibroExcel, pintarCabeceraExcel } from '@/composables/useExcelPlanilla'
import { usePaginacion } from '@/composables/usePaginacion'
import { ref, reactive, computed, watch, onMounted, inject } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import FichaAlumnoCurso from '@/components/panel-admin/curso-arbitros/ficha/FichaAlumnoCurso.vue'
import ModalObservacionCurso from '@/components/ModalObservacionCurso.vue'
import { CAMPOS_OBSERVACION_CURSO, ESTADOS_REVISION_OBSERVACION, TIPOS_OBSERVACION_CURSO } from '@/composables/useObservacionesCurso'
import { conAnioActual, anioActual } from '@/utils/anios'
import { fechaDMA, fechaHoraDMA } from '@/utils/fechas'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { normalizarTexto } from '@/utils/texto'

useHead({ title: 'Observaciones del Curso | AAAB' })

const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))

const anio = ref(Number(anioActual()))
const anios = computed(() => conAnioActual().map(Number))
const observaciones = ref([])
const cargando = ref(false)
const filtros = reactive({ texto: '', modalidad: '', tipo: '' })
const pestana = ref('todas')
const paginaActual = ref(1)

// Tipo de observación: encuentro de mini o partido amistoso
const etiquetaTipo = (o) => (o.tipo === 'amistoso' ? 'Amistoso' : 'Mini')
const claseTipo = (o) => (o.tipo === 'amistoso' ? 'bg-secondary' : 'bg-dark')

// Las cantidades de las pestañas acompañan a los filtros
const coincidentes = computed(() => {
  const texto = normalizarTexto(filtros.texto)
  return observaciones.value.filter(o =>
    (!filtros.modalidad || o.modalidad_curso === filtros.modalidad) &&
    (!filtros.tipo || (o.tipo || 'mini') === filtros.tipo) &&
    (!texto || normalizarTexto(`${o.apellido} ${o.nombre} ${o.encuentro} ${o.observador}`).includes(texto))
  )
})
const claveEstado = (o) => o.estado_revision || 'pendiente'
const PESTANAS = [['todas', 'Todas'], ['pendiente', 'Pendientes'], ['aprobada', 'Aprobadas'], ['rechazada', 'Rechazadas']]
const pestanas = computed(() => PESTANAS.map(([clave, etiqueta]) => ({
  clave, etiqueta, cantidad: clave === 'todas' ? coincidentes.value.length : coincidentes.value.filter(o => claveEstado(o) === clave).length
})))
const observacionesFiltradas = computed(() => (pestana.value === 'todas' ? coincidentes.value : coincidentes.value.filter(o => claveEstado(o) === pestana.value)))
const { totalPaginas, paginados: paginadas } = usePaginacion(observacionesFiltradas, 25, paginaActual)

const hayFiltros = computed(() => !!(filtros.texto.trim() || filtros.modalidad || filtros.tipo) || pestana.value !== 'todas' || anio.value !== Number(anioActual()))
const limpiarFiltros = () => {
  Object.assign(filtros, { texto: '', modalidad: '', tipo: '' })
  pestana.value = 'todas'
  anio.value = Number(anioActual())
}
watch([filtros, pestana, anio], () => { paginaActual.value = 1 })

// Baja lo que se está viendo (año, pestaña y filtros)
const generandoExcel = ref(false)
const exportarExcel = async () => {
  generandoExcel.value = true
  try {
    const { libro, hoja } = await crearPlanillaExcel('Observaciones')
    hoja.columns = [
      ['Aspirante', 30], ['Curso', 14], ['Fecha', 13], ['Tipo', 12], ['Encuentro', 36], ['Categoría', 18], ['Observador', 28], ['Estado', 14], ['Motivo de la revisión', 34],
      ...CAMPOS_OBSERVACION_CURSO.map(c => [c.etiqueta, 40])
    ].map(([header, width]) => ({ header, key: header, width }))
    observacionesFiltradas.value.forEach(o => hoja.addRow([
      `${o.apellido}, ${o.nombre}`, MODALIDADES_CURSO[o.modalidad_curso]?.corta, fechaDMA(o.fecha_partido), etiquetaTipo(o), o.encuentro, o.categoria, o.observador,
      estadoDe(o).etiqueta, o.motivo_revision, ...CAMPOS_OBSERVACION_CURSO.map(c => o[c.columna])
    ]))
    pintarCabeceraExcel(hoja, 30)
    await descargarLibroExcel(libro, 'Observaciones_Curso.xlsx')
  } catch (e) {
    console.error('exportarExcel:', e)
    toast({ titulo: 'Error', mensaje: 'No se pudo generar el Excel.', tipo: 'danger' })
  } finally {
    generandoExcel.value = false
  }
}
// Ficha del alumno abierta (id del legajo del curso)
const fichaId = ref(null)
const estadoDe = (o) => ESTADOS_REVISION_OBSERVACION[o?.estado_revision] || ESTADOS_REVISION_OBSERVACION.pendiente

const cargarObservaciones = async () => {
  cargando.value = true
  try {
    const res = await api.get({ entity: 'observaciones_curso_arbitro', action: 'obtenerObservacionesCursoAdmin', payload: { anio: anio.value || 'todos' } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar las observaciones')
    observaciones.value = res.payload || []
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    cargando.value = false
  }
}

watch(anio, cargarObservaciones)

// ─── Alta / edición ──────────────────────────────────────────────
const mostrarModal = ref(false)
const verObservacion = ref(null)
const revisando = ref(false)
const mostrarMotivoRechazo = ref(false)
const motivoRechazo = ref('')

const abrirVer = (o) => {
  verObservacion.value = o
  mostrarMotivoRechazo.value = false
  motivoRechazo.value = ''
}

const revisar = async (estado) => {
  const o = verObservacion.value
  revisando.value = true
  try {
    const res = await api.post({
      entity: 'observaciones_curso_arbitro',
      action: 'revisarObservacionCurso',
      payload: { id: o.id, estado, motivo: estado === 'rechazada' ? motivoRechazo.value : '' },
    })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo guardar la revisión')
    const mensajes = {
      aprobada: 'La observación quedó aprobada y el aspirante ya la ve.',
      rechazada: o.tipo === 'amistoso' ? 'La observación quedó rechazada.' : 'La observación quedó rechazada y se avisó a quien la hizo.',
      pendiente: 'La observación volvió a pendiente.',
    }
    toast({ titulo: 'Revisión guardada', mensaje: mensajes[estado], tipo: 'success' })
    verObservacion.value = null
    await cargarObservaciones()
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    revisando.value = false
  }
}

const editarDesdeVer = () => {
  const o = verObservacion.value
  verObservacion.value = null
  abrirEditar(o)
}
const seleccionada = ref(null)

const abrirNueva = () => {
  seleccionada.value = null
  mostrarModal.value = true
}

const abrirEditar = (o) => {
  seleccionada.value = o
  mostrarModal.value = true
}

const alGuardar = async (f) => {
  const anioObs = Number(String(f.fechaPartido).substring(0, 4))
  if (anio.value && anioObs !== anio.value) anio.value = anioObs
  else await cargarObservaciones()
}

const confirmarEliminar = (o) => {
  notificar({
    titulo: '¿Borrar observación?',
    mensaje: `${o.apellido}, ${o.nombre} · ${o.encuentro} (${fechaDMA(o.fecha_partido)}).`,
    tipo: 'danger',
    alConfirmar: async () => {
      try {
        const res = await api.post({ entity: 'observaciones_curso_arbitro', action: 'eliminarObservacionCurso', payload: { id: o.id } })
        if (!res?.ok) throw new Error(res?.message || 'No se pudo borrar la observación')
        toast({ titulo: 'Borrada', mensaje: 'La observación se borró.', tipo: 'success' })
        await cargarObservaciones()
      } catch (e) {
        notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
      }
    },
  })
}

const route = useRoute()
onMounted(() => {
  // Desde el pendiente del Inicio: lo pendiente de cualquier año (el contador cuenta todos los años)
  if (route.query.pendientes) {
    anio.value = 0
    pestana.value = 'pendiente'
  }
  cargarObservaciones()
})
</script>

<style scoped src="@/assets/css/panel-admin-curso.css"></style>
<style scoped>
/* Nombre del alumno: abre su ficha */
.boton-nombre { background: none; border: none; padding: 0; color: inherit; font: inherit; text-transform: inherit; text-align: left; cursor: pointer; }
.boton-nombre:hover { text-decoration: underline; }


.dato-etiqueta { font-size: 0.65rem; font-weight: 800; color: var(--o-texto-suave, #64748b); text-transform: uppercase; }
.revision { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; background: var(--o-superficie, #f8fafc); }
.bloque-comentario { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; padding: 10px 12px; }
.detalle-titulo { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; margin-bottom: 4px; }
.detalle-texto { white-space: pre-wrap; font-size: 0.9rem; color: var(--o-texto, #1e293b); overflow-wrap: anywhere; }

</style>
