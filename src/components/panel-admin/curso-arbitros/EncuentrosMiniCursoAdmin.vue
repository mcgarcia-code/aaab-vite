<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Convocatoria y asistencia · {{ fechas.length }} {{ fechas.length === 1 ? 'fecha' : 'fechas' }} · {{ encuentros.length }} sedes en {{ anio }} · solo para alumnos del curso anual</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <select v-model="anio" class="form-select shadow-sm border-secondary-subtle fw-semibold text-dark control-barra" style="width: 110px;" aria-label="Año">
              <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
            </select>
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
            <BotonHerramienta tipo="nuevo" texto="Nueva fecha" icono="bi-plus-square" @click="abrirModalFecha(null)" />
          </div>
        </div>

        <!-- Pestañas del grupo (Alumnos / Clases y mini) -->
        <PestanasGrupo />

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando encuentros de mini" />
          <div v-else-if="!fechas.length" class="text-center py-5 text-muted">
            <i class="bi bi-calendar-x d-block fs-1 mb-2 opacity-50"></i>
            <span class="fw-bold d-block">Todavía no hay fechas de mini en {{ anio }}.</span>
            <button type="button" class="btn btn-danger rounded-pill btn-sm fw-bold mt-3" @click="abrirModalFecha(null)"><i class="bi bi-calendar-plus me-1"></i> Programar una fecha</button>
          </div>

          <!-- FECHAS -->
          <div v-else-if="!fechaActual" class="row g-3">
            <div v-if="fechasSinMarcar.length" class="col-12">
              <div class="alert alert-warning py-2 px-3 small mb-0" role="status">
                <i class="bi bi-exclamation-triangle-fill me-1" aria-hidden="true"></i>
                <strong>{{ fechasSinMarcar.length === 1 ? 'Hay 1 fecha pasada' : `Hay ${fechasSinMarcar.length} fechas pasadas` }} con asistencia sin marcar:</strong>
                <button v-for="f in fechasSinMarcar" :key="f.fecha" type="button" class="btn btn-sm btn-light border rounded-pill fw-bold ms-2 my-1" @click="fechaSeleccionada = f.fecha">{{ fechaArg(f.fecha) }} · {{ f.sinMarcar }} sin marcar</button>
              </div>
            </div>
            <div v-for="f in fechas" :key="f.fecha" class="col-12 col-md-6 col-xl-4">
              <button type="button" class="tarjeta tarjeta-fecha border rounded-3 p-3 h-100 w-100 text-start d-flex flex-column" :class="{ 'fecha-pasada': f.pasada, 'falta-asistencia': f.pasada && f.sinMarcar }" @click="fechaSeleccionada = f.fecha">
                <div class="d-flex justify-content-between align-items-start gap-2 w-100">
                  <div class="min-w-0">
                    <div class="fw-bold text-dark">{{ fechaLargaClase(f.fecha) }}</div>
                    <div class="small text-muted">{{ f.pasada ? 'Fecha pasada' : 'Próxima' }}</div>
                  </div>
                  <span class="badge bg-danger flex-shrink-0">{{ f.encuentros.length }} {{ f.encuentros.length === 1 ? 'sede' : 'sedes' }}</span>
                </div>
                <div v-if="!f.encuentros.length" class="small text-muted fst-italic mt-2">Sin sedes todavía</div>
                <div v-else class="small text-muted mt-2 text-truncate w-100">{{ f.encuentros.map(e => e.titulo).join(' · ') }}</div>
                <div v-if="f.encuentros.length" class="small mt-2">
                  <span class="estado-pill estado-gris me-1">{{ f.convocados }} convocados</span>
                  <span class="estado-pill estado-verde me-1">{{ f.presentes }} presentes</span>
                  <span class="estado-pill estado-naranja me-1">{{ f.ausentes }} ausentes</span>
                  <span v-if="f.sinMarcar" class="estado-pill" :class="f.pasada ? 'estado-ambar' : 'estado-gris'">{{ f.sinMarcar }} sin marcar</span>
                </div>
                <div class="small fw-bold text-danger mt-auto pt-3">{{ f.encuentros.length ? 'Ver sedes' : 'Agregar sedes' }} <i class="bi bi-chevron-right"></i></div>
              </button>
            </div>
          </div>

          <!-- SEDES DE LA FECHA -->
          <template v-else>
            <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
              <div class="d-flex align-items-center gap-2 min-w-0">
                <button type="button" class="btn btn-light border btn-sm fw-bold flex-shrink-0" @click="fechaSeleccionada = null" aria-label="Volver a las fechas">
                  <i class="bi bi-chevron-left"></i> Fechas
                </button>
                <div class="min-w-0">
                  <div class="fw-bold text-dark text-break">{{ fechaLargaClase(fechaActual.fecha) }}</div>
                  <div class="small text-muted">{{ fechaActual.encuentros.length }} {{ fechaActual.encuentros.length === 1 ? 'sede' : 'sedes' }} · {{ fechaActual.convocados }} convocados</div>
                </div>
              </div>
              <div class="d-flex flex-wrap gap-2 flex-shrink-0">
                <button v-if="fechaActual.id" type="button" class="btn btn-light border btn-sm fw-bold" @click="abrirModalFecha(fechaActual)" title="Cambiar la fecha">
                  <i class="bi bi-calendar-event me-1"></i> Cambiar fecha
                </button>
                <button v-if="fechaActual.id && !fechaActual.encuentros.length" type="button" class="btn btn-outline-danger btn-sm fw-bold" @click="confirmarEliminarFecha(fechaActual)" aria-label="Borrar fecha">
                  <i class="bi bi-trash3"></i>
                </button>
                <button type="button" class="btn btn-danger rounded-pill btn-sm fw-bold shadow-sm" @click="abrirNuevo(fechaActual.fecha)">
                  <i class="bi bi-plus-lg me-1"></i> Agregar sede
                </button>
              </div>
            </div>
            <EstadoVacio v-if="!fechaActual.encuentros.length" icono="bi-geo-alt" titulo="Esta fecha todavía no tiene sedes. Agregá la primera" />
            <div v-else class="row g-3">
              <div v-for="e in fechaActual.encuentros" :key="e.id" class="col-12 col-md-6 col-xl-4">
                <div class="tarjeta border rounded-3 p-3 h-100 d-flex flex-column">
                  <div class="fw-bold text-dark">{{ e.titulo }}</div>
                  <div v-if="e.hora" class="small text-muted"><i class="bi bi-clock me-1"></i>{{ e.hora }} hs</div>
                  <div v-if="e.docentes?.length" class="small text-dark mt-1"><i class="bi bi-person-video3 me-1"></i><strong>Profesor a cargo:</strong> {{ e.docentes.map(d => d.nombre).join(' · ') }}</div>
                  <div class="small mt-2">
                    <span class="estado-pill estado-gris me-1">{{ e.aspirantes.length }} convocados</span>
                    <span class="estado-pill estado-verde me-1">{{ contar(e, 'presente') }} presentes</span>
                    <span class="estado-pill estado-naranja me-1">{{ contar(e, 'ausente') }} ausentes</span>
                    <span v-if="contar(e, null)" class="estado-pill" :class="e.fecha < hoy ? 'estado-ambar' : 'estado-gris'">{{ contar(e, null) }} sin marcar</span>
                  </div>
                  <div class="d-flex flex-wrap gap-2 mt-auto pt-3">
                    <button @click="abrirAsistencia(e)" :disabled="esEncuentroFuturo(e)" class="btn btn-sm btn-outline-success flex-fill fw-bold" :title="esEncuentroFuturo(e) ? 'La asistencia se toma desde el día del encuentro' : undefined"><i class="bi bi-person-check me-1"></i> Asistencia</button>
                    <button @click="abrirEditar(e)" class="btn btn-sm btn-outline-secondary flex-fill fw-bold"><i class="bi bi-pencil me-1"></i> Editar</button>
                    <button @click="confirmarEliminar(e)" class="btn btn-sm btn-outline-danger fw-bold" aria-label="Borrar encuentro"><i class="bi bi-trash3"></i></button>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- FECHA -->
    <ModalBase :show="mostrarModalFecha" @close="mostrarModalFecha = false" icono="calendar_month" colorIcono="bg-danger-subtle text-danger" maxWidth="420px">
      <template #header>
        <span class="fw-bold fs-5">{{ formFecha.id ? 'Cambiar fecha' : 'Nueva fecha de mini' }}</span>
      </template>
      <form id="formFechaMini" class="text-start" novalidate @submit.prevent="guardarFecha">
        <label for="mini-nueva-fecha" class="form-label small fw-bold text-dark">Fecha *</label>
        <input id="mini-nueva-fecha" v-model="formFecha.fecha" type="date" class="form-control" :class="{ 'is-invalid': intentoFecha && !formFecha.fecha }">
        <div v-if="formFecha.id" class="form-text">Las sedes de esta fecha pasan a la nueva y se avisa a los convocados.</div>
        <div v-else class="form-text">Después entrás a la fecha y agregás las sedes.</div>
      </form>
      <template #footer>
        <button type="button" @click="mostrarModalFecha = false" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="submit" form="formFechaMini" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardandoFecha">
          <span v-if="guardandoFecha" class="spinner-border spinner-border-sm me-1"></span>
          Guardar
        </button>
      </template>
    </ModalBase>

    <!-- ALTA / EDICIÓN -->
    <ModalBase :show="mostrarModal" :hay-cambios="hayCambios" @close="mostrarModal = false" :icono="form.id ? 'edit_calendar' : 'event'" colorIcono="bg-danger-subtle text-danger" maxWidth="680px">
      <template #header>
        <span class="fw-bold fs-5">{{ form.id ? 'Editar sede de mini' : 'Nueva sede de mini' }}</span>
      </template>
      <form id="formEncuentroMini" class="text-start" novalidate @submit.prevent="guardar">
        <div class="row g-3">
          <div class="col-12">
            <label for="mini-titulo" class="form-label small fw-bold text-dark">Sede *</label>
            <input id="mini-titulo" v-model.trim="form.titulo" type="text" maxlength="150" class="form-control" :class="{ 'is-invalid': intento && !form.titulo }" placeholder="Ej: Club Atlético Ejemplo">
          </div>
          <div class="col-7">
            <span class="form-label small fw-bold text-dark d-block">Fecha</span>
            <div class="form-control bg-light text-dark">{{ form.fecha ? fechaLargaClase(form.fecha) : '—' }}</div>
          </div>
          <div class="col-5">
            <label for="mini-hora" class="form-label small fw-bold text-dark">Hora</label>
            <input id="mini-hora" v-model="form.hora" type="time" class="form-control">
          </div>
          <div class="col-12">
            <label for="mini-docentes" class="form-label small fw-bold text-dark">Profesor a cargo</label>
            <SelectorArbitros id="mini-docentes" v-model="form.docentes" />
          </div>
          <div class="col-12">
            <label for="mini-obs" class="form-label small fw-bold text-dark">Observaciones</label>
            <textarea id="mini-obs" v-model.trim="form.observaciones" rows="2" maxlength="2000" class="form-control" aria-describedby="mini-obs-ayuda"></textarea>
            <div id="mini-obs-ayuda" class="form-text">Las ven los alumnos convocados en su panel.</div>
          </div>
          <div class="col-12">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="form-label small fw-bold text-dark m-0">Alumnos convocados * <span class="text-muted fw-normal">({{ form.aspirantes.length }} seleccionados)</span></span>
              <div class="d-flex gap-2">
                <template v-if="aniosParaElegir.length > 1">
                  <button v-for="a in aniosParaElegir" :key="a" type="button" class="btn btn-link btn-sm p-0 fw-bold" @click="elegirAnio(a)">Curso {{ a }}</button>
                </template>
                <button v-else type="button" class="btn btn-link btn-sm p-0 fw-bold" @click="form.aspirantes = aspirantesParaElegir.map(a => a.id)">Todos</button>
                <button type="button" class="btn btn-link btn-sm p-0 fw-bold text-secondary" @click="form.aspirantes = []">Ninguno</button>
              </div>
            </div>
            <div v-if="cargandoAspirantes" class="text-center py-3"><span class="spinner-border spinner-border-sm text-danger"></span></div>
            <div v-else-if="!aspirantesParaElegir.length" class="small text-muted fst-italic">No hay alumnos regulares del curso anual de {{ anioFormulario - 1 }} ni de {{ anioFormulario }}.</div>
            <div v-else class="lista-aspirantes border rounded-3 p-2" :class="{ 'border-danger': intento && !form.aspirantes.length }">
              <div v-for="a in aspirantesParaElegir" :key="a.id" class="form-check m-0 py-1">
                <input :id="'mini-asp-' + a.id" v-model="form.aspirantes" class="form-check-input" type="checkbox" :value="a.id">
                <label class="form-check-label small text-uppercase" :for="'mini-asp-' + a.id">{{ a.apellido }}, {{ a.nombre }}</label>
                <span v-if="a.anio_curso && (aniosParaElegir.length > 1 || a.anio_curso !== anioFormulario)" class="badge bg-light text-dark border ms-1">Curso {{ a.anio_curso }}</span>
                <span v-if="otraSedeDe(a.id)" class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle ms-1 text-wrap">Ya en {{ otraSedeDe(a.id) }}</span>
              </div>
            </div>
            <div class="form-text">A los nuevos convocados les llega una notificación en su panel.</div>
          </div>
        </div>
      </form>
      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="submit" form="formEncuentroMini" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
          Guardar
        </button>
      </template>
    </ModalBase>

    <!-- ASISTENCIA -->
    <ModalAsistenciaCurso
      :show="!!encuentroAsistencia"
      :subtitulo="encuentroAsistencia ? `${fechaLargaClase(encuentroAsistencia.fecha)} · ${encuentroAsistencia.titulo}` : ''"
      :alumnos="filasAsistencia"
      :guardando="guardandoAsistencia"
      mensaje-vacio="No hay alumnos convocados a este encuentro."
      @close="encuentroAsistencia = null"
      @guardar="guardarAsistencia"
    />
  </div>
</template>

<script setup>
import PestanasGrupo from '@/components/comunes/PestanasGrupo.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, computed, watch, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import SelectorArbitros from '@/components/SelectorArbitros.vue'
import ModalAsistenciaCurso from '@/components/panel-admin/curso-arbitros/ModalAsistenciaCurso.vue'
import { conAnioActual, anioActual } from '@/utils/anios'
import { fechaArg } from '@/utils/fechas'
import { fechaLargaClase, hoyIso } from '@/composables/useCronogramaCurso'

useHead({ title: 'Encuentros de Mini | AAAB' })

const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))

const anio = ref(Number(anioActual()))
const anios = computed(() => conAnioActual([String(Number(anioActual()) + 1)]).map(Number))
const encuentros = ref([])
const fechasProgramadas = ref([])
const cargando = ref(false)

const contar = (e, valor) => e.aspirantes.filter(a => a.asistencia === valor).length

// ─── Agrupado por fecha ──────────────────────────────────────────
const hoy = new Date().toLocaleDateString('sv-SE')
const fechaSeleccionada = ref(null)

// Fechas programadas (aunque no tengan sedes) con sus sedes
const fechas = computed(() => {
  const mapa = {}
  const ids = {}
  fechasProgramadas.value.forEach(f => {
    mapa[f.fecha] = []
    ids[f.fecha] = f.id
  })
  encuentros.value.forEach(e => {
    if (!mapa[e.fecha]) mapa[e.fecha] = []
    mapa[e.fecha].push(e)
  })
  return Object.keys(mapa)
    .sort((a, b) => b.localeCompare(a))
    .map(fecha => {
      const sedes = mapa[fecha].sort((a, b) => `${a.hora || ''} ${a.titulo}`.localeCompare(`${b.hora || ''} ${b.titulo}`))
      const aspirantes = sedes.flatMap(e => e.aspirantes)
      return {
        id: ids[fecha] || null,
        fecha,
        pasada: fecha < hoy,
        encuentros: sedes,
        convocados: aspirantes.length,
        presentes: aspirantes.filter(a => a.asistencia === 'presente').length,
        ausentes: aspirantes.filter(a => a.asistencia === 'ausente').length,
        sinMarcar: aspirantes.filter(a => a.asistencia === null).length,
      }
    })
})

const fechasSinMarcar = computed(() => fechas.value.filter(f => f.pasada && f.sinMarcar))

const fechaActual = computed(() => fechas.value.find(f => f.fecha === fechaSeleccionada.value) || null)

// Al cambiar de año se vuelve a la lista, salvo que la fecha elegida sea de ese año
watch(anio, (a) => {
  if (String(fechaSeleccionada.value || '').substring(0, 4) !== String(a)) fechaSeleccionada.value = null
})

const cargar = async () => {
  cargando.value = true
  try {
    const [resFechas, res] = await Promise.all([
      api.get({ entity: 'mini_curso_arbitro', action: 'obtenerFechasMiniCurso', payload: { anio: anio.value } }),
      api.get({ entity: 'mini_curso_arbitro', action: 'obtenerEncuentrosMiniCurso', payload: { anio: anio.value } }),
    ])
    if (!resFechas?.ok) throw new Error(resFechas?.message || 'No se pudieron cargar las fechas')
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar los encuentros')
    fechasProgramadas.value = resFechas.payload || []
    encuentros.value = res.payload || []
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    cargando.value = false
  }
}

watch(anio, cargar)

// ─── Fecha (primero se programa la fecha, después se agregan las sedes) ──
const mostrarModalFecha = ref(false)
const formFecha = ref({ id: null, fecha: '' })
const intentoFecha = ref(false)
const guardandoFecha = ref(false)

const abrirModalFecha = (f) => {
  formFecha.value = { id: f?.id || null, fecha: f?.fecha || '' }
  intentoFecha.value = false
  mostrarModalFecha.value = true
}

const guardarFecha = async () => {
  intentoFecha.value = true
  const { id, fecha } = formFecha.value
  if (!fecha) {
    notificar({ titulo: 'Falta la fecha', mensaje: 'Elegí la fecha del encuentro de mini.', tipo: 'danger' })
    return
  }
  if (fechasProgramadas.value.some(f => f.fecha === fecha && f.id !== id)) {
    notificar({ titulo: 'Fecha repetida', mensaje: `El ${fechaLargaClase(fecha)} ya está programado.`, tipo: 'danger' })
    return
  }
  guardandoFecha.value = true
  try {
    const res = await api.post({ entity: 'mini_curso_arbitro', action: 'guardarFechaMiniCurso', payload: { id, fecha } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo guardar la fecha')
    toast({ titulo: 'Guardado', mensaje: id ? 'La fecha se cambió.' : 'La fecha se programó. Ahora agregá las sedes.', tipo: 'success' })
    mostrarModalFecha.value = false
    fechaSeleccionada.value = fecha
    const anioFecha = Number(fecha.substring(0, 4))
    if (anioFecha !== anio.value) anio.value = anioFecha
    else await cargar()
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    guardandoFecha.value = false
  }
}

const confirmarEliminarFecha = (f) => {
  notificar({
    titulo: '¿Borrar fecha?',
    mensaje: `${fechaLargaClase(f.fecha)}. No tiene sedes cargadas.`,
    tipo: 'danger',
    alConfirmar: async () => {
      try {
        const res = await api.post({ entity: 'mini_curso_arbitro', action: 'eliminarFechaMiniCurso', payload: { id: f.id } })
        if (!res?.ok) throw new Error(res?.message || 'No se pudo borrar la fecha')
        toast({ titulo: 'Borrado', mensaje: 'La fecha se borró.', tipo: 'success' })
        fechaSeleccionada.value = null
        await cargar()
      } catch (err) {
        notificar({ titulo: 'Error', mensaje: err.message, tipo: 'danger' })
      }
    },
  })
}

// ─── Alta / edición ──────────────────────────────────────────────
// Los encuentros de mini son a las 10:30 salvo que se indique otra hora
const HORA_MINI_DEFECTO = '10:30'
const encuentroVacio = () => ({ id: null, titulo: '', fecha: '', hora: HORA_MINI_DEFECTO, lugar: '', observaciones: '', docentes: [], aspirantes: [] })
const form = ref(encuentroVacio())
const mostrarModal = ref(false)
const intento = ref(false)
const guardando = ref(false)
const aspirantes = ref([])
const cargandoAspirantes = ref(false)
const convocadosOriginales = ref([])
const { hayCambios } = useCambiosSinGuardar(form, mostrarModal)

const anioFormulario = computed(() => Number(String(form.value.fecha || '').substring(0, 4)) || anio.value)

// Al editar se mantienen los convocados aunque ya no sean regulares
const aspirantesParaElegir = computed(() => {
  const lista = [...aspirantes.value]
  convocadosOriginales.value.forEach(c => {
    if (!lista.some(a => a.id === c.id)) lista.push(c)
  })
  return lista.sort((a, b) => (a.anio_curso || 0) - (b.anio_curso || 0) || `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`))
})

// El anual tiene prácticas en febrero del año siguiente: ahí conviven alumnos de dos cursos
const aniosParaElegir = computed(() => [...new Set(aspirantesParaElegir.value.map(a => a.anio_curso).filter(Boolean))])
const elegirAnio = (a) => {
  const delAnio = aspirantesParaElegir.value.filter(x => x.anio_curso === a).map(x => x.id)
  form.value.aspirantes = [...new Set([...form.value.aspirantes, ...delAnio])]
}

const cargarAspirantes = async (anioAspirantes) => {
  cargandoAspirantes.value = true
  try {
    const res = await api.get({ entity: 'mini_curso_arbitro', action: 'obtenerAspirantesMiniCurso', payload: { anio: anioAspirantes } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar los alumnos')
    aspirantes.value = res.payload || []
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    cargandoAspirantes.value = false
  }
}

watch(anioFormulario, (a) => {
  if (mostrarModal.value) cargarAspirantes(a)
})

// Sedes de la fecha del formulario, sin contar la que se está editando
const otrasSedesDeLaFecha = computed(() =>
  encuentros.value.filter(e => e.fecha === form.value.fecha && e.id !== form.value.id)
)

const otraSedeDe = (idAlumno) => otrasSedesDeLaFecha.value.find(e => e.aspirantes.some(a => a.id === idAlumno))?.titulo || ''

const abrirNuevo = (fecha) => {
  form.value = { ...encuentroVacio(), fecha }
  convocadosOriginales.value = []
  intento.value = false
  mostrarModal.value = true
  cargarAspirantes(Number(fecha.substring(0, 4)))
}

const abrirEditar = (e) => {
  form.value = {
    id: e.id, titulo: e.titulo, fecha: e.fecha, hora: e.hora || '', lugar: e.lugar || '', observaciones: e.observaciones || '',
    docentes: [...(e.docentes || [])],
    aspirantes: e.aspirantes.map(a => a.id),
  }
  convocadosOriginales.value = e.aspirantes.map(({ id, apellido, nombre, anio_curso }) => ({ id, apellido, nombre, anio_curso }))
  intento.value = false
  mostrarModal.value = true
  cargarAspirantes(Number(e.fecha.substring(0, 4)))
}

const guardar = async () => {
  intento.value = true
  const f = form.value
  if (!f.titulo || !f.aspirantes.length) {
    notificar({ titulo: 'Faltan datos', mensaje: 'Completá la sede y elegí al menos un alumno.', tipo: 'danger' })
    return
  }
  guardando.value = true
  try {
    const res = await api.post({ entity: 'mini_curso_arbitro', action: 'guardarEncuentroMiniCurso', payload: { ...f, docentes: f.docentes.map(d => d.id) } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo guardar el encuentro')
    toast({ titulo: 'Guardado', mensaje: 'La sede se guardó y se avisó a los convocados.', tipo: 'success' })
    mostrarModal.value = false
    await cargar()
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}

const confirmarEliminar = (e) => {
  notificar({
    titulo: '¿Borrar encuentro?',
    mensaje: `${fechaLargaClase(e.fecha)} · ${e.titulo}. Se pierde la asistencia cargada.`,
    tipo: 'danger',
    alConfirmar: async () => {
      try {
        const res = await api.post({ entity: 'mini_curso_arbitro', action: 'eliminarEncuentroMiniCurso', payload: { id: e.id } })
        if (!res?.ok) throw new Error(res?.message || 'No se pudo borrar el encuentro')
        toast({ titulo: 'Borrado', mensaje: 'El encuentro se borró.', tipo: 'success' })
        await cargar()
      } catch (err) {
        notificar({ titulo: 'Error', mensaje: err.message, tipo: 'danger' })
      }
    },
  })
}

// ─── Asistencia ──────────────────────────────────────────────────
const encuentroAsistencia = ref(null)
const filasAsistencia = ref([])
const guardandoAsistencia = ref(false)

// La asistencia se toma desde el día del encuentro (igual que en las clases)
const esEncuentroFuturo = (e) => e.fecha > hoyIso()

const abrirAsistencia = (e) => {
  if (esEncuentroFuturo(e)) return
  encuentroAsistencia.value = e
  filasAsistencia.value = e.aspirantes.map(a => ({ ...a }))
}

const guardarAsistencia = async (filas) => {
  guardandoAsistencia.value = true
  try {
    const res = await api.post({
      entity: 'mini_curso_arbitro',
      action: 'guardarAsistenciaMiniCurso',
      payload: {
        idEncuentro: encuentroAsistencia.value.id,
        asistencias: filas.map(a => ({ idAlumno: a.id, asistencia: a.asistencia })),
      },
    })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo guardar la asistencia')
    toast({ titulo: 'Guardado', mensaje: 'La asistencia se guardó.', tipo: 'success' })
    encuentroAsistencia.value = null
    await cargar()
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    guardandoAsistencia.value = false
  }
}

onMounted(cargar)
</script>

<style scoped src="@/assets/css/panel-admin-curso.css"></style>
<style scoped>

.tarjeta { background: var(--o-tarjeta, #fff); }
.tarjeta-fecha { border-left: 4px solid #dc2626 !important; cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease; }
.tarjeta-fecha:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1); }
.tarjeta-fecha.fecha-pasada { border-left-color: #9ca3af !important; }
.tarjeta-fecha.falta-asistencia { border-left-color: #f59e0b !important; }

.lista-aspirantes { max-height: 280px; overflow-y: auto; }
</style>
