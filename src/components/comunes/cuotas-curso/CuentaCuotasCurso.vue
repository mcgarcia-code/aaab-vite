<template>
  <EstadoCargando v-if="cargando" texto="Cargando las cuotas" />
  <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
  <EstadoVacio v-else-if="!curso" icono="bi-cash-coin" :titulo="esAlumno ? 'Todavía no tenés cuotas del curso' : 'No tiene cuotas del curso'" />

  <div v-else>
    <PestanasSeccion v-if="cursos.length > 1" v-model="elegido" :pestanas="pestanasCursos" class="mb-3" />

    <!-- RESUMEN -->
    <div class="border rounded-3 p-3 mb-3 text-center">
      <span class="small text-muted d-block">{{ MODALIDADES_CURSO[curso.modalidad]?.etiqueta || 'Curso' }} {{ curso.anio }}</span>
      <strong class="situacion d-block" :class="situacion.clase">{{ situacion.titulo }}</strong>
      <span class="small text-muted">{{ situacion.detalle }}</span>
      <p class="small text-muted mb-0 mt-2">
        {{ esAlumno ? 'Pagaste' : 'Pagó' }} <strong class="text-dark text-nowrap">{{ dinero(curso.pagado) }}</strong> de <span class="text-nowrap">{{ dinero(total) }}</span>
        <template v-if="curso.beca > 0"> · Beca del {{ porcentaje(curso.beca) }}</template>
      </p>
      <button v-if="esAlumno && !curso.deOtroLegajo && cuentaCobro && aInformar.length" type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3 py-2 mt-3" @click="informando = true"><i class="bi bi-bank me-2" aria-hidden="true"></i>Pagar por transferencia</button>
    </div>

    <template v-if="esAlumno">
      <PagosEnRevision :informados="informadosDelCurso" @cambio="cargar" />
      <ModalInformarPago v-if="cuentaCobro" :show="informando" :cuenta="cuentaCobro" :cuotas="aInformar" :anio="curso.anio" @close="informando = false" @informado="alInformar" />
    </template>

    <h2 class="titulo-bloque">{{ curso.cuotas.length === 1 ? 'Cuota única' : 'Cuotas' }}</h2>
    <ul class="list-unstyled border rounded-3 mb-4">
      <li v-for="c in curso.cuotas" :key="c.mes" class="fila d-flex justify-content-between align-items-center gap-3 p-3">
        <div>
          <span class="fw-bold d-block">{{ MESES[c.mes - 1] }}</span>
          <span class="small text-muted">{{ detalleCuota(c) }}</span>
        </div>
        <span v-if="enRevision.has(c.mes) && c.debe > 0" class="estado-pill estado-ambar flex-shrink-0">En revisión</span>
        <span v-else class="estado-pill flex-shrink-0" :class="estadoCuota(c).pildora">{{ estadoCuota(c).etiqueta }}</span>
      </li>
    </ul>

    <h2 class="titulo-bloque">{{ esAlumno ? 'Tus pagos' : 'Pagos' }}</h2>
    <ListaRegistros :filas="curso.pagos" :columnas="COLUMNAS" icono="bi-cash-stack" vacio="Todavía no hay pagos registrados">
      <template #cuotas="{ fila: p }"><span class="fw-bold">{{ nombresMeses(p.meses) }}</span></template>
      <template #fecha="{ fila: p }"><span class="d-lg-none text-muted">Pagado el </span>{{ fechaArg(p.fecha) }}</template>
      <template #medio="{ fila: p }">{{ nombreMedio(p.medio) }}<span v-if="p.comprobante" class="text-muted"> · Comprobante {{ p.comprobante }}</span></template>
      <template #monto="{ fila: p }"><strong class="text-nowrap">{{ dinero(p.monto) }}</strong></template>
      <template #acciones="{ fila: p }">
        <button v-if="p.tiene_archivo" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver el comprobante de ${nombresMeses(p.meses)}`" @click="visto = p">Ver comprobante</button>
      </template>
    </ListaRegistros>

    <p v-if="esAlumno" class="small text-muted mt-3 mb-0">Las cuotas se pagan del 1 al {{ diaVence }} de cada mes. Si algo no coincide, avisá a quien coordina el curso.</p>

    <VisorArchivo
      :show="!!visto"
      :id="visto?.id || 0"
      entity="pagos_curso_arbitro"
      :accion="esAlumno ? 'verMiComprobanteCurso' : 'verComprobanteCurso'"
      icono="bi-receipt"
      titulo="Comprobante del pago"
      :nombre="`comprobante-curso-${visto?.id || ''}`"
      :z-index="zIndexVisor"
      @close="visto = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import ModalInformarPago from '@/components/comunes/pagos/ModalInformarPago.vue'
import PagosEnRevision from '@/components/comunes/pagos/PagosEnRevision.vue'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { dinero, porcentaje } from '@/utils/aportes'
import { DIA_VENCE, estadoCuota, nombreMedio, nombresMeses, situacionCuotas, sumar } from '@/utils/cuotasCurso'
import { MESES, fechaArg } from '@/utils/fechas'

// Cuotas y pagos del curso de una persona. Sin idAlumno: los de quien inició sesión (panel del alumno).
// Con idAlumno: la ficha del alumno en el panel de gestión
const props = defineProps({
  idAlumno: { type: Number, default: null },
  zIndexVisor: { type: Number, default: undefined }
})
const esAlumno = computed(() => props.idAlumno === null)

const COLUMNAS = [
  { clave: 'cuotas', titulo: 'Cuotas' },
  { clave: 'fecha', titulo: 'Fecha' },
  { clave: 'medio', titulo: 'Medio' },
  { clave: 'monto', titulo: 'Monto' }
]

const cursos = ref([])
const diaVence = ref(DIA_VENCE)
const elegido = ref('') // clave del curso que se está viendo
const cargando = ref(true)
const errorCarga = ref(false)
const visto = ref(null)

// Transferencias informadas desde la web (solo en el panel del alumno)
const cuentaCobro = ref(null) // null: todavía no se puede informar pagos
const informados = ref([])
const informando = ref(false)
const alInformar = () => {
  informando.value = false
  cargar()
}

const cargar = async () => {
  const id = props.idAlumno
  cargando.value = true
  const pedidoInformados = esAlumno.value ? api.get({ entity: 'pagos_informados', action: 'obtenerMisPagosInformados', payload: {} }) : null
  const res = esAlumno.value
    ? await api.get({ entity: 'pagos_curso_arbitro', action: 'obtenerMiCuotaCurso', payload: {} })
    : await api.get({ entity: 'pagos_curso_arbitro', action: 'obtenerCuentaAlumnoCurso', payload: { idAlumno: id } })
  const resInformados = await pedidoInformados
  if (id !== props.idAlumno) return // se abrió otra ficha mientras cargaba
  cuentaCobro.value = resInformados?.ok ? resInformados.payload.cuenta : null
  informados.value = resInformados?.ok ? resInformados.payload.informados : []
  errorCarga.value = !res.ok
  if (res.ok) {
    // En un mismo año puede haber hecho el intensivo y el anual
    cursos.value = res.payload.cursos.map(c => ({ ...c, clave: `${c.anio}-${c.modalidad}` }))
    diaVence.value = res.payload.diaVence
    if (!cursos.value.some(c => c.clave === elegido.value)) elegido.value = cursos.value[0]?.clave || ''
  }
  cargando.value = false
}
watch(() => props.idAlumno, cargar, { immediate: true })
defineExpose({ cargar, cargando })

const pestanasCursos = computed(() => cursos.value.map(c => ({ clave: c.clave, etiqueta: `${MODALIDADES_CURSO[c.modalidad]?.etiqueta || 'Curso'} ${c.anio}` })))
const curso = computed(() => cursos.value.find(c => c.clave === elegido.value))
const informadosDelCurso = computed(() => (curso.value.deOtroLegajo ? [] : informados.value.filter(i => i.anio === curso.value.anio)))
const enRevision = computed(() => new Set(informadosDelCurso.value.filter(i => i.estado === 'pendiente').flatMap(i => i.meses)))
const aInformar = computed(() => curso.value.cuotas.filter(c => c.debe > 0 && !enRevision.value.has(c.mes)))
const total = computed(() => sumar(curso.value.cuotas.map(c => c.valor)))
const situacion = computed(() => situacionCuotas(curso.value.cuotas, diaVence.value, esAlumno.value))

const detalleCuota = (c) => {
  if (c.estado === 'becada') return 'Cubierta por la beca'
  if (c.estado === 'parcial') return `Faltan ${dinero(c.debe)} de ${dinero(c.valor)}`
  if (c.estado === 'pagada') return dinero(c.valor)
  return `${dinero(c.valor)} · ${c.vencida ? 'Venció' : 'Vence'} el ${diaVence.value}/${c.mes}`
}
</script>

<style scoped>
.situacion { font-size: 1.6rem; line-height: 1.3; }
.titulo-bloque { font-size: 1rem; font-weight: 700; margin-bottom: 0.75rem; }
.fila + .fila { border-top: 1px solid var(--bs-border-color); }
</style>
