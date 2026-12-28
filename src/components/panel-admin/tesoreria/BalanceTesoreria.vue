<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Lo que entró, lo que salió y lo que queda</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
            <BotonDescargar :disabled="!mes" :cargando="descargando" :accion="descargar" />
            <BotonHerramienta v-if="datos?.inicio_editable" tipo="enlace" texto="Saldo inicial" icono="bi-wallet2" @click="verInicio = true" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando && !datos" texto="Cargando balance" />
          <EstadoVacio v-else-if="errorCarga || !mes" error icono="bi-bar-chart" titulo="No se pudo cargar el balance" @reintentar="cargar" />
          <template v-else>
            <PestanasSeccion v-model="vista" :pestanas="PESTANAS" class="mb-3" />
            <div class="barra-filtros mb-3">
              <select v-model="anio" class="form-select campo-filtro shadow-none" aria-label="Año">
                <option v-for="a in ANIOS" :key="a" :value="a">{{ a }}</option>
              </select>
              <select v-if="vista === 'mensual'" v-model="periodo" class="form-select campo-filtro shadow-none" aria-label="Mes">
                <option v-for="m in datos.meses" :key="m.periodo" :value="m.periodo" :disabled="m.estado === 'futuro' && m.periodo !== mes.periodo">{{ MESES[Number(m.periodo.slice(5)) - 1] }}{{ m.estado === 'cerrado' ? ' · cerrado' : '' }}</option>
              </select>
            </div>

            <div v-if="!datos.inicio" class="alert alert-warning small d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span>Falta cargar con cuánto arranca el balance el {{ diaInicioBalance }}: efectivo, banco y dólares.</span>
              <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="verInicio = true">Cargar saldo inicial</button>
            </div>
            <div v-if="mes.estado === 'futuro'" class="alert alert-light border small">{{ nombrePeriodo(mes.periodo) }} todavía no empezó. Los movimientos anteriores no cuentan para el balance.</div>

            <div class="row g-2 mb-3">
              <div v-for="t in tarjetas" :key="t.etiqueta" class="col-12 col-sm-6 col-lg-3">
                <div class="border rounded-3 p-3 h-100">
                  <span class="small text-muted d-block">{{ t.etiqueta }}</span>
                  <strong class="fs-5" :class="{ 'text-danger': t.monto < 0 }">{{ t.texto }}</strong>
                </div>
              </div>
            </div>

            <div v-if="aportes" class="border rounded-3 p-3 mb-3">
              <div class="row g-2">
                <div class="col-12 col-sm-6">
                  <span class="small text-muted d-block">Deben los árbitros</span>
                  <strong class="fs-5">{{ dinero(aportes.deben) }}</strong>
                </div>
                <div class="col-12 col-sm-6">
                  <span class="small text-muted d-block">A favor de los árbitros</span>
                  <strong class="fs-5">{{ dinero(aportes.a_favor) }}</strong>
                </div>
              </div>
              <p class="small text-muted mt-2 mb-0">Aportes al terminar {{ nombrePeriodo(mesAportes.periodo).toLowerCase() }}, con lo que viene de meses anteriores. No suma en el balance hasta que se paga.{{ aportes.aportes_cerrado ? '' : ' Los aportes del mes todavía no están cerrados.' }}</p>
            </div>

            <template v-if="vista === 'mensual'">
              <TablaBalance :columnas="[nombrePeriodo(mes.periodo), 'Efectivo', 'Banco', 'Total']" :filas="filasMes" class="mb-3" />

              <div class="border rounded-3 p-3 mb-3 small">
                <strong class="d-block mb-1">Dólares</strong>
                <span v-if="!hayDolares" class="text-muted">No hay dólares ni hubo compras o ventas en el mes.</span>
                <template v-else>
                  <div>Al empezar: {{ dolares(mes.inicial.dolares) }}</div>
                  <div v-if="mes.cambios.compra.dolares">Comprados: {{ dolares(mes.cambios.compra.dolares) }} por {{ dinero(mes.cambios.compra.pesos) }}</div>
                  <div v-if="mes.cambios.venta.dolares">Vendidos: {{ dolares(mes.cambios.venta.dolares) }} por {{ dinero(mes.cambios.venta.pesos) }}</div>
                  <div class="fw-bold" :class="{ 'text-danger': mes.final.dolares < 0 }">Al terminar: {{ dolares(mes.final.dolares) }}</div>
                </template>
              </div>

              <div v-if="saldoNegativo" class="alert alert-warning small">Hay un saldo final en negativo: puede faltar un ingreso, un pase, o estar mal el saldo inicial.</div>
              <p v-if="mes.estado === 'cerrado'" class="small text-muted mb-0"><i class="bi bi-lock me-1" aria-hidden="true"></i>Cerrado el {{ fechaArg(mes.fecha_cierre) }}{{ mes.cerrado_por ? ` por ${mes.cerrado_por}` : '' }}.</p>
              <button v-else-if="mes.puede_cerrar" type="button" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="cerrando" @click="confirmarCierre">
                <span v-if="cerrando" class="spinner-border spinner-border-sm me-1"></span>Cerrar {{ nombrePeriodo(mes.periodo) }}
              </button>
            </template>
            <TablaBalance v-else :columnas="[anio, ...MESES_CORTOS, 'Total']" :filas="filasAnio" />
          </template>
        </div>
      </div>
    </div>

    <ModalSaldoInicial :show="verInicio" :inicio="datos?.inicio" @close="verInicio = false" @guardado="alGuardarInicio" />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ModalSaldoInicial from '@/components/panel-admin/tesoreria/balance/ModalSaldoInicial.vue'
import TablaBalance from '@/components/panel-admin/tesoreria/balance/TablaBalance.vue'
import { anchosColumnasExcel, crearPlanillaExcel, descargarLibro, pintarCabeceraExcel } from '@/composables/useExcelPlanilla'
import { anioActual } from '@/utils/anios'
import { dinero } from '@/utils/aportes'
import { aniosBalance, diaInicioBalance, dolares, excelDelAnio, excelDelMes, filasDelAnio, filasDelMes, mesVigente, nombrePeriodo, totalDe } from '@/utils/balance'
import { MESES, MESES_CORTOS, fechaArg } from '@/utils/fechas'

useHead({ title: 'Balance | AAAB' })
const notificar = inject('notificar')
const toast = inject('toast')

const PESTANAS = [{ clave: 'mensual', etiqueta: 'Mensual', icono: 'bi-calendar3' }, { clave: 'anual', etiqueta: 'Anual', icono: 'bi-bar-chart' }]
const ANIOS = aniosBalance(anioActual())

const vista = ref('mensual')
const anio = ref(ANIOS[0])
const periodo = ref('')
const datos = ref(null) // { inicio, inicio_editable, meses }
const cargando = ref(false)
const errorCarga = ref(false)
const cerrando = ref(false)
const descargando = ref(false)
const verInicio = ref(false)

const cargar = async () => {
  cargando.value = true
  const pedido = anio.value
  const res = await api.get({ entity: 'balance', action: 'obtenerBalance', payload: { anio: pedido } })
  if (pedido !== anio.value) return
  errorCarga.value = !res.ok
  if (res.ok) {
    datos.value = res.payload
    if (!res.payload.meses.some(m => m.periodo === periodo.value)) periodo.value = mesVigente(res.payload.meses).periodo
  }
  cargando.value = false
}
onMounted(cargar)
watch(anio, cargar)

const mes = computed(() => datos.value?.meses.find(m => m.periodo === periodo.value))
const filasMes = computed(() => filasDelMes(mes.value).map(f => ({ ...f, celdas: [f.efectivo, f.banco, f.total] })))
const filasAnio = computed(() => filasDelAnio(datos.value.meses).map(f => ({ ...f, celdas: [...f.valores, f.total] })))
const hayDolares = computed(() => mes.value.inicial.dolares || mes.value.final.dolares || mes.value.cambios.compra.dolares || mes.value.cambios.venta.dolares)
// Lo que deben los árbitros y lo que tienen a favor: en la vista anual, al último mes que ya empezó
const mesAportes = computed(() => (vista.value === 'anual' ? mesVigente(datos.value.meses) : mes.value))
const aportes = computed(() => mesAportes.value.arbitros)
const saldoNegativo = computed(() => Object.values(mes.value.final).some(n => n < 0))
const tarjetas = computed(() => {
  const anual = vista.value === 'anual'
  const { final } = anual ? mesVigente(datos.value.meses) : mes.value
  const usados = anual ? datos.value.meses.filter(m => m.estado !== 'futuro') : [mes.value]
  const resultado = usados.reduce((t, m) => t + totalDe(m.ingresos) - totalDe(m.egresos), 0)
  return [
    { etiqueta: anual ? 'Resultado del año' : 'Resultado del mes', monto: resultado, texto: dinero(resultado) },
    { etiqueta: 'Queda en efectivo', monto: final.efectivo, texto: dinero(final.efectivo) },
    { etiqueta: 'Queda en banco', monto: final.transferencia, texto: dinero(final.transferencia) },
    { etiqueta: 'Quedan en dólares', monto: final.dolares, texto: final.dolares ? dolares(final.dolares) : 'No hay' }
  ]
})

const alGuardarInicio = () => {
  verInicio.value = false
  cargar()
}

const confirmarCierre = () => notificar({
  titulo: `¿Cerrar ${nombrePeriodo(mes.value.periodo)}?`,
  mensaje: 'Queda como está y no se puede volver a abrir: ya no se van a poder cargar, modificar ni anular pagos o movimientos de ese mes. Revisá que esté todo cargado.',
  tipo: 'danger',
  textoConfirmar: 'Cerrar mes',
  alConfirmar: cerrar
})
const cerrar = async () => {
  if (cerrando.value) return
  cerrando.value = true
  const res = await api.post({ entity: 'balance', action: 'cerrarBalance', payload: { periodo: mes.value.periodo } })
  if (res.ok) toast({ titulo: 'Mes cerrado', mensaje: nombrePeriodo(mes.value.periodo), tipo: 'success' })
  else toast({ titulo: 'No se cerró', mensaje: res.message || 'El servidor rechazó la solicitud.', tipo: 'danger' })
  await cargar()
  cerrando.value = false
}

const nombreArchivo = computed(() => `balance_${vista.value === 'anual' ? anio.value : periodo.value}`)
const descargarPdf = async () => {
  descargando.value = true
  try {
    await api.getFile({ entity: 'balance', action: 'descargarBalancePdf', payload: { anio: anio.value, mes: vista.value === 'anual' ? 0 : Number(periodo.value.slice(5)) } }, `${nombreArchivo.value}.pdf`)
  } catch (err) {
    toast({ titulo: 'No se descargó', mensaje: err?.message || 'No se pudo generar el PDF.', tipo: 'danger' })
  } finally {
    descargando.value = false
  }
}
// El PDF lo arma el servidor, con su propio diseño
const descargar = (formato) => (formato === 'pdf' ? descargarPdf() : exportarExcel())
const exportarExcel = async () => {
  const filas = vista.value === 'anual' ? excelDelAnio(anio.value, datos.value.meses) : excelDelMes(mes.value)
  const { libro, hoja } = await crearPlanillaExcel('Balance')
  hoja.addRows(filas)
  anchosColumnasExcel(hoja, [34, ...filas[0].slice(1).map(() => 18)])
  filas.forEach((f, i) => {
    hoja.getRow(i + 1).numFmt = '#,##0.00'
    if (/^(Saldo|Total|Resultado)/.test(f[0])) hoja.getRow(i + 1).font = { bold: true }
  })
  pintarCabeceraExcel(hoja, 28)
  await descargarLibro(libro, `${nombreArchivo.value}.xlsx`)
}
</script>

<style scoped>
</style>
