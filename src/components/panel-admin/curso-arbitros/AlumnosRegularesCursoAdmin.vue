<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Asistencia, mini y exámenes · {{ filas.length }} alumnos · parcialitos, teórico final, práctico, físico y nota final</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <select v-model="filtros.modalidad" class="form-select shadow-sm border-secondary-subtle fw-semibold text-dark control-barra" style="width: 150px;" aria-label="Curso">
              <option value="">Curso</option>
              <option v-for="(m, clave) in MODALIDADES_CURSO" :key="clave" :value="clave">{{ m.corta }}</option>
            </select>
            <select v-model="anio" class="form-select shadow-sm border-secondary-subtle fw-semibold text-dark control-barra" style="width: 110px;" aria-label="Año">
              <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
            </select>
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
          </div>
        </div>

        <!-- Pestañas del grupo (Alumnos / Clases y mini) -->
        <PestanasGrupo />

        <div class="card-body bg-white" :class="cargando ? 'p-3' : 'p-0 border-top'">
          <EstadoCargando v-if="cargando" texto="Cargando alumnos regulares" />
          <template v-else>
            <!-- Barra de herramientas: búsqueda + filtro + descargar + leyenda, igual que la planilla de Exámenes -->
            <div class="d-flex flex-wrap gap-3 align-items-center px-3 py-2 border-bottom bg-light small">
              <div class="busqueda-wrap">
                <input v-model="filtros.texto" class="form-control campo-filtro shadow-none" placeholder="Buscar alumno" aria-label="Buscar alumno">
                <button v-if="filtros.texto" class="btn-limpiar-busqueda" @click="filtros.texto = ''" title="Limpiar búsqueda" type="button">
                  <i class="bi bi-x-lg"></i>
                </button>
              </div>
              <select v-model="filtros.notaFinal" class="form-select campo-filtro shadow-none w-auto" aria-label="Nota final">
                <option value="">Nota final</option>
                <option value="pendiente">Pendiente</option>
                <option value="aprobado">Aprobó</option>
                <option value="desaprobado">Desaprobó</option>
              </select>
              <!-- Qué le falta aprobar o cumplir (desaprobado o todavía sin rendir) -->
              <select v-model="filtros.debe" class="form-select campo-filtro shadow-none w-auto" aria-label="Qué debe">
                <option value="">Debe…</option>
                <option v-for="(d, clave) in DEBE" :key="clave" :value="clave">{{ d.etiqueta }}</option>
              </select>
              <BotonDescargar :cargando="generandoExcel" :disabled="!filas.length || generandoExcel" :accion="exportarExcel" />
              <span class="text-muted text-nowrap">{{ filas.length }} alumnos</span>
              <span class="ms-auto d-flex flex-wrap gap-3">
                <span><span class="cuadrito cuadrito-verde"></span> Aprobado / {{ ASISTENCIA_MINIMA }}% o más</span>
                <span><span class="cuadrito cuadrito-roja"></span> Desaprobado / menos de {{ ASISTENCIA_MINIMA }}%</span>
                <span><span class="cuadrito"></span> Pendiente</span>
                <span><span class="cuadrito cuadrito-na"></span> No le corresponde</span>
                <span><i class="bi bi-pencil-fill marca-manual ms-0"></i> Ajustado a mano (tocá una celda para ajustarla)</span>
              </span>
            </div>

            <EstadoVacio v-if="!filas.length" icono="bi-inbox" titulo="No hay alumnos para mostrar" />
            <template v-else>
            <!-- ESCRITORIO -->
            <div class="d-none d-lg-block tabla-scroll">
              <table class="tabla-excel">
                <thead>
                  <tr>
                    <th class="col-alumno esquina">ALUMNO</th>
                    <th class="th-corta">CURSO</th>
                    <th class="th-media" :title="`Presente sobre las clases dictadas (mínimo ${ASISTENCIA_MINIMA}%)`">CLASES</th>
                    <th class="th-media" :title="`Presente sobre los encuentros convocados con presente o ausente cargado (mínimo ${ASISTENCIA_MINIMA}%)`">MINI</th>
                    <th class="th-media" title="Aprobados sobre el total: directos y con recuperatorio">PARCIALITOS</th>
                    <th class="th-media" title="Nota del 1° y 2° recuperatorio de parcialitos">RECUPERATORIO</th>
                    <th class="th-media">TEÓRICO FINAL</th>
                    <th class="th-media">PRÁCTICO</th>
                    <th class="th-media">FÍSICO</th>
                    <th class="th-larga">NOTA FINAL</th>
                    <th class="th-corta">ACCIONES</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="f in filas" :key="f.alumno.id">
                    <td class="col-alumno celda-nombre text-uppercase"><button type="button" class="boton-nombre" title="Ver ficha" @click="fichaId = f.alumno.id">{{ f.alumno.apellido }}, {{ f.alumno.nombre }}</button></td>
                    <td class="celda"><span class="badge" :class="MODALIDADES_CURSO[f.alumno.modalidadCurso]?.clase">{{ MODALIDADES_CURSO[f.alumno.modalidadCurso]?.corta }}</span></td>
                    <td class="celda celda-ajustable" :class="celdaPorcentaje(f.asistencia.porcentaje)" :title="f.manual.clases ? tituloManual(f, 'clases') : `${f.asistencia.presentes} de ${f.asistencia.total} clases · tocá para ajustar a mano`" @click="abrirAjuste(f, 'clases')">
                      <template v-if="f.manual.clases">{{ f.asistencia.porcentaje }}%</template>
                      <template v-else>{{ f.asistencia.presentes }}/{{ f.asistencia.total }}<template v-if="f.asistencia.porcentaje !== null"> · {{ f.asistencia.porcentaje }}%</template></template>
                      <i v-if="f.manual['clases']" class="bi bi-pencil-fill marca-manual" :title="tituloManual(f, 'clases')"></i>
                    </td>
                    <td v-if="f.alumno.modalidadCurso !== 'anual'" class="celda celda-na" title="No le corresponde"></td>
                    <td v-else class="celda celda-ajustable" :class="celdaPorcentaje(f.mini.porcentaje)" :title="f.manual.mini ? tituloManual(f, 'mini') : `${f.mini.presentes} de ${f.mini.total} encuentros con asistencia (${f.mini.convocados} convocados) · tocá para ajustar a mano`" @click="abrirAjuste(f, 'mini')">
                      <template v-if="f.manual.mini">{{ f.mini.porcentaje }}%</template>
                      <template v-else>{{ f.mini.presentes }}/{{ f.mini.total }}<template v-if="f.mini.porcentaje !== null"> · {{ f.mini.porcentaje }}%</template></template>
                      <i v-if="f.manual['mini']" class="bi bi-pencil-fill marca-manual" :title="tituloManual(f, 'mini')"></i>
                    </td>
                    <td class="celda" :class="celdaParcialitos(f)" :title="textoParcialitos(f)">
                      <template v-if="f.parcialitos.total">
                        {{ f.parcialitos.aprobados }}/{{ f.parcialitos.total }}
                        <span v-if="f.parcialitos.recuperados" class="detalle-parcialitos text-danger">· {{ f.parcialitos.recuperados }} con recup.</span>
                        <span v-if="f.parcialitos.recuperando" class="detalle-parcialitos text-warning-emphasis">· {{ f.parcialitos.recuperando }} recuperando</span>
                        <span v-if="f.parcialitos.desaprobados" class="detalle-parcialitos text-danger">· {{ f.parcialitos.desaprobados }} desap.</span>
                      </template>
                    </td>
                    <td class="celda" :class="celdaRecuperatorio(f)" :title="textoRecuperatorios(f)">
                      <template v-if="f.recuperatorios.length">
                        <span v-for="(r, i) in f.recuperatorios" :key="r.examen.id" :class="r.aprobado ? 'text-success' : 'text-danger'"><template v-if="i"> · </template>{{ r.orden }}°: {{ notaRecuperatorio(r) }}</span>
                      </template>
                    </td>
                    <td class="celda celda-ajustable" :class="CELDA_RESULTADO[f.final]" :title="f.manual.final ? tituloManual(f, 'final') : 'Tocá para ajustar a mano'" @click="abrirAjuste(f, 'final')">{{ TEXTO_RESULTADO[f.final] }} <i v-if="f.manual['final']" class="bi bi-pencil-fill marca-manual" :title="tituloManual(f, 'final')"></i></td>
                    <td class="celda celda-ajustable" :class="CELDA_RESULTADO[f.practico]" :title="f.manual.practico ? tituloManual(f, 'practico') : 'Tocá para ajustar a mano'" @click="abrirAjuste(f, 'practico')">{{ TEXTO_RESULTADO[f.practico] }} <i v-if="f.manual['practico']" class="bi bi-pencil-fill marca-manual" :title="tituloManual(f, 'practico')"></i></td>
                    <td class="celda celda-ajustable" :class="CELDA_RESULTADO[f.fisico]" :title="f.manual.fisico ? tituloManual(f, 'fisico') : 'Tocá para ajustar a mano'" @click="abrirAjuste(f, 'fisico')">{{ TEXTO_RESULTADO[f.fisico] }} <i v-if="f.manual['fisico']" class="bi bi-pencil-fill marca-manual" :title="tituloManual(f, 'fisico')"></i></td>
                    <td class="celda celda-total" :class="CELDA_RESULTADO[f.notaFinal]">{{ NOTA_FINAL[f.notaFinal].etiqueta.toUpperCase() }}</td>
                    <td class="celda">
                      <div class="d-flex justify-content-center gap-1">
                        <button @click="abrirNotaFinal(f)" class="btn btn-link btn-sm p-0 text-danger" title="Nota final" :aria-label="'Nota final de ' + f.alumno.apellido">
                          <i class="bi bi-award texto-18px"></i>
                        </button>
                        <button @click="fichaId = f.alumno.id" class="btn btn-link btn-sm p-0 text-dark" title="Ver ficha" :aria-label="'Ver ficha de ' + f.alumno.apellido">
                          <i class="bi bi-eye texto-18px"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- CELULAR Y TABLET -->
            <div class="d-lg-none p-3">
              <div v-for="f in filas" :key="'m-' + f.alumno.id" class="card shadow-sm mb-3 border-light-subtle rounded-3">
                <div class="card-body p-3 small text-dark">
                  <div class="d-flex justify-content-between align-items-start gap-2">
                    <div class="min-w-0">
                      <div class="fw-bold text-uppercase">{{ f.alumno.apellido }}, {{ f.alumno.nombre }}</div>
                    </div>
                    <span class="badge flex-shrink-0" :class="MODALIDADES_CURSO[f.alumno.modalidadCurso]?.clase">{{ MODALIDADES_CURSO[f.alumno.modalidadCurso]?.corta }}</span>
                  </div>
                  <div class="row g-2 mt-2">
                    <div class="col-6">
                      <div class="dato-etiqueta">Clases</div>
                      <button type="button" class="boton-ajuste fw-bold" :class="clasePorcentaje(f.asistencia.porcentaje)" @click="abrirAjuste(f, 'clases')">{{ f.manual.clases ? `${f.asistencia.porcentaje}%` : `${f.asistencia.presentes}/${f.asistencia.total}` }} <i v-if="f.manual['clases']" class="bi bi-pencil-fill marca-manual" :title="tituloManual(f, 'clases')"></i></button>
                    </div>
                    <div v-if="f.alumno.modalidadCurso === 'anual'" class="col-6">
                      <div class="dato-etiqueta">Mini</div>
                      <button type="button" class="boton-ajuste fw-bold" :class="clasePorcentaje(f.mini.porcentaje)" @click="abrirAjuste(f, 'mini')">{{ f.manual.mini ? `${f.mini.porcentaje}%` : `${f.mini.presentes}/${f.mini.total}` }} <i v-if="f.manual['mini']" class="bi bi-pencil-fill marca-manual" :title="tituloManual(f, 'mini')"></i></button>
                    </div>
                    <div class="col-12">
                      <div class="dato-etiqueta">Parcialitos</div>
                      <span class="fw-bold">{{ textoParcialitos(f) || '—' }}</span>
                    </div>
                    <div v-if="f.recuperatorios.length" class="col-12">
                      <div class="dato-etiqueta">Recuperatorio de parcialitos</div>
                      <span class="fw-bold">{{ textoRecuperatorios(f) }}</span>
                    </div>
                    <div class="col-6">
                      <div class="dato-etiqueta">Teórico final</div>
                      <button type="button" class="boton-ajuste" @click="abrirAjuste(f, 'final')"><span class="estado-pill" :class="RESULTADOS[f.final].clase">{{ RESULTADOS[f.final].etiqueta }}</span> <i v-if="f.manual['final']" class="bi bi-pencil-fill marca-manual" :title="tituloManual(f, 'final')"></i></button>
                    </div>
                    <div class="col-6">
                      <div class="dato-etiqueta">Práctico</div>
                      <button type="button" class="boton-ajuste" @click="abrirAjuste(f, 'practico')"><span class="estado-pill" :class="RESULTADOS[f.practico].clase">{{ RESULTADOS[f.practico].etiqueta }}</span> <i v-if="f.manual['practico']" class="bi bi-pencil-fill marca-manual" :title="tituloManual(f, 'practico')"></i></button>
                    </div>
                    <div class="col-6">
                      <div class="dato-etiqueta">Físico</div>
                      <button type="button" class="boton-ajuste" @click="abrirAjuste(f, 'fisico')"><span class="estado-pill" :class="RESULTADOS[f.fisico].clase">{{ RESULTADOS[f.fisico].etiqueta }}</span> <i v-if="f.manual['fisico']" class="bi bi-pencil-fill marca-manual" :title="tituloManual(f, 'fisico')"></i></button>
                    </div>
                    <div class="col-12">
                      <div class="dato-etiqueta">Nota final</div>
                      <span class="estado-pill" :class="NOTA_FINAL[f.notaFinal].clase">{{ NOTA_FINAL[f.notaFinal].etiqueta }}</span>
                    </div>
                  </div>
                  <div class="d-flex gap-2 mt-3">
                    <button @click="abrirNotaFinal(f)" class="btn btn-sm btn-outline-danger flex-fill fw-bold"><i class="bi bi-award me-1"></i> Nota final</button>
                    <button @click="fichaId = f.alumno.id" class="btn btn-sm btn-outline-secondary flex-fill fw-bold"><i class="bi bi-person-vcard me-1"></i> Ficha</button>
                  </div>
                </div>
              </div>
            </div>
            </template>
          </template>
        </div>
      </div>
    </div>

    <!-- NOTA FINAL -->
    <ModalBase :show="!!notaFinal" :hay-cambios="hayCambiosNotaFinal" @close="notaFinal = null" icono="workspace_premium" colorIcono="bg-danger-subtle text-danger" maxWidth="560px">
      <template #header>
        <div v-if="notaFinal" class="text-center w-100">
          <span class="fw-bold fs-5">Nota final del curso</span>
          <div class="text-muted small mt-1 text-uppercase">{{ notaFinal.fila.alumno.apellido }}, {{ notaFinal.fila.alumno.nombre }}</div>
        </div>
      </template>
      <div v-if="notaFinal" class="text-start">
        <div class="d-flex flex-wrap gap-1 mb-3">
          <span class="badge bg-light text-dark border">Parcialitos: {{ notaFinal.fila.parcialitos.aprobados }}/{{ notaFinal.fila.parcialitos.total }}</span>
          <span class="estado-pill" :class="RESULTADOS[notaFinal.fila.final].clase">Teórico final: {{ RESULTADOS[notaFinal.fila.final].etiqueta }}</span>
          <span class="estado-pill" :class="RESULTADOS[notaFinal.fila.practico].clase">Práctico: {{ RESULTADOS[notaFinal.fila.practico].etiqueta }}</span>
          <span class="estado-pill" :class="RESULTADOS[notaFinal.fila.fisico].clase">Físico: {{ RESULTADOS[notaFinal.fila.fisico].etiqueta }}</span>
        </div>
        <div class="d-flex flex-column gap-2 mb-3" role="radiogroup" aria-label="Nota final">
          <label v-for="(op, clave) in NOTA_FINAL" :key="clave" class="opcion-final d-flex align-items-center gap-2" :class="{ activa: notaFinal.valor === clave }">
            <input :checked="notaFinal.valor === clave" class="form-check-input m-0" type="radio" name="nota-final-curso" :value="clave" @change="cambiarNotaFinal(clave)">
            <span class="estado-pill" :class="op.clase">{{ op.etiqueta }}</span>
          </label>
        </div>
        <label for="nf-motivo" class="form-label small fw-bold text-dark">Observación (opcional, la ve el alumno)</label>
        <textarea id="nf-motivo" v-model.trim="notaFinal.motivo" rows="2" maxlength="500" class="form-control"></textarea>
        <div class="form-text">Cambia el estado del legajo, queda en el historial y se le avisa al alumno por notificación y email.</div>
      </div>
      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="button" @click="guardarNotaFinal" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardandoNotaFinal">
          <span v-if="guardandoNotaFinal" class="spinner-border spinner-border-sm me-1"></span>
          Guardar
        </button>
      </template>
    </ModalBase>

    <!-- FICHA DEL ALUMNO -->
    <FichaAlumnoCurso :id-alumno="fichaId" @close="fichaId = null" @cambio="cargar" />

    <!-- AJUSTE MANUAL DE UNA COLUMNA -->
    <ModalAjusteSeguimiento :ajuste="ajuste" @close="ajuste = null" @guardado="cargar" />
  </div>
</template>

<script setup>
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasGrupo from '@/components/comunes/PestanasGrupo.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, reactive, computed, watch, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import FichaAlumnoCurso from '@/components/panel-admin/curso-arbitros/ficha/FichaAlumnoCurso.vue'
import ModalAjusteSeguimiento from '@/components/panel-admin/curso-arbitros/ModalAjusteSeguimiento.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { formatoNota } from '@/composables/useExamenesCurso'
import { RESULTADOS, NOTA_FINAL, DEBE_CURSO, CAMPOS_MANUALES, queDebe, armarSeguimiento } from '@/composables/useSeguimientoCurso'
import { fechaHoraDMA } from '@/utils/fechas'
import { conAnioActual, anioActual } from '@/utils/anios'
import { ASISTENCIA_MINIMA, colorAsistencia } from '@/composables/useAsistenciaCurso'
import { crearPlanillaExcel, pintarCeldaExcel, pintarCabeceraExcel, anchosColumnasExcel, descargarLibro } from '@/composables/useExcelPlanilla'
import { normalizarTexto } from '@/utils/texto'

useHead({ title: 'Alumnos Regulares del Curso | AAAB' })

const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))

const anio = ref(Number(anioActual()))
const anios = computed(() => conAnioActual([Number(anioActual()) + 1]).map(Number))
const datos = ref({ alumnos: [], clases: [], asistencias: [], examenes: [], notas: [], mini: [] })
const cargando = ref(false)
const filtros = reactive({ texto: '', modalidad: '', notaFinal: '', debe: '' })

// Filtro "Debe": desaprobado o todavía sin rendir (pendiente); asistencia por debajo del mínimo
const DEBE = {
  algo: { etiqueta: 'Algo', debe: (f) => queDebe(f).length > 0 },
  ...DEBE_CURSO,
}
// Ficha del alumno abierta (id del legajo)
const fichaId = ref(null)

// Ajuste manual de una columna: { fila, campo }
const ajuste = ref(null)
const abrirAjuste = (fila, campo) => { ajuste.value = { fila, campo } }
const tituloManual = (f, campo) => {
  const m = f.manual[campo]
  if (!m) return ''
  const calc = m.calculado === null || m.calculado === undefined ? 'sin datos' : (campo === 'clases' || campo === 'mini' ? `${m.calculado}%` : RESULTADOS[m.calculado]?.etiqueta || m.calculado)
  return `Ajustado a mano${m.responsable ? ' por ' + m.responsable : ''}: ${m.motivo || 'sin motivo'} (calculado: ${calc}). Tocá para cambiarlo.`
}

const seguimiento = computed(() => armarSeguimiento(datos.value))

const filas = computed(() => {
  const texto = normalizarTexto(filtros.texto)
  return seguimiento.value.filter(f =>
    (!filtros.modalidad || f.alumno.modalidadCurso === filtros.modalidad) &&
    (!filtros.notaFinal || f.notaFinal === filtros.notaFinal) &&
    (!filtros.debe || DEBE[filtros.debe].debe(f)) &&
    (!texto || normalizarTexto(`${f.alumno.apellido} ${f.alumno.nombre}`).includes(texto))
  )
})

// ─── Planilla (mismos colores que la planilla de Exámenes) ───────
const CELDA_RESULTADO = { aprobado: 'celda-verde', desaprobado: 'celda-roja', recuperando: 'celda-roja', pendiente: '' }
const TEXTO_RESULTADO = { aprobado: 'APROBADO', desaprobado: 'DESAPROBADO', recuperando: 'DESAPROBADO · RECUPERA', pendiente: 'PENDIENTE' }
// Asistencia (clases y mini): verde si llega al mínimo común, rojo si no
const celdaPorcentaje = (p) => (colorAsistencia(p) ? `celda-${colorAsistencia(p)}` : '')
const clasePorcentaje = (p) => ({ verde: 'text-success', roja: 'text-danger' }[colorAsistencia(p)] || 'text-muted')

// Parcialitos: aprobados sobre el total, separando los aprobados directo de los aprobados con recuperatorio
const celdaParcialitos = (f) => {
  const p = f.parcialitos
  if (!p.total) return 'celda-na'
  if (p.desaprobados) return 'celda-roja'
  return p.aprobados === p.total ? 'celda-verde' : ''
}
const textoParcialitos = (f) => {
  const p = f.parcialitos
  if (!p.total) return ''
  const partes = [`${p.aprobados}/${p.total} aprobados`]
  if (p.aprobados) partes.push(`(${p.directos} directo${p.directos === 1 ? '' : 's'}, ${p.recuperados} con recuperatorio)`)
  if (p.recuperando) partes.push(`· ${p.recuperando} recuperando`)
  if (p.desaprobados) partes.push(`· ${p.desaprobados} desaprobado${p.desaprobados === 1 ? '' : 's'}`)
  return partes.join(' ')
}

// Recuperatorio de parcialitos: nota del 1° y del 2° (con el color del resultado del último que rindió)
const notaRecuperatorio = (r) => {
  if (r.nota.ausente) return 'AUS'
  if (r.nota.nota === null) return '—'
  return r.examen.online ? `${formatoNota(r.nota.nota / (r.examen.notaMaxima || 100) * 100)}%` : formatoNota(r.nota.nota)
}
const celdaRecuperatorio = (f) => {
  const ultimo = f.recuperatorios[f.recuperatorios.length - 1]
  if (!ultimo) return ''
  return ultimo.aprobado ? 'celda-verde' : 'celda-roja'
}
const textoRecuperatorios = (f) => f.recuperatorios
  .map(r => `${r.orden}° recuperatorio: ${notaRecuperatorio(r)} (${r.aprobado ? 'aprobado' : 'desaprobado'})`)
  .join(' · ')


const cargar = async () => {
  cargando.value = true
  try {
    const res = await api.get({ entity: 'seguimiento_curso_arbitro', action: 'obtenerSeguimientoCurso', payload: { anio: anio.value } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo cargar el seguimiento')
    datos.value = res.payload
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    cargando.value = false
  }
}

watch(anio, cargar)

// ─── Nota final (cambia el estado del legajo) ────────────────────
const notaFinal = ref(null)
const guardandoNotaFinal = ref(false)
const { hayCambios: hayCambiosNotaFinal } = useCambiosSinGuardar(
  () => notaFinal.value && { valor: notaFinal.value.valor, motivo: notaFinal.value.motivo },
  () => !!notaFinal.value
)

const abrirNotaFinal = (f) => {
  // Arranca con la observación guardada, para verla y no borrarla al volver a guardar
  notaFinal.value = { fila: f, valor: f.notaFinal, motivo: f.alumno.motivoEstado || '' }
}

// La observación es de esa nota: al elegir otra se vacía, y al volver a la que tenía se recupera
const cambiarNotaFinal = (clave) => {
  const n = notaFinal.value
  const guardada = n.fila.alumno.motivoEstado || ''
  if (n.valor === n.fila.notaFinal && n.motivo === guardada) n.motivo = ''
  else if (clave === n.fila.notaFinal && !n.motivo) n.motivo = guardada
  n.valor = clave
}

const guardarNotaFinal = async () => {
  const { fila, valor, motivo } = notaFinal.value
  if (valor === fila.notaFinal && motivo === (fila.alumno.motivoEstado || '')) {
    notaFinal.value = null
    return
  }
  guardandoNotaFinal.value = true
  try {
    const res = await api.post({
      entity: 'legajos_curso_arbitro',
      action: 'cambiarEstadoCurso',
      payload: { id: fila.alumno.id, estado: NOTA_FINAL[valor].estado, motivo },
    })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo guardar la nota final')
    toast({ titulo: 'Guardado', mensaje: `Nota final: ${NOTA_FINAL[valor].etiqueta}. Se actualizó en Legajos.`, tipo: 'success' })
    notaFinal.value = null
    await cargar()
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    guardandoNotaFinal.value = false
  }
}

// ─── Excel (mismo formato que la planilla de Exámenes) ───────────
const generandoExcel = ref(false)

// Excel: los valores ajustados a mano llevan la aclaración
const textoExcelResultado = (f, campo) => TEXTO_RESULTADO[f[campo]] + (f.manual[campo] ? ' (A MANO)' : '')
const textoValorManual = (campo, v) => {
  if (v === null || v === undefined || v === '') return 'sin datos'
  return CAMPOS_MANUALES[campo]?.tipo === 'porcentaje' ? `${Number(v)}%` : (RESULTADOS[v]?.etiqueta || v)
}

const exportarExcel = async (formato) => {
  generandoExcel.value = true
  try {
    const { libro, hoja } = await crearPlanillaExcel(`Regulares ${anio.value}`)
    hoja.addRow(['ALUMNO', 'CURSO', 'CLASES', 'MINI', 'PARCIALITOS', 'RECUPERATORIO', 'TEÓRICO FINAL', 'PRÁCTICO', 'FÍSICO', 'NOTA FINAL'])
    const colores = []
    filas.value.forEach(f => {
      const esAnual = f.alumno.modalidadCurso === 'anual'
      const { asistencia: c, mini: m } = f
      hoja.addRow([
        `${f.alumno.apellido}, ${f.alumno.nombre}`.toUpperCase(),
        MODALIDADES_CURSO[f.alumno.modalidadCurso]?.corta || '',
        f.manual.clases ? `${c.porcentaje}% (a mano)` : `${c.presentes}/${c.total}${c.porcentaje !== null ? ` · ${c.porcentaje}%` : ''}`,
        !esAnual ? '' : f.manual.mini ? `${m.porcentaje}% (a mano)` : `${m.presentes}/${m.total}${m.porcentaje !== null ? ` · ${m.porcentaje}%` : ''}`,
        textoParcialitos(f),
        f.recuperatorios.map(r => `${r.orden}°: ${notaRecuperatorio(r)}`).join(' · '),
        textoExcelResultado(f, 'final'),
        textoExcelResultado(f, 'practico'),
        textoExcelResultado(f, 'fisico'),
        NOTA_FINAL[f.notaFinal].etiqueta.toUpperCase(),
      ])
      colores.push([
        '', '',
        celdaPorcentaje(c.porcentaje),
        esAnual ? celdaPorcentaje(m.porcentaje) : 'celda-na',
        celdaParcialitos(f),
        celdaRecuperatorio(f),
        CELDA_RESULTADO[f.final], CELDA_RESULTADO[f.practico], CELDA_RESULTADO[f.fisico], CELDA_RESULTADO[f.notaFinal],
      ])
    })

    pintarCabeceraExcel(hoja, 30)
    colores.forEach((fila, i) => {
      fila.forEach((color, j) => pintarCeldaExcel(hoja.getRow(i + 2).getCell(j + 1), color, { izquierda: j === 0, negrita: j !== 1 }))
    })
    anchosColumnasExcel(hoja, [32, 10, 18, 18, 44, 22, 18, 18, 18, 22])

    // Segunda hoja: los ajustes a mano con su motivo
    const ajustes = filas.value.flatMap(f => Object.entries(f.manual).map(([campo, m]) => [
      `${f.alumno.apellido}, ${f.alumno.nombre}`.toUpperCase(),
      CAMPOS_MANUALES[campo]?.etiqueta || campo,
      textoValorManual(campo, m.valor),
      textoValorManual(campo, m.calculado),
      m.motivo || '',
      m.responsable || '',
      m.fecha ? fechaHoraDMA(m.fecha) : '',
    ]))
    if (ajustes.length) {
      const hojaAjustes = libro.addWorksheet('Ajustes a mano')
      hojaAjustes.addRow(['ALUMNO', 'COLUMNA', 'VALOR A MANO', 'CALCULADO', 'MOTIVO', 'POR', 'FECHA'])
      ajustes.forEach(a => hojaAjustes.addRow(a))
      pintarCabeceraExcel(hojaAjustes, 24)
      anchosColumnasExcel(hojaAjustes, [32, 20, 16, 16, 50, 20, 18])
    }

    await descargarLibro(libro, `Alumnos_Regulares_${anio.value}.xlsx`, formato)
  } catch (err) {
    console.error('exportarExcel:', err)
    notificar({ titulo: 'Error', mensaje: 'No se pudo generar el archivo.', tipo: 'danger' })
  } finally {
    generandoExcel.value = false
  }
}

onMounted(cargar)
</script>

<style scoped src="@/assets/css/panel-admin-curso.css"></style>
<style scoped src="@/assets/css/planilla-curso.css"></style>
<style scoped src="@/assets/css/acordeon-curso.css"></style>
<style scoped>
.dato-etiqueta { font-size: 0.65rem; font-weight: 800; color: var(--o-texto-suave, #64748b); text-transform: uppercase; }
/* Celdas ajustables a mano: el lápiz marca las que tienen un ajuste */
.celda-ajustable { cursor: pointer; }
.celda-ajustable:hover { outline: 2px solid rgba(220, 38, 38, 0.35); outline-offset: -2px; }
.marca-manual { font-size: 0.65rem; margin-left: 3px; opacity: 0.8; }
.boton-ajuste { background: none; border: none; padding: 0; color: inherit; font: inherit; text-align: left; }
/* Nombre del alumno: abre su ficha */
.boton-nombre { background: none; border: none; padding: 0; color: inherit; font: inherit; text-transform: inherit; text-align: left; cursor: pointer; }
.boton-nombre:hover { text-decoration: underline; }
.fila-detalle { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 8px; padding: 6px 10px; }
.opcion-final { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; padding: 10px 12px; cursor: pointer; }
.opcion-final.activa { border-color: #dc2626; background: var(--o-rojo-fondo, #fef2f2); }

/* Planilla: anchos de columna propios (el resto está en planilla-curso.css) */
.th-corta { min-width: 70px; }
.th-media { min-width: 110px; }
.th-larga { min-width: 150px; }
.detalle-parcialitos { font-size: 0.7rem; font-weight: 600; margin-left: 2px; }
</style>
