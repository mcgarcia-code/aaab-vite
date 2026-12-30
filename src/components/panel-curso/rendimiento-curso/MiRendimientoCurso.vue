<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">
    <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">
      <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center border-bottom gap-3">
        <p class="seccion-descripcion">Asistencia, mini y promedio</p>
        <BotonHerramienta tipo="actualizar" class="flex-shrink-0" :cargando="cargando" @click="cargar" />
      </div>

      <!-- Pestañas del grupo (Agenda / Mi progreso) -->
      <PestanasGrupo />

      <EstadoCargando v-if="cargando" texto="Cargando tu rendimiento" />
      <EstadoError v-else-if="errorCarga" @reintentar="cargar" />

      <div v-else class="card-body p-3 p-md-4">
        <!-- ESTADO FINAL DEL CURSO (único lugar donde se muestra el resultado) -->
        <div class="estado-final rounded-3 p-3 mb-4" :class="ESTADO_FINAL[resultado.estado].clase">
          <div class="d-flex align-items-center gap-3">
            <i class="bi fs-2 flex-shrink-0" :class="ESTADO_FINAL[resultado.estado].icono"></i>
            <div class="min-w-0">
              <div class="etiqueta-estado">Estado final del curso</div>
              <div class="fw-bold fs-5">{{ ESTADO_FINAL[resultado.estado].etiqueta }}</div>
              <div v-if="resultado.fecha" class="small opacity-75">{{ fechaLargaClase(resultado.fecha) }}</div>
              <div class="small mt-1">{{ ESTADO_FINAL[resultado.estado].texto }}</div>
            </div>
          </div>
          <div v-if="resultado.observacion" class="observacion-final mt-3">
            <div class="etiqueta-estado mb-1">Observación</div>
            <div class="texto-multilinea">{{ resultado.observacion }}</div>
          </div>
          <RouterLink v-if="resultado.estado === 'aprobado'" to="/panel-curso" class="btn btn-success btn-sm fw-bold mt-3">
            <i class="bi bi-patch-check-fill me-1"></i> Ir al inicio para registrarme como árbitro
          </RouterLink>
          <BotonCertificadoCurso v-if="resultado.estado === 'aprobado'" clase="btn-outline-success bg-white ms-sm-2 mt-3" />
        </div>

        <!-- RESUMEN -->
        <div class="row g-2 g-md-3 mb-4">
          <div class="col-6" :class="esAnual ? 'col-md' : 'col-md-3'">
            <div class="resumen-card bg-success text-white">
              <i class="bi bi-person-check-fill"></i>
              <div class="valor">{{ asistenciaClases.presentes }}</div>
              <div class="etiqueta">Presentes</div>
            </div>
          </div>
          <div class="col-6" :class="esAnual ? 'col-md' : 'col-md-3'">
            <div class="resumen-card bg-secondary text-white">
              <i class="bi bi-person-dash-fill"></i>
              <div class="valor">{{ ausentesClases }}</div>
              <div class="etiqueta">Ausentes</div>
              <div v-if="sinRegistrar" class="detalle">{{ sinRegistrar }} sin registrar</div>
            </div>
          </div>
          <div class="col-6" :class="esAnual ? 'col-md' : 'col-md-3'">
            <div class="resumen-card bg-dark text-white">
              <i class="bi bi-people-fill"></i>
              <div class="valor">{{ textoPorcentaje(asistenciaClases.porcentaje) }}</div>
              <div class="etiqueta">Asistencia a clases</div>
              <div class="detalle">{{ asistenciaClases.manual ? 'ajustado por la coordinación' : `${asistenciaClases.presentes} de ${asistenciaClases.total}` }} · mínimo {{ ASISTENCIA_MINIMA }}%</div>
            </div>
          </div>
          <div v-if="esAnual" class="col-6 col-md">
            <RouterLink to="/panel-curso/agenda?pestana=mini" class="resumen-card bg-secondary text-white d-block text-decoration-none">
              <i class="bi bi-people-fill"></i>
              <div class="valor">{{ textoPorcentaje(asistenciaMini.porcentaje) }}</div>
              <div class="etiqueta">Asistencia a mini</div>
              <div class="detalle">{{ asistenciaMini.manual ? 'ajustado por la coordinación' : `${asistenciaMini.presentes} de ${asistenciaMini.total}` }} · ver encuentros <i class="bi bi-chevron-right"></i></div>
            </RouterLink>
          </div>
          <div :class="esAnual ? 'col-12 col-md' : 'col-6 col-md-3'">
            <RouterLink to="/panel-curso/examenes-curso" class="resumen-card bg-danger text-white d-block text-decoration-none">
              <i class="bi bi-journal-check"></i>
              <div class="valor">{{ promedio ?? '-' }}</div>
              <div class="etiqueta">Promedio exámenes</div>
              <div class="detalle">teóricos · ver mis exámenes <i class="bi bi-chevron-right"></i></div>
            </RouterLink>
          </div>
        </div>

        <!-- ASISTENCIA A CLASES (el detalle de exámenes está en Exámenes y el de mini en Agenda) -->
        <div class="accordion" id="acordeonRendimiento">
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button type="button" class="accordion-button fw-bold" :class="{ collapsed: !clasesAbiertas }" :aria-expanded="clasesAbiertas" aria-controls="seccion-clases" @click="clasesAbiertas = !clasesAbiertas">
                <i class="bi bi-calendar-check me-2"></i>
                <span class="me-2">Asistencia a clases</span>
                <span class="estado-pill estado-verde me-1">{{ asistenciaClases.presentes }} P</span>
                <span class="estado-pill estado-naranja">{{ ausentesClases }} A</span>
                <span v-if="sinRegistrar" class="estado-pill estado-gris ms-1">{{ sinRegistrar }} sin registrar</span>
              </button>
            </h2>
            <div v-show="clasesAbiertas" id="seccion-clases" class="accordion-collapse">
              <div class="accordion-body p-2 p-md-3">
                <div v-if="!datos.clases.length" class="text-muted small fst-italic">Todavía no hubo clases.</div>
                <div v-else class="d-flex flex-column gap-2">
                  <p v-if="sinRegistrar && !asistenciaClases.manual" class="small text-muted mb-1"><i class="bi bi-info-circle me-1"></i>En las clases sin registrar todavía no se cargó la asistencia. Mientras tanto, en el porcentaje cuentan como no asistidas.</p>
                  <div v-for="c in datos.clases" :key="c.id" class="fila-item d-flex justify-content-between align-items-center gap-2">
                    <div class="min-w-0">
                      <div class="fw-bold text-dark small text-break">{{ c.titulo }}</div>
                      <div class="text-muted texto-075">{{ fechaLargaClase(c.fecha) }}</div>
                    </div>
                    <span class="badge flex-shrink-0" :class="claseAsistencia(c.asistencia)">{{ textoAsistencia(c.asistencia) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import PestanasGrupo from '@/components/comunes/PestanasGrupo.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import BotonCertificadoCurso from '@/components/panel-curso/BotonCertificadoCurso.vue'
import { ref, computed, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import { fechaLargaClase } from '@/composables/useCronogramaCurso'
import { promedioTeoricos } from '@/composables/useExamenesCurso'
import { porcentajeAsistencia, ASISTENCIA_MINIMA } from '@/composables/useAsistenciaCurso'

useHead({ title: 'Mi progreso | Curso AAAB' })

const datos = ref({ anio: new Date().getFullYear(), modalidad: '', clases: [], mini: [], examenes: [] })
const cargando = ref(true)
const errorCarga = ref(false)
const clasesAbiertas = ref(false)

const esAnual = computed(() => datos.value.modalidad === 'anual')

// Estado final del curso (lo carga la Escuela desde Alumnos Regulares)
const ESTADO_FINAL = {
  aprobado: {
    etiqueta: '¡Aprobaste el curso!',
    texto: 'Felicitaciones. Desde el inicio de tu panel podés registrarte como árbitro de la AAAB.',
    icono: 'bi-trophy-fill',
    clase: 'estado-aprobado',
  },
  desaprobado: {
    etiqueta: 'Desaprobado',
    texto: 'Para volver a anotarte, comunicate con la coordinación del curso.',
    icono: 'bi-x-octagon-fill',
    clase: 'estado-desaprobado',
  },
  pendiente: {
    etiqueta: 'Pendiente',
    texto: 'Todavía no se cargó la nota final del curso.',
    icono: 'bi-hourglass-split',
    clase: 'estado-pendiente',
  },
}
const resultado = computed(() => {
  const r = datos.value.resultado
  return r && ESTADO_FINAL[r.estado] ? r : { estado: 'pendiente', observacion: null, fecha: null }
})

// Regla común de asistencia: clases sobre las dictadas, mini sobre los encuentros con presente o ausente cargado
// Si la coordinación ajustó el porcentaje a mano (asistenciaManual), ese valor reemplaza al calculado
const conManual = (calc, manual) => (manual === undefined || manual === null ? calc : { ...calc, porcentaje: Number(manual), manual: true })
const asistenciaClases = computed(() => conManual(porcentajeAsistencia(datos.value.clases, 'clases'), datos.value.asistenciaManual?.clases))
const asistenciaMini = computed(() => conManual(porcentajeAsistencia(datos.value.mini || [], 'mini'), datos.value.asistenciaManual?.mini))
const ausentesClases = computed(() => datos.value.clases.filter(c => c.asistencia === 'ausente').length)
const sinRegistrar = computed(() => datos.value.clases.filter(c => !c.asistencia).length)
const textoPorcentaje = (p) => (p === null ? '-' : `${p}%`)

// Promedio de los teóricos (el detalle está en Exámenes)
const promedio = computed(() => {
  const valor = promedioTeoricos(datos.value.examenes)
  return valor === null ? null : `${valor}%`
})

const textoAsistencia = (a) => (a === 'presente' ? 'Presente' : a === 'ausente' ? 'Ausente' : 'Sin registrar')
const claseAsistencia = (a) => (a === 'presente' ? 'bg-success' : a === 'ausente' ? 'bg-secondary' : 'bg-light text-muted border')

const cargar = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({ entity: 'perfil_curso_arbitro', action: 'obtenerMiRendimientoCurso', payload: {} })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo cargar tu rendimiento')
    datos.value = res.payload
  } catch {
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
</script>

<style scoped src="@/assets/css/acordeon-curso.css"></style>
<style scoped>
.resumen-card {
  border-radius: 12px;
  padding: 12px;
  text-align: center;
  height: 100%;
}
a.resumen-card { transition: transform 0.15s ease, box-shadow 0.15s ease; }
a.resumen-card:hover { transform: translateY(-2px); box-shadow: 0 6px 14px rgba(15, 23, 42, 0.2); }
.resumen-card i { font-size: 1.25rem; }
.resumen-card .valor { font-size: 1.5rem; font-weight: 800; line-height: 1.1; margin-top: 4px; }
.resumen-card .etiqueta { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; opacity: 0.85; }
.resumen-card .detalle { font-size: 0.7rem; opacity: 0.8; margin-top: 2px; }
.resumen-card .detalle i { font-size: 0.65rem; }
.fila-item {
  border: 1px solid var(--o-borde, #e2e8f0);
  border-radius: 12px;
  padding: 10px 12px;
  background: var(--o-tarjeta, #fff);
}
.min-w-0 { min-width: 0; }
.estado-final { border: 1px solid; }
.estado-aprobado { background: var(--o-verde-fondo, #d1e7dd); border-color: var(--o-verde-borde, #a3cfbb); color: var(--o-verde-texto, #0f5132); }
.estado-desaprobado { background: var(--o-rojo-fondo, #f8d7da); border-color: var(--o-rojo-borde, #f1aeb5); color: var(--o-rojo-texto, #842029); }
.estado-pendiente { background: var(--o-superficie, #f8f9fa); border-color: var(--o-borde, #dee2e6); color: var(--o-texto-medio, #495057); }
.etiqueta-estado { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; opacity: 0.8; }
.observacion-final { background: rgba(255, 255, 255, 0.6); border-radius: 8px; padding: 8px 12px; color: var(--o-texto, #212529); font-size: 0.9rem; }
.texto-multilinea { white-space: pre-wrap; word-break: break-word; }
</style>
