<template>
  <!-- Ficha del alumno: todo lo de un aspirante en un solo lugar (sin la cuota, que es de Tesorería) -->
  <ModalBase :show="!!idAlumno" @close="emit('close')" icono="badge" colorIcono="bg-danger-subtle text-danger" maxWidth="960px" :z-index="zIndex">
    <template #header>
      <div class="text-center w-100">
        <span class="fw-bold fs-5 text-uppercase">{{ legajo ? `${legajo.apellido}, ${legajo.nombre}` : 'Ficha del alumno' }}</span>
        <div v-if="legajo" class="d-flex flex-wrap justify-content-center align-items-center gap-1 mt-1 subtitulo-ficha">
          <span class="estado-pill" :class="ESTADOS_CURSO[legajo.estado]?.clase || 'estado-gris'">{{ ESTADOS_CURSO[legajo.estado]?.etiqueta || legajo.estado }}</span>
          <span class="text-muted">{{ MODALIDADES_CURSO[legajo.modalidad_curso]?.etiqueta || 'Curso' }} {{ legajo.anio_curso }} · DNI {{ legajo.dni }}</span>
        </div>
      </div>
    </template>

    <EstadoCargando v-if="cargando" texto="Cargando la ficha" />
    <div v-else-if="error" class="text-center py-4">
      <p class="text-danger fw-bold small mb-2">{{ error }}</p>
      <button type="button" class="btn btn-sm btn-outline-danger fw-bold" @click="cargar">Reintentar</button>
    </div>

    <div v-else-if="datos" class="text-start">
      <PestanasSeccion v-model="pestana" :pestanas="pestanas" class="mb-3" />

      <!-- ── RESUMEN ── -->
      <div v-if="pestana === 'resumen'">
        <div class="caja-estado rounded-3 p-3 mb-3" :class="NOTA_FINAL[notaFinal].clase">
          <div class="etiqueta-caja">Nota final del curso</div>
          <div class="fw-bold fs-6">{{ NOTA_FINAL[notaFinal].etiqueta }}</div>
          <div v-if="legajo.motivo_estado" class="observacion mt-2">
            <div class="etiqueta-caja mb-1">Observación (la ve el aspirante)</div>
            <div class="texto-multilinea">{{ legajo.motivo_estado }}</div>
          </div>
        </div>

        <div v-if="fila" class="mb-3">
          <div class="etiqueta-seccion">Le falta</div>
          <div v-if="debe.length" class="d-flex flex-wrap gap-1">
            <span v-for="d in debe" :key="d.clave" class="estado-pill estado-rojo">{{ d.etiqueta }}</span>
          </div>
          <div v-else class="small text-success fw-bold"><i class="bi bi-check-circle-fill me-1"></i>Tiene todo aprobado y la asistencia al día.</div>
        </div>

        <div v-if="fila" class="row g-2 mb-3">
          <div class="col-6 col-md-4">
            <div class="dato-resumen">
              <div class="valor" :class="clasePorcentaje(fila.asistencia.porcentaje)">{{ textoPorcentaje(fila.asistencia.porcentaje) }}</div>
              <div class="etiqueta">Asistencia a clases</div>
              <div class="detalle">{{ fila.asistencia.presentes }} de {{ fila.asistencia.total }} · mínimo {{ ASISTENCIA_MINIMA }}%</div>
            </div>
          </div>
          <div v-if="esAnual" class="col-6 col-md-4">
            <div class="dato-resumen">
              <div class="valor" :class="clasePorcentaje(fila.mini.porcentaje)">{{ textoPorcentaje(fila.mini.porcentaje) }}</div>
              <div class="etiqueta">Asistencia a mini</div>
              <div class="detalle">{{ fila.mini.presentes }} de {{ fila.mini.total }} · {{ fila.mini.convocados }} convocatorias</div>
            </div>
          </div>
          <div class="col-6 col-md-4">
            <div class="dato-resumen">
              <div class="valor">{{ fila.parcialitos.total ? `${fila.parcialitos.aprobados}/${fila.parcialitos.total}` : '—' }}</div>
              <div class="etiqueta">Parcialitos aprobados</div>
              <div v-if="fila.parcialitos.recuperando || fila.parcialitos.desaprobados" class="detalle">
                <template v-if="fila.parcialitos.recuperando">{{ fila.parcialitos.recuperando }} recuperando </template>
                <template v-if="fila.parcialitos.desaprobados">{{ fila.parcialitos.desaprobados }} desaprobado{{ fila.parcialitos.desaprobados === 1 ? '' : 's' }}</template>
              </div>
            </div>
          </div>
          <div v-for="r in resultadosFinales" :key="r.clave" class="col-6 col-md-4">
            <div class="dato-resumen">
              <span class="estado-pill" :class="RESULTADOS[r.valor].clase">{{ RESULTADOS[r.valor].etiqueta }}</span>
              <div class="etiqueta mt-1">{{ r.etiqueta }}</div>
            </div>
          </div>
        </div>
        <div v-else class="small text-muted fst-italic mb-3">No es alumno regular del curso {{ legajo.anio_curso }}: no tiene seguimiento de ese año.</div>

        <div class="row g-2">
          <div class="col-12 col-md-6">
            <div class="dato-resumen text-start">
              <div class="etiqueta mb-1">Apto médico {{ datos.apto.temporada }}</div>
              <span class="estado-pill" :class="apto.clase">{{ apto.texto }}</span>
              <div v-if="datos.apto.actual?.fecha_subida" class="detalle mt-1">Subido el {{ datos.apto.actual.fecha_subida }}</div>
            </div>
          </div>
          <div class="col-12 col-md-6">
            <div class="dato-resumen text-start">
              <div class="etiqueta mb-1">Contacto</div>
              <div class="small d-flex flex-wrap gap-2">
                <a v-if="legajo.celular" :href="`https://wa.me/${whatsapp(legajo.celular)}`" target="_blank" rel="noopener" class="btn btn-sm btn-outline-success fw-bold"><i class="bi bi-whatsapp me-1"></i>{{ legajo.celular }}</a>
                <a v-if="legajo.email" :href="`mailto:${legajo.email}`" class="btn btn-sm btn-outline-secondary fw-bold text-break"><i class="bi bi-envelope me-1"></i>{{ legajo.email }}</a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ── EXÁMENES ── -->
      <div v-else-if="pestana === 'examenes'">
        <div class="etiqueta-seccion">Curso {{ legajo.anio_curso }}</div>
        <div v-if="!fila?.detalleExamenes.length" class="small text-muted fst-italic mb-3">No hay exámenes de su curso en {{ legajo.anio_curso }}.</div>
        <div v-else class="d-flex flex-column gap-2 mb-3">
          <div v-for="d in fila.detalleExamenes" :key="'ex-' + d.examen.id" class="fila-detalle d-flex justify-content-between align-items-start gap-2">
            <div class="min-w-0 small">
              <div class="fw-bold text-dark text-break">{{ d.examen.titulo }}</div>
              <div class="text-muted">{{ ETIQUETAS_TIPO_EXAMEN[d.examen.tipo] }} · {{ fechaDMA(d.examen.fecha) }}<template v-if="d.examen.online"> · online</template></div>
            </div>
            <div class="text-end flex-shrink-0">
              <div class="fw-bold small">{{ d.nota ? textoNotaExamen({ ...d.examen, ...d.nota }) : '—' }}</div>
              <span v-if="!d.nota" class="estado-pill estado-gris">No rindió</span>
              <span v-else-if="d.nota.ausente" class="estado-pill estado-naranja">Ausente</span>
              <span v-else-if="aproboNota(d.examen, d.nota)" class="estado-pill estado-aprobado">Aprobado</span>
              <span v-else class="estado-pill estado-rojo">Desaprobado</span>
            </div>
          </div>
        </div>
        <template v-if="examenesOtrosAnios.length">
          <div class="etiqueta-seccion">Otros años</div>
          <div class="d-flex flex-column gap-2">
            <div v-for="e in examenesOtrosAnios" :key="'hx-' + e.id" class="fila-detalle d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0 small">
                <div class="fw-bold text-dark text-break">{{ e.titulo }}</div>
                <div class="text-muted">{{ e.anio }} · {{ ETIQUETAS_TIPO_EXAMEN[e.tipo] || e.tipo }} · {{ fechaDMA(e.fecha) }}</div>
              </div>
              <span v-if="e.ausente" class="estado-pill estado-naranja flex-shrink-0">Ausente</span>
              <span v-else-if="e.aprobado === true" class="estado-pill estado-aprobado flex-shrink-0">Aprobado</span>
              <span v-else-if="e.aprobado === false" class="estado-pill estado-rojo flex-shrink-0">Desaprobado</span>
            </div>
          </div>
        </template>
        <p class="small text-muted mt-3 mb-0"><i class="bi bi-info-circle me-1"></i>Para cargar notas o habilitar que rinda de nuevo un examen online: Exámenes del curso → Notas.</p>
      </div>

      <!-- ── ASISTENCIA ── -->
      <div v-else-if="pestana === 'asistencia'">
        <div class="etiqueta-seccion">Clases {{ legajo.anio_curso }}</div>
        <div v-if="!fila?.detalleClases.length" class="small text-muted fst-italic mb-3">Todavía no hay clases dictadas.</div>
        <div v-else class="d-flex flex-column gap-1 mb-3">
          <div v-for="d in fila.detalleClases" :key="'cl-' + d.clase.id" class="fila-detalle d-flex justify-content-between align-items-center gap-2">
            <span class="small min-w-0"><strong>{{ fechaDMA(d.clase.fecha) }}</strong> · {{ d.clase.titulo }}</span>
            <span class="badge flex-shrink-0" :class="claseAsistencia(d.asistencia)">{{ textoAsistencia(d.asistencia) }}</span>
          </div>
        </div>
        <template v-if="esAnual">
          <div class="etiqueta-seccion">Encuentros de mini</div>
          <div v-if="!fila?.detalleMini.length" class="small text-muted fst-italic mb-3">No fue convocado/a a encuentros de mini.</div>
          <div v-else class="d-flex flex-column gap-1 mb-3">
            <div v-for="m in fila.detalleMini" :key="'mi-' + m.idEncuentro" class="fila-detalle d-flex justify-content-between align-items-center gap-2">
              <span class="small min-w-0"><strong>{{ fechaDMA(m.fecha) }}</strong> · {{ m.titulo }}</span>
              <span class="badge flex-shrink-0" :class="claseAsistencia(m.asistencia)">{{ textoAsistencia(m.asistencia) }}</span>
            </div>
          </div>
        </template>
        <template v-if="asistenciaOtrosAnios.length">
          <div class="etiqueta-seccion">Otros años</div>
          <div class="d-flex flex-wrap gap-2">
            <span v-for="a in asistenciaOtrosAnios" :key="'ha-' + a.anio" class="badge bg-light text-dark border">{{ a.anio }}: {{ a.presentes }} presentes · {{ a.ausentes }} ausentes</span>
          </div>
        </template>
      </div>

      <!-- ── OBSERVACIONES ── -->
      <div v-else-if="pestana === 'observaciones'">
        <div v-if="!datos.observaciones.length" class="small text-muted fst-italic">No tiene observaciones cargadas.</div>
        <div v-else class="accordion acordeon-seccion">
          <div v-for="o in datos.observaciones" :key="o.id" class="accordion-item">
            <h2 class="accordion-header">
              <button type="button" class="accordion-button" :class="{ collapsed: observacionAbierta !== o.id }" @click="observacionAbierta = observacionAbierta === o.id ? null : o.id">
                <span class="d-flex flex-wrap align-items-center gap-2 min-w-0">
                  <span class="text-nowrap">{{ fechaDMA(o.fecha_partido) }}</span>
                  <span class="text-break">{{ TIPOS_OBSERVACION_CURSO[o.tipo]?.etiqueta || o.tipo }}<template v-if="o.encuentro"> · {{ o.encuentro }}</template></span>
                  <span :class="(ESTADOS_REVISION_OBSERVACION[o.estado_revision] || ESTADOS_REVISION_OBSERVACION.pendiente).clase">{{ (ESTADOS_REVISION_OBSERVACION[o.estado_revision] || ESTADOS_REVISION_OBSERVACION.pendiente).etiqueta }}</span>
                </span>
              </button>
            </h2>
            <div v-show="observacionAbierta === o.id" class="accordion-body small">
              <div class="text-muted mb-2">
                <template v-if="o.categoria">{{ o.categoria }} · </template>Observador: {{ o.observador || '—' }}
              </div>
              <template v-for="c in CAMPOS_OBSERVACION_CURSO" :key="c.clave">
                <div v-if="o[c.columna]" class="mb-2">
                  <div class="fw-bold text-dark"><i class="bi me-1" :class="c.icono"></i>{{ c.etiqueta }}</div>
                  <div class="texto-multilinea">{{ o[c.columna] }}</div>
                </div>
              </template>
              <div v-if="o.estado_revision === 'rechazada' && o.motivo_revision" class="text-danger"><strong>Motivo del rechazo:</strong> {{ o.motivo_revision }}</div>
            </div>
          </div>
        </div>
        <p class="small text-muted mt-3 mb-0"><i class="bi bi-info-circle me-1"></i>Para revisarlas o editarlas: Observaciones del curso.</p>
      </div>

      <!-- ── PRÁCTICAS DEL CATÁLOGO ── -->
      <div v-else-if="pestana === 'practicas'">
        <div v-if="!datos.practicas.practicas.length" class="small text-muted fst-italic">Todavía no hizo prácticas del catálogo.</div>
        <template v-else>
          <div class="row g-2 mb-3">
            <div class="col-6"><div class="dato-resumen"><div class="valor">{{ datos.practicas.practicas.length }}</div><div class="etiqueta">Prácticas terminadas</div></div></div>
            <div class="col-6"><div class="dato-resumen"><div class="valor">{{ promedioPracticas }}%</div><div class="etiqueta">Promedio</div></div></div>
          </div>
          <div class="etiqueta-seccion">Últimas prácticas</div>
          <div class="d-flex flex-column gap-1 mb-3">
            <div v-for="p in datos.practicas.practicas.slice(0, 10)" :key="p.id" class="fila-detalle d-flex justify-content-between align-items-center gap-2 small">
              <span class="min-w-0">{{ fechaHoraDMA(p.finalizadoEn) }} · {{ p.correctas }}/{{ p.cantidad }} correctas</span>
              <span class="fw-bold flex-shrink-0" :class="p.calificacion >= 75 ? 'text-success' : 'text-danger'">{{ formatoNota(p.calificacion) }}%</span>
            </div>
          </div>
          <template v-if="datos.practicas.falladas.length">
            <div class="etiqueta-seccion">Preguntas que más falla</div>
            <div class="d-flex flex-column gap-1">
              <div v-for="q in datos.practicas.falladas" :key="q.id" class="fila-detalle small">
                <div class="d-flex justify-content-between gap-2">
                  <strong>{{ q.codigo }}<template v-if="q.subcodigo">.{{ q.subcodigo }}</template></strong>
                  <span class="text-danger fw-bold flex-shrink-0">{{ q.errores }} de {{ q.respondidas }} mal</span>
                </div>
                <div class="text-muted text-break">{{ q.texto }}</div>
              </div>
            </div>
          </template>
        </template>
      </div>

      <!-- ── HISTORIAL ── -->
      <div v-else-if="pestana === 'historial'">
        <div class="row g-2 mb-3">
          <div class="col-6 col-md-3"><div class="dato-resumen"><div class="valor">{{ datos.historial.resumen.inscripciones }}</div><div class="etiqueta">Inscripciones</div></div></div>
          <div class="col-6 col-md-3"><div class="dato-resumen"><div class="valor text-danger">{{ datos.historial.resumen.bajas }}</div><div class="etiqueta">Bajas / abandonos</div></div></div>
          <div class="col-6 col-md-3"><div class="dato-resumen"><div class="valor text-warning">{{ datos.historial.resumen.desaprobados }}</div><div class="etiqueta">Desaprobado</div></div></div>
          <div class="col-6 col-md-3"><div class="dato-resumen"><div class="valor" :class="datos.historial.resumen.aprobado ? 'text-success' : 'text-muted'">{{ datos.historial.resumen.aprobado ? 'Sí' : 'No' }}</div><div class="etiqueta">Aprobó</div></div></div>
        </div>
        <div v-if="datos.historial.resumen.anios.length" class="small text-muted mb-3">Años en el curso: <strong class="text-dark">{{ datos.historial.resumen.anios.join(', ') }}</strong></div>
        <div class="etiqueta-seccion">Movimientos</div>
        <div v-if="!datos.historial.eventos.length" class="text-muted small fst-italic">Sin movimientos registrados.</div>
        <ul v-else class="linea-tiempo list-unstyled mb-0">
          <li v-for="h in datos.historial.eventos" :key="h.id" class="mb-3">
            <div class="d-flex flex-wrap align-items-center gap-2">
              <span class="fw-bold text-dark small">{{ fechaHoraDMA(h.fecha) }}</span>
              <span class="badge bg-light text-dark border">{{ EVENTOS_HISTORIAL[h.evento] || h.evento }}</span>
              <span v-if="h.anio_curso" class="small text-muted">{{ MODALIDADES_CURSO[h.modalidad_curso]?.etiqueta || 'Curso' }} {{ h.anio_curso }}</span>
            </div>
            <div class="small mt-1">
              <template v-if="h.estado_anterior">
                <span class="estado-pill" :class="ESTADOS_CURSO[h.estado_anterior]?.clase || 'estado-gris'">{{ ESTADOS_CURSO[h.estado_anterior]?.etiqueta || h.estado_anterior }}</span>
                <i class="bi bi-arrow-right mx-1"></i>
              </template>
              <span v-if="h.estado_nuevo" class="estado-pill" :class="ESTADOS_CURSO[h.estado_nuevo]?.clase || 'estado-gris'">{{ ESTADOS_CURSO[h.estado_nuevo]?.etiqueta || h.estado_nuevo }}</span>
            </div>
            <div v-if="h.motivo" class="small text-dark mt-1"><strong>Motivo:</strong> {{ h.motivo }}</div>
            <div class="small text-muted">Por: {{ h.responsable }}</div>
          </li>
        </ul>
      </div>

      <!-- ── DATOS ── -->
      <div v-else-if="pestana === 'datos'">
        <dl class="row small mb-0 datos-legajo">
          <template v-for="d in datosLegajo" :key="d.etiqueta">
            <dt class="col-5 col-md-4 text-muted">{{ d.etiqueta }}</dt>
            <dd class="col-7 col-md-8 text-break">{{ d.valor || '—' }}</dd>
          </template>
        </dl>
        <p class="small text-muted mt-2 mb-0"><i class="bi bi-info-circle me-1"></i>Para editar los datos o cambiar el estado: Legajos del curso.</p>
      </div>
    </div>

    <template #footer>
      <button type="button" @click="emit('close')" class="btn btn-danger rounded-pill px-4 fw-bold w-100">CERRAR</button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { ESTADOS_CURSO, MODALIDADES_CURSO, GENEROS_CURSO, textoDtClubes } from '@/composables/useCursoArbitro'
import { RESULTADOS, NOTA_FINAL, ETIQUETAS_TIPO_EXAMEN, armarSeguimiento, notaFinalDeEstado, queDebe, aproboNota } from '@/composables/useSeguimientoCurso'
import { ASISTENCIA_MINIMA, colorAsistencia } from '@/composables/useAsistenciaCurso'
import { textoNotaExamen, formatoNota } from '@/composables/useExamenesCurso'
import { CAMPOS_OBSERVACION_CURSO, ESTADOS_REVISION_OBSERVACION, TIPOS_OBSERVACION_CURSO } from '@/composables/useObservacionesCurso'
import { fechaDMA, fechaHoraDMA } from '@/utils/fechas'

const props = defineProps({
  // Id del alumno (registro_curso_arbitro); null = cerrada
  idAlumno: { type: Number, default: null },
  // Pestaña con la que abre: resumen, examenes, asistencia, observaciones, practicas, historial, datos
  pestanaInicial: { type: String, default: 'resumen' },
  zIndex: { type: [Number, String], default: undefined },
})
const emit = defineEmits(['close'])

const datos = ref(null)
const cargando = ref(false)
const error = ref('')
const pestana = ref('resumen')
const observacionAbierta = ref(null)

const cargar = async () => {
  const id = props.idAlumno
  if (!id) return
  cargando.value = true
  error.value = ''
  datos.value = null
  const res = await api.get({ entity: 'ficha_curso_arbitro', action: 'obtenerFichaAlumnoCurso', payload: { idAlumno: id } })
  // Si mientras tanto se abrió otra ficha, no se pisa
  if (props.idAlumno !== id) return
  if (res?.ok) datos.value = res.payload
  else error.value = res?.message || 'No se pudo cargar la ficha'
  cargando.value = false
}

watch(() => props.idAlumno, (id) => {
  if (!id) return
  pestana.value = props.pestanaInicial
  observacionAbierta.value = null
  cargar()
}, { immediate: true })

const legajo = computed(() => datos.value?.legajo || null)
const esAnual = computed(() => legajo.value?.modalidad_curso === 'anual')
// Fila del seguimiento del año del curso (la misma de Alumnos regulares); null si no es regular ese año
const fila = computed(() => (datos.value ? armarSeguimiento(datos.value.seguimiento)[0] || null : null))
const debe = computed(() => (fila.value ? queDebe(fila.value) : []))
const notaFinal = computed(() => notaFinalDeEstado(legajo.value?.estado))
const resultadosFinales = computed(() => (fila.value
  ? [
      { clave: 'final', etiqueta: 'Teórico final', valor: fila.value.final },
      { clave: 'practico', etiqueta: 'Práctico', valor: fila.value.practico },
      { clave: 'fisico', etiqueta: 'Físico', valor: fila.value.fisico },
    ]
  : []))

const examenesOtrosAnios = computed(() => (datos.value?.historial.examenes || []).filter(e => e.anio !== legajo.value?.anio_curso))
const asistenciaOtrosAnios = computed(() => (datos.value?.historial.asistencia || []).filter(a => a.anio !== legajo.value?.anio_curso))

const promedioPracticas = computed(() => {
  const lista = datos.value?.practicas.practicas || []
  return lista.length ? formatoNota(Math.round(lista.reduce((s, p) => s + p.calificacion, 0) / lista.length)) : '—'
})

const pestanas = computed(() => [
  { clave: 'resumen', etiqueta: 'Resumen', icono: 'bi-person-vcard' },
  { clave: 'examenes', etiqueta: 'Exámenes', icono: 'bi-journal-check', cantidad: fila.value?.detalleExamenes.length ?? null },
  { clave: 'asistencia', etiqueta: 'Asistencia', icono: 'bi-calendar-check' },
  { clave: 'observaciones', etiqueta: 'Observaciones', icono: 'bi-eye', cantidad: datos.value?.observaciones.length ?? null },
  { clave: 'practicas', etiqueta: 'Prácticas', icono: 'bi-ui-checks-grid', cantidad: datos.value?.practicas.practicas.length ?? null },
  { clave: 'historial', etiqueta: 'Historial', icono: 'bi-clock-history' },
  { clave: 'datos', etiqueta: 'Datos', icono: 'bi-person-lines-fill' },
])

const apto = computed(() => {
  const a = datos.value?.apto
  if (a?.vigente) return { texto: 'Aprobado', clase: 'estado-verde' }
  if (a?.actual?.estado === 'pendiente') return { texto: 'En revisión', clase: 'estado-ambar' }
  if (a?.actual?.estado === 'rechazado') return { texto: 'Rechazado', clase: 'estado-rojo' }
  return { texto: 'Sin apto', clase: 'estado-rojo' }
})

const EVENTOS_HISTORIAL = {
  inscripcion: 'Inscripción',
  reinscripcion: 'Reinscripción por formulario',
  cambio_estado: 'Cambio de estado',
}

const datosLegajo = computed(() => {
  const l = legajo.value
  if (!l) return []
  return [
    { etiqueta: 'DNI', valor: l.dni },
    { etiqueta: 'Fecha de nacimiento', valor: fechaDMA(l.fecha_nacimiento) },
    { etiqueta: 'Género', valor: GENEROS_CURSO.find(g => g.valor === l.genero)?.etiqueta || l.genero },
    { etiqueta: 'Celular', valor: l.celular },
    { etiqueta: 'Email', valor: l.email },
    { etiqueta: 'Usuario', valor: l.usuario },
    { etiqueta: 'Dirección', valor: [l.direccion, l.nombre_localidad, l.nombre_provincia].filter(Boolean).join(', ') },
    { etiqueta: 'Contacto de emergencia', valor: [l.telefonocontacto, l.parentescocontacto].filter(Boolean).join(' · ') },
    { etiqueta: 'Juega', valor: l.es_jugador === 'SI' ? `${l.club_jugador || ''} ${categorias(l.categorias_jugador) ? '(' + categorias(l.categorias_jugador) + ')' : ''}`.trim() : 'No' },
    { etiqueta: 'Es DT', valor: l.es_dt === 'SI' ? textoDtClubes(l.dt_clubes) : 'No' },
    { etiqueta: 'Observaciones del legajo', valor: l.observaciones },
    { etiqueta: 'Inscripción', valor: fechaHoraDMA(l.fecha_registro) },
  ]
})
const categorias = (texto) => String(texto || '').split('|').map(c => c.trim()).filter(Boolean).join('; ')

const textoPorcentaje = (p) => (p === null || p === undefined ? '—' : `${p}%`)
const clasePorcentaje = (p) => ({ verde: 'text-success', roja: 'text-danger' }[colorAsistencia(p)] || 'text-muted')
const textoAsistencia = (a) => (a === 'presente' ? 'Presente' : a === 'ausente' ? 'Ausente' : 'Sin marcar')
const claseAsistencia = (a) => (a === 'presente' ? 'bg-success' : a === 'ausente' ? 'bg-secondary' : 'bg-light text-muted border')
// Celular para WhatsApp: solo dígitos, con 54 adelante si no lo tiene
const whatsapp = (cel) => {
  const d = String(cel || '').replace(/\D/g, '')
  return d.startsWith('54') ? d : `54${d}`
}
</script>

<style scoped src="@/assets/css/acordeon-curso.css"></style>
<style scoped>
.min-w-0 { min-width: 0; }
.subtitulo-ficha, .subtitulo-ficha span:not(.estado-pill) { font-size: 0.8rem; font-weight: 500; }
.etiqueta-seccion { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; color: var(--o-texto-suave, #64748b); margin-bottom: 6px; }
.etiqueta-caja { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; opacity: 0.8; }
.caja-estado { border: 1px solid var(--o-borde, #e2e8f0); background: var(--o-superficie, #f8fafc); }
.caja-estado.estado-verde { background: var(--o-verde-fondo, #d1e7dd); border-color: var(--o-verde-borde, #a3cfbb); color: var(--o-verde-texto, #0f5132); }
.caja-estado.estado-rojo { background: var(--o-rojo-fondo, #f8d7da); border-color: var(--o-rojo-borde, #f1aeb5); color: var(--o-rojo-texto, #842029); }
.observacion { background: rgba(255, 255, 255, 0.6); border-radius: 8px; padding: 8px 12px; color: var(--o-texto, #212529); font-size: 0.9rem; }
.texto-multilinea { white-space: pre-wrap; word-break: break-word; }
.dato-resumen { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; padding: 8px; text-align: center; height: 100%; }
.dato-resumen .valor { font-size: 1.25rem; font-weight: 800; line-height: 1.1; }
.dato-resumen .etiqueta { font-size: 0.7rem; color: var(--o-texto-suave, #64748b); font-weight: 700; text-transform: uppercase; }
.dato-resumen .detalle { font-size: 0.7rem; color: var(--o-texto-suave, #64748b); }
.fila-detalle { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 8px; padding: 6px 10px; }
.linea-tiempo li { border-left: 3px solid var(--o-ambar-borde, #fde68a); padding-left: 12px; }
.datos-legajo dt, .datos-legajo dd { margin-bottom: 6px; }
</style>
