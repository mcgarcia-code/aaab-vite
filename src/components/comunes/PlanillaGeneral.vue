<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- ============ HEADER ============ -->
        <div class="card-header bg-white py-3 border-bottom">
          <p class="seccion-descripcion">Asambleas, recuperatorios y reuniones · Tocá un nombre para ver su ficha</p>
          <slot name="pestanas" />
        </div>

        <!-- ============ BODY ============ -->
        <div class="card-body p-0">

          <EstadoCargando v-if="cargando" texto="Cargando planilla" />

          <template v-else>

            <!-- Barra de herramientas: filtro + solo activos + descargar, en una fila -->
            <div class="barra-planilla d-flex flex-wrap gap-3 align-items-center px-3 py-2 border-bottom bg-light small">
              <select v-if="gruposTabs.length >= config.minimoGruposSelector" aria-label="Grupo" class="form-select shadow-none fw-semibold text-dark control-barra selector-grupo" :value="grupoActivo?.clave" @change="elegirGrupo($event.target.value)">
                <option v-for="g in gruposTabs" :key="g.clave" :value="g.clave">{{ etiquetaGrupo(g) }} ({{ contarArbitros(g) }})</option>
              </select>
              <select v-model="anioFiltro" class="form-select form-select-sm shadow-none fw-semibold" style="width: 100px;" aria-label="Año">
                <option v-for="a in aniosDisponibles" :key="a" :value="a">{{ a }}</option>
              </select>
              <select v-model="filtro.resultado" class="form-select form-select-sm shadow-none fw-semibold w-auto" aria-label="Filtrar por resultado">
                <option v-for="r in RESULTADOS" :key="r.clave" :value="r.clave">{{ r.etiqueta }}</option>
              </select>
              <template v-if="filtro.resultado">
                <select v-model="filtro.tipo" class="form-select form-select-sm shadow-none fw-semibold w-auto" aria-label="Teórico o físico">
                  <option value="">Teórico o físico</option>
                  <option value="teorico">Teórico</option>
                  <option value="fisico">Físico</option>
                </select>
                <select v-model="filtro.idEvento" class="form-select form-select-sm shadow-none fw-semibold w-auto selector-grupo" aria-label="Examen">
                  <option value="">Cualquier examen</option>
                  <option v-for="c in columnasGrupo.filter(c => c.esExamen)" :key="c.id" :value="c.id">{{ c.titulo }} ({{ c.fechaCorta }})</option>
                </select>
              </template>
              <div class="form-check form-switch mb-0">
                <input v-model="soloActivos" class="form-check-input" type="checkbox" id="chkSoloActivos">
                <label class="form-check-label text-muted" for="chkSoloActivos">Solo activos</label>
              </div>
              <div class="busqueda-wrap">
                <input aria-label="Buscar árbitro"
                  v-model="busqueda"
                  class="form-control shadow-none control-barra"
                  placeholder="Buscar árbitro..."
                >
                <button
                  v-if="busqueda"
                  class="btn-limpiar-busqueda"
                  @click="busqueda = ''"
                  title="Limpiar búsqueda"
                  type="button"
                >
                  <i class="bi bi-x-lg"></i>
                </button>
              </div>
              <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
              <BotonHerramienta tipo="excel" :disabled="cargando" @click="descargarExcel" />
              <span class="text-muted text-nowrap">{{ arbitrosVisibles.length }} árbitros</span>
              <span class="leyenda-planilla ms-auto d-flex flex-wrap gap-3">
                <span><span class="cuadrito bg-success-subtle border-success-subtle"></span> Aprobado / Teórico ≥ {{ textoPorcentajes }} / Presente</span>
                <span><span class="cuadrito bg-danger-subtle border-danger-subtle"></span> Desaprobado / Teórico &lt; {{ textoPorcentajes }} / Ausente a reunión</span>
                <span><span class="cuadrito bg-secondary-subtle border-secondary-subtle"></span> No lo hizo / Ausente (AUS)</span>
              </span>
            </div>
            <!-- Tabla tipo Excel -->
            <div class="d-none d-lg-block tabla-scroll">
              <table class="tabla-excel">
                <thead>
                  <tr>
                    <th class="col-arbitro esquina" rowspan="2">ÁRBITRO</th>
                    <template v-for="col in columnasGrupo" :key="'h1-' + col.clave">
                      <th v-if="col.esExamen" colspan="2" class="th-evento" :title="col.titulo">
                        <div class="fw-bold text-uppercase texto-recortado">{{ col.titulo }}</div>
                        <div class="fecha-evento">{{ col.fechaCorta }}</div>
                      </th>
                      <th v-else rowspan="2" class="th-reunion" :class="{ 'sep-reuniones': col.separador }" :title="col.titulo">
                        <span class="fw-bold">{{ col.fechaCorta }}</span>
                      </th>
                    </template>
                    <th v-if="columnasGrupo.length === 0" class="text-muted fst-italic fw-normal">
                      Sin eventos para este grupo
                    </th>
                  </tr>
                  <tr>
                    <template v-for="col in columnasGrupo" :key="'h2-' + col.clave">
                      <template v-if="col.esExamen">
                        <th class="th-subtipo">TEÓRICO</th>
                        <th class="th-subtipo">FÍSICO</th>
                      </template>
                    </template>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="a in arbitrosVisibles" :key="a.id">
                    <td class="col-arbitro celda-nombre">
                      <button type="button" class="nombre-ficha" title="Ver la ficha del árbitro" @click="emit('ficha', a)">{{ a.apellido }}, {{ a.nombre }}</button>
                    </td>
                    <template v-for="col in columnasGrupo" :key="a.id + '-' + col.clave">
                      <template v-if="col.esExamen">
                        <td
                          v-for="tipoDet in ['teorico', 'fisico']"
                          :key="col.clave + '-' + tipoDet"
                          class="celda"
                          :class="[{ 'celda-editable': config.editable }, claseCeldaExamen(a, col, tipoDet)]"
                          :title="config.editable ? 'Clic para editar' : null"
                          @click="abrirEditor(a, col, tipoDet)"
                        >
                          <div v-if="esCeldaEnEdicion(a, col, tipoDet)" class="editor-celda" @click.stop>
                            <input :aria-label="tipoDet === 'fisico' ? 'Nivel' : 'Nota'"
                              v-if="editor.estado !== 'ausente' && editor.estado !== 'no lo hizo'"
                              v-model="editor.calificacion"
                              @input="alTipearNota"
                              @keyup.enter="guardarEditor"
                              @keyup.esc="cerrarEditor"
                              class="editor-input"
                              :placeholder="tipoDet === 'fisico' ? 'Nivel' : 'Nota'"
                              :inputmode="tipoDet === 'fisico' ? 'decimal' : 'text'"
                              :title="tipoDet === 'fisico' ? 'Nivel alcanzado (opcional): si lo cargás, aprobado o desaprobado se calcula según género y edad' : 'Nota'"
                              ref="editorInputRef"
                            >
                            <select aria-label="Estado de la nota" v-model="editor.estado" class="editor-select" @keyup.enter="guardarEditor">
                              <option value="aprobado">Aprobado</option>
                              <option value="desaprobado">Desaprobado</option>
                              <option value="no lo hizo">No lo hizo</option>
                              <option value="ausente">Ausente</option>
                            </select>
                            <div class="editor-botones">
                              <button class="btn-mini ok" @click="guardarEditor" :disabled="editor.guardando" title="Guardar">
                                <i class="bi" :class="editor.guardando ? 'bi-hourglass-split' : 'bi-check-lg'"></i>
                              </button>
                              <button class="btn-mini borrar" @click="borrarCelda" :disabled="editor.guardando" title="Borrar contenido">
                                <i class="bi bi-trash"></i>
                              </button>
                              <button class="btn-mini no" @click="cerrarEditor" title="Cancelar">
                                <i class="bi bi-x-lg"></i>
                              </button>
                            </div>
                          </div>
                          <template v-else>{{ textoCeldaExamen(a, col, tipoDet) }}</template>
                        </td>
                      </template>
                      <td v-else class="celda" :class="[claseCeldaReunion(a, col), { 'sep-reuniones': col.separador }]">
                        {{ textoCeldaReunion(a, col) }}
                      </td>
                    </template>
                    <td v-if="columnasGrupo.length === 0"></td>
                  </tr>
                  <tr v-if="arbitrosVisibles.length === 0">
                    <td class="col-arbitro celda-nombre text-muted fst-italic">Sin árbitros</td>
                    <td :colspan="totalColumnasFisicas || 1" class="text-muted fst-italic px-3">
                      No hay árbitros para mostrar en este grupo.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Celular y app: una tarjeta por árbitro, como las planillas del curso -->
            <div class="d-lg-none d-flex flex-column gap-3 p-3">
              <EstadoVacio v-if="!arbitrosVisibles.length" icono="bi-inbox" titulo="No hay árbitros para mostrar en este grupo" />
              <div v-for="a in arbitrosVisibles" :key="'m-' + a.id" class="card border-light-subtle shadow-sm rounded-3">
                <div class="card-body p-3 small">
                  <div class="fw-bold text-dark text-uppercase mb-1"><button type="button" class="nombre-ficha" title="Ver la ficha del árbitro" @click="emit('ficha', a)">{{ a.apellido }}, {{ a.nombre }}</button></div>
                  <div v-if="!columnasGrupo.length" class="text-muted fst-italic">Sin asambleas ni reuniones para este grupo.</div>
                  <div v-for="col in columnasGrupo" :key="'m-' + a.id + '-' + col.clave" class="fila-planilla">
                    <div class="d-flex justify-content-between align-items-center gap-2">
                      <div class="min-w-0">
                        <div class="text-dark text-break">{{ col.titulo }}</div>
                        <div class="text-muted texto-07">{{ col.esExamen ? 'Teórico (T) / Físico (F)' : 'Reunión' }} · {{ col.fechaCorta }}</div>
                      </div>
                      <div class="flex-shrink-0 d-flex gap-1">
                        <template v-if="col.esExamen">
                          <component
                            :is="config.editable ? 'button' : 'span'"
                            v-for="tipoDet in ['teorico', 'fisico']"
                            :key="tipoDet"
                            :type="config.editable ? 'button' : null"
                            class="chip-nota"
                            :class="[{ 'chip-boton': config.editable }, claseCeldaExamen(a, col, tipoDet)]"
                            :aria-label="config.editable ? 'Editar ' + (tipoDet === 'teorico' ? 'teórico' : 'físico') : null"
                            @click="abrirEditor(a, col, tipoDet)"
                          >{{ tipoDet === 'teorico' ? 'T' : 'F' }} {{ textoCeldaExamen(a, col, tipoDet) || '—' }}</component>
                        </template>
                        <span v-else class="chip-nota" :class="claseCeldaReunion(a, col)">{{ textoCeldaReunion(a, col) || '—' }}</span>
                      </div>
                    </div>
                    <template v-if="col.esExamen">
                      <template v-for="tipoDet in ['teorico', 'fisico']" :key="'ed-' + tipoDet">
                        <div v-if="esCeldaEnEdicion(a, col, tipoDet)" class="editor-celda editor-movil mt-2" @click.stop>
                            <input :aria-label="tipoDet === 'fisico' ? 'Nivel' : 'Nota'"
                              v-if="editor.estado !== 'ausente' && editor.estado !== 'no lo hizo'"
                              v-model="editor.calificacion"
                              @input="alTipearNota"
                              @keyup.enter="guardarEditor"
                              @keyup.esc="cerrarEditor"
                              class="editor-input"
                              :placeholder="tipoDet === 'fisico' ? 'Nivel' : 'Nota'"
                              :inputmode="tipoDet === 'fisico' ? 'decimal' : 'text'"
                              :title="tipoDet === 'fisico' ? 'Nivel alcanzado (opcional): si lo cargás, aprobado o desaprobado se calcula según género y edad' : 'Nota'"
                              ref="editorInputRef"
                            >
                            <select aria-label="Estado de la nota" v-model="editor.estado" class="editor-select" @keyup.enter="guardarEditor">
                              <option value="aprobado">Aprobado</option>
                              <option value="desaprobado">Desaprobado</option>
                              <option value="no lo hizo">No lo hizo</option>
                              <option value="ausente">Ausente</option>
                            </select>
                            <div class="editor-botones">
                              <button class="btn-mini ok" @click="guardarEditor" :disabled="editor.guardando" title="Guardar">
                                <i class="bi" :class="editor.guardando ? 'bi-hourglass-split' : 'bi-check-lg'"></i>
                              </button>
                              <button class="btn-mini borrar" @click="borrarCelda" :disabled="editor.guardando" title="Borrar contenido">
                                <i class="bi bi-trash"></i>
                              </button>
                              <button class="btn-mini no" @click="cerrarEditor" title="Cancelar">
                                <i class="bi bi-x-lg"></i>
                              </button>
                            </div>
                          </div>
                      </template>
                    </template>
                  </div>
                </div>
              </div>
            </div>

          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, reactive, computed, watch, onMounted, nextTick, inject } from 'vue'
import { useGruposPlanilla } from '@/composables/useGruposPlanilla'
import { normalizarTexto } from '@/utils/texto'
import { cargarExcelJS } from '@/utils/librerias'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import { conAnioActual, anioActual } from '@/utils/anios'
import { notaNumerica } from '@/utils/cuestionarios'
import { useReglasExamen } from '@/composables/useReglasExamen'
import { TIPOS_EXAMEN, indiceNotas, indiceAsistencias, cumpleResultado } from '@/utils/examenesArbitros'

// Actualización de Meta Tags
// Planilla general de árbitros (asambleas, recuperatorios y reuniones), compartida por
// el panel admin y el de coordinadores.
//  - admin: todo el padrón, grupos cruzados por nombre y notas editables en la celda.
//  - coordinador: solo los árbitros de sus grupos, grupos cruzados por id, solo lectura.
const props = defineProps({
  modo: { type: String, default: 'admin', validator: v => ['admin', 'coordinador'].includes(v) }
})

const emit = defineEmits(['ficha'])

// Se comparten entre las dos pestañas de la planilla (PlanillaUnificada)
const grupoActivo = defineModel('grupo', { type: Object, default: null })
const busqueda = defineModel('busqueda', { type: String, default: '' })
const soloActivos = defineModel('soloActivos', { type: Boolean, default: false })

const CONFIG = {
  admin: {
    titulo: 'Planilla General de árbitros | AAAB',
    meta: 'Planilla general de árbitros para la AAAB.',
    modoGrupos: 'nombre',
    minimoGruposSelector: 1,
    editable: true
  },
  coordinador: {
    titulo: 'Planilla General de árbitros | AAAB',
    meta: 'Planilla general de los árbitros de tus grupos.',
    modoGrupos: 'id',
    // un coordinador con un solo grupo no necesita elegir
    minimoGruposSelector: 2,
    editable: false
  }
}
const config = CONFIG[props.modo]

useHead({
  title: config.titulo,
  meta: [
    { name: 'description', content: config.meta }
  ],
})

const toast = inject('toast')

/* ====================================================
   ESTADO
   ==================================================== */
const cargando = ref(true)
const anioFiltro = ref(anioActual())

const arbitros = ref([])
const grupos = ref([])
const eventosExamen = ref([])   // asambleas y recuperatorios
const reuniones = ref([])       // eventos categoría reunion
const notasExamenes = ref({})   // "idEvento|idArbitro|tipo" -> { calificacion, estado }
const asistencias = ref({})     // "idEvento|idArbitro" -> 'presente' | 'ausente'

/* ====================================================
   UTILIDADES
   ==================================================== */

// Acepta 'dd/mm/yyyy', 'yyyy-mm-dd' y 'yyyy-mm-dd hh:mm:ss'
const parseFechaFlexible = (f) => {
  const texto = String(f || '').trim()
  let m = texto.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime()
  m = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/)
  if (m) {
    const anio = m[3].length === 2 ? '20' + m[3] : m[3]
    return new Date(Number(anio), Number(m[2]) - 1, Number(m[1])).getTime()
  }
  return 0
}

const fechaCortaDe = (f) => {
  const ts = parseFechaFlexible(f)
  if (!ts) return ''
  const d = new Date(ts)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

/* ====================================================
   CARGA DE DATOS
   ==================================================== */
const cargarArbitros = async () => {
  try {
    // Admin: todo el padrón (cacheado). Coordinador: solo los árbitros de los grupos que coordina.
    const res = props.modo === 'coordinador'
      ? await api.get({ entity: 'arbitros', action: 'obtenerArbitrosFiltradosPorGrupo', payload: { soloActivos: soloActivos.value } })
      : await api.getCacheado({ entity: 'arbitros', action: 'getArbitrosBasico', payload: { soloActivos: soloActivos.value } }, { ttl: 60 * 1000 })
    if ((res.ok || res.success) && res.payload) arbitros.value = res.payload
  } catch (e) { console.error('cargarArbitros:', e) }
}

const cargarGrupos = async () => {
  try {
    const res = await api.getCacheado({ entity: 'grupos', action: 'obtenerGrupos' })
    if ((res.ok || res.success) && res.payload) grupos.value = res.payload
  } catch (e) { console.error('cargarGrupos:', e) }
}

const cargarEventosExamen = async () => {
  try {
    const res = await api.get({ entity: 'eventos', action: 'obtenerEventosParaExamen' })
    if ((res.ok || res.success) && res.payload) {
      eventosExamen.value = (res.payload || []).filter(ev => ['asamblea', 'recuperatorio'].includes(ev.categoria))
    }
  } catch (e) { console.error('cargarEventosExamen:', e) }
}

const cargarReuniones = async () => {
  try {
    const res = await api.get({ entity: 'reuniones', action: 'obtenerReuniones', payload: { anio: Number(anioFiltro.value) } })
    if ((res.ok || res.success) && res.payload) {
      reuniones.value = (res.payload || []).filter(r => r.categoria === 'reunion')
    }
  } catch (e) { console.error('cargarReuniones:', e) }
}

// Notas de TODOS los árbitros: una fila por evaluación (teorico/fisico).
// Usa la acción obtenerNotasPlanilla (hay que agregarla en examenes.php).
const cargarNotas = async () => {
  try {
    const res = await api.get({ entity: 'examenes', action: 'obtenerNotasPlanilla' })
    if ((res.ok || res.success) && res.payload && Array.isArray(res.payload)) {
      notasExamenes.value = indiceNotas(res.payload)
    } else {
      console.error('obtenerNotasPlanilla no devolvió datos. ¿Se agregó la función en examenes.php?', res)
    }
  } catch (e) { console.error('cargarNotas:', e) }
}

// Asistencias de TODOS los eventos, leídas directo de eventos_asistencia
// (estado 1 = presente, 0 = ausente). Al no pasar por la lista de árbitros,
// también trae las ausencias de los árbitros inactivos.
const cargarAsistencias = async () => {
  try {
    const res = await api.get({ entity: 'reuniones', action: 'obtenerAsistenciasPlanilla', payload: { anio: Number(anioFiltro.value) } })
    if ((res.ok || res.success) && res.payload && Array.isArray(res.payload)) {
      asistencias.value = indiceAsistencias(res.payload)
    } else {
      console.error('obtenerAsistenciasPlanilla no devolvió datos. ¿Se agregó la función en reuniones.php?', res)
    }
  } catch (e) { console.error('cargarAsistencias:', e) }
}

const { cargar: cargarReglasAprobacion, porcentajeTeorico } = useReglasExamen()

const cargarTodo = async () => {
  cargando.value = true
  await Promise.all([
    cargarArbitros(), cargarGrupos(), cargarEventosExamen(),
    cargarReuniones(), cargarNotas(), cargarAsistencias(), cargarReglasAprobacion()
  ])
  if (!grupoActivo.value && gruposTabs.value.length > 0) grupoActivo.value = gruposTabs.value[0]
  cargando.value = false
}

// Las reuniones y las asistencias se piden por año
watch(anioFiltro, async () => {
  cargando.value = true
  await Promise.all([cargarReuniones(), cargarAsistencias()])
  cargando.value = false
})

watch(soloActivos, async () => {
  cargando.value = true
  await cargarArbitros()
  cargando.value = false
})

onMounted(cargarTodo)

/* ====================================================
   GRUPOS (SOLAPAS)
   ==================================================== */
const { etiquetaGrupo, perteneceAlGrupo, gruposTabs, contarArbitros, elegirGrupo, colorDeGrupo } = useGruposPlanilla({ arbitros, grupos, grupoActivo, modo: config.modoGrupos })


const arbitrosDelGrupo = computed(() => {
  if (!grupoActivo.value) return []
  return arbitros.value
    .filter(a => perteneceAlGrupo(a, grupoActivo.value))
    .sort((a, b) => `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`, 'es'))
})

const arbitrosVisibles = computed(() => {
  const b = normalizarTexto(busqueda.value)
  return arbitrosDelGrupo.value.filter(a =>
    (!b || normalizarTexto(`${a.apellido} ${a.nombre}`).includes(b)) && cumpleFiltro(a, columnasGrupo.value))
})

/* ====================================================
   FILTRO POR RESULTADO (también se aplica al Excel)
   ==================================================== */
const RESULTADOS = [
  { clave: '', etiqueta: 'Todos los resultados' },
  { clave: 'recuperar', etiqueta: 'Tienen que recuperar' },
  { clave: 'desaprobado', etiqueta: 'Desaprobaron' },
  { clave: 'ausente', etiqueta: 'Ausentes' },
  { clave: 'no lo hizo', etiqueta: 'No lo hicieron' },
  { clave: 'sinCargar', etiqueta: 'Sin nota cargada' }
]
const filtro = reactive({ resultado: '', tipo: '', idEvento: '' })

// El grupo no se toca: es la planilla que se está mirando
const hayFiltros = computed(() => !!(busqueda.value || soloActivos.value || filtro.resultado || anioFiltro.value !== anioActual()))
const limpiarFiltros = () => {
  busqueda.value = ''
  soloActivos.value = false
  anioFiltro.value = anioActual()
  Object.assign(filtro, { resultado: '', tipo: '', idEvento: '' })
}

const cumpleFiltro = (a, columnas) => {
  if (!filtro.resultado) return true
  const examenes = columnas
    .filter(c => c.esExamen && c._ts <= Date.now())
    .map(c => ({ id: c.id, porcentaje: porcentajeDe(c) }))
  const datos = { notas: notasExamenes.value, asistencias: asistencias.value }
  return cumpleResultado(datos, a.id, examenes, filtro.tipo ? [filtro.tipo] : TIPOS_EXAMEN, filtro.resultado, filtro.idEvento)
}

/* ====================================================
   COLUMNAS DEL GRUPO ACTIVO (orden cronológico)
   Asamblea (Teó/Fís) → Recuperatorio (Teó/Fís) → Reuniones →
   siguiente asamblea... según las fechas de los eventos.
   ==================================================== */
const examenAplicaAlGrupo = (ev, g) => {
  if (Number(ev.todos_grupos) === 1) return true
  if (g.clave === 'singrupo') return Number(ev.todos_grupos) === 1
  if (!g.id) return true
  return String(ev.id_grupos ?? '').split(',').map(s => s.trim()).includes(String(g.id))
}

const reunionAplicaAlGrupo = (r, g) => {
  if (r.todosLosGrupos || Number(r.todos_grupos) === 1) return true
  if (g.clave === 'singrupo') return false
  // Por ids si vienen; si no, por nombres de grupo
  const ids = String(r.id_grupos ?? '').split(',').map(s => s.trim()).filter(Boolean)
  if (ids.length > 0 && g.id) return ids.includes(String(g.id))
  const nombres = (r.nombresGrupos || []).map(normalizarTexto)
  if (nombres.length > 0) {
    return nombres.includes(normalizarTexto(etiquetaGrupo(g))) || nombres.includes(normalizarTexto(g.nombre))
  }
  // Sin info de grupo: para el coordinador la reunión ya llega filtrada por el backend,
  // así que se muestra en su grupo; para el admin no se puede ubicar.
  return props.modo === 'coordinador'
}

const fechaDeEvento = (ev) => ev.fecha_examen || ev.fecha_formateada || ev.fecha_evento || ev.fecha || ''

/* ====================================================
   FILTRO DE AÑO (por defecto, el año en curso)
   ==================================================== */
const anioDeEvento = (ev) => {
  const ts = parseFechaFlexible(fechaDeEvento(ev))
  return ts ? String(new Date(ts).getFullYear()) : ''
}

const aniosDisponibles = computed(() =>
  conAnioActual([...eventosExamen.value, ...reuniones.value].map(anioDeEvento).filter(Boolean))
)

const examenesDelAnio = computed(() => eventosExamen.value.filter(ev => anioDeEvento(ev) === anioFiltro.value))
const reunionesDelAnio = computed(() => reuniones.value.filter(r => anioDeEvento(r) === anioFiltro.value))

const columnasGrupo = computed(() => {
  if (!grupoActivo.value) return []
  const g = grupoActivo.value

  // Primero todos los exámenes (asambleas y recuperatorios) por fecha,
  // después todas las reuniones por fecha: bloques contiguos.
  const examenes = examenesDelAnio.value
    .filter(ev => examenAplicaAlGrupo(ev, g))
    .map(ev => ({
      clave: `ex-${ev.id}`,
      esExamen: true,
      id: ev.id,
      titulo: ev.titulo || (ev.categoria === 'recuperatorio' ? 'Recuperatorio' : 'Asamblea'),
      categoria: ev.categoria,
      fechaCorta: fechaCortaDe(fechaDeEvento(ev)),
      _ts: parseFechaFlexible(fechaDeEvento(ev))
    }))
    .sort((a, b) => a._ts - b._ts)

  const reunionesCols = reunionesDelAnio.value
    .filter(r => reunionAplicaAlGrupo(r, g))
    .map(r => ({
      clave: `re-${r.id}`,
      esExamen: false,
      id: r.id,
      titulo: r.titulo || 'Reunión',
      categoria: 'reunion',
      fechaCorta: fechaCortaDe(fechaDeEvento(r)),
      _ts: parseFechaFlexible(fechaDeEvento(r))
    }))
    .sort((a, b) => a._ts - b._ts)

  // Marca visual: la primera reunión lleva un separador a la izquierda
  if (reunionesCols.length > 0) reunionesCols[0].separador = true

  return [...examenes, ...reunionesCols]
})

// Al cambiar de grupo o de año, el examen elegido en el filtro puede no estar más
watch(columnasGrupo, (columnas) => {
  if (filtro.idEvento && !columnas.some(c => c.esExamen && c.id === filtro.idEvento)) filtro.idEvento = ''
})

// Porcentaje del teórico según la fecha de cada examen (dos valores si cambió durante el año)
const porcentajeDe = (col) => porcentajeTeorico('arbitros', col?._ts)
const textoPorcentajes = computed(() => {
  const valores = new Set(columnasGrupo.value.filter(c => c.esExamen).map(porcentajeDe))
  return valores.size ? [...valores].join(' o ') : porcentajeTeorico('arbitros', Date.now())
})

const totalColumnasFisicas = computed(() =>
  columnasGrupo.value.reduce((total, c) => total + (c.esExamen ? 2 : 1), 0)
)

/* ====================================================
   CELDAS
   ==================================================== */
const notaDe = (a, col, tipo) => notasExamenes.value[`${col.id}|${a.id}|${tipo}`] || null
const asistenciaDe = (a, col) => asistencias.value[`${col.id}|${a.id}`] || ''


const textoCeldaExamen = (a, col, tipo) => {
  const nota = notaDe(a, col, tipo)
  if (nota) {
    if (nota.estado === 'no lo hizo') return 'No lo hizo'
    if (nota.estado === 'ausente') return 'AUS'
    // Físico: nivel alcanzado + resultado (los cargados antes pueden no tener nivel)
    if (tipo === 'fisico') {
      const nivel = String(nota.calificacion ?? '').trim()
      const resultado = nota.estado === 'aprobado' ? 'APROB.' : nota.estado === 'desaprobado' ? 'DESAP.' : (nota.estado || '').toUpperCase()
      return nivel ? `${nivel} · ${resultado}` : resultado
    }
    const cal = String(nota.calificacion ?? '').trim()
    if (cal !== '') return cal
    if (nota.estado === 'aprobado') return 'APROB.'
    if (nota.estado === 'desaprobado') return 'DESAP.'
    return nota.estado ? nota.estado.toUpperCase() : ''
  }
  // Sin evaluación cargada: si figura ausente en la asistencia del evento, mostrarlo
  if (asistenciaDe(a, col) === 'ausente') return 'AUS'
  return ''
}

const claseCeldaExamen = (a, col, tipo) => {
  const nota = notaDe(a, col, tipo)
  if (nota) {
    if (nota.estado === 'no lo hizo') return 'celda-gris'
    if (nota.estado === 'ausente') return 'celda-gris'
    // Umbral SOLO para el teórico: verde desde el porcentaje de la fecha del examen, rojo con menos.
    // El físico se colorea siempre por su estado.
    if (tipo === 'teorico') {
      const num = notaNumerica(nota.calificacion)
      if (num !== null) return num >= porcentajeDe(col) ? 'celda-verde' : 'celda-roja'
    }
    if (nota.estado === 'aprobado') return 'celda-verde'
    if (nota.estado === 'desaprobado') return 'celda-roja'
    return ''
  }
  if (asistenciaDe(a, col) === 'ausente') return 'celda-gris'
  return ''
}

const textoCeldaReunion = (a, col) => {
  const asis = asistenciaDe(a, col)
  if (asis === 'presente') return 'P'
  if (asis === 'ausente') return 'A'
  return ''
}

const claseCeldaReunion = (a, col) => {
  const asis = asistenciaDe(a, col)
  if (asis === 'presente') return 'celda-verde'
  if (asis === 'ausente') return 'celda-roja'
  return ''
}

/* ====================================================
   EDICIÓN INLINE (solo asambleas y recuperatorios)
   Guarda en examenes_panel vía guardarNotaPlanilla, la
   misma tabla que usa Exámenes Generales: los cambios
   se ven en ambas pantallas. Las reuniones NO se editan
   acá (se cargan desde su propia pantalla).
   ==================================================== */
const editor = ref(null)
const editorInputRef = ref(null)

const esCeldaEnEdicion = (a, col, tipo) => {
  const e = editor.value
  return !!e && e.idArbitro === a.id && e.idEvento === col.id && e.tipo === tipo
}

const abrirEditor = async (a, col, tipo) => {
  if (!config.editable || !col.esExamen) return
  if (editor.value && editor.value.guardando) return

  const existente = notaDe(a, col, tipo)
  const estaAusente = asistenciaDe(a, col) === 'ausente'
  editor.value = {
    idArbitro: a.id,
    idEvento: col.id,
    tipo,
    porcentaje: porcentajeDe(col),
    calificacion: existente ? String(existente.calificacion ?? '') : '',
    estado: existente ? existente.estado : (estaAusente ? 'ausente' : 'aprobado'),
    guardando: false
  }
  await nextTick()
  const inputs = [].concat(editorInputRef.value || [])
  const input = inputs.find(el => el && el.offsetParent !== null) || inputs[0]
  if (input) input.focus()
}

const cerrarEditor = () => { editor.value = null }

// En el teórico, al tipear la nota se autocompleta el estado según el porcentaje del examen
// (se puede cambiar a mano igual)
const alTipearNota = () => {
  const e = editor.value
  if (!e || e.tipo !== 'teorico') return
  const num = notaNumerica(e.calificacion)
  if (num !== null) e.estado = num >= e.porcentaje ? 'aprobado' : 'desaprobado'
}

// Guarda la ausencia de UN solo tipo (teórico o físico) en examenes_panel
const guardarAusenteTipo = async (idEvento, idArbitro, tipo) => {
  const res = await api.post({
    entity: 'examenes',
    action: 'guardarExamen',
    payload: { idEvento, idArbitro, detalles: [{ tipo, calificacion: '', estado: 'ausente' }] }
  })
  const ok = !!(res.ok || res.success)
  if (ok) {
    notasExamenes.value = {
      ...notasExamenes.value,
      [`${idEvento}|${idArbitro}|${tipo}`]: { calificacion: '', estado: 'ausente' }
    }
  }
  return ok
}

// Una ausencia general del evento (eventos_asistencia) se ve como AUS en las dos
// celdas. Antes de modificarla, se guarda como propia la del otro tipo si no
// tiene contenido, para que el cambio no la afecte.
const conservarAusenciaOtroTipo = async (e) => {
  if (asistencias.value[`${e.idEvento}|${e.idArbitro}`] !== 'ausente') return true
  const otroTipo = e.tipo === 'teorico' ? 'fisico' : 'teorico'
  if (notasExamenes.value[`${e.idEvento}|${e.idArbitro}|${otroTipo}`]) return true
  return guardarAusenteTipo(e.idEvento, e.idArbitro, otroTipo)
}

const guardarEditor = async () => {
  const e = editor.value
  if (!e || e.guardando) return
  e.guardando = true

  const claveNota = `${e.idEvento}|${e.idArbitro}|${e.tipo}`
  const claveAsis = `${e.idEvento}|${e.idArbitro}`

  try {
    // Caso AUSENTE: se guarda solo para este tipo y reemplaza la nota que hubiera.
    // El otro tipo y la asistencia general del evento no se tocan.
    if (e.estado === 'ausente') {
      if (await guardarAusenteTipo(e.idEvento, e.idArbitro, e.tipo)) {
        cerrarEditor()
      } else {
        toast({ titulo: 'Error', mensaje: 'No se pudo registrar la ausencia.', tipo: 'danger' })
        e.guardando = false
      }
      return
    }

    // Caso con NOTA (aprobado / desaprobado / no lo hizo)
    const res = await api.post({
      entity: 'examenes',
      action: 'guardarNotaPlanilla',
      payload: {
        idEvento: e.idEvento,
        idArbitro: e.idArbitro,
        tipo: e.tipo,
        calificacion: e.estado === 'no lo hizo' ? '' : String(e.calificacion ?? '').trim(),
        estado: e.estado
      }
    })

    if (res.ok || res.success) {
      const guardado = res.payload && typeof res.payload === 'object' ? res.payload : {}
      notasExamenes.value = {
        ...notasExamenes.value,
        [claveNota]: {
          calificacion: guardado.calificacion ?? (e.estado === 'no lo hizo' ? '' : String(e.calificacion ?? '').trim()),
          estado: guardado.estado || e.estado
        }
      }
      // Solo se avisa si se cargó un nivel y no se pudo calcular el resultado
      if (e.tipo === 'fisico' && e.estado !== 'no lo hizo' && String(e.calificacion ?? '').trim() !== '' && guardado.calculado === false) {
        toast({ titulo: 'Revisá el resultado', mensaje: 'El árbitro no tiene cargado el género o la fecha de nacimiento: se guardó el estado elegido a mano.', tipo: 'warning' })
      }

      // Tener una evaluación implica presente: registrar la asistencia
      // (igual que hace Exámenes Generales al guardar un examen)
      if (asistencias.value[claveAsis] !== 'presente' && await conservarAusenciaOtroTipo(e)) {
        asistencias.value = { ...asistencias.value, [claveAsis]: 'presente' }
        api.post({
          entity: 'reuniones',
          action: 'registrarAsistenciaArbitro',
          payload: { idArbitro: e.idArbitro, idEvento: e.idEvento, tipo: 'presente' }
        }).catch(err => console.error('registrarAsistenciaArbitro:', err))
      }

      cerrarEditor()
    } else {
      const mensaje = (res.payload && res.payload.mensaje) ? res.payload.mensaje : 'No se pudo guardar la nota.'
      toast({ titulo: 'Error', mensaje, tipo: 'danger' })
      e.guardando = false
    }
  } catch (err) {
    console.error('guardarEditor:', err)
    toast({ titulo: 'Error', mensaje: 'Fallo de conexión al guardar.', tipo: 'danger' })
    e.guardando = false
  }
}

// Borra el contenido de una sola celda: nota o AUS del tipo con
// borrarExamenPlanilla. Si además hay una ausencia general del evento, también
// se quita, conservando antes el AUS de la otra celda.
const borrarCelda = async () => {
  const e = editor.value
  if (!e || e.guardando) return

  const clave = `${e.idEvento}|${e.idArbitro}|${e.tipo}`
  const claveAsis = `${e.idEvento}|${e.idArbitro}`
  const hayNota = !!notasExamenes.value[clave]
  const ausenciaGeneral = asistencias.value[claveAsis] === 'ausente'
  // Si no hay nada cargado, solo cerrar
  if (!hayNota && !ausenciaGeneral) { cerrarEditor(); return }

  e.guardando = true
  try {
    let res = { ok: true }

    if (ausenciaGeneral) {
      if (!await conservarAusenciaOtroTipo(e)) {
        toast({ titulo: 'Error', mensaje: 'No se pudo conservar la otra evaluación.', tipo: 'danger' })
        e.guardando = false
        return
      }
      res = await api.post({
        entity: 'reuniones',
        action: 'borrarAsistenciaPlanilla',
        payload: { idEvento: e.idEvento, idArbitro: e.idArbitro }
      })
      if (res.ok || res.success) {
        const copia = { ...asistencias.value }
        delete copia[claveAsis]
        asistencias.value = copia
      }
    }

    if (hayNota && (res.ok || res.success)) {
      res = await api.post({
        entity: 'examenes',
        action: 'borrarExamenPlanilla',
        payload: { idEvento: e.idEvento, idArbitro: e.idArbitro, tipo: e.tipo }
      })
      if (res.ok || res.success) {
        const copia = { ...notasExamenes.value }
        delete copia[clave]
        notasExamenes.value = copia
      }
    }

    if (res.ok || res.success) {
      cerrarEditor()
    } else {
      const mensaje = (res.payload && res.payload.mensaje) ? res.payload.mensaje : 'No se pudo borrar.'
      toast({ titulo: 'Error', mensaje, tipo: 'danger' })
      e.guardando = false
    }
  } catch (err) {
    console.error('borrarExamenPlanilla:', err)
    toast({ titulo: 'Error', mensaje: 'Fallo de conexión al borrar.', tipo: 'danger' })
    e.guardando = false
  }
}

/* ====================================================
   EXPORTAR A EXCEL (una hoja por grupo)
   ==================================================== */
const textoExcelExamen = (a, col, tipo) => {
  const nota = notaDe(a, col, tipo)
  if (nota) {
    if (nota.estado === 'no lo hizo') return 'NO LO HIZO'
    if (nota.estado === 'ausente') return 'AUS'
    if (tipo === 'fisico') {
      const nivel = String(nota.calificacion ?? '').trim()
      const resultado = nota.estado === 'aprobado' ? 'APROBADO' : nota.estado === 'desaprobado' ? 'DESAPROBADO' : (nota.estado || '').toUpperCase()
      return nivel ? `${nivel} - ${resultado}` : resultado
    }
    const cal = String(nota.calificacion ?? '').trim()
    if (cal !== '') return cal
    if (nota.estado === 'aprobado') return 'APROBADO'
    if (nota.estado === 'desaprobado') return 'DESAPROBADO'
    return nota.estado ? nota.estado.toUpperCase() : ''
  }
  if (asistenciaDe(a, col) === 'ausente') return 'AUS'
  return ''
}

const textoExcelReunion = (a, col) => {
  const asis = asistenciaDe(a, col)
  if (asis === 'presente') return 'PRESENTE'
  if (asis === 'ausente') return 'AUSENTE'
  return ''
}

const nombreHoja = (texto, usados) => {
  let base = String(texto || 'Grupo').replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Grupo'
  let nombre = base
  let n = 2
  while (usados.has(nombre)) {
    nombre = `${base.slice(0, 28)} ${n}`
    n++
  }
  usados.add(nombre)
  return nombre
}

// Relleno ARGB para cada color de celda (sin el # y con FF de alfa adelante)
const RELLENO = {
  verde: 'FFD1E7DD',
  roja: 'FFF8D7DA',
  gris: 'FFE9ECEF',
  cabecera: 'FFF1F3F5',
  ninguno: null
}
const FUENTE_COLOR = {
  verde: 'FF0F5132',
  roja: 'FF842029',
  gris: 'FF6C757D'
}

// Reusa la lógica de color de la vista, devolviendo la clave del relleno
const colorCeldaExamen = (a, col, tipo) => {
  const clase = claseCeldaExamen(a, col, tipo)
  if (clase === 'celda-verde') return 'verde'
  if (clase === 'celda-roja') return 'roja'
  if (clase === 'celda-gris') return 'gris'
  return 'ninguno'
}
const colorCeldaReunion = (a, col) => {
  const clase = claseCeldaReunion(a, col)
  if (clase === 'celda-verde') return 'verde'
  if (clase === 'celda-roja') return 'roja'
  return 'ninguno'
}

const pintarCelda = (celda, colorKey, opciones = {}) => {
  celda.alignment = { horizontal: opciones.left ? 'left' : 'center', vertical: 'middle', wrapText: !!opciones.wrap }
  celda.border = {
    top: { style: 'thin', color: { argb: 'FFD4D4D8' } },
    left: { style: 'thin', color: { argb: 'FFD4D4D8' } },
    bottom: { style: 'thin', color: { argb: 'FFD4D4D8' } },
    right: { style: 'thin', color: { argb: 'FFD4D4D8' } }
  }
  const relleno = RELLENO[colorKey]
  if (relleno) {
    celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: relleno } }
  }
  const fuenteColor = FUENTE_COLOR[colorKey]
  celda.font = {
    bold: !!opciones.bold,
    color: fuenteColor ? { argb: fuenteColor } : { argb: 'FF212529' },
    size: opciones.size || 11
  }
}

const descargarExcel = async () => {
  const wb = new (await cargarExcelJS()).Workbook()
  const usados = new Set()

  gruposTabs.value.forEach((g, indiceGrupo) => {
    // Columnas de este grupo (misma lógica que la vista: exámenes primero, reuniones después)
    const columnas = [
      ...examenesDelAnio.value.filter(ev => examenAplicaAlGrupo(ev, g)).map(ev => ({
        esExamen: true, id: ev.id,
        titulo: ev.titulo || (ev.categoria === 'recuperatorio' ? 'Recuperatorio' : 'Asamblea'),
        fechaCorta: fechaCortaDe(fechaDeEvento(ev)),
        _ts: parseFechaFlexible(fechaDeEvento(ev))
      })).sort((a, b) => a._ts - b._ts),
      ...reunionesDelAnio.value.filter(r => reunionAplicaAlGrupo(r, g)).map(r => ({
        esExamen: false, id: r.id,
        titulo: 'Reunión',
        fechaCorta: fechaCortaDe(fechaDeEvento(r)),
        _ts: parseFechaFlexible(fechaDeEvento(r))
      })).sort((a, b) => a._ts - b._ts)
    ]

    const lista = arbitros.value
      .filter(a => perteneceAlGrupo(a, g) && cumpleFiltro(a, columnas))
      .sort((a, b) => `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`, 'es'))

    const ws = wb.addWorksheet(nombreHoja(etiquetaGrupo(g), usados), {
      views: [{ state: 'frozen', xSplit: 1, ySplit: 2 }] // fija árbitro + cabecera
    })

    // Color de la solapa igual al de la vista
    ws.properties.tabColor = { argb: 'FF' + colorDeGrupo(indiceGrupo).replace('#', '').toUpperCase() }

    // ---- Cabecera de dos filas ----
    const fila1 = ['ÁRBITRO']
    const fila2 = ['']
    columnas.forEach(col => {
      if (col.esExamen) {
        const etiqueta = `${col.titulo}${col.fechaCorta ? ' (' + col.fechaCorta + ')' : ''}`.toUpperCase()
        fila1.push(etiqueta, '')
        fila2.push('TEÓRICO', 'FÍSICO')
      } else {
        fila1.push(`REUNIÓN ${col.fechaCorta}`.trim())
        fila2.push('ASISTENCIA')
      }
    })
    ws.addRow(fila1)
    ws.addRow(fila2)

    // ---- Filas de datos ----
    lista.forEach(a => {
      const fila = [`${a.apellido}, ${a.nombre}`]
      columnas.forEach(col => {
        if (col.esExamen) {
          fila.push(textoExcelExamen(a, col, 'teorico'), textoExcelExamen(a, col, 'fisico'))
        } else {
          fila.push(textoExcelReunion(a, col))
        }
      })
      ws.addRow(fila)
    })

    // ---- Merges de cabecera ----
    ws.mergeCells(1, 1, 2, 1) // ÁRBITRO ocupa las dos filas
    let c = 2
    columnas.forEach(col => {
      if (col.esExamen) {
        ws.mergeCells(1, c, 1, c + 1) // título abarca teórico+físico
        c += 2
      } else {
        ws.mergeCells(1, c, 2, c) // reunión ocupa las dos filas
        c += 1
      }
    })

    // ---- Estilos de cabecera ----
    ws.getRow(1).eachCell({ includeEmpty: true }, celda => pintarCelda(celda, 'cabecera', { bold: true, wrap: true, size: 10 }))
    ws.getRow(2).eachCell({ includeEmpty: true }, celda => pintarCelda(celda, 'cabecera', { bold: true, size: 10 }))

    // ---- Estilos de datos (con los colores del front) ----
    lista.forEach((a, i) => {
      const filaExcel = ws.getRow(i + 3)
      pintarCelda(filaExcel.getCell(1), 'ninguno', { left: true, bold: true }) // nombre
      let cc = 2
      columnas.forEach(col => {
        if (col.esExamen) {
          pintarCelda(filaExcel.getCell(cc), colorCeldaExamen(a, col, 'teorico'), { bold: true })
          pintarCelda(filaExcel.getCell(cc + 1), colorCeldaExamen(a, col, 'fisico'), { bold: true })
          cc += 2
        } else {
          pintarCelda(filaExcel.getCell(cc), colorCeldaReunion(a, col), { bold: true })
          cc += 1
        }
      })
    })

    // ---- Anchos ----
    ws.getColumn(1).width = 26
    let cw = 2
    columnas.forEach(col => {
      if (col.esExamen) { ws.getColumn(cw).width = 13; ws.getColumn(cw + 1).width = 13; cw += 2 }
      else { ws.getColumn(cw).width = 12; cw += 1 }
    })
    ws.getRow(1).height = 30
  })

  // Descargar
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `resumen_por_grupos_${anioFiltro.value}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<style scoped>
/* ====================================================
   TABLA TIPO EXCEL
   ==================================================== */
/* Scroll propio (vertical y horizontal): la fila de títulos y la primera columna quedan fijas */
.tabla-scroll {
  max-height: 70vh;
  overflow: auto;
}

.tabla-excel {
  border-collapse: separate;
  border-spacing: 0;
  width: max-content;
  min-width: 100%;
  font-size: 0.8rem;
  background: var(--o-tarjeta, #fff);
}

.tabla-excel th,
.tabla-excel td {
  border-right: 1px solid var(--o-borde, #d4d4d8);
  border-bottom: 1px solid var(--o-borde, #d4d4d8);
  padding: 4px 8px;
  white-space: nowrap;
}

/* Cabeceras estilo planilla */
.tabla-excel thead th {
  background-color: var(--o-chip, #f1f3f5);
  color: var(--o-texto, #343a40);
  position: sticky;
  top: 0;
  z-index: 5;
  text-align: center;
  vertical-align: middle;
  font-size: 0.7rem;
}
/* El encabezado tiene dos filas (evento + TEÓRICO/FÍSICO): se fija el thead completo,
   así las dos filas bajan juntas y la segunda no pasa por encima de la primera */
.tabla-excel thead {
  position: sticky;
  top: 0;
  z-index: 7;
}
.tabla-excel thead th {
  position: static;
}
.tabla-excel thead .esquina {
  position: sticky;
  left: 0;
}

.th-evento { min-width: 140px; }
.th-subtipo { font-weight: 600; color: var(--o-texto-suave, #6c757d); }
.fecha-evento { font-size: 0.7rem; color: var(--o-texto-suave, #6c757d); font-weight: 500; }
.texto-recortado { max-width: 180px; overflow: hidden; text-overflow: ellipsis; margin: 0 auto; }

/* Reuniones: columna angosta, solo la fecha */
.th-reunion { min-width: 48px; max-width: 60px; padding: 6px 4px; }

/* Separador visual entre el bloque de exámenes y el de reuniones */
.sep-reuniones { border-left: 2px solid var(--o-borde, #adb5bd) !important; }

/* Primera columna fija (árbitro) */
.col-arbitro {
  position: sticky;
  left: 0;
  background-color: var(--o-tarjeta, #fff);
  z-index: 6;
  min-width: 190px;
  text-align: left !important;
}
.tabla-excel thead .esquina {
  z-index: 8;
  background-color: var(--o-chip, #e9ecef);
}
.celda-nombre {
  font-weight: 600;
  color: var(--o-texto, #212529);
  border-right: 2px solid var(--o-borde, #adb5bd) !important;
}

/* Celdas de datos */
.celda {
  text-align: center;
  min-width: 44px;
  color: var(--o-texto, #212529);
}
.celda-verde { background-color: var(--o-verde-fondo, #d1e7dd); color: var(--o-verde-texto, #0f5132); font-weight: 600; }
.celda-roja { background-color: var(--o-rojo-fondo, #f8d7da); color: var(--o-rojo-texto, #842029); font-weight: 600; }
.celda-gris { background-color: var(--o-chip, #e9ecef); color: var(--o-texto-suave, #6c757d); font-weight: 600; }
.cuadrito.bg-success-subtle { background-color: var(--o-verde-fondo, #d1e7dd) !important; }
.cuadrito.bg-danger-subtle { background-color: var(--o-rojo-fondo, #f8d7da) !important; }
.cuadrito.bg-secondary-subtle { background-color: var(--o-chip, #e9ecef) !important; }

/* ====================================================
   EDICIÓN INLINE DE CELDAS
   ==================================================== */
.celda-editable { cursor: pointer; }
.celda-editable:hover { outline: 2px solid #dc2626; outline-offset: -2px; }

.editor-celda {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 2px;
  cursor: default;
}

.editor-input {
  width: 52px;
  border: 1px solid #dc2626;
  border-radius: 4px;
  padding: 2px 4px;
  font-size: 0.75rem;
  text-align: center;
}

.editor-select {
  border: 1px solid var(--o-borde, #ced4da);
  border-radius: 4px;
  padding: 2px;
  font-size: 0.7rem;
  max-width: 92px;
}

.editor-botones { display: flex; gap: 2px; }

.btn-mini {
  border: none;
  border-radius: 4px;
  width: 22px;
  height: 22px;
  font-size: 0.7rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.btn-mini.ok { background-color: #198754; color: #fff; }
.btn-mini.borrar { background-color: var(--o-rojo-fondo, #f8d7da); color: var(--o-rojo-texto, #842029); }
.btn-mini.no { background-color: var(--o-chip, #e9ecef); color: var(--o-texto-medio, #495057); }
.btn-mini:disabled { opacity: 0.6; }

/* ====================================================
   BUSCADOR CON BOTÓN DE LIMPIAR (X)
   ==================================================== */
.busqueda-wrap {
  position: relative;
  max-width: 200px;
  flex: 0 0 auto;
}

.busqueda-wrap input {
  padding-right: 30px;
}

.btn-limpiar-busqueda {
  position: absolute;
  top: 50%;
  right: 6px;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  color: var(--o-texto-suave, #adb5bd);
  padding: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 0.75rem;
  line-height: 1;
}

.btn-limpiar-busqueda:hover {
  color: var(--o-rojo-texto, #dc2626);
}
</style>
<style scoped src="@/assets/css/planilla-general.css"></style>
