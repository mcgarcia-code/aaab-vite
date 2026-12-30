<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Tablero del curso · lo que hay que hacer, quién necesita atención y lo que viene</p>
          <div class="d-flex gap-2 align-items-center justify-content-center">
            <select v-model="anio" class="form-select shadow-sm border-secondary-subtle fw-semibold text-dark" style="width: 110px;" aria-label="Año">
              <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
            </select>
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarTodo" />
          </div>
        </div>

        <div class="card-body bg-white p-3 p-md-4">
          <EstadoCargando v-if="cargando" texto="Cargando el tablero" />
          <EstadoVacio v-else-if="error" :error="true" @reintentar="cargarTodo" icono="bi-exclamation-triangle" :titulo="error" />

          <template v-else-if="datos">
            <!-- PARA HACER -->
            <h2 class="titulo-bloque"><i class="bi bi-list-check me-2"></i>Para hacer</h2>
            <div class="row g-2 mb-4">
              <div v-for="p in paraHacer" :key="p.clave" class="col-6 col-lg-4 col-xl">
                <RouterLink :to="p.to" class="tarjeta-pendiente" :class="{ 'al-dia': !p.cantidad }">
                  <i class="bi" :class="p.icono"></i>
                  <div class="valor">{{ p.cantidad }}</div>
                  <div class="etiqueta">{{ p.cantidad === 1 ? p.singular : p.plural }}</div>
                </RouterLink>
              </div>
            </div>

            <!-- APERTURA Y CIERRE DE INSCRIPCIONES (no depende del año elegido arriba) -->
            <InscripcionesCurso />

            <!-- RESUMEN DEL AÑO -->
            <h2 class="titulo-bloque"><i class="bi bi-people me-2"></i>Alumnos {{ anio }}</h2>
            <div class="row g-2 mb-4">
              <div class="col-6 col-md-3"><div class="dato-resumen"><div class="valor">{{ filas.length }}</div><div class="etiqueta">En seguimiento</div></div></div>
              <div class="col-6 col-md-3"><div class="dato-resumen"><div class="valor text-success">{{ cuenta.aprobado }}</div><div class="etiqueta">Aprobaron</div></div></div>
              <div class="col-6 col-md-3"><div class="dato-resumen"><div class="valor text-danger">{{ cuenta.desaprobado }}</div><div class="etiqueta">Desaprobaron</div></div></div>
              <div class="col-6 col-md-3"><div class="dato-resumen"><div class="valor">{{ cuenta.pendiente }}</div><div class="etiqueta">Nota final pendiente</div></div></div>
            </div>

            <div class="row g-3 mb-4">
              <!-- EN RIESGO -->
              <div class="col-12 col-lg-7">
                <h2 class="titulo-bloque"><i class="bi bi-exclamation-triangle me-2 text-danger"></i>Necesitan atención <span class="badge bg-danger-subtle text-danger-emphasis ms-1">{{ enRiesgo.length }}</span></h2>
                <p class="small text-muted mb-2">Nota final pendiente y algo desaprobado o la asistencia por debajo del {{ ASISTENCIA_MINIMA }}%. Tocá el nombre para ver su ficha.</p>
                <div v-if="!enRiesgo.length" class="small text-success fw-bold"><i class="bi bi-check-circle-fill me-1"></i>Nadie en riesgo por ahora.</div>
                <div v-else class="d-flex flex-column gap-2">
                  <button v-for="r in enRiesgoVisibles" :key="r.fila.alumno.id" type="button" class="fila-alumno text-start" @click="fichaId = r.fila.alumno.id">
                    <div class="d-flex justify-content-between align-items-center gap-2">
                      <span class="fw-bold text-dark text-uppercase small text-break">{{ r.fila.alumno.apellido }}, {{ r.fila.alumno.nombre }}</span>
                      <span class="badge flex-shrink-0" :class="MODALIDADES_CURSO[r.fila.alumno.modalidadCurso]?.clase">{{ MODALIDADES_CURSO[r.fila.alumno.modalidadCurso]?.corta }}</span>
                    </div>
                    <div class="d-flex flex-wrap gap-1 mt-1">
                      <span v-for="m in r.motivos" :key="m" class="estado-pill estado-rojo">{{ m }}</span>
                    </div>
                  </button>
                  <button v-if="enRiesgo.length > LIMITE" type="button" class="btn btn-link btn-sm fw-bold text-decoration-none" @click="verTodosRiesgo = !verTodosRiesgo">
                    {{ verTodosRiesgo ? 'Ver menos' : `Ver los ${enRiesgo.length}` }}
                  </button>
                </div>
              </div>

              <!-- LISTOS PARA LA NOTA FINAL -->
              <div class="col-12 col-lg-5">
                <h2 class="titulo-bloque"><i class="bi bi-award me-2 text-success"></i>Listos para la nota final <span class="badge bg-success-subtle text-success-emphasis ms-1">{{ listos.length }}</span></h2>
                <p class="small text-muted mb-2">Tienen todo aprobado y la asistencia al día, pero la nota final sigue pendiente.</p>
                <div v-if="!listos.length" class="small text-muted fst-italic">Ninguno por ahora.</div>
                <div v-else class="d-flex flex-column gap-1">
                  <button v-for="f in listos" :key="f.alumno.id" type="button" class="fila-alumno text-start d-flex justify-content-between align-items-center gap-2" @click="fichaId = f.alumno.id">
                    <span class="fw-bold text-dark text-uppercase small text-break">{{ f.alumno.apellido }}, {{ f.alumno.nombre }}</span>
                    <i class="bi bi-chevron-right text-muted"></i>
                  </button>
                  <button type="button" class="btn btn-success btn-sm fw-bold mt-2" @click="abrirLote">
                    <i class="bi bi-check2-all me-1"></i>Aprobar {{ listos.length === 1 ? 'al listo' : `a los ${listos.length} listos` }}
                  </button>
                  <RouterLink to="/panel-admin/curso-arbitros/alumnos?pestana=regulares" class="small fw-bold text-decoration-none mt-1">O cargar la nota de a uno en Alumnos regulares <i class="bi bi-arrow-right"></i></RouterLink>
                </div>
              </div>
            </div>

            <!-- PRÓXIMAMENTE -->
            <h2 class="titulo-bloque"><i class="bi bi-calendar-event me-2"></i>Próximamente</h2>
            <div class="row g-2">
              <div class="col-12 col-md-4">
                <div class="caja-proximo">
                  <div class="etiqueta-caja"><i class="bi bi-easel me-1"></i>Clases</div>
                  <div v-if="!datos.proximasClases.length" class="small text-muted fst-italic">No hay clases programadas.</div>
                  <div v-for="c in datos.proximasClases" :key="'c' + c.id" class="item-proximo">
                    <div class="fw-bold small text-dark text-break">{{ c.titulo }}</div>
                    <div class="text-muted texto-chico">{{ fechaCorta(c.fecha) }}<template v-if="c.hora"> · {{ c.hora }}</template><template v-if="c.lugar"> · {{ c.lugar }}</template> · {{ c.curso === 'ambos' ? 'Ambos cursos' : MODALIDADES_CURSO[c.curso]?.corta }}</div>
                  </div>
                </div>
              </div>
              <div class="col-12 col-md-4">
                <div class="caja-proximo">
                  <div class="etiqueta-caja"><i class="bi bi-people me-1"></i>Encuentros de mini</div>
                  <div v-if="!datos.proximosMini.length" class="small text-muted fst-italic">No hay encuentros programados.</div>
                  <div v-for="m in datos.proximosMini" :key="'m' + m.id" class="item-proximo">
                    <div class="fw-bold small text-dark text-break">{{ m.titulo }}</div>
                    <div class="text-muted texto-chico">{{ fechaCorta(m.fecha) }}<template v-if="m.hora"> · {{ m.hora }}</template><template v-if="m.lugar"> · {{ m.lugar }}</template></div>
                    <div class="texto-chico" :class="m.convocados ? 'text-muted' : 'text-danger fw-bold'">{{ m.convocados ? `${m.convocados} convocados` : 'Sin convocados todavía' }}</div>
                  </div>
                </div>
              </div>
              <div class="col-12 col-md-4">
                <div class="caja-proximo">
                  <div class="etiqueta-caja"><i class="bi bi-journal-check me-1"></i>Exámenes</div>
                  <div v-if="!datos.proximosExamenes.length" class="small text-muted fst-italic">No hay exámenes programados.</div>
                  <div v-for="e in datos.proximosExamenes" :key="'e' + e.id" class="item-proximo">
                    <div class="fw-bold small text-dark text-break">{{ e.titulo }}</div>
                    <div class="text-muted texto-chico">{{ fechaCorta(e.fecha) }} · {{ ETIQUETAS_TIPO_EXAMEN[e.tipo] }}<template v-if="e.online"> · online</template></div>
                    <div v-if="e.online && !e.habilitado" class="texto-chico text-warning-emphasis fw-bold">Todavía no habilitado para rendir</div>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- APROBAR EN LOTE -->
    <ModalBase :show="mostrarLote" :hay-cambios="!!observacionLote" @close="mostrarLote = false" icono="workspace_premium" colorIcono="bg-success-subtle text-success" maxWidth="560px">
      <template #header>
        <div class="text-center w-100">
          <span class="fw-bold fs-5">Aprobar el curso</span>
          <div class="text-muted small mt-1">{{ seleccionLote.length }} de {{ listos.length }} alumnos elegidos</div>
        </div>
      </template>
      <div class="text-start">
        <p class="small text-muted">Tienen todo cumplido. Destildá a quien no quieras aprobar todavía.</p>
        <div class="d-flex flex-column gap-1 mb-3 lista-lote">
          <label v-for="f in listos" :key="'l' + f.alumno.id" class="fila-alumno d-flex align-items-center gap-2 small">
            <input v-model="seleccionLote" class="form-check-input m-0" type="checkbox" :value="f.alumno.id">
            <span class="fw-bold text-dark text-uppercase text-break flex-grow-1">{{ f.alumno.apellido }}, {{ f.alumno.nombre }}</span>
            <span class="badge flex-shrink-0" :class="MODALIDADES_CURSO[f.alumno.modalidadCurso]?.clase">{{ MODALIDADES_CURSO[f.alumno.modalidadCurso]?.corta }}</span>
          </label>
        </div>
        <label for="obs-lote" class="form-label small fw-bold text-dark">Observación para todos (opcional, la ven los alumnos)</label>
        <textarea id="obs-lote" v-model.trim="observacionLote" rows="2" maxlength="500" class="form-control"></textarea>
        <div class="form-text">Cada alumno pasa a Aprobado, recibe el aviso por notificación y email, ve el acceso para registrarse como árbitro y puede descargar su certificado. Queda en el historial de cada uno.</div>
      </div>
      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="button" class="btn btn-success rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="aprobandoLote || !seleccionLote.length" @click="aprobarLote">
          <span v-if="aprobandoLote" class="spinner-border spinner-border-sm me-1"></span>
          Aprobar {{ seleccionLote.length }}
        </button>
      </template>
    </ModalBase>

    <!-- FICHA DEL ALUMNO -->
    <FichaAlumnoCurso :id-alumno="fichaId" @close="fichaId = null" @cambio="cargar" />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import FichaAlumnoCurso from '@/components/panel-admin/curso-arbitros/ficha/FichaAlumnoCurso.vue'
import InscripcionesCurso from '@/components/panel-admin/curso-arbitros/InscripcionesCurso.vue'
import ModalBase from '@/components/ModalBase.vue'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { armarSeguimiento, queDebe, ETIQUETAS_TIPO_EXAMEN } from '@/composables/useSeguimientoCurso'
import { ASISTENCIA_MINIMA, colorAsistencia } from '@/composables/useAsistenciaCurso'
import { conAnioActual, anioActual } from '@/utils/anios'
import { MESES_CORTOS } from '@/utils/fechas'

useHead({ title: 'Tablero del Curso | AAAB' })

const { pendientesCurso, cargarPendientes } = useModulosAdmin()

const anio = ref(Number(anioActual()))
const anios = computed(() => conAnioActual([Number(anioActual()) + 1]).map(Number))
const datos = ref(null)
const cargando = ref(false)
const error = ref('')
const fichaId = ref(null)
const LIMITE = 8
const verTodosRiesgo = ref(false)

const cargar = async () => {
  cargando.value = true
  error.value = ''
  const res = await api.get({ entity: 'ficha_curso_arbitro', action: 'obtenerTableroCurso', payload: { anio: anio.value } })
  if (res?.ok) datos.value = res.payload
  else error.value = res?.message || 'No se pudo cargar el tablero'
  cargando.value = false
}
const cargarTodo = () => Promise.all([cargar(), cargarPendientes()])

watch(anio, cargar)
onMounted(cargarTodo)

const filas = computed(() => (datos.value ? armarSeguimiento(datos.value.seguimiento) : []))
const cuenta = computed(() => {
  const c = { aprobado: 0, desaprobado: 0, pendiente: 0 }
  filas.value.forEach(f => { c[f.notaFinal]++ })
  return c
})

// Exámenes ya tomados (no prácticos ni recuperatorios) con alumnos de su curso sin nota cargada
const examenesSinNotas = computed(() => {
  if (!datos.value) return []
  const { examenes, notas, alumnos } = datos.value.seguimiento
  const conNota = new Set(notas.map(n => `${n.idExamen}-${n.idAlumno}`))
  return examenes
    .filter(e => e.fecha < datos.value.hoy && !e.idExamenOriginal && !e.esRecuperatorioParcialitos && e.tipo !== 'practico')
    .map(e => ({
      examen: e,
      faltan: alumnos.filter(a => (e.curso === 'ambos' || e.curso === a.modalidadCurso) && !conNota.has(`${e.id}-${a.id}`)).length,
    }))
    .filter(x => x.faltan > 0)
})

const paraHacer = computed(() => [
  ...pendientesCurso.value.map(p => ({ clave: p.clave, to: p.to, icono: p.icono, cantidad: p.cantidad, singular: p.singular, plural: p.plural })),
  {
    clave: 'examenesSinNotas',
    to: '/panel-admin/curso-arbitros/examenes-curso',
    icono: 'bi-journal-x',
    cantidad: examenesSinNotas.value.length,
    singular: 'examen tomado con notas sin cargar',
    plural: 'exámenes tomados con notas sin cargar',
  },
])

// En riesgo: nota final pendiente y algo desaprobado o asistencia por debajo del mínimo
const motivosRiesgo = (f) => {
  const m = []
  if (colorAsistencia(f.asistencia.porcentaje) === 'roja') m.push(`Asistencia ${f.asistencia.porcentaje}%`)
  if (f.alumno.modalidadCurso === 'anual' && colorAsistencia(f.mini.porcentaje) === 'roja') m.push(`Mini ${f.mini.porcentaje}%`)
  if (f.final === 'desaprobado' || f.final === 'recuperando') m.push(f.final === 'recuperando' ? 'Teórico final desaprobado (recupera)' : 'Teórico final desaprobado')
  if (f.practico === 'desaprobado' || f.practico === 'recuperando') m.push('Práctico desaprobado')
  if (f.fisico === 'desaprobado' || f.fisico === 'recuperando') m.push(f.fisico === 'recuperando' ? 'Físico desaprobado (recupera)' : 'Físico desaprobado')
  return m
}
const enRiesgo = computed(() => filas.value
  .filter(f => f.notaFinal === 'pendiente')
  .map(fila => ({ fila, motivos: motivosRiesgo(fila) }))
  .filter(r => r.motivos.length)
  .sort((a, b) => b.motivos.length - a.motivos.length))
const enRiesgoVisibles = computed(() => (verTodosRiesgo.value ? enRiesgo.value : enRiesgo.value.slice(0, LIMITE)))

const listos = computed(() => filas.value.filter(f => f.notaFinal === 'pendiente' && !queDebe(f).length))

// Aprobar a los listos en lote (se puede destildar a alguno)
const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))
const mostrarLote = ref(false)
const seleccionLote = ref([])
const observacionLote = ref('')
const aprobandoLote = ref(false)
const abrirLote = () => {
  seleccionLote.value = listos.value.map(f => f.alumno.id)
  observacionLote.value = ''
  mostrarLote.value = true
}
const aprobarLote = async () => {
  aprobandoLote.value = true
  const res = await api.post({ entity: 'legajos_curso_arbitro', action: 'cambiarEstadoCursoLote', payload: { ids: seleccionLote.value, estado: 'aprobado', motivo: observacionLote.value } })
  aprobandoLote.value = false
  if (!res?.ok) {
    notificar({ titulo: 'Error', mensaje: res?.message || 'No se pudo aprobar', tipo: 'danger' })
    return
  }
  toast({ titulo: 'Listo', mensaje: `${res.payload.cambiados} ${res.payload.cambiados === 1 ? 'alumno aprobó' : 'alumnos aprobaron'} el curso.`, tipo: 'success' })
  mostrarLote.value = false
  observacionLote.value = ''
  cargar()
}

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const fechaCorta = (f) => {
  if (!f) return ''
  const d = new Date(`${String(f).slice(0, 10)}T12:00:00`)
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}`
}
</script>

<style scoped src="@/assets/css/panel-admin-curso.css"></style>
<style scoped>
.titulo-bloque { font-size: 0.85rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; color: var(--o-texto, #0f172a); margin-bottom: 10px; }
.tarjeta-pendiente {
  display: block; height: 100%; text-decoration: none; border-radius: 12px; padding: 12px; text-align: center;
  background: var(--o-rojo-fondo, #fef2f2); border: 1px solid var(--o-rojo-borde, #fecaca); color: var(--o-rojo-texto, #991b1b);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.tarjeta-pendiente:hover { transform: translateY(-2px); box-shadow: 0 6px 14px rgba(15, 23, 42, 0.12); }
.tarjeta-pendiente.al-dia { background: var(--o-superficie, #f8fafc); border-color: var(--o-borde, #e2e8f0); color: var(--o-texto-suave, #64748b); }
.tarjeta-pendiente i { font-size: 1.2rem; }
.tarjeta-pendiente .valor { font-size: 1.5rem; font-weight: 800; line-height: 1.1; margin-top: 2px; }
.tarjeta-pendiente .etiqueta { font-size: 0.72rem; font-weight: 700; line-height: 1.2; }
.dato-resumen { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; padding: 10px; text-align: center; height: 100%; }
.dato-resumen .valor { font-size: 1.4rem; font-weight: 800; line-height: 1.1; }
.dato-resumen .etiqueta { font-size: 0.7rem; color: var(--o-texto-suave, #64748b); font-weight: 700; text-transform: uppercase; }
.fila-alumno { width: 100%; background: var(--o-tarjeta, #fff); border: 1px solid var(--o-borde, #e2e8f0); border-radius: 10px; padding: 8px 12px; }
.fila-alumno:hover { border-color: #dc2626; }
.lista-lote { max-height: 45vh; overflow-y: auto; }
label.fila-alumno { cursor: pointer; }
.caja-proximo { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; padding: 12px; height: 100%; }
.etiqueta-caja { font-size: 0.72rem; font-weight: 800; text-transform: uppercase; color: var(--o-texto-suave, #64748b); margin-bottom: 8px; }
.item-proximo + .item-proximo { border-top: 1px dashed var(--o-borde, #e2e8f0); margin-top: 8px; padding-top: 8px; }
.texto-chico { font-size: 0.75rem; }
</style>
