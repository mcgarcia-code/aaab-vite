<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">{{ descripcion }}</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <template v-if="conFiltros">
              <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            </template>
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
            <BotonDescargar v-if="conFiltros" :disabled="cargando" :accion="exportarExcel" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <PestanasSeccion v-model="pestana" :pestanas="pestanas" llenar class="mb-3" />

          <div v-if="pestana !== 'verificar'" class="barra-filtros mb-3">
            <select v-model="anio" class="form-select campo-filtro shadow-none" aria-label="Año del curso">
              <option v-for="a in ANIOS" :key="a" :value="a">Curso {{ a }}</option>
            </select>
            <template v-if="conFiltros">
              <input v-if="pestana !== 'resumen'" v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" :placeholder="pestana === 'cuotas' ? 'Buscar por alumno o DNI' : 'Buscar por alumno o comprobante'" :aria-label="pestana === 'cuotas' ? 'Buscar por alumno o DNI' : 'Buscar por alumno o comprobante'">
              <select v-if="pestana !== 'pagos'" v-model="filtros.modalidad" class="form-select campo-filtro shadow-none" aria-label="Filtrar por curso">
                <option value="">Anual e intensivo</option>
                <option v-for="(m, clave) in MODALIDADES_CURSO" :key="clave" :value="clave">{{ m.corta }}</option>
              </select>
              <template v-else>
                <select v-model="filtros.mes" class="form-select campo-filtro shadow-none" aria-label="Filtrar por mes en que pagó">
                  <option value="">Pagados en cualquier mes</option>
                  <option v-for="(m, i) in MESES" :key="m" :value="String(i + 1).padStart(2, '0')">Pagados en {{ m.toLowerCase() }}</option>
                </select>
                <select v-model="filtros.medio" class="form-select campo-filtro shadow-none" aria-label="Filtrar por medio de pago">
                  <option value="">Todos los medios</option>
                  <option v-for="m in MEDIOS_PAGO" :key="m.clave" :value="m.clave">{{ m.etiqueta }}</option>
                </select>
              </template>
            </template>
          </div>

          <EstadoCargando v-if="cargando" texto="Cargando pagos del curso" />
          <EstadoError v-else-if="errorCarga" @reintentar="cargar" />

          <!-- CUOTAS -->
          <template v-else-if="pestana === 'cuotas'">
            <div v-if="!meses.length" class="alert alert-warning small" role="status">
              Todavía no hay valores cargados para {{ anio }}. <button type="button" class="btn btn-link btn-sm p-0 align-baseline fw-bold" @click="pestana = 'valores'">Cargar valores</button>
            </div>
            <template v-else>
              <PestanasSeccion v-model="filtros.situacion" :pestanas="situaciones" class="mb-3" />
              <EstadoVacio v-if="!alumnosFiltrados.length" icono="bi-people" :titulo="alumnos.length ? 'Ningún alumno coincide con esos filtros' : `No hay alumnos en el curso ${anio}`" />
              <PlanillaCuotas v-else :alumnos="alumnosPagina" :meses="meses" @pagar="aPagar = $event" @condicion="aCondicionar = $event" />
              <BarraPaginacion v-model="paginaAlumnos" :total="totalPaginasAlumnos" class="mt-4 mb-3" />
            </template>
          </template>

          <!-- A VERIFICAR -->
          <PagosAVerificar v-else-if="pestana === 'verificar'" :pendientes="informados.pendientes" :rechazados="informados.rechazados" @confirmar="p => aPagar = { alumno: p.persona, cuotas: p.cuotas, estado: p.estadoAlumno, informado: p }" @cambio="alRechazar" />

          <!-- PAGOS -->
          <template v-else-if="pestana === 'pagos'">
            <p class="small text-muted mb-3">
              <template v-for="(t, i) in totalesPagos" :key="t.clave"><template v-if="i"> · </template>{{ t.etiqueta }}: <strong class="text-dark text-nowrap">{{ dinero(t.total) }}</strong></template>
            </p>
            <PagosRegistrados :pagos="pagosPagina" :vacio="pagos.length ? 'No hay pagos con esos filtros' : `No hay pagos registrados del curso ${anio}`" @cambio="cargar" @modificar="aPagar = $event" />
            <BarraPaginacion v-model="paginaPagos" :total="totalPaginasPagos" class="mt-4 mb-3" />
          </template>

          <!-- RESUMEN -->
          <ResumenCuotas v-else-if="pestana === 'resumen'" :cuotas="porCuota" :ingresos="ingresos" />

          <!-- VALORES -->
          <ValoresCuotas v-else :valores="valores" :vencimientos="vencimientos" :anio="anio" @guardado="cargar(false)" />
        </div>
      </div>
    </div>

    <ModalPagoCuota :alumno="aPagar" :anio="anio" @close="aPagar = null" @guardado="alGuardar" />
    <ModalCondicionCuota :alumno="aCondicionar" :anio="anio" :valores="valores" @close="aCondicionar = null" @guardado="alGuardar" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { api, listaDe } from '@/api/api'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ModalCondicionCuota from '@/components/panel-admin/curso-arbitros/pagos/ModalCondicionCuota.vue'
import ModalPagoCuota from '@/components/panel-admin/curso-arbitros/pagos/ModalPagoCuota.vue'
import PagosAVerificar from '@/components/comunes/pagos/PagosAVerificar.vue'
import PagosRegistrados from '@/components/panel-admin/curso-arbitros/pagos/PagosRegistrados.vue'
import PlanillaCuotas from '@/components/panel-admin/curso-arbitros/pagos/PlanillaCuotas.vue'
import ResumenCuotas from '@/components/panel-admin/curso-arbitros/pagos/ResumenCuotas.vue'
import ValoresCuotas from '@/components/panel-admin/curso-arbitros/pagos/ValoresCuotas.vue'
import { ESTADOS_CURSO, MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { anchosColumnasExcel, crearPlanillaExcel, descargarLibro, pintarCabeceraExcel } from '@/composables/useExcelPlanilla'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import { usePaginacion } from '@/composables/usePaginacion'
import { anioActual, conAnioActual } from '@/utils/anios'
import { MEDIOS_PAGO, dinero, nombreMes, plural } from '@/utils/aportes'
import { esBecado, estadoCuota, ingresosPorMes, nombreCuota, nombreMedio, nombresMeses, resumenPorCuota, sumar } from '@/utils/cuotasCurso'
import { MESES, fechaArg } from '@/utils/fechas'
import { hayFiltrosPuestos, pestanasPorEstado } from '@/utils/filtros'
import { normalizarTexto } from '@/utils/texto'

// La misma pantalla se abre desde Tesorería y desde Curso de Árbitros
useHead({ title: 'Pagos del curso | AAAB' })

const PESTANAS = [
  { clave: 'cuotas', etiqueta: 'Cuotas', icono: 'bi-calendar-check' },
  { clave: 'pagos', etiqueta: 'Pagos', icono: 'bi-cash-stack' },
  { clave: 'verificar', etiqueta: 'A verificar', icono: 'bi-check2-circle' },
  { clave: 'resumen', etiqueta: 'Resumen', icono: 'bi-bar-chart' },
  { clave: 'valores', etiqueta: 'Valores', icono: 'bi-currency-dollar' }
]
const ANIOS = conAnioActual([Number(anioActual()) + 1]) // el año que viene, para preparar los valores

const route = useRoute()
const pestana = ref(PESTANAS.some(p => p.clave === route.query.pestana) ? route.query.pestana : 'cuotas')
const conFiltros = computed(() => !['valores', 'verificar'].includes(pestana.value))
const pestanas = computed(() => PESTANAS.map(p => (p.clave === 'verificar' ? { ...p, cantidad: informados.value.pendientes.length || null } : p)))
const anio = ref(ANIOS.map(String).includes(route.query.anio) ? route.query.anio : anioActual())
const filtrosVacios = () => ({ busqueda: '', modalidad: '', situacion: '', mes: '', medio: '' })
const filtros = reactive(filtrosVacios())
const hayFiltros = computed(() => hayFiltrosPuestos(filtros))
const limpiarFiltros = () => Object.assign(filtros, filtrosVacios())
watch(pestana, limpiarFiltros)

/* ====================================================
   CARGA
   ==================================================== */
const valores = ref({})
const vencimientos = ref({}) // fecha máxima de pago de cada cuota
const alumnos = ref([])
const pagos = ref([])
const informados = ref({ pendientes: [], rechazados: [] }) // transferencias que informaron los alumnos, de cualquier año
const cargando = ref(true)
const errorCarga = ref(false)
let ultimoPedido = 0

// conSpinner = false: recarga sin sacar la pantalla (al guardar valores no se pierde lo escrito)
const cargar = async (conSpinner = true) => {
  const pedido = ++ultimoPedido
  if (conSpinner !== false) cargando.value = true
  const payload = { anio: Number(anio.value) }
  let resultados = []
  try {
    resultados = await Promise.all([
      api.get({ entity: 'pagos_curso_arbitro', action: 'obtenerCuotasCurso', payload }),
      api.get({ entity: 'pagos_curso_arbitro', action: 'obtenerPagosCurso', payload }),
      api.get({ entity: 'pagos_informados', action: 'obtenerPagosInformados', payload: {} })
    ])
  } catch (err) {
    console.error('Error al cargar los pagos del curso:', err)
  }
  if (pedido !== ultimoPedido) return // se cambió de año mientras cargaba
  const [resCuotas, resPagos, resInformados] = resultados
  errorCarga.value = !resCuotas?.ok || !resPagos?.ok || !resInformados?.ok
  if (!errorCarga.value) {
    valores.value = resCuotas.payload.valores
    vencimientos.value = resCuotas.payload.vencimientos
    alumnos.value = resCuotas.payload.alumnos
    pagos.value = listaDe(resPagos)
    informados.value = resInformados.payload
  }
  cargando.value = false
}
watch(anio, cargar)
onMounted(cargar)

/* ====================================================
   CUOTAS
   ==================================================== */
const { cargarPendientes } = useModulosAdmin()
const aPagar = ref(null)
const aCondicionar = ref(null)
const alRechazar = () => {
  cargarPendientes()
  cargar(false)
}
const alGuardar = () => {
  if (aPagar.value?.informado) cargarPendientes() // el contador del menú
  aPagar.value = null
  aCondicionar.value = null
  cargar(false)
}

// Meses que se cobran en alguno de los dos cursos
const meses = computed(() => [...new Set(Object.values(valores.value).flatMap(v => Object.keys(v).map(Number)))].sort((a, b) => a - b))

const SITUACIONES = [
  { clave: 'debe', etiqueta: 'Con cuotas vencidas' },
  { clave: 'aldia', etiqueta: 'Al día' },
  { clave: 'becado', etiqueta: 'Becados' },
  { clave: 'baja', etiqueta: 'Dados de baja' }
]
const estaEn = (a, situacion) => {
  if (situacion === 'baja') return a.estado === 'baja'
  if (situacion === 'becado') return esBecado(a)
  return situacion === 'debe' ? a.vencido > 0 : !esBecado(a) && !(a.vencido > 0)
}
const buscados = computed(() => {
  const texto = normalizarTexto(filtros.busqueda)
  return alumnos.value.filter(a => normalizarTexto(`${a.alumno} ${a.dni}`).includes(texto) && (!filtros.modalidad || a.modalidad === filtros.modalidad))
})
const situaciones = computed(() => pestanasPorEstado(SITUACIONES, buscados.value, estaEn, filtros.situacion, 'Todos'))
const alumnosFiltrados = computed(() => buscados.value.filter(a => !filtros.situacion || estaEn(a, filtros.situacion)))
const { paginaActual: paginaAlumnos, totalPaginas: totalPaginasAlumnos, paginados: alumnosPagina } = usePaginacion(alumnosFiltrados, 20)

/* ====================================================
   PAGOS
   ==================================================== */
const pagosFiltrados = computed(() => {
  const texto = normalizarTexto(filtros.busqueda)
  return pagos.value.filter(p =>
    normalizarTexto(`${p.alumno} ${p.comprobante || ''}`).includes(texto) &&
    (!filtros.mes || p.fecha.slice(5, 7) === filtros.mes) &&
    (!filtros.medio || p.medio === filtros.medio))
})
const { paginaActual: paginaPagos, totalPaginas: totalPaginasPagos, paginados: pagosPagina } = usePaginacion(pagosFiltrados, 20)

// Los anulados no suman
const totalesPagos = computed(() => {
  const validos = pagosFiltrados.value.filter(p => p.estado !== 'anulado')
  return [...MEDIOS_PAGO, { clave: '', etiqueta: 'Total' }].map(m => ({ ...m, total: sumar(validos.filter(p => !m.clave || p.medio === m.clave).map(p => p.monto)) }))
})
watch([filtros, anio], () => {
  paginaAlumnos.value = 1
  paginaPagos.value = 1
})

/* ====================================================
   RESUMEN
   ==================================================== */
const delCurso = computed(() => alumnos.value.filter(a => !filtros.modalidad || a.modalidad === filtros.modalidad))
const porCuota = computed(() => resumenPorCuota(delCurso.value, meses.value).filter(c => c.alumnos))
const ingresos = computed(() => {
  const ids = new Set(delCurso.value.map(a => a.id))
  return ingresosPorMes(filtros.modalidad ? pagos.value.filter(p => ids.has(Number(p.id_alumno))) : pagos.value)
})

const descripcion = computed(() => {
  if (pestana.value === 'resumen') return `Cuánto se cobró y cuánto falta del curso ${anio.value}`
  if (pestana.value === 'verificar') return `${plural(informados.value.pendientes.length, 'pago', 'pagos')} para verificar`
  if (pestana.value === 'valores') return 'Valor y fecha máxima de pago de cada cuota'
  if (pestana.value === 'pagos') return `Pagos del curso ${anio.value} · Total: ${plural(pagosFiltrados.value.length, 'pago', 'pagos')}`
  const bajas = alumnosFiltrados.value.filter(a => a.estado === 'baja').length
  return `${plural(alumnosFiltrados.value.length, 'alumno', 'alumnos')}${bajas ? ` (${plural(bajas, 'baja', 'bajas')})` : ''} · Vencido: ${dinero(sumar(alumnosFiltrados.value.map(a => a.vencido)))}`
})

/* ====================================================
   EXCEL: lo que se ve en la pestaña, con sus filtros
   ==================================================== */
const exportarResumen = async (formato) => {
  const { libro, hoja } = await crearPlanillaExcel('Resumen')
  hoja.addRow(['Cuota', 'Pagaron', 'Alumnos', 'A cobrar', 'Cobrado', 'Vencido', 'Por vencer'])
  porCuota.value.forEach(c => hoja.addRow([nombreCuota(c.mes), c.pagaron, c.alumnos, c.esperado, c.cobrado, c.vencido, c.porVencer]))
  hoja.addRow([])
  const titulos = hoja.addRow(['Lo que entró por mes', '', '', 'Efectivo', 'Transferencia', 'Total'])
  titulos.font = { bold: true }
  ingresos.value.forEach(i => hoja.addRow([nombreMes(i.mes), '', '', i.efectivo, i.transferencia, i.total]))
  anchosColumnasExcel(hoja, [26, 12, 12, 18, 18, 18, 18])
  ;[4, 5, 6, 7].forEach(n => { hoja.getColumn(n).numFmt = '#,##0.00' })
  pintarCabeceraExcel(hoja, 30)
  await descargarLibro(libro, `resumen_curso_${anio.value}.xlsx`, formato)
}

const exportarExcel = async (formato) => {
  if (pestana.value === 'resumen') return exportarResumen(formato)
  const esCuotas = pestana.value === 'cuotas'
  const { libro, hoja } = await crearPlanillaExcel(esCuotas ? 'Cuotas' : 'Pagos')
  if (esCuotas) {
    hoja.addRow(['Alumno', 'DNI', 'Curso', 'Estado', 'Fecha de baja', 'Beca %', ...meses.value.map(nombreCuota), 'Pagado', 'Vencido'])
    alumnosFiltrados.value.forEach(a => hoja.addRow([
      a.alumno, a.dni, MODALIDADES_CURSO[a.modalidad]?.corta || '', ESTADOS_CURSO[a.estado]?.etiqueta || '', a.fechaBaja ? fechaArg(a.fechaBaja) : '', a.beca,
      ...meses.value.map(m => {
        const cuota = a.cuotas.find(c => c.mes === m)
        return cuota ? estadoCuota(cuota).etiqueta : '-'
      }),
      a.pagado, a.vencido
    ]))
    anchosColumnasExcel(hoja, [36, 14, 12, 14, 16, 10, ...meses.value.map(() => 15), 16, 16])
    const montos = 7 + meses.value.length
    ;[montos, montos + 1].forEach(n => { hoja.getColumn(n).numFmt = '#,##0.00' })
  } else {
    hoja.addRow(['Alumno', 'Cuotas', 'Fecha', 'Medio', 'Monto', 'Comprobante', 'Observación', 'Registrado por', 'Estado'])
    pagosFiltrados.value.forEach(p => hoja.addRow([
      p.alumno, nombresMeses(p.meses), fechaArg(p.fecha), nombreMedio(p.medio), Number(p.monto), p.comprobante || '', p.descripcion || '', p.registrado_por || '',
      p.estado === 'anulado' ? `Anulado: ${p.motivo_anulacion || ''}` : 'Registrado'
    ]))
    anchosColumnasExcel(hoja, [36, 24, 14, 16, 16, 22, 36, 24, 28])
    hoja.getColumn(5).numFmt = '#,##0.00'
  }
  pintarCabeceraExcel(hoja, 30)
  await descargarLibro(libro, `${esCuotas ? 'cuotas' : 'pagos'}_curso_${anio.value}.xlsx`, formato)
}
</script>

<style scoped>
</style>
