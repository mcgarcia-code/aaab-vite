<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">
    <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">
      <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center border-bottom gap-3">
        <p class="seccion-descripcion">Tus cuotas y pagos del curso</p>
        <BotonHerramienta tipo="actualizar" class="flex-shrink-0" :cargando="cargando" @click="cargar" />
      </div>

      <div class="card-body p-3 p-md-4 bg-white">
        <EstadoCargando v-if="cargando" texto="Cargando tus cuotas" />
        <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
        <EstadoVacio v-else-if="!curso" icono="bi-cash-coin" titulo="Todavía no tenés cuotas del curso" />

        <template v-else>
          <PestanasSeccion v-if="cursos.length > 1" v-model="anio" :pestanas="pestanasAnios" class="mb-3" />

          <!-- RESUMEN -->
          <div class="border rounded-3 p-3 mb-3 text-center">
            <span class="small text-muted d-block">{{ MODALIDADES_CURSO[curso.modalidad]?.etiqueta || 'Curso' }} {{ curso.anio }}</span>
            <strong class="situacion d-block" :class="situacion.clase">{{ situacion.titulo }}</strong>
            <span class="small text-muted">{{ situacion.detalle }}</span>
            <p class="small text-muted mb-0 mt-2">
              Pagaste <strong class="text-dark text-nowrap">{{ dinero(curso.pagado) }}</strong> de <span class="text-nowrap">{{ dinero(total) }}</span>
              <template v-if="curso.beca > 0"> · Beca del {{ porcentaje(curso.beca) }}</template>
            </p>
          </div>

          <h2 class="titulo-bloque">{{ curso.cuotas.length === 1 ? 'Cuota única' : 'Cuotas' }}</h2>
          <ul class="list-unstyled border rounded-3 mb-4">
            <li v-for="c in curso.cuotas" :key="c.mes" class="fila d-flex justify-content-between align-items-center gap-3 p-3">
              <div>
                <span class="fw-bold d-block">{{ MESES[c.mes - 1] }}</span>
                <span class="small text-muted">{{ detalleCuota(c) }}</span>
              </div>
              <span class="estado-pill flex-shrink-0" :class="estadoCuota(c).pildora">{{ estadoCuota(c).etiqueta }}</span>
            </li>
          </ul>

          <h2 class="titulo-bloque">Tus pagos</h2>
          <ListaRegistros :filas="curso.pagos" :columnas="COLUMNAS" icono="bi-cash-stack" vacio="Todavía no hay pagos registrados">
            <template #cuotas="{ fila: p }"><span class="fw-bold">{{ nombresMeses(p.meses) }}</span></template>
            <template #fecha="{ fila: p }"><span class="d-lg-none text-muted">Pagado el </span>{{ fechaArg(p.fecha) }}</template>
            <template #medio="{ fila: p }">{{ nombreMedio(p.medio) }}<span v-if="p.comprobante" class="text-muted"> · Comprobante {{ p.comprobante }}</span></template>
            <template #monto="{ fila: p }"><strong class="text-nowrap">{{ dinero(p.monto) }}</strong></template>
            <template #acciones="{ fila: p }">
              <button v-if="p.tiene_archivo" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver el comprobante de ${nombresMeses(p.meses)}`" @click="visto = p">Ver comprobante</button>
            </template>
          </ListaRegistros>

          <p class="small text-muted mt-3 mb-0">Las cuotas se pagan del 1 al {{ diaVence }} de cada mes. Si algo no coincide, avisá a quien coordina el curso.</p>
        </template>
      </div>
    </div>

    <VisorArchivo
      :show="!!visto"
      :id="visto?.id || 0"
      entity="pagos_curso_arbitro"
      accion="verMiComprobanteCurso"
      icono="bi-receipt"
      titulo="Comprobante del pago"
      :nombre="`comprobante-curso-${visto?.id || ''}`"
      @close="visto = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { dinero, porcentaje } from '@/utils/aportes'
import { DIA_VENCE, estadoCuota, nombreMedio, nombresMeses, situacionCuotas, sumar } from '@/utils/cuotasCurso'
import { MESES, fechaArg } from '@/utils/fechas'

useHead({ title: 'Cuota del curso | AAAB' })

const COLUMNAS = [
  { clave: 'cuotas', titulo: 'Cuotas' },
  { clave: 'fecha', titulo: 'Fecha' },
  { clave: 'medio', titulo: 'Medio' },
  { clave: 'monto', titulo: 'Monto' }
]

const cursos = ref([])
const diaVence = ref(DIA_VENCE)
const anio = ref('')
const cargando = ref(true)
const errorCarga = ref(false)
const visto = ref(null)

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'pagos_curso_arbitro', action: 'obtenerMiCuotaCurso', payload: {} })
  errorCarga.value = !res.ok
  if (res.ok) {
    cursos.value = res.payload.cursos
    diaVence.value = res.payload.diaVence
    if (!cursos.value.some(c => String(c.anio) === anio.value)) anio.value = String(cursos.value[0]?.anio || '')
  }
  cargando.value = false
}
onMounted(cargar)

const pestanasAnios = computed(() => cursos.value.map(c => ({ clave: String(c.anio), etiqueta: `Curso ${c.anio}` })))
const curso = computed(() => cursos.value.find(c => String(c.anio) === anio.value))
const total = computed(() => sumar(curso.value.cuotas.map(c => c.valor)))
const situacion = computed(() => situacionCuotas(curso.value.cuotas, diaVence.value))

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
