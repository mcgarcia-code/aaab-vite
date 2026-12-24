<template>
  <div class="container-fluid py-2 py-md-0 px-2 px-md-3 animate__animated animate__fadeIn">
    <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">

      <!-- Card Header -->
      <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-center align-items-md-center border-bottom gap-3 text-center text-md-start">
        <p class="seccion-descripcion w-100 w-md-auto">Quiénes rinden el teórico y con qué se aprueban el teórico y el físico de los árbitros</p>
        <div v-if="pestana === 'habilitar'" class="d-flex gap-2 flex-shrink-0">
          <select v-model="anio" class="form-select shadow-sm border-secondary-subtle fw-semibold text-dark control-barra" style="width: 110px;" aria-label="Año" :disabled="cargandoInicial">
            <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
          </select>
          <BotonHerramienta tipo="enlace" texto="Habilitar en reuniones" icono="bi-calendar2-check" class="flex-shrink-0" @click="abrirModalReunion" />
        </div>
      </div>

      <!-- Card Body -->
      <div class="card-body p-3 p-md-4">

        <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" class="mb-3" />

        <ReglasAprobacion v-if="pestana !== 'habilitar'" :key="pestana" ambito="arbitros" :tipo="pestana" />

        <!-- Estado: Cargando -->
        <EstadoCargando v-else-if="cargandoInicial" texto="Cargando" />

        <EstadoVacio v-else-if="!secciones.length" :error="errorCarga" @reintentar="cargarPantalla" icono="bi-calendar-x" :titulo="`No hay asambleas ni recuperatorios cargados en ${anio}`" />

        <section v-for="s in secciones" v-else :key="s.titulo" class="mb-4">
          <h6 class="fw-bold text-muted mb-2">{{ s.titulo }}</h6>
          <div class="d-flex flex-column gap-2">
            <TarjetaHabilitacion
              v-for="ev in s.eventos" :key="ev.id"
              :evento="ev" :grupos="gruposDeEvento(ev.id)" :arbitros="arbitrosDeEvento(ev.id)"
              :pasado="esFechaPasada(ev.fecha)" :procesando="procesando === ev.id"
              @habilitar="abrirModal(ev.id)" @deshabilitar="confirmarDeshabilitar(ev)" @quitar="confirmarQuitar(ev, $event)"
            />
          </div>
        </section>
      </div>
    </div>

    <!-- Modal Base -->
    <ModalBase :show="modalAbierto" :hay-cambios="hayCambiosHabilitacion" @close="cerrarModal">
      <template #header>
        <div class="d-flex align-items-center text-wrap text-break pe-2">
          <i class="bi bi-people-fill me-2 text-danger flex-shrink-0"></i>
          <span>Habilitar grupos — {{ eventoActual?.titulo }}</span>
        </div>
      </template>

      <!-- Cuerpo del modal -->
      <p class="text-muted small mb-3">
        Marcá los grupos que van a poder rendir este examen. Los desmarcados dejan de verlo en su panel.
      </p>
      <div class="d-flex flex-wrap gap-2 mb-3">
        <button class="btn btn-outline-danger btn-sm rounded-pill flex-grow-1 flex-sm-grow-0" @click="marcarTodos">Marcar todos</button>
        <button class="btn btn-outline-secondary btn-sm rounded-pill flex-grow-1 flex-sm-grow-0" @click="desmarcarTodos">Desmarcar todos</button>
      </div>
      <div class="grupos-grid mb-3">
        <label v-for="g in grupos" :key="g.id" class="grupo-item" :class="{ activo: gruposElegidos.includes(g.id) }">
          <input type="checkbox" class="form-check-input me-2 flex-shrink-0"
                 :checked="gruposElegidos.includes(g.id)" @change="toggleGrupo(g.id)">
          <span class="text-break">{{ g.subgrupo ? `${g.nombre} ${g.subgrupo}` : g.nombre }}</span>
        </label>
      </div>

      <hr class="my-3">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <p class="text-muted small mb-0 fw-bold">
          Árbitros habilitados
          <span class="text-secondary fw-normal">({{ arrArbitrosSeleccionados.length }} seleccionados)</span>
        </p>
        <input aria-label="Buscar por apellido" v-model="busquedaArbitro" type="search" class="form-control form-control-sm buscador-arbitro"
               placeholder="BUSCAR POR APELLIDO...">
      </div>
      <div class="arbitros-tabla-wrap mb-2">
        <table class="table table-sm align-middle mb-0">
          <thead class="table-light sticky-top">
            <tr>
              <th style="width:40px;"></th>
              <th>Árbitro</th>
              <th>Grupo</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in arbitrosFiltrados" :key="a.id" :class="{ 'fila-deshabilitada': arbitroDeshabilitado(a) }">
              <td>
                <input type="checkbox" class="form-check-input"
                       :checked="arbitroDeshabilitado(a) || arrArbitrosSeleccionados.includes(a.id)"
                       :disabled="arbitroDeshabilitado(a)"
                       @change="toggleArbitro(a.id)">
              </td>
              <td class="text-break">{{ a.apellido }}, {{ a.nombre }}</td>
              <td class="text-muted small">{{ grupoTextoArbitro(a) }}</td>
            </tr>
            <tr v-if="!arbitrosFiltrados.length">
              <td colspan="3" class="text-center text-muted small py-3">
                {{ arbitros.length ? 'Ningún árbitro coincide con la búsqueda.' : 'No hay árbitros cargados.' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <template #footer="{ cerrar }">
        <div class="d-flex flex-column-reverse flex-sm-row justify-content-end gap-2 w-100">
          <button class="btn btn-light border rounded-pill px-4 w-100 w-sm-auto" @click="cerrar">Cancelar</button>
          <button class="btn btn-danger rounded-pill px-4 fw-bold w-100 w-sm-auto" :disabled="guardando" @click="guardar">
            <span v-if="guardando" class="spinner-border spinner-border-sm me-2"></span>Guardar
          </button>
        </div>
      </template>
    </ModalBase>

    <!-- Modal Habilitar en Reuniones -->
    <ModalBase :show="modalReunionAbierto" @close="cerrarModalReunion">
      <template #header>
        <div class="d-flex align-items-center text-wrap text-break pe-2">
          <i class="bi bi-calendar2-check me-2 text-danger flex-shrink-0"></i>
          <span>Habilitar examen en una reunión</span>
        </div>
      </template>

      <p class="text-muted small mb-3">
        Elegí la reunión y cómo es el examen. Lo rinden solo los árbitros que figuran presentes en esa reunión.
      </p>

      <EstadoCargando v-if="cargandoReuniones" texto="Cargando" />

      <div v-else>
        <EstadoVacio v-if="!opcionesReunion.length" icono="bi-calendar-x" titulo="No hay reuniones aprobadas de hoy en adelante" />

        <div v-else>
          <label class="form-label small fw-bold text-muted">Reunión</label>
          <select aria-label="Reunión" class="form-select mb-3" v-model="opcionReunionSeleccionada">
            <option :value="null" disabled>Seleccioná una reunión...</option>
            <option v-for="op in opcionesReunion" :key="op.key" :value="op.key">
              {{ op.label }}
            </option>
          </select>

          <div v-if="opcionActual" class="border-top pt-3">
            <small class="text-muted d-block mb-2 fw-bold">Grupos que quedarán habilitados</small>
            <div v-if="opcionActual.nombresGrupos.length" class="d-flex flex-wrap gap-1">
              <span v-for="(g, i) in opcionActual.nombresGrupos" :key="i"
                    class="badge bg-success-subtle text-success border border-success-subtle">{{ g }}</span>
            </div>
            <span v-else class="text-danger small fst-italic">Esta reunión no tiene grupos asociados.</span>
          </div>

          <div class="row g-3 mt-1">
            <div class="col-6">
              <label for="reunion-cantidad" class="form-label small fw-bold">Cantidad de preguntas *</label>
              <input id="reunion-cantidad" v-model.number="programacion.cantidadPreguntas" type="number" min="1" max="100" class="form-control" :class="{ 'is-invalid': errorCantidad }">
              <div class="invalid-feedback">{{ errorCantidad }}</div>
            </div>
            <div class="col-6">
              <label for="reunion-tiempo" class="form-label small fw-bold">Tiempo (minutos) *</label>
              <input id="reunion-tiempo" v-model.number="programacion.tiempoLimiteMin" type="number" min="1" max="180" class="form-control" :class="{ 'is-invalid': errorTiempo }">
              <div class="invalid-feedback">{{ errorTiempo }}</div>
            </div>
            <div class="col-12">
              <SelectorReglas id="reunion-reglas" v-model="programacion.reglas" :reglas="reglasDisponibles" :excluidas="preguntasExcluidas" requerido :invalido="!programacion.reglas.length" />
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="d-flex flex-column-reverse flex-sm-row justify-content-end gap-2 w-100">
          <button class="btn btn-light border rounded-pill px-4 w-100 w-sm-auto" @click="cerrarModalReunion">Cancelar</button>
          <button class="btn btn-danger rounded-pill px-4 fw-bold w-100 w-sm-auto"
                  :disabled="guardandoReunion || !opcionActual?.idsGrupos.length || !programacionValida"
                  @click="guardarReunion">
            <span v-if="guardandoReunion" class="spinner-border spinner-border-sm me-2"></span>Habilitar
          </button>
        </div>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import SelectorReglas from '@/components/comunes/SelectorReglas.vue'
import TarjetaHabilitacion from '@/components/panel-admin/desarrollo-arbitral/TarjetaHabilitacion.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ReglasAprobacion from '@/components/panel-admin/examenes/ReglasAprobacion.vue'
import { ref, computed, watch, onMounted, inject } from 'vue'
import { anioActual, conAnioActual } from '@/utils/anios'
import { normalizarTexto } from '@/utils/texto'
import { normalizarRegla } from '@/utils/cuestionarios'
import { useHead } from '@unhead/vue'
import { api, listaDe } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'

// Actualización de Meta Tags
useHead({
  title: 'Configuración de exámenes | AAAB',
  meta: [
    { name: 'description', content: 'Habilitación y reglas de aprobación de los exámenes de los árbitros.' }
  ],
})

const toast = inject('toast')
const notificar = inject('notificar')

const PESTANAS = [
  { clave: 'habilitar', etiqueta: 'Habilitar teórico', icono: 'bi-shield-check' },
  { clave: 'teorico', etiqueta: 'Aprobación del teórico', icono: 'bi-percent' },
  { clave: 'fisico', etiqueta: 'Aprobación del físico', icono: 'bi-stopwatch' },
]
const pestana = ref('habilitar')

// Incluye el año que viene: a fin de año ya se cargan sus asambleas
const anio = ref(anioActual())
const anios = conAnioActual([Number(anioActual()) + 1])

const cargandoInicial = ref(true)
const guardando = ref(false)

const eventos = ref([])
const grupos = ref([])
const habilitaciones = ref({ grupos: [], arbitros: [] })
const arbitros = ref([])

const modalAbierto = ref(false)
const eventoSeleccionado = ref(null)
const gruposElegidos = ref([])
const arrArbitrosSeleccionados = ref([])
const busquedaArbitro = ref('')
const { hayCambios: hayCambiosHabilitacion } = useCambiosSinGuardar(
  () => [[...gruposElegidos.value].sort(), [...arrArbitrosSeleccionados.value].sort()],
  modalAbierto
)

const modalReunionAbierto = ref(false)
const cargandoReuniones = ref(false)
const guardandoReunion = ref(false)
const reuniones = ref([])
const opcionReunionSeleccionada = ref(null)

const eventoActual = computed(() =>
  eventos.value.find(e => e.id === eventoSeleccionado.value) || null
)

// Lista de opciones del select: cada reunión-evento se desglosa en una opción
// por grupo (cada una habilita SOLO ese grupo). Si la reunión es de "todos los
// grupos", queda como una única opción que los habilita a todos.
const opcionesReunion = computed(() => {
  const ops = []
  for (const r of reuniones.value) {
    // No se habilita examen para reuniones con fecha pasada.
    if (esFechaPasada(r.fecha_evento) || r.aprobacion !== 'aprobada') continue
    const base = `${r.fecha_formateada} — ${r.descripcion || r.titulo || ''}`.trim()
    if (r.todosLosGrupos) {
      ops.push({
        key: `${r.id}|all`,
        idEvento: r.id,
        label: `${base} (Todos los grupos)`,
        idsGrupos: grupos.value.map(g => g.id),
        nombresGrupos: grupos.value.map(g => (g.subgrupo ? `${g.nombre} ${g.subgrupo}` : g.nombre)),
      })
    } else {
      for (const idGrupo of (r.idsGrupos || [])) {
        ops.push({
          key: `${r.id}|${idGrupo}`,
          idEvento: r.id,
          label: `${base} (${nombreGrupo(idGrupo)})`,
          idsGrupos: [idGrupo],
          nombresGrupos: [nombreGrupo(idGrupo)],
        })
      }
    }
  }
  return ops
})

const opcionActual = computed(() =>
  opcionesReunion.value.find(o => o.key === opcionReunionSeleccionada.value) || null
)

// True si la fecha del evento ya pasó (comparación por día, hora 00:00).
// No se puede habilitar un examen para una reunión con fecha pasada.
function esFechaPasada(fechaEvento) {
  if (!fechaEvento) return false
  const soloFecha = String(fechaEvento).split(' ')[0] // "YYYY-MM-DD" o "DD/MM/YYYY"
  let d
  if (soloFecha.includes('/')) {
    const [dia, mes, anio] = soloFecha.split('/')
    d = new Date(Number(anio), Number(mes) - 1, Number(dia))
  } else {
    const [anio, mes, dia] = soloFecha.split('-')
    d = new Date(Number(anio), Number(mes) - 1, Number(dia))
  }
  if (isNaN(d)) return false
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  return d < hoy
}

const habilitadosPorEvento = computed(() => {
  const mapa = {}
  for (const h of habilitaciones.value.grupos) {
    if (!h.id_grupo) continue
    if (!mapa[h.id_evento]) mapa[h.id_evento] = []
    mapa[h.id_evento].push(h.id_grupo)
  }
  return mapa
})

// Mapa evento => [ids de árbitros habilitados individualmente], para precargar
// los tildados al abrir el modal y poder deshabilitarlos.
const arbitrosIdsHabilitadosPorEvento = computed(() => {
  const mapa = {}
  for (const h of habilitaciones.value.arbitros) {
    if (!h.id_arbitro) continue
    if (!mapa[h.id_evento]) mapa[h.id_evento] = []
    mapa[h.id_evento].push(Number(h.id_arbitro))
  }
  return mapa
})

const aNumero = (lista) => (lista || []).map(Number)

// [{ id, nombre }] de lo habilitado en un evento
function gruposDeEvento(idEvento) {
  return aNumero(habilitadosPorEvento.value[idEvento]).map(id => ({ id, nombre: nombreGrupo(id) }))
}
function arbitrosDeEvento(idEvento) {
  return habilitaciones.value.arbitros
    .filter(h => h.id_arbitro && Number(h.id_evento) === Number(idEvento))
    .map(h => ({ id: Number(h.id_arbitro), nombre: `${h.arbitro_apellido}, ${h.arbitro_nombre}` }))
}

// Asambleas y recuperatorios del año (habilitados o no) y las reuniones que tienen el examen habilitado
const secciones = computed(() => {
  const reunionesHabilitadas = new Map()
  for (const h of [...habilitaciones.value.grupos, ...habilitaciones.value.arbitros]) {
    if (h.evento_categoria !== 'reunion' || String(h.evento_fecha).slice(0, 4) !== anio.value) continue
    reunionesHabilitadas.set(Number(h.id_evento), { id: Number(h.id_evento), titulo: h.evento_titulo || 'Reunión', categoria: 'reunion', fecha: String(h.evento_fecha).slice(0, 10) })
  }
  return [
    { titulo: 'Asambleas y recuperatorios', eventos: eventos.value.map(e => ({ id: e.id, titulo: e.titulo, categoria: String(e.categoria).toLowerCase(), fecha: String(e.fecha_evento).slice(0, 10) })) },
    { titulo: 'Reuniones con examen habilitado', eventos: [...reunionesHabilitadas.values()].sort((a, b) => b.fecha.localeCompare(a.fecha)) },
  ].filter(s => s.eventos.length)
})

const arbitrosFiltrados = computed(() => {
  const b = normalizarTexto(busquedaArbitro.value)
  if (!b) return arbitros.value
  return arbitros.value.filter(a => normalizarTexto(a.apellido).includes(b))
})

function nombreGrupo(idGrupo) {
  const g = grupos.value.find(x => Number(x.id) === Number(idGrupo))
  if (!g) return '—'
  return g.subgrupo ? `${g.nombre} ${g.subgrupo}` : g.nombre
}

function grupoTextoArbitro(a) {
  return nombreGrupo(a.id_grupo)
}

function arbitroDeshabilitado(a) {
  return gruposElegidos.value.some(id => Number(id) === Number(a.id_grupo))
}

const errorCarga = ref(false)
async function cargarTodo() {
  errorCarga.value = false
  const [ev, gr, hab, arb] = await Promise.all([
    api.get({
      entity: 'reuniones',
      action: 'obtenerAsambleas',
      payload: { anio: Number(anio.value) }
    }),
    api.getCacheado({
      entity: 'grupos',
      action: 'obtenerGrupos'
    }),
    api.get({
      entity: 'examenes_habilitaciones',
      action: 'obtenerHabilitaciones'
    }),
    api.getCacheado({
      entity: 'arbitros',
      action: 'getArbitrosBasico',
      payload: {}
    }, { ttl: 60 * 1000 })
  ])
  if (!ev?.ok || !hab?.ok) errorCarga.value = true
  const listaEv = ev?.payload ?? ev ?? []
  const listaGr = gr?.payload ?? gr ?? []
  const listaArb = arb?.payload ?? arb ?? []
  eventos.value = listaEv.filter(e =>
    ['asamblea', 'recuperatorio'].includes(String(e.categoria || '').toLowerCase())
  )
  grupos.value = listaGr
  habilitaciones.value = { grupos: hab?.payload?.grupos || [], arbitros: hab?.payload?.arbitros || [] }
  arbitros.value = listaArb
}

function abrirModal(idEvento) {
  eventoSeleccionado.value = idEvento
  gruposElegidos.value = [...(habilitadosPorEvento.value[idEvento] || [])]
  arrArbitrosSeleccionados.value = [...(arbitrosIdsHabilitadosPorEvento.value[idEvento] || [])]
  modalAbierto.value = true
}

function cerrarModal() {
  modalAbierto.value = false
  eventoSeleccionado.value = null
  gruposElegidos.value = []
  arrArbitrosSeleccionados.value = []
  busquedaArbitro.value = ''
}

// Cómo es el examen de la reunión: el back lo exige para habilitarla
const reglasDisponibles = ref([])
const preguntasExcluidas = ref([])
const programacion = ref({ cantidadPreguntas: 20, tiempoLimiteMin: 25, reglas: [] })
const entreValores = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const preguntasDisponibles = computed(() => reglasDisponibles.value
  .filter(r => programacion.value.reglas.includes(r.codigo))
  .reduce((total, r) => total + r.cantidad, 0))
const errorCantidad = computed(() => {
  if (!entreValores(programacion.value.cantidadPreguntas, 1, 100)) return 'Entre 1 y 100.'
  const sobran = programacion.value.reglas.length && programacion.value.cantidadPreguntas > preguntasDisponibles.value
  return sobran ? `Hay solo ${preguntasDisponibles.value} preguntas.` : ''
})
const errorTiempo = computed(() => (entreValores(programacion.value.tiempoLimiteMin, 1, 180) ? '' : 'Entre 1 y 180.'))
const programacionValida = computed(() => programacion.value.reglas.length > 0 && !errorCantidad.value && !errorTiempo.value)

const cargarProgramacion = async () => {
  const res = await api.get({ entity: 'examenes_habilitaciones', action: 'obtenerReglasExamen', payload: {} })
  if (!res?.ok) throw new Error(res?.message)
  const { reglas = [], excluidas = [], defecto = {} } = res.payload || {}
  preguntasExcluidas.value = excluidas
  reglasDisponibles.value = reglas.map(r => ({ codigo: normalizarRegla(r.codigo), cantidad: Number(r.cantidad) }))
  programacion.value = {
    cantidadPreguntas: Number(defecto.cantidadPreguntas) || 20,
    tiempoLimiteMin: Number(defecto.tiempoLimiteMin) || 25,
    reglas: (defecto.reglas || []).map(normalizarRegla),
  }
}

async function abrirModalReunion() {
  modalReunionAbierto.value = true
  opcionReunionSeleccionada.value = null
  cargandoReuniones.value = true
  try {
    const [res] = await Promise.all([
      api.get({ entity: 'reuniones', action: 'obtenerReuniones', payload: {} }),
      cargarProgramacion(),
    ])
    // Si falla, el catch muestra el aviso (antes lo lograba de casualidad el .filter sobre el objeto de error)
    if (!res?.ok) throw new Error(res?.message)
    reuniones.value = listaDe(res).filter(r => String(r.categoria || '').toLowerCase() === 'reunion')
  } catch {
    toast({ tipo: 'danger', mensaje: 'No se pudieron obtener las reuniones' })
  } finally {
    cargandoReuniones.value = false
  }
}

function cerrarModalReunion() {
  modalReunionAbierto.value = false
  opcionReunionSeleccionada.value = null
}

const enviarHabilitacion = async (action, payload) => {
  const res = await api.post({ entity: 'examenes_habilitaciones', action, payload })
  if (!res?.ok) throw new Error(res?.message || 'No se pudo guardar la habilitación')
  await cargarTodo()
}
const avisarError = (e) => toast({ titulo: 'Error', tipo: 'danger', mensaje: e?.message || 'No se pudo guardar la habilitación' })

async function guardarReunion() {
  const op = opcionActual.value
  if (!op?.idsGrupos.length || !programacionValida.value) return
  guardandoReunion.value = true
  try {
    await enviarHabilitacion('guardarHabilitacion', { idEvento: op.idEvento, idsGrupos: op.idsGrupos, arrArbitros: [], sumar: true, programacion: programacion.value })
    toast({ tipo: 'success', mensaje: 'Examen habilitado para los presentes en la reunión' })
    cerrarModalReunion()
  } catch (e) {
    avisarError(e)
  } finally {
    guardandoReunion.value = false
  }
}

// ─── Deshabilitar ────────────────────────────────────────────────
const procesando = ref(null)
const ACLARACION = 'Si alguien lo está rindiendo, no va a poder seguir. Los exámenes ya rendidos no se borran.'

const deshabilitar = async (ev, action, payload) => {
  procesando.value = ev.id
  try {
    await enviarHabilitacion(action, { idEvento: ev.id, ...payload })
    toast({ tipo: 'success', mensaje: 'Examen deshabilitado' })
  } catch (e) {
    avisarError(e)
  } finally {
    procesando.value = null
  }
}

const confirmarDeshabilitar = (ev) => notificar({
  titulo: '¿Deshabilitar a todos?',
  mensaje: `Nadie va a poder rendir "${ev.titulo}". ${ACLARACION}`,
  tipo: 'danger',
  alConfirmar: () => deshabilitar(ev, 'deshabilitarHabilitacion', {}),
})

const confirmarQuitar = (ev, { tipo, item }) => notificar({
  titulo: `¿Deshabilitar a ${item.nombre}?`,
  mensaje: `${tipo === 'grupo' ? 'El grupo' : 'El árbitro'} deja de ver el examen "${ev.titulo}". ${ACLARACION}`,
  tipo: 'danger',
  alConfirmar: () => (tipo === 'grupo'
    ? deshabilitar(ev, 'deshabilitarHabilitacion', { idsGrupos: [item.id] })
    // El back no apaga árbitros de a uno: se guarda la lista sin esa persona
    : deshabilitar(ev, 'guardarHabilitacion', {
        idsGrupos: gruposDeEvento(ev.id).map(g => g.id),
        arrArbitros: arbitrosDeEvento(ev.id).map(a => a.id).filter(id => id !== item.id),
      })),
})

function toggleGrupo(idGrupo) {
  const i = gruposElegidos.value.indexOf(idGrupo)
  if (i === -1) gruposElegidos.value.push(idGrupo)
  else gruposElegidos.value.splice(i, 1)
}

function toggleArbitro(idArbitro) {
  const i = arrArbitrosSeleccionados.value.indexOf(idArbitro)
  if (i === -1) arrArbitrosSeleccionados.value.push(idArbitro)
  else arrArbitrosSeleccionados.value.splice(i, 1)
}

function marcarTodos() {
  gruposElegidos.value = grupos.value.map(g => g.id)
}
function desmarcarTodos() {
  gruposElegidos.value = []
  arrArbitrosSeleccionados.value = []
}

async function guardar() {
  if (!eventoSeleccionado.value) return
  guardando.value = true
  try {
    await enviarHabilitacion('guardarHabilitacion', {
      idEvento: eventoSeleccionado.value,
      idsGrupos: gruposElegidos.value,
      arrArbitros: arrArbitrosSeleccionados.value
    })
    toast({ tipo: 'success', mensaje: 'Habilitación guardada' })
    cerrarModal()
  } catch (e) {
    avisarError(e)
  } finally {
    guardando.value = false
  }
}

const cargarPantalla = async () => {
  cargandoInicial.value = true
  await cargarTodo()
  cargandoInicial.value = false
}
watch(anio, cargarPantalla)
onMounted(cargarPantalla)
</script>

<style scoped>

.grupos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 0.5rem;
  max-height: 50vh;
  overflow-y: auto;
}

.grupo-item {
  display: flex;
  align-items: center;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--o-borde, #dee2e6);
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.9rem;
  user-select: none;
  transition: all 0.12s ease;
}

.grupo-item:hover {
  border-color: #dc2626;
  background: var(--o-rojo-fondo, #fff5f5);
}

.grupo-item.activo {
  border-color: #dc2626;
  background: var(--o-rojo-fondo, #fff0f0);
  font-weight: 600;
}

.buscador-arbitro {
  max-width: 220px;
}

.fila-deshabilitada {
  opacity: 0.5;
}

.arbitros-tabla-wrap {
  max-height: 40vh;
  overflow-y: auto;
  border: 1px solid var(--o-borde, #dee2e6);
  border-radius: 8px;
}
</style>
