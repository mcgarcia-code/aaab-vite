<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">{{ pestana === 'configuracion' ? 'Con qué se aprueban los exámenes teóricos y físicos del curso' : `Exámenes y resultados · ${anio} · los teóricos se programan desde Clases y mini` }}</p>
          <div v-if="pestana !== 'configuracion'" class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <select v-model="filtroCurso" class="form-select shadow-sm border-secondary-subtle fw-semibold text-dark control-barra" style="width: 150px;" aria-label="Curso">
              <option value="">Curso</option>
              <option v-for="(m, clave) in MODALIDADES_CURSO" :key="clave" :value="clave">{{ m.corta }}</option>
            </select>
            <select v-model="anio" class="form-select shadow-sm border-secondary-subtle fw-semibold text-dark control-barra" style="width: 110px;" aria-label="Año">
              <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
            </select>
            <BotonHerramienta tipo="actualizar" :cargando="cargandoPestana" @click="actualizar" />
          </div>
        </div>

        <!-- PESTAÑAS -->
        <div class="px-3 pt-3 bg-white">
          <PestanasSeccion v-model="pestana" :pestanas="pestanasConCantidad" class="mb-2 flex-wrap" />
        </div>

        <!-- SEGUIMIENTO: cada examen online paso a paso (tabla examenes_online_seguimiento) -->
        <SeguimientoCurso v-if="pestana === 'seguimiento'" ref="seguimientoRef" tipo="curso" :anio="anio" :modalidad="filtroCurso" class="border-top" />

        <ConfiguracionExamenesCurso v-else-if="pestana === 'configuracion'" class="border-top" />

        <div v-else class="card-body bg-white" :class="pestana === 'planilla' && !cargando ? 'p-0 border-top' : 'p-3'">
          <EstadoCargando v-if="cargando" texto="Cargando exámenes" />

          <!-- EXÁMENES DE LA PESTAÑA -->
          <template v-else-if="pestana !== 'planilla'">
            <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
              <p class="small text-muted mb-0">{{ AYUDA_PESTANA[pestana] }}</p>
              <button v-if="pestana === 'practico'" @click="abrirNuevo('practico')" class="btn btn-danger rounded-pill btn-sm fw-bold shadow-sm flex-shrink-0">
                <i class="bi bi-plus-lg me-1"></i> Nuevo práctico
              </button>
            </div>

            <div v-if="!grupos[pestana].length" class="estado-vacio text-center py-5 text-muted">
              <i :class="['bi', PESTANAS.find(p => p.clave === pestana).icono, 'fs-1 d-block mb-2 opacity-50']"></i>
              <span class="fw-bold">{{ VACIO_PESTANA[pestana] }}</span>
            </div>

            <div v-else class="row g-3">
              <div v-for="g in grupos[pestana]" :key="g.examen.id" class="col-12 col-md-6 col-xxl-4">
                <article class="examen-card h-100 d-flex flex-column" :class="['borde-' + g.examen.tipo, { 'es-recuperatorio': g.esRecuperatorio }]">
                  <header class="d-flex gap-3 p-3 pb-2">
                    <div class="fecha-bloque flex-shrink-0 text-center">
                      <div class="dia">{{ diaDe(g.examen.fecha) }}</div>
                      <div class="mes">{{ mesDe(g.examen.fecha) }}</div>
                    </div>
                    <div class="min-w-0 flex-grow-1">
                      <h6 class="fw-bold text-dark mb-1 text-break">{{ g.examen.titulo }}</h6>
                      <div v-if="g.examen.clase" class="small text-muted text-break"><i class="bi bi-easel me-1"></i>{{ g.examen.clase }}</div>
                      <div v-if="g.original" class="small text-warning-emphasis text-break"><i class="bi bi-arrow-repeat me-1"></i>Recupera: {{ g.original.titulo }} ({{ fechaArg(g.original.fecha) }})</div>
                      <div v-else-if="g.esRecuperatorio" class="small text-danger text-break"><i class="bi bi-exclamation-triangle me-1"></i>No está vinculado a un examen final activo. Volvé a guardarlo desde su clase eligiendo el final que recupera.</div>
                      <div class="d-flex flex-wrap gap-1 mt-2 etiquetas-examen">
                        <span v-if="g.esRecuperatorio" class="badge bg-warning text-dark"><i class="bi bi-arrow-repeat me-1"></i>Recuperatorio</span>
                        <span v-if="g.examen.esRecuperatorioParcialitos" class="badge bg-warning text-dark"><i class="bi bi-arrow-repeat me-1"></i>Recuperatorio de parcialitos</span>
                        <span v-if="g.examen.tipo === 'fisico'" class="badge" :class="g.examen.esFinal ? 'bg-secondary' : 'bg-light text-dark border'">{{ g.examen.esFinal ? 'Físico final' : 'Simulacro' }}</span>
                        <span class="badge" :class="claseCurso(g.examen.curso)">{{ etiquetaCurso(g.examen.curso) }}</span>
                        <span v-if="g.examen.online" class="badge" :class="g.examen.habilitado ? 'bg-secondary' : 'bg-secondary'">
                          <i class="bi bi-laptop me-1"></i>{{ g.examen.habilitado ? 'Online habilitado' : 'Online cerrado' }}
                        </span>
                      </div>
                    </div>
                    <div class="d-flex flex-column gap-1 flex-shrink-0">
                      <button v-if="!g.examen.idClase" @click="abrirEditar(g.examen)" class="btn btn-light btn-sm border p-1 lh-1" title="Editar examen" aria-label="Editar examen"><i class="bi bi-pencil text-dark"></i></button>
                      <button @click="confirmarEliminar(g.examen)" class="btn btn-light btn-sm border p-1 lh-1" title="Borrar examen" aria-label="Borrar examen"><i class="bi bi-trash3 text-danger"></i></button>
                    </div>
                  </header>

                  <div class="px-3">
                    <div class="row g-2 text-center">
                      <div class="col-4"><div class="stat stat-ok"><div class="valor">{{ g.examen.aprobados }}</div><div class="etiqueta">Aprobados</div></div></div>
                      <div class="col-4"><div class="stat stat-mal"><div class="valor">{{ desaprobadosSinAusentes(g.examen) }}</div><div class="etiqueta">Desaprob.</div></div></div>
                      <div class="col-4"><div class="stat stat-aus"><div class="valor">{{ g.examen.ausentes }}</div><div class="etiqueta">Ausentes</div></div></div>
                    </div>
                    <div v-if="g.examen.cargadas" class="progress mt-2" style="height: 6px;" role="img" :aria-label="`${g.examen.aprobados} aprobados de ${g.examen.cargadas}`">
                      <div class="progress-bar bg-success" :style="{ width: porcentaje(g.examen.aprobados, g.examen.cargadas) + '%' }"></div>
                      <div class="progress-bar bg-danger" :style="{ width: porcentaje(desaprobadosSinAusentes(g.examen), g.examen.cargadas) + '%' }"></div>
                      <div class="progress-bar bg-secondary" :style="{ width: porcentaje(g.examen.ausentes, g.examen.cargadas) + '%' }"></div>
                    </div>
                    <div class="small text-muted mt-2">
                      <i class="bi bi-info-circle me-1"></i>{{ criterio(g.examen) }}
                    </div>
                  </div>

                  <footer class="d-flex flex-wrap gap-2 p-3 mt-auto">
                    <button @click="abrirNotas(g.examen)" class="btn btn-success btn-sm fw-bold flex-fill text-nowrap">
                      <i class="bi bi-pencil-square me-1"></i> {{ g.examen.tipo === 'teorico' ? 'Notas' : 'Resultados' }}
                      <span class="badge bg-white text-success ms-1">{{ g.examen.cargadas }}</span>
                    </button>
                  </footer>
                </article>
              </div>
            </div>
          </template>

          <!-- PLANILLA -->
          <PlanillaNotasCurso v-else ref="planillaRef" :examenes="examenes" :filtro-curso="filtroCurso" :anio="anio" />
        </div>
      </div>
    </div>

    <!-- MODAL EXAMEN -->
    <ModalBase :show="mostrarModal" :hay-cambios="hayCambiosExamen" @close="mostrarModal = false" :icono="form.id ? 'edit_note' : 'post_add'" colorIcono="bg-danger-subtle text-danger" maxWidth="620px">
      <template #header>
        <span class="fw-bold fs-5">{{ tituloModal }}</span>
      </template>
      <form id="formExamenCurso" class="text-start" novalidate @submit.prevent="guardarExamen">
        <div class="row g-3">
          <div class="col-12">
            <label for="ex-titulo" class="form-label small fw-bold text-dark">Título *</label>
            <input id="ex-titulo" v-model.trim="form.titulo" type="text" maxlength="150" class="form-control" :class="{ 'is-invalid': intento && !form.titulo }" :placeholder="form.tipo === 'fisico' ? 'Ej: Test físico 1' : 'Ej: Práctico en partido de mini'">
          </div>
          <div class="col-6">
            <label for="ex-fecha" class="form-label small fw-bold text-dark">Fecha *</label>
            <input id="ex-fecha" v-model="form.fecha" type="date" class="form-control" :class="{ 'is-invalid': intento && !form.fecha }">
          </div>
          <div class="col-6">
            <label for="ex-curso" class="form-label small fw-bold text-dark">Curso</label>
            <select id="ex-curso" v-model="form.curso" class="form-select">
              <option value="ambos">Ambos</option>
              <option v-for="(m, clave) in MODALIDADES_CURSO" :key="clave" :value="clave">{{ m.etiqueta }}</option>
            </select>
          </div>
          <div v-if="form.tipo === 'practico'" class="col-12">
            <div class="alert alert-light border small py-2 mb-0"><i class="bi bi-info-circle me-1"></i> A cada alumno se le carga Aprobado o Desaprobado.</div>
          </div>
          <div v-if="form.tipo === 'teorico'" class="col-12">
            <label for="ex-clase" class="form-label small fw-bold text-dark">Clase del cronograma (opcional)</label>
            <select id="ex-clase" v-model="form.idClase" class="form-select">
              <option :value="null">— Sin clase asociada —</option>
              <option v-for="c in clasesDelAnio" :key="c.id" :value="c.id">{{ fechaArg(c.fecha) }} · {{ c.titulo }}</option>
            </select>
          </div>
          <div v-if="form.tipo === 'teorico'" class="col-6">
            <label for="ex-maxima" class="form-label small fw-bold text-dark">Nota máxima *</label>
            <input id="ex-maxima" v-model.number="form.notaMaxima" type="number" min="1" step="0.01" class="form-control" :class="{ 'is-invalid': intento && !(form.notaMaxima > 0) }">
          </div>
          <div v-if="form.tipo === 'teorico'" class="col-6">
            <label for="ex-porcentaje" class="form-label small fw-bold text-dark">Aprueba con (%) *</label>
            <input id="ex-porcentaje" v-model.number="form.porcentajeAprobacion" type="number" min="1" max="100" step="0.01" class="form-control" :class="{ 'is-invalid': intento && !(form.porcentajeAprobacion > 0 && form.porcentajeAprobacion <= 100) }">
          </div>
        </div>
      </form>
      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="submit" form="formExamenCurso" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
          Guardar
        </button>
      </template>
    </ModalBase>

    <!-- MODAL NOTAS -->
    <ModalBase :show="mostrarNotas" :hay-cambios="hayCambiosNotas" @close="mostrarNotas = false" icono="grading" colorIcono="bg-success-subtle text-success" maxWidth="900px">
      <template #header>
        <div class="text-center w-100">
          <span class="fw-bold fs-5">{{ esPorAspirante ? 'Resultados' : 'Notas' }}</span>
          <div v-if="examenNotas" class="text-muted small mt-1">
            {{ TIPOS_EXAMEN[examenNotas.tipo]?.etiqueta }} · {{ examenNotas.titulo }} · {{ fechaArg(examenNotas.fecha) }}
            <template v-if="examenNotas.tipo === 'teorico'"> · nota máx. {{ formatoNota(examenNotas.notaMaxima) }} · aprueba con {{ formatoNota(examenNotas.porcentajeAprobacion) }}%</template>
            <template v-else-if="examenNotas.tipo === 'fisico'"> · {{ textoFisico('curso', examenNotas.fecha) }}</template>
          </div>
        </div>
      </template>
      <EstadoCargando v-if="cargandoNotas" texto="Cargando notas" />
      <div v-else class="text-start">
        <div v-if="!notas.length" class="text-muted small fst-italic">No hay alumnos regulares de este curso para el año del examen.</div>
        <template v-else>
          <div v-if="esPorAspirante" class="mb-3">
            <label for="agregar-aspirante" class="form-label small fw-bold text-dark">Agregar alumno</label>
            <select id="agregar-aspirante" class="form-select" :value="''" @change="agregarAspirante($event)">
              <option value="" disabled>{{ disponiblesParaAgregar.length ? 'Seleccionar alumno regular...' : 'Ya están todos agregados' }}</option>
              <option v-for="a in disponiblesParaAgregar" :key="a.id" :value="a.id">{{ a.apellido }}, {{ a.nombre }} · {{ MODALIDADES_CURSO[a.modalidadCurso]?.corta }}</option>
            </select>
          </div>
          <div class="d-flex flex-wrap align-items-center gap-1 small mb-3">
            <button type="button" class="badge border-0 filtro-badge bg-success" :class="{ activo: filtroNotas === 'aprobados', apagado: filtroNotas && filtroNotas !== 'aprobados' }" :aria-pressed="filtroNotas === 'aprobados'" @click="alternarFiltroNotas('aprobados')">{{ resumenNotas.aprobados }} aprobados</button>
            <button type="button" class="badge border-0 filtro-badge bg-danger" :class="{ activo: filtroNotas === 'desaprobados', apagado: filtroNotas && filtroNotas !== 'desaprobados' }" :aria-pressed="filtroNotas === 'desaprobados'" @click="alternarFiltroNotas('desaprobados')">{{ resumenNotas.desaprobados }} desaprobados</button>
            <button type="button" class="badge border-0 filtro-badge bg-secondary" :class="{ activo: filtroNotas === 'ausentes', apagado: filtroNotas && filtroNotas !== 'ausentes' }" :aria-pressed="filtroNotas === 'ausentes'" @click="alternarFiltroNotas('ausentes')">{{ resumenNotas.ausentes }} ausentes</button>
            <button type="button" class="badge filtro-badge bg-light text-muted border" :class="{ activo: filtroNotas === 'sin', apagado: filtroNotas && filtroNotas !== 'sin' }" :aria-pressed="filtroNotas === 'sin'" @click="alternarFiltroNotas('sin')">{{ resumenNotas.sin }} sin nota</button>
            <button v-if="filtroNotas" type="button" class="btn btn-link btn-sm p-0 ms-1 text-decoration-none small" @click="filtroNotas = null">Ver todos</button>
          </div>
          <div class="d-flex flex-column gap-2">
            <div v-if="esPorAspirante && !filasBase.length" class="text-muted small fst-italic">Todavía no agregaste alumnos.</div>
            <div v-else-if="!filasVisibles.length" class="text-muted small fst-italic">No hay alumnos en este filtro.</div>
            <div v-for="n in filasVisibles" :key="n.id" class="fila-nota">
              <div class="row g-2 align-items-center">
                <div class="col-12 min-w-0" :class="esPorAspirante ? 'col-md-5' : 'col-md-4'">
                  <div class="fw-bold text-dark small text-uppercase text-break">{{ n.apellido }}, {{ n.nombre }}</div>
                  <div class="text-muted" style="font-size: 0.7rem;">
                    {{ MODALIDADES_CURSO[n.modalidadCurso]?.corta }}<template v-if="examenNotas.tipo === 'fisico'"> · aprueba con {{ formatoNota(n.umbralFisico) }}</template>
                  </div>
                </div>
                <div v-if="examenNotas.tipo === 'practico'" class="col-12 col-sm-7 col-md-4">
                  <div class="btn-group btn-group-sm w-100" role="group" :aria-label="'Resultado de ' + n.apellido">
                    <button type="button" class="btn fw-bold" :class="String(n.nota) === '1' ? 'btn-success' : 'btn-outline-success'" :disabled="n.ausente" @click="n.nota = '1'">Aprobado</button>
                    <button type="button" class="btn fw-bold" :class="String(n.nota) === '0' ? 'btn-danger' : 'btn-outline-danger'" :disabled="n.ausente" @click="n.nota = '0'">Desaprobado</button>
                  </div>
                </div>
                <div v-else class="col-5" :class="esPorAspirante ? 'col-sm-4 col-md-3' : 'col-md-2'">
                  <label :for="`nota-${n.id}`" class="visually-hidden">Nota de {{ n.apellido }}</label>
                  <input :id="`nota-${n.id}`" v-model="n.nota" type="number" min="0" :max="examenNotas.notaMaxima" :step="examenNotas.tipo === 'fisico' ? 0.1 : 0.01" class="form-control form-control-sm" :class="{ 'is-invalid': notaInvalida(n) }" :disabled="n.ausente" :placeholder="examenNotas.tipo === 'fisico' ? 'Nivel' : 'Nota'">
                </div>
                <div :class="esPorAspirante ? 'col-7 col-sm-3 col-md-2' : 'col-7 col-md-2'">
                  <div class="form-check mb-0">
                    <input :id="`aus-${n.id}`" v-model="n.ausente" class="form-check-input" type="checkbox" @change="limpiarSiAusente(n)">
                    <label :for="`aus-${n.id}`" class="form-check-label small">Ausente</label>
                  </div>
                </div>
                <div v-if="!esPorAspirante" class="col-9 col-md-3">
                  <label :for="`com-${n.id}`" class="visually-hidden">Comentario</label>
                  <input :id="`com-${n.id}`" v-model.trim="n.comentarios" type="text" maxlength="1000" class="form-control form-control-sm" placeholder="Comentario (opcional)">
                </div>
                <div class="text-end d-flex justify-content-end align-items-center gap-1" :class="esPorAspirante ? 'col-12 col-md-1' : 'col-3 col-md-1'">
                  <span v-if="resultado(n) === true" class="badge bg-success">✓</span>
                  <span v-else-if="resultado(n) === false" class="badge bg-danger">✗</span>
                  <button v-if="n.rendidoOnline" type="button" class="btn btn-sm btn-outline-danger p-0 px-1" :disabled="descargandoPdf === n.id" title="Descargar PDF del examen" :aria-label="'PDF de ' + n.apellido" @click="descargarPdf(n)">
                    <span v-if="descargandoPdf === n.id" class="spinner-border spinner-border-sm"></span>
                    <i v-else class="bi bi-file-earmark-pdf"></i>
                  </button>
                  <!-- Rendir de nuevo: anula el intento online (terminado o a medias) y se le arma un examen nuevo -->
                  <button v-if="examenNotas.online && n.intentoOnline" type="button" class="btn btn-sm btn-outline-primary p-0 px-1" :disabled="rehabilitando === n.id" :title="n.intentoOnline === 'en_curso' ? 'Lo empezó y no lo terminó: armarle uno nuevo' : 'Que lo rinda de nuevo'" :aria-label="'Rendir de nuevo: ' + n.apellido" @click="confirmarRendirDeNuevo(n)">
                    <span v-if="rehabilitando === n.id" class="spinner-border spinner-border-sm"></span>
                    <i v-else class="bi bi-arrow-counterclockwise"></i>
                  </button>
                  <button v-if="esPorAspirante" type="button" class="btn btn-sm btn-outline-secondary p-0 px-1" title="Quitar" :aria-label="'Quitar a ' + n.apellido" @click="quitarAspirante(n)">
                    <i class="bi bi-x-lg"></i>
                  </button>
                </div>
                <div v-if="esPorAspirante" class="col-12">
                  <label :for="`com-${n.id}`" class="form-label small fw-bold text-dark mb-1">Comentarios</label>
                  <textarea :id="`com-${n.id}`" v-model.trim="n.comentarios" rows="3" maxlength="1000" class="form-control form-control-sm" placeholder="Devolución del examen (opcional)"></textarea>
                  <div class="form-text text-end mt-0">{{ (n.comentarios || '').length }}/1000</div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="button" @click="guardarNotas" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardandoNotas || !notas.length">
          <span v-if="guardandoNotas" class="spinner-border spinner-border-sm me-1"></span>
          Guardar notas
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, computed, watch, onMounted, inject } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ConfiguracionExamenesCurso from '@/components/panel-admin/curso-arbitros/ConfiguracionExamenesCurso.vue'
import SeguimientoCurso from '@/components/panel-admin/curso-arbitros/SeguimientoCurso.vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { conAnioActual, anioActual } from '@/utils/anios'
import { fechaArg, MESES_CORTOS } from '@/utils/fechas'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { formatoNota, PORCENTAJE_APROBACION_DEFECTO } from '@/composables/useExamenesCurso'
import { useCronogramaCurso } from '@/composables/useCronogramaCurso'
import { useReglasExamen } from '@/composables/useReglasExamen'
import PlanillaNotasCurso from '@/components/panel-admin/curso-arbitros/PlanillaNotasCurso.vue'

useHead({ title: 'Exámenes del Curso | AAAB' })

const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))


const TIPOS_EXAMEN = {
  teorico: { etiqueta: 'Teórico', clase: 'bg-danger' },
  practico: { etiqueta: 'Práctico', clase: 'bg-dark' },
  fisico: { etiqueta: 'Físico', clase: 'bg-secondary' },
}
const { cargar: cargarReglasAprobacion, textoFisico } = useReglasExamen()

const anio = ref(Number(anioActual()))
const anios = computed(() => conAnioActual([String(Number(anioActual()) + 1)]).map(Number))
const filtroCurso = ref('')
const examenes = ref([])
const cargando = ref(false)
const planillaRef = ref(null)

const { clases: clasesDelAnio, cargar: cargarClases } = useCronogramaCurso()

const etiquetaCurso = (curso) => (curso === 'ambos' ? 'Ambos cursos' : MODALIDADES_CURSO[curso]?.etiqueta || curso)
const claseCurso = (curso) => (curso === 'ambos' ? 'bg-light text-dark border' : MODALIDADES_CURSO[curso]?.clase || 'bg-secondary')

const examenesFiltrados = computed(() =>
  filtroCurso.value ? examenes.value.filter(e => e.curso === filtroCurso.value || e.curso === 'ambos') : examenes.value
)

const cargarExamenes = async () => {
  cargando.value = true
  try {
    const res = await api.get({ entity: 'examenes_curso_arbitro', action: 'obtenerExamenesCurso', payload: { anio: anio.value } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar los exámenes')
    examenes.value = res.payload || []
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    cargando.value = false
  }
}

// ─── Pestañas ─────────────────────────────────────────────────────
const PESTANAS = [
  { clave: 'parcialito', etiqueta: 'Parcialitos', icono: 'bi-journal-text' },
  { clave: 'final', etiqueta: 'Teórico final', icono: 'bi-mortarboard' },
  { clave: 'practico', etiqueta: 'Prácticos', icono: 'bi-flag' },
  { clave: 'fisico', etiqueta: 'Físicos', icono: 'bi-stopwatch' },
  { clave: 'planilla', etiqueta: 'Planilla', icono: 'bi-table' },
  { clave: 'seguimiento', etiqueta: 'Seguimiento de exámenes', icono: 'bi-clock-history' },
  { clave: 'configuracion', etiqueta: 'Configuración', icono: 'bi-sliders' },
]
const AYUDA_PESTANA = {
  parcialito: 'Parcialitos de cada clase y recuperatorios de parcialitos. Se programan desde Clases y mini.',
  final: 'El teórico final y su recuperatorio se programan desde Clases y mini.',
  practico: 'A cada alumno se le carga Aprobado o Desaprobado.',
  fisico: 'Simulacros, físico final y su recuperatorio. Se programan desde Clases y mini; acá se carga el nivel de cada alumno.',
}
const VACIO_PESTANA = {
  parcialito: 'Todavía no hay parcialitos programados.',
  final: 'Todavía no programaste el teórico final.',
  practico: 'Todavía no cargaste exámenes prácticos.',
  fisico: 'Todavía no hay exámenes físicos. Se programan desde una clase en Clases y mini.',
}
// La dirección vieja de Configuración de exámenes abre esa pestaña (?pestana=configuracion)
const route = useRoute()
const pestana = ref(PESTANAS.some(p => p.clave === route.query.pestana) ? route.query.pestana : 'parcialito')

const pestanaDe = (e) => (e.tipo === 'teorico' ? (e.esFinal ? 'final' : 'parcialito') : e.tipo)

// Los recuperatorios se muestran dentro de su examen original
// Recuperatorio guardado sin vínculo con su final (datos viejos): se marca para poder corregirlo
const pareceRecuperatorio = (e) => !e.esRecuperatorioParcialitos && /^recuperatorio/i.test(String(e.titulo || ''))

// Cada recuperatorio se muestra como tarjeta propia, justo después de su examen original
const grupos = computed(() => {
  const resultado = { parcialito: [], final: [], practico: [], fisico: [], planilla: [] }
  const originales = examenesFiltrados.value.filter(e => !e.idExamenOriginal)
  originales.forEach(examen => {
    const lista = resultado[pestanaDe(examen)]
    if (!lista) return
    lista.push({ examen, original: null, esRecuperatorio: pareceRecuperatorio(examen) })
    examenesFiltrados.value
      .filter(r => r.idExamenOriginal === examen.id)
      .forEach(r => lista.push({ examen: r, original: examen, esRecuperatorio: true }))
  })
  // Recuperatorios cuyo original no está activo (por ejemplo, se borró)
  examenesFiltrados.value
    .filter(r => r.idExamenOriginal && !originales.some(o => o.id === r.idExamenOriginal))
    .forEach(r => resultado[pestanaDe(r)]?.push({ examen: r, original: null, esRecuperatorio: true }))
  return resultado
})

const diaDe = (fecha) => String(fecha || '').substring(8, 10)
const mesDe = (fecha) => MESES_CORTOS[Number(String(fecha || '').substring(5, 7)) - 1] || ''
const porcentaje = (parte, total) => (total ? Math.round(parte / total * 100) : 0)
const desaprobadosSinAusentes = (e) => Math.max(0, (e.desaprobados || 0) - (e.ausentes || 0))
const criterio = (e) => {
  if (e.esRecuperatorioParcialitos) return 'Cada alumno rinde las reglas de los parcialitos que debe · aprueba con ' + formatoNota(e.porcentajeAprobacion) + '%'
  if (e.tipo === 'fisico') return textoFisico('curso', e.fecha)
  if (e.tipo === 'practico') return 'Resultado: aprobado o desaprobado.'
  return `Nota máxima ${formatoNota(e.notaMaxima)} · aprueba con ${formatoNota(e.porcentajeAprobacion)}%`
}

watch(anio, () => {
  cargarExamenes()
  cargarClases(anio.value)
})

// ─── Alta / edición del examen ───────────────────────────────────
const examenVacio = () => ({ id: null, titulo: '', tipo: 'practico', fecha: '', curso: 'ambos', idClase: null, notaMaxima: 100, porcentajeAprobacion: PORCENTAJE_APROBACION_DEFECTO, esFinal: false })
const form = ref(examenVacio())
const mostrarModal = ref(false)
const intento = ref(false)
const guardando = ref(false)
const { hayCambios: hayCambiosExamen } = useCambiosSinGuardar(form, mostrarModal)

const abrirNuevo = (tipo = 'practico') => {
  form.value = { ...examenVacio(), tipo }
  intento.value = false
  mostrarModal.value = true
}

const NOMBRES_TIPO = { teorico: 'examen teórico', practico: 'examen práctico', fisico: 'examen físico' }
const tituloModal = computed(() => {
  const nombre = NOMBRES_TIPO[form.value.tipo] || 'examen'
  return form.value.id ? `Editar ${nombre}` : `Nuevo ${nombre}`
})

const abrirEditar = (e) => {
  form.value = { id: e.id, titulo: e.titulo, tipo: e.tipo, fecha: e.fecha, curso: e.curso, idClase: e.idClase, notaMaxima: e.notaMaxima, porcentajeAprobacion: e.porcentajeAprobacion, esFinal: Boolean(e.esFinal) }
  intento.value = false
  mostrarModal.value = true
}

const guardarExamen = async () => {
  intento.value = true
  const f = form.value
  const teoricoInvalido = f.tipo === 'teorico' && (!(f.notaMaxima > 0) || !(f.porcentajeAprobacion > 0 && f.porcentajeAprobacion <= 100))
  if (!f.titulo || !f.fecha || teoricoInvalido) {
    notificar({ titulo: 'Faltan datos', mensaje: 'Revisá los campos marcados.', tipo: 'danger' })
    return
  }
  guardando.value = true
  try {
    const payload = f.tipo === 'teorico' ? f : { ...f, idClase: null }
    const res = await api.post({ entity: 'examenes_curso_arbitro', action: 'guardarExamenCurso', payload })
    if (!f.id && f.tipo !== 'teorico') pestana.value = f.tipo
    if (!res?.ok) throw new Error(res?.message || 'No se pudo guardar el examen')
    toast({ titulo: 'Guardado', mensaje: 'El examen se guardó.', tipo: 'success' })
    mostrarModal.value = false
    const anioExamen = Number(f.fecha.substring(0, 4))
    if (anioExamen !== anio.value) anio.value = anioExamen
    else await cargarExamenes()
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}

// Al borrar un examen el back borra también sus recuperatorios
const textoBorrarExamen = (e) => {
  const recuperatorios = examenes.value.filter(r => r.idExamenOriginal === e.id)
  const notas = [e, ...recuperatorios].reduce((total, x) => total + (x.cargadas || 0), 0)
  const partes = [`${e.titulo} (${fechaArg(e.fecha)}).`]
  if (recuperatorios.length) {
    partes.push(`También se ${recuperatorios.length === 1 ? 'borra su recuperatorio' : 'borran sus recuperatorios'}: ${recuperatorios.map(r => `${r.titulo} (${fechaArg(r.fecha)})`).join(', ')}.`)
  }
  if (notas) partes.push(`${notas === 1 ? 'Hay 1 nota cargada que se deja' : `Hay ${notas} notas cargadas que se dejan`} de ver.`)
  return partes.join(' ')
}

const confirmarEliminar = (e) => {
  notificar({
    titulo: '¿Borrar examen?',
    mensaje: textoBorrarExamen(e),
    tipo: 'danger',
    alConfirmar: async () => {
      try {
        const res = await api.post({ entity: 'examenes_curso_arbitro', action: 'eliminarExamenCurso', payload: { id: e.id } })
        if (!res?.ok) throw new Error(res?.message || 'No se pudo borrar el examen')
        toast({ titulo: 'Borrado', mensaje: 'El examen se borró.', tipo: 'success' })
        await cargarExamenes()
      } catch (err) {
        notificar({ titulo: 'Error', mensaje: err.message, tipo: 'danger' })
      }
    },
  })
}

// ─── Carga de notas ──────────────────────────────────────────────
const mostrarNotas = ref(false)
const examenNotas = ref(null)
const notas = ref([])
const cargandoNotas = ref(false)
const guardandoNotas = ref(false)
const { hayCambios: hayCambiosNotas } = useCambiosSinGuardar(
  () => notas.value.map(n => ({ id: n.id, nota: n.nota, ausente: n.ausente, comentarios: n.comentarios, agregado: n.agregado })),
  () => mostrarNotas.value && !cargandoNotas.value
)

const limpiarSiAusente = (n) => {
  if (n.ausente) n.nota = ''
}
const notaNumero = (n) => (n.nota === '' || n.nota === null || n.nota === undefined ? null : Number(n.nota))
const notaInvalida = (n) => {
  const v = notaNumero(n)
  return v !== null && (isNaN(v) || v < 0 || v > examenNotas.value.notaMaxima)
}
const resultado = (n) => {
  const v = notaNumero(n)
  if (n.ausente || v === null || notaInvalida(n)) return null
  if (examenNotas.value.tipo === 'practico') return v >= 1
  if (examenNotas.value.tipo === 'fisico') return v >= n.umbralFisico
  return (v / examenNotas.value.notaMaxima) * 100 >= examenNotas.value.porcentajeAprobacion
}

// En el práctico se agregan los alumnos que rindieron con un select; en teórico y físico aparecen todos
const esPorAspirante = computed(() => examenNotas.value?.tipo === 'practico')
const filasBase = computed(() => (esPorAspirante.value ? notas.value.filter(n => n.agregado) : notas.value))

const filtroNotas = ref(null)
const alternarFiltroNotas = (valor) => {
  filtroNotas.value = filtroNotas.value === valor ? null : valor
}
const categoriaNota = (n) => {
  if (n.ausente) return 'ausentes'
  if (notaNumero(n) === null) return 'sin'
  const r = resultado(n)
  if (r === true) return 'aprobados'
  if (r === false) return 'desaprobados'
  return null
}
const categoriaGuardada = (n) => categoriaNota({ ...n, nota: n.notaGuardada, ausente: n.ausenteOriginal })
const filasVisibles = computed(() => (filtroNotas.value ? filasBase.value.filter(n => categoriaGuardada(n) === filtroNotas.value) : filasBase.value))
const disponiblesParaAgregar = computed(() => notas.value.filter(n => !n.agregado))

const agregarAspirante = (evento) => {
  const fila = notas.value.find(n => n.id === Number(evento.target.value))
  if (fila) fila.agregado = true
  evento.target.value = ''
}

const quitarAspirante = (n) => {
  Object.assign(n, { agregado: false, nota: '', ausente: false, comentarios: '' })
}
const resumenNotas = computed(() => {
  const cuenta = (categoria) => filasBase.value.filter(n => categoriaGuardada(n) === categoria).length
  return { aprobados: cuenta('aprobados'), desaprobados: cuenta('desaprobados'), ausentes: cuenta('ausentes'), sin: cuenta('sin') }
})

const descargandoPdf = ref(null)

const descargarPdf = async (n) => {
  descargandoPdf.value = n.id
  try {
    await api.getFile({
      entity: 'examen_online_curso_arbitro',
      action: 'descargarPdfExamenCurso',
      payload: { idExamen: examenNotas.value.id, idAlumno: n.id },
    }, `examen_curso_${n.apellido}_${n.nombre}.pdf`)
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    descargandoPdf.value = null
  }
}

// Rendir de nuevo (examen online): el intento y la nota se guardan aparte y se borran; al entrar se le arma uno nuevo
const rehabilitando = ref(null)
const confirmarRendirDeNuevo = (n) => {
  if (hayCambiosNotas.value) {
    notificar({ titulo: 'Cambios sin guardar', mensaje: 'Guardá o cancelá los cambios de las notas antes de habilitar a alguien para rendir de nuevo.', tipo: 'danger' })
    return
  }
  const estado = n.intentoOnline === 'en_curso' ? 'lo empezó y no lo terminó' : 'ya lo rindió'
  notificar({
    titulo: '¿Que lo rinda de nuevo?',
    mensaje: `${n.apellido}, ${n.nombre} ${estado}. Se borra su nota de este examen y, cuando vuelva a entrar, se le arma un examen nuevo con otras preguntas. El intento anterior queda guardado como registro y se le avisa por notificación.`,
    tipo: 'danger',
    alConfirmar: async () => {
      rehabilitando.value = n.id
      try {
        const res = await api.post({ entity: 'examenes_curso_arbitro', action: 'rendirDeNuevoExamenCurso', payload: { idExamen: examenNotas.value.id, idAlumno: n.id } })
        if (!res?.ok) throw new Error(res?.message || 'No se pudo habilitar el examen de nuevo')
        toast({
          titulo: 'Habilitado',
          mensaje: res.payload?.habilitado
            ? `${n.apellido} ya puede rendirlo de nuevo.`
            : `${n.apellido} queda listo, pero el examen no está "Habilitado para rendir": activalo en Clases y mini → Examen para que pueda entrar.`,
          tipo: res.payload?.habilitado ? 'success' : 'warning',
        })
        await abrirNotas(examenNotas.value)
      } catch (err) {
        notificar({ titulo: 'Error', mensaje: err.message, tipo: 'danger' })
      } finally {
        rehabilitando.value = null
      }
    },
  })
}

const abrirNotas = async (e) => {
  examenNotas.value = { ...e }
  notas.value = []
  filtroNotas.value = null
  mostrarNotas.value = true
  cargandoNotas.value = true
  try {
    const res = await api.get({ entity: 'examenes_curso_arbitro', action: 'obtenerNotasExamenCurso', payload: { idExamen: e.id } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar las notas')
    examenNotas.value = res.payload.examen
    notas.value = (res.payload.alumnos || []).map(a => ({
      ...a,
      nota: a.nota ?? '',
      notaGuardada: a.nota ?? '',
      comentarios: a.comentarios || '',
      agregado: a.nota !== null || a.ausente || Boolean(a.comentarios),
      ausenteOriginal: a.ausente,
    }))
  } catch (err) {
    notificar({ titulo: 'Error', mensaje: err.message, tipo: 'danger' })
    mostrarNotas.value = false
  } finally {
    cargandoNotas.value = false
  }
}

// Quienes ya rindieron online o tenían nota y ahora pasan a ausente: al guardar se borra su
// intento y quedan ausentes también en la asistencia de la clase, por eso se confirma antes.
const aspirantesQuePierdenResultado = computed(() =>
  notas.value.filter(n => n.ausente && !n.ausenteOriginal && n.rendidoOnline)
)

const guardarNotas = () => {
  if (esPorAspirante.value && notas.value.some(n => n.agregado && !n.ausente && notaNumero(n) === null)) {
    notificar({ titulo: 'Faltan resultados', mensaje: 'Completá el resultado de cada alumno agregado o marcalo ausente.', tipo: 'danger' })
    return
  }
  if (notas.value.some(notaInvalida)) {
    notificar({ titulo: 'Notas inválidas', mensaje: `Las notas tienen que estar entre 0 y ${formatoNota(examenNotas.value.notaMaxima)}.`, tipo: 'danger' })
    return
  }
  const afectados = aspirantesQuePierdenResultado.value
  if (afectados.length === 0) {
    enviarNotas()
    return
  }
  const nombres = afectados.map(n => `${n.apellido}, ${n.nombre}`).join(' · ')
  notificar({
    titulo: '¿Marcar como ausente?',
    mensaje: afectados.length === 1
      ? `${nombres} ya rindió este examen online. Si lo marcás ausente se borra su examen rendido y queda ausente también en la clase. No se puede deshacer.`
      : `Estos alumnos ya rindieron este examen online: ${nombres}. Si los marcás ausentes se borran sus exámenes rendidos y quedan ausentes también en la clase. No se puede deshacer.`,
    tipo: 'danger',
    alConfirmar: enviarNotas,
  })
}

const enviarNotas = async () => {
  guardandoNotas.value = true
  try {
    const res = await api.post({
      entity: 'examenes_curso_arbitro',
      action: 'guardarNotasExamenCurso',
      payload: {
        idExamen: examenNotas.value.id,
        notas: notas.value.map(n => ({ idAlumno: n.id, nota: n.ausente ? '' : String(n.nota ?? ''), ausente: n.ausente, comentarios: n.comentarios })),
      },
    })
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron guardar las notas')
    toast({ titulo: 'Guardado', mensaje: 'Los resultados se guardaron. Los alumnos ya pueden verlos.', tipo: 'success' })
    mostrarNotas.value = false
    await cargarExamenes()
  } catch (err) {
    notificar({ titulo: 'Error', mensaje: err.message, tipo: 'danger' })
  } finally {
    guardandoNotas.value = false
  }
}

onMounted(() => {
  cargarExamenes()
  cargarReglasAprobacion()
  cargarClases(anio.value)
})

// Pestañas con la cantidad de exámenes de cada grupo (la planilla y el seguimiento no llevan número)
const SIN_CANTIDAD = ['planilla', 'seguimiento', 'configuracion']
const pestanasConCantidad = computed(() => PESTANAS.map(p => ({ ...p, cantidad: SIN_CANTIDAD.includes(p.clave) ? null : grupos.value[p.clave].length })))

// El botón Actualizar recarga la pestaña que está abierta
const seguimientoRef = ref(null)
const actualizar = () => {
  if (pestana.value === 'seguimiento') return seguimientoRef.value?.cargar()
  cargarExamenes()
  planillaRef.value?.recargar()
}
const cargandoPestana = computed(() => (pestana.value === 'seguimiento' ? !!seguimientoRef.value?.cargando : cargando.value))
</script>

<style scoped src="@/assets/css/panel-admin-curso.css"></style>
<style scoped>

.filtro-badge { cursor: pointer; font-size: 0.75rem; padding: 0.35em 0.65em; transition: opacity 0.15s ease, box-shadow 0.15s ease; }
.filtro-badge.activo { box-shadow: 0 0 0 2px #0f172a; }
.filtro-badge.apagado { opacity: 0.45; }
.examen-card { background: var(--o-tarjeta, #fff); border: 1px solid var(--o-borde, #e2e8f0); border-top: 4px solid #94a3b8; border-radius: 12px; min-width: 0; overflow-wrap: anywhere; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06); }
.examen-card.borde-teorico { border-top-color: #dc2626; }
.examen-card.borde-practico { border-top-color: var(--o-texto, #0f172a); }
.examen-card.borde-fisico { border-top-color: #16a34a; }
.fecha-bloque { width: 52px; border-radius: 12px; background: var(--o-chip, #f1f5f9); padding: 6px 0; line-height: 1; }
.fecha-bloque .dia { font-size: 1.25rem; font-weight: 900; color: var(--o-texto, #0f172a); }
.fecha-bloque .mes { font-size: 0.65rem; font-weight: 800; color: var(--o-rojo-texto, #dc2626); letter-spacing: 1px; margin-top: 3px; }
.stat { border-radius: 12px; padding: 6px 4px; }
.stat .valor { font-size: 1.25rem; font-weight: 900; line-height: 1.1; }
.stat .etiqueta { font-size: 0.65rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.3px; }
.stat-ok { background: var(--o-verde-fondo, #f0fdf4); color: var(--o-verde-texto, #15803d); }
.stat-mal { background: var(--o-rojo-fondo, #fef2f2); color: var(--o-rojo-texto, #b91c1c); }
.stat-aus { background: var(--o-chip, #f1f5f9); color: var(--o-texto-medio, #475569); }
.examen-card.es-recuperatorio { background: var(--o-ambar-fondo, #fffbeb); border-color: var(--o-ambar-borde, #fde68a); }

.estado-vacio { border: 2px dashed var(--o-borde, #e2e8f0); border-radius: 12px; }
.etiquetas-examen .badge { white-space: normal; text-align: left; line-height: 1.3; }
.fila-nota { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; padding: 8px 10px; }

</style>
