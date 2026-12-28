<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Tus aportes y pagos a la asociación</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarTodo" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando tus aportes" />
          <EstadoError v-else-if="!cuenta" @reintentar="cargarTodo" />

          <template v-else>
            <!-- SALDO -->
            <div class="border rounded-3 p-3 mb-3 text-center">
              <span class="small text-muted d-block">Tu saldo hoy</span>
              <strong class="saldo d-block" :class="saldo.clase">{{ dinero(Math.abs(cuenta.saldo_estimado_actual)) }}</strong>
              <span class="fw-bold" :class="saldo.clase">{{ TEXTOS_SALDO[saldo.texto] }}</span>
              <p class="small text-muted mb-0 mt-2">
                Último cierre: <span class="text-nowrap">{{ dinero(cuenta.saldo_ultimo_cierre) }}</span> ·
                Débitos del mes: <span class="text-nowrap">{{ dinero(cuenta.debitos_pendientes) }}</span> ·
                Créditos y pagos: <span class="text-nowrap">{{ dinero(cuenta.creditos_pendientes) }}</span>
              </p>
              <p v-if="cuenta.plazo" class="small fw-bold mb-0 mt-2" :class="{ 'text-danger': cuenta.plazo.vencido }">
                <template v-if="cuenta.plazo.vencido">El plazo para pagar venció el {{ fechaArg(cuenta.plazo.vence_el) }}: te faltan {{ dinero(cuenta.plazo.falta) }}.</template>
                <template v-else>Tenés hasta el {{ fechaArg(cuenta.plazo.vence_el) }} para pagar {{ dinero(cuenta.plazo.falta) }}.<template v-if="cuenta.plazo.porcentaje"> Después se aplica un recargo del {{ porcentaje(cuenta.plazo.porcentaje) }}.</template></template>
              </p>
              <button v-if="cuentaCobro && aInformar > 0" type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3 py-2 mt-3" @click="informando = true"><i class="bi bi-bank me-2" aria-hidden="true"></i>Pagar por transferencia</button>
            </div>

            <PagosEnRevision tipo="aportes" :informados="informados" @cambio="cargarTodo" />
            <ModalInformarPago v-if="cuentaCobro" :show="informando" :cuenta="cuentaCobro" :saldo="aInformar" @close="informando = false" @informado="alInformar" />

            <div v-for="r in recargosActivos" :key="r.id" class="alert alert-light border small mb-3" role="status">
              <strong>{{ Number(r.porcentaje) ? `Tu aporte es del ${porcentaje(r.porcentaje)} del valor de cada partido` : 'No pagás aportes por tus partidos' }}</strong> desde el {{ fechaArg(r.fecha_desde) }}{{ r.fecha_hasta ? ` hasta el ${fechaArg(r.fecha_hasta)}` : '' }}. Motivo: {{ r.motivo }}
            </div>

            <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" llenar class="mb-3" />

            <template v-if="pestana === 'movimientos'">
              <ListaRegistros :filas="movimientosPagina" :columnas="COLUMNAS_MOVIMIENTOS" icono="bi-check2-circle" vacio="No tenés movimientos sin cerrar">
                <template #concepto="{ fila: m }">
                  <div class="fw-bold">{{ m.concepto_etiqueta }}</div>
                  <div v-if="m.partido_categoria" class="text-muted small">{{ m.partido_categoria }}</div>
                  <div v-if="m.descripcion" class="text-muted small">{{ m.descripcion }}</div>
                </template>
                <template #fecha="{ fila: m }">{{ fechaArg(m.fecha_generacion) }}</template>
                <template #estado="{ fila: m }">
                  <strong class="text-nowrap" :class="m.tipo === 'debito' ? 'text-danger' : 'text-success'">{{ dinero(m.monto) }}</strong>
                  <span class="small text-muted d-block">{{ m.tipo === 'debito' ? 'Débito' : 'Crédito' }}</span>
                </template>
              </ListaRegistros>
              <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
            </template>

            <template v-else-if="pestana === 'pagos'">
              <ListaRegistros :filas="pagosPagina" :columnas="COLUMNAS_PAGOS" icono="bi-cash-stack" :error="errorPagos" vacio="Todavía no tenés pagos registrados" @reintentar="cargarTodo">
                <template #medio="{ fila: p }">
                  <div class="fw-bold">{{ MEDIOS_PAGO.find(m => m.clave === p.medio_pago)?.etiqueta || 'Pago' }}<template v-if="p.concepto === 'pago_arbitro'"> · Te pagó la asociación</template></div>
                  <div v-if="p.comprobante" class="text-muted small">Comprobante {{ p.comprobante }}</div>
                  <div v-if="p.descripcion" class="text-muted small">{{ p.descripcion }}</div>
                </template>
                <template #fecha="{ fila: p }">{{ fechaArg(p.fecha) }}</template>
                <template #estado="{ fila: p }"><strong class="text-nowrap text-success">{{ dinero(p.monto) }}</strong></template>
                <template #acciones="{ fila: p }">
                  <button v-if="Number(p.tiene_archivo)" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver el comprobante del ${fechaArg(p.fecha)}`" @click="pagoVisto = p">Ver comprobante</button>
                </template>
              </ListaRegistros>
              <BarraPaginacion v-model="paginaPagos" :total="totalPaginasPagos" class="mt-4 mb-3" />
            </template>

            <ListaRegistros v-else :filas="cierres" :columnas="COLUMNAS_CIERRES" icono="bi-calendar3" vacio="Todavía no tenés meses cerrados">
              <template #mes="{ fila: c }"><span class="fw-bold mes">{{ nombreMes(c.periodo) }}</span></template>
              <template #saldoMes="{ fila: c }"><span class="d-lg-none text-muted">Saldo del mes: </span>{{ dinero(c.saldo_mes) }}</template>
              <template #estado="{ fila: c }">
                <strong class="text-nowrap" :class="estadoSaldo(c.saldo_acumulado).clase">{{ dinero(Math.abs(c.saldo_acumulado)) }}</strong>
                <span class="small text-muted d-block">{{ estadoSaldo(c.saldo_acumulado).texto }}</span>
              </template>
              <template #acciones="{ fila: c }">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="!!descargando" :aria-label="`Descargar el detalle de ${nombreMes(c.periodo)}`" @click="descargarPdf(c.periodo)">
                  <span v-if="descargando === c.periodo" class="spinner-border spinner-border-sm me-1"></span>
                  <i v-else class="bi bi-file-earmark-pdf text-danger me-1" aria-hidden="true"></i>Descargar PDF
                </button>
              </template>
            </ListaRegistros>

            <p class="small text-muted mt-3 mb-0">Los aportes se calculan con tus designaciones publicadas. Si algo no coincide, escribile a Tesorería.</p>
          </template>
        </div>
      </div>
    </div>
    <VisorArchivo
      :show="!!pagoVisto"
      :id="pagoVisto?.id || 0"
      entity="pagos_informados_aportes"
      accion="verMiComprobantePago"
      icono="bi-receipt"
      titulo="Comprobante del pago"
      :nombre="`comprobante-${pagoVisto?.id || ''}`"
      @close="pagoVisto = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api, listaDe } from '@/api/api'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import ModalInformarPago from '@/components/comunes/pagos/ModalInformarPago.vue'
import PagosEnRevision from '@/components/comunes/pagos/PagosEnRevision.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { MEDIOS_PAGO, dinero, estadoSaldo, nombreMes, porcentaje, saldoAInformar } from '@/utils/aportes'
import { fechaArg } from '@/utils/fechas'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

useHead({ title: 'Mis aportes | AAAB' })

const PESTANAS = [
  { clave: 'movimientos', etiqueta: 'Sin cerrar', icono: 'bi-list-check' },
  { clave: 'pagos', etiqueta: 'Pagos', icono: 'bi-cash-stack' },
  { clave: 'cierres', etiqueta: 'Meses cerrados', icono: 'bi-calendar3' }
]
const COLUMNAS_MOVIMIENTOS = [
  { clave: 'concepto', titulo: 'Concepto' },
  { clave: 'fecha', titulo: 'Fecha' }
]
const COLUMNAS_PAGOS = [
  { clave: 'medio', titulo: 'Pago' },
  { clave: 'fecha', titulo: 'Fecha' }
]
const COLUMNAS_CIERRES = [
  { clave: 'mes', titulo: 'Mes' },
  { clave: 'saldoMes', titulo: 'Saldo del mes' }
]
const TEXTOS_SALDO = { Debe: 'A pagar a la asociación', 'A favor': 'A tu favor', 'Al día': 'Estás al día' }

const toast = inject('toast')

const pestana = ref('movimientos')
const cuenta = ref(null) // null: todavía no cargó o falló
const recargos = ref([])
const cargando = ref(true)
const descargando = ref('')

// Transferencias que informó y todavía no están confirmadas
const cuentaCobro = ref(null) // null: todavía no se pueden informar pagos
const informados = ref([])
const informando = ref(false)
const aInformar = computed(() => saldoAInformar(cuenta.value?.saldo_estimado_actual, informados.value))
const alInformar = () => {
  informando.value = false
  cargarTodo()
}

const saldo = computed(() => estadoSaldo(cuenta.value?.saldo_estimado_actual))
const movimientos = computed(() => cuenta.value?.movimientos_pendientes || [])
const cierres = computed(() => (cuenta.value?.historial_cierres || []).map(c => ({ ...c, id: c.periodo })))
const { paginaActual, totalPaginas, paginados: movimientosPagina } = usePaginacion(movimientos, 10)

// Todos sus pagos registrados, también los de meses cerrados
const pagos = ref([])
const errorPagos = ref(false)
const pagoVisto = ref(null)
const { paginaActual: paginaPagos, totalPaginas: totalPaginasPagos, paginados: pagosPagina } = usePaginacion(pagos, 10)

const recargosActivos = computed(() => {
  const hoy = hoyISO()
  return recargos.value.filter(r => Number(r.activo) !== 0 && r.fecha_desde <= hoy && (!r.fecha_hasta || r.fecha_hasta >= hoy))
})

const cargarTodo = async () => {
  cargando.value = true
  const [resCuenta, resRecargos, resInformados, resPagos] = await Promise.all([
    api.get({ entity: 'tesoreria', action: 'obtenerEstadoCuenta', payload: {} }),
    api.get({ entity: 'tesoreria', action: 'obtenerOverridesPorcentaje', payload: {} }),
    api.get({ entity: 'pagos_informados_aportes', action: 'obtenerMisAportesInformados', payload: {} }),
    api.get({ entity: 'pagos_informados_aportes', action: 'obtenerMisPagosAportes', payload: {} })
  ])
  cuenta.value = resCuenta.ok ? resCuenta.payload : null
  recargos.value = listaDe(resRecargos)
  cuentaCobro.value = resInformados.ok ? resInformados.payload.cuenta : null
  informados.value = resInformados.ok ? resInformados.payload.informados : []
  errorPagos.value = !resPagos.ok
  pagos.value = listaDe(resPagos)
  paginaActual.value = 1
  paginaPagos.value = 1
  cargando.value = false
}

const descargarPdf = async (periodo) => {
  descargando.value = periodo
  try {
    await api.getFile({ entity: 'tesoreria', action: 'descargarPdfMiCierre', payload: { periodo } }, `mis_aportes_${periodo}.pdf`)
  } catch (err) {
    toast({ titulo: 'Error', mensaje: err?.message || 'No se pudo descargar el PDF.', tipo: 'danger' })
  } finally {
    descargando.value = ''
  }
}

onMounted(cargarTodo)
</script>

<style scoped>
.saldo { font-size: 2rem; line-height: 1.2; }
.mes { display: inline-block; }
.mes::first-letter { text-transform: uppercase; }
</style>
