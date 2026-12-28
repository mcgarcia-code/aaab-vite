<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">{{ descripcion }}</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando || cargandoPagos" @click="actualizar" />
            <BotonDescargar :accion="exportarExcel" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" llenar class="mb-3" />

          <!-- SALDOS -->
          <template v-if="pestana === 'saldos'">
            <EstadoCargando v-if="cargando" texto="Cargando saldos" />
            <template v-else>
              <dl v-if="cuentas.length" class="row g-2 mb-3">
                <div v-for="t in totales" :key="t.texto" class="col-12 col-sm-6">
                  <div class="border rounded-3 p-3 h-100">
                    <dt class="small text-muted fw-normal">{{ t.texto === 'Debe' ? 'Deben los árbitros' : 'A favor de los árbitros' }}</dt>
                    <dd class="mb-0"><strong class="fs-5 text-break" :class="t.texto === 'Debe' ? 'text-danger' : 'text-success'">{{ dinero(t.total) }}</strong> <span class="small text-muted text-nowrap">{{ plural(t.personas, 'persona', 'personas') }}</span></dd>
                  </div>
                </div>
              </dl>
              <PestanasSeccion v-model="filtros.situacion" :pestanas="situaciones" class="mb-3" />
              <div class="barra-filtros mb-3">
                <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por árbitro" aria-label="Buscar por árbitro">
              </div>

              <ListaRegistros :filas="saldosPagina" :columnas="COLUMNAS_SALDOS" icono="bi-people" :error="errorCarga" :vacio="cuentas.length ? 'Nadie coincide con esos filtros' : 'Todavía no hay movimientos'" @reintentar="obtenerSaldos">
                <template #arbitro="{ fila: a }"><span class="fw-bold">{{ a.arbitro }}</span></template>
                <template #cierre="{ fila: a }"><span class="d-lg-none text-muted">Último cierre: </span>{{ dinero(a.saldo_ultimo_cierre) }}</template>
                <template #pendiente="{ fila: a }"><span class="d-lg-none text-muted">Sin cerrar: </span>{{ dinero(a.pendiente_sin_cerrar) }}</template>
                <template #estado="{ fila: a }">
                  <strong :class="estadoSaldo(a.saldo).clase">{{ dinero(Math.abs(a.saldo)) }}</strong>
                  <span class="small text-muted d-block">{{ estadoSaldo(a.saldo).texto }}</span>
                </template>
                <template #acciones="{ fila: a }">
                  <button v-if="a.saldo < 0" type="button" class="btn btn-light btn-sm border rounded-pill text-success fw-bold px-3" :aria-label="`Pagarle a ${a.arbitro}`" @click="personaPago = { ...a, alArbitro: true }">Pagarle</button>
                  <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Registrar pago de ${a.arbitro}`" @click="personaPago = a">Registrar pago</button>
                  <RouterLink v-if="tienePermiso('movimientos')" :to="{ path: '/panel-admin/tesoreria/aportes-pagos/movimientos', query: { id_arbitro: a.id } }" class="btn btn-light btn-sm border rounded-pill px-3 solo-icono" title="Ver movimientos" :aria-label="`Ver movimientos de ${a.arbitro}`"><i class="bi bi-list-check" aria-hidden="true"></i></RouterLink>
                </template>
              </ListaRegistros>
              <BarraPaginacion v-model="paginaSaldos" :total="totalPaginasSaldos" class="mt-4 mb-3" />
            </template>
          </template>

          <!-- PAGOS -->
          <template v-else>
            <EstadoCargando v-if="cargandoPagos" texto="Cargando pagos" />
            <template v-else>
              <div class="barra-filtros mb-3">
                <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por árbitro o comprobante" aria-label="Buscar por árbitro o comprobante">
                <select v-model="anio" class="form-select campo-filtro shadow-none" aria-label="Año">
                  <option v-for="a in ANIOS" :key="a" :value="a">{{ a }}</option>
                </select>
                <select v-model="filtros.mes" class="form-select campo-filtro shadow-none" aria-label="Filtrar por mes">
                  <option value="">Todos los meses</option>
                  <option v-for="(m, i) in MESES" :key="m" :value="String(i + 1).padStart(2, '0')">{{ m }}</option>
                </select>
                <select v-model="filtros.medio" class="form-select campo-filtro shadow-none" aria-label="Filtrar por medio de pago">
                  <option value="">Todos los medios</option>
                  <option v-for="m in MEDIOS_PAGO" :key="m.clave" :value="m.clave">{{ m.etiqueta }}</option>
                </select>
                <select v-model="filtros.concepto" class="form-select campo-filtro shadow-none" aria-label="Quién pagó">
                  <option value="">Recibidos y realizados</option>
                  <option value="pago">Pagos de los árbitros</option>
                  <option value="pago_arbitro">Pagos a los árbitros</option>
                </select>
              </div>

              <div class="mb-3">
                <p v-for="grupo in totalesPagos" :key="grupo.concepto" class="small text-muted mb-1">
                  {{ grupo.titulo }}:
                  <template v-for="(t, i) in grupo.totales" :key="t.clave"><template v-if="i"> · </template>{{ t.etiqueta }}: <strong class="text-dark text-nowrap">{{ dinero(t.total) }}</strong></template>
                </p>
              </div>

              <ListaRegistros :filas="pagosPagina" :columnas="COLUMNAS_PAGOS" icono="bi-cash-stack" :error="errorPagos" :vacio="pagos.length ? 'No hay pagos con esos filtros' : `No hay pagos registrados en ${anio}`" @reintentar="obtenerPagos">
                <template #arbitro="{ fila: p }"><span class="fw-bold">{{ p.arbitro }}</span></template>
                <template #fecha="{ fila: p }">{{ fechaArg(p.fecha) }}</template>
                <template #medio="{ fila: p }">
                  <div>{{ nombreMedio(p.medio_pago) }}</div>
                  <div v-if="p.comprobante" class="text-muted small">Comprobante {{ p.comprobante }}</div>
                  <div v-if="p.descripcion" class="text-muted small">{{ p.descripcion }}</div>
                </template>
                <template #registro="{ fila: p }"><span class="d-lg-none text-muted">Registrado por: </span>{{ p.registrado_por || '-' }}</template>
                <template #estado="{ fila: p }">
                  <strong :class="{ 'text-decoration-line-through text-muted': p.estado === 'anulado' }">{{ dinero(p.monto) }}</strong>
                  <span class="small d-block" :class="p.concepto === 'pago_arbitro' ? 'text-danger' : 'text-success'">{{ p.concepto === 'pago_arbitro' ? 'Se le pagó' : 'Pagó' }}</span>
                  <span v-if="ETIQUETAS_ESTADO[p.estado]" class="small text-muted d-block">{{ ETIQUETAS_ESTADO[p.estado] }}</span>
                </template>
                <template #acciones="{ fila: p }">
                  <button v-if="Number(p.tiene_archivo)" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver el comprobante de ${p.arbitro}`" @click="pagoVisto = p">Ver comprobante</button>
                  <button v-else-if="p.estado !== 'anulado'" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="!!adjuntando" :aria-label="`Adjuntar el comprobante de ${p.arbitro}`" @click="elegirComprobante(p)">
                    <span v-if="adjuntando === p.id" class="spinner-border spinner-border-sm me-1"></span>Adjuntar
                  </button>
                  <button v-if="p.estado === 'pendiente'" type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" :disabled="!!anulando" :aria-label="`Anular el pago de ${p.arbitro}`" @click="confirmarAnular(p)">
                    <span v-if="anulando === p.id" class="spinner-border spinner-border-sm me-1"></span>Anular
                  </button>
                </template>
              </ListaRegistros>
              <BarraPaginacion v-model="paginaPagos" :total="totalPaginasPagos" class="mt-4 mb-3" />
            </template>
          </template>
        </div>
      </div>
    </div>

    <input ref="entradaComprobante" type="file" accept="image/*,application/pdf" class="d-none" aria-label="Comprobante del pago" @change="adjuntarComprobante">
    <VisorArchivo
      :show="!!pagoVisto"
      :id="pagoVisto?.id || 0"
      entity="tesoreria"
      accion="verComprobantePago"
      icono="bi-receipt"
      :titulo="`Comprobante de ${pagoVisto?.arbitro || ''}`"
      :nombre="`comprobante-${pagoVisto?.id || ''}`"
      @close="pagoVisto = null"
    />
    <ModalPago :persona="personaPago" @close="personaPago = null" @guardado="alGuardarPago" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, inject } from 'vue'
import { RouterLink } from 'vue-router'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import ModalPago from '@/components/panel-admin/tesoreria/estado-cuenta/ModalPago.vue'
import { anchosColumnasExcel, crearPlanillaExcel, descargarLibro, pintarCabeceraExcel } from '@/composables/useExcelPlanilla'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import { usePaginacion } from '@/composables/usePaginacion'
import { anioActual, conAnioActual } from '@/utils/anios'
import { MEDIOS_PAGO, dinero, estadoSaldo, plural, totalesSaldos } from '@/utils/aportes'
import { MESES, fechaArg } from '@/utils/fechas'
import { hayFiltrosPuestos, pestanasPorEstado } from '@/utils/filtros'
import { prepararArchivo } from '@/utils/imagenes'
import { normalizarTexto } from '@/utils/texto'

useHead({ title: 'Estado de cuenta | AAAB' })

const PESTANAS = [
  { clave: 'saldos', etiqueta: 'Saldos', icono: 'bi-people' },
  { clave: 'pagos', etiqueta: 'Pagos', icono: 'bi-cash-stack' }
]
const COLUMNAS_SALDOS = [
  { clave: 'arbitro', titulo: 'Árbitro' },
  { clave: 'cierre', titulo: 'Último cierre' },
  { clave: 'pendiente', titulo: 'Sin cerrar' }
]
const COLUMNAS_PAGOS = [
  { clave: 'arbitro', titulo: 'Árbitro' },
  { clave: 'fecha', titulo: 'Fecha' },
  { clave: 'medio', titulo: 'Medio' },
  { clave: 'registro', titulo: 'Registrado por' }
]
const ETIQUETAS_ESTADO = { anulado: 'Anulado', cerrado: 'Mes cerrado' }
const ANIOS = conAnioActual()

const notificar = inject('notificar')
const toast = inject('toast')
const { cargarPermisos, tienePermiso } = useModulosAdmin()

const pestana = ref('saldos')
const filtrosVacios = () => ({ busqueda: '', situacion: '', mes: '', medio: '', concepto: '' })
const filtros = reactive(filtrosVacios())
const hayFiltros = computed(() => hayFiltrosPuestos(filtros))
const limpiarFiltros = () => Object.assign(filtros, filtrosVacios())
watch(pestana, limpiarFiltros)

/* ====================================================
   SALDOS: último cierre más lo que todavía no se cerró. Positivo = debe
   ==================================================== */
const cuentas = ref([])
const cargando = ref(false)
const errorCarga = ref(false)

const obtenerSaldos = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({ entity: 'tesoreria', action: 'obtenerEstadoCuentaGlobal', payload: {} })
    errorCarga.value = !res.ok
    if (res.ok) {
      cuentas.value = (res.payload || []).map(a => ({
        ...a,
        arbitro: `${a.apellido}, ${a.nombre}`,
        saldo: Math.round((Number(a.saldo_ultimo_cierre) + Number(a.pendiente_sin_cerrar)) * 100) / 100
      }))
    }
  } catch (err) {
    console.error('Error al cargar los saldos:', err)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

const totales = computed(() => totalesSaldos(cuentas.value))
const SITUACIONES = ['Debe', 'A favor', 'Al día'].map(s => ({ clave: s, etiqueta: s }))
const buscados = computed(() => {
  const texto = normalizarTexto(filtros.busqueda)
  return cuentas.value.filter(a => normalizarTexto(a.arbitro).includes(texto))
})
const estaEn = (a, situacion) => estadoSaldo(a.saldo).texto === situacion
const situaciones = computed(() => pestanasPorEstado(SITUACIONES, buscados.value, estaEn, filtros.situacion, 'Todos'))
const saldosFiltrados = computed(() => buscados.value.filter(a => !filtros.situacion || estaEn(a, filtros.situacion)))
const { paginaActual: paginaSaldos, totalPaginas: totalPaginasSaldos, paginados: saldosPagina } = usePaginacion(saldosFiltrados, 20)

/* ====================================================
   PAGOS
   ==================================================== */
const pagos = ref([])
const cargandoPagos = ref(false)
const errorPagos = ref(false)
const anio = ref(anioActual())
const personaPago = ref(null) // la de "Registrar pago"
const anulando = ref(null)

const obtenerPagos = async () => {
  cargandoPagos.value = true
  errorPagos.value = false
  try {
    const res = await api.get({ entity: 'tesoreria', action: 'obtenerPagos', payload: { anio: anio.value } })
    errorPagos.value = !res.ok
    if (res.ok) pagos.value = res.payload || []
  } catch (err) {
    console.error('Error al cargar los pagos:', err)
    errorPagos.value = true
  } finally {
    cargandoPagos.value = false
  }
}
watch(anio, obtenerPagos)

const nombreMedio = (clave) => MEDIOS_PAGO.find(m => m.clave === clave)?.etiqueta || '-'
const pagosFiltrados = computed(() => {
  const texto = normalizarTexto(filtros.busqueda)
  return pagos.value.filter(p =>
    normalizarTexto(`${p.arbitro} ${p.comprobante || ''}`).includes(texto) &&
    (!filtros.mes || p.fecha.slice(5, 7) === filtros.mes) &&
    (!filtros.medio || p.medio_pago === filtros.medio) &&
    (!filtros.concepto || p.concepto === filtros.concepto))
})
const { paginaActual: paginaPagos, totalPaginas: totalPaginasPagos, paginados: pagosPagina } = usePaginacion(pagosFiltrados, 20)

// Los anulados no suman
const totalesPagos = computed(() => {
  const sumar = (concepto, medio) => pagosFiltrados.value
    .filter(p => p.estado !== 'anulado' && p.concepto === concepto && (!medio || p.medio_pago === medio))
    .reduce((total, p) => total + Number(p.monto), 0)
  return [{ concepto: 'pago', titulo: 'Recibido' }, { concepto: 'pago_arbitro', titulo: 'Pagado a árbitros' }]
    .filter(g => !filtros.concepto || g.concepto === filtros.concepto)
    .map(g => ({ ...g, totales: [...MEDIOS_PAGO, { clave: '', etiqueta: 'Total' }].map(m => ({ ...m, total: sumar(g.concepto, m.clave) })) }))
})
watch(filtros, () => {
  paginaSaldos.value = 1
  paginaPagos.value = 1
})

const alGuardarPago = () => {
  personaPago.value = null
  actualizar()
}

// Comprobante de un pago ya registrado: se ve, o se adjunta si no lo tiene
const pagoVisto = ref(null)
const adjuntando = ref(null)
const entradaComprobante = ref(null)
let pagoSinComprobante = null

const elegirComprobante = (p) => {
  pagoSinComprobante = p
  entradaComprobante.value?.click()
}

const adjuntarComprobante = async (evento) => {
  const elegido = evento.target.files?.[0]
  evento.target.value = ''
  const p = pagoSinComprobante
  if (!elegido || !p) return
  adjuntando.value = p.id
  try {
    const datos = new FormData()
    datos.append('payload', JSON.stringify({ id: p.id }))
    datos.append('archivo', await prepararArchivo(elegido))
    const res = await api.postFile({ entity: 'tesoreria', action: 'adjuntarComprobantePago', payload: datos })
    if (!res.ok) throw new Error(res.message || 'El servidor rechazó el archivo.')
    toast({ titulo: 'Comprobante adjuntado', mensaje: `${p.arbitro}: ${dinero(p.monto)}.`, tipo: 'success' })
    await obtenerPagos()
  } catch (err) {
    toast({ titulo: 'No se adjuntó el comprobante', mensaje: err.message, tipo: 'danger' })
  } finally {
    adjuntando.value = null
  }
}

const confirmarAnular = (p) => {
  notificar({
    titulo: '¿Anular este pago?',
    mensaje: `${p.arbitro}: ${dinero(p.monto)} del ${fechaArg(p.fecha)}. ${p.concepto === 'pago_arbitro' ? 'Vuelve a quedar a su favor' : 'Vuelve a sumarse a su saldo'} y se le avisa.`,
    tipo: 'danger',
    textoConfirmar: 'Anular pago',
    alConfirmar: () => anular(p)
  })
}

const anular = async (p) => {
  anulando.value = p.id
  try {
    const res = await api.post({ entity: 'tesoreria', action: 'anularPago', payload: { id: p.id } })
    if (!res.ok) {
      toast({ titulo: 'No se anuló el pago', mensaje: res.message || 'El servidor rechazó la solicitud.', tipo: 'danger' })
      return
    }
    toast({ titulo: 'Pago anulado', mensaje: `${p.arbitro}: ${dinero(p.monto)}.`, tipo: 'success' })
    await actualizar()
  } catch (err) {
    console.error('Error al anular el pago:', err)
    toast({ titulo: 'Error', mensaje: 'Falló la conexión.', tipo: 'danger' })
  } finally {
    anulando.value = null
  }
}

/* ====================================================
   EXCEL: lo que se ve en la pestaña, con sus filtros
   ==================================================== */
const exportarExcel = async (formato) => {
  const esSaldos = pestana.value === 'saldos'
  const { libro, hoja } = await crearPlanillaExcel(esSaldos ? 'Saldos' : 'Pagos')
  if (esSaldos) {
    hoja.addRow(['Árbitro', 'Último cierre', 'Sin cerrar', 'Saldo', 'Situación'])
    saldosFiltrados.value.forEach(a => hoja.addRow([a.arbitro, Number(a.saldo_ultimo_cierre), Number(a.pendiente_sin_cerrar), a.saldo, estadoSaldo(a.saldo).texto]))
    anchosColumnasExcel(hoja, [36, 18, 18, 18, 14])
  } else {
    hoja.addRow(['Árbitro', 'Fecha', 'Tipo', 'Medio', 'Monto', 'Comprobante', 'Observación', 'Registrado por', 'Estado'])
    pagosFiltrados.value.forEach(p => hoja.addRow([p.arbitro, fechaArg(p.fecha), p.concepto === 'pago_arbitro' ? 'Se le pagó' : 'Pagó', nombreMedio(p.medio_pago), Number(p.monto), p.comprobante || '', p.descripcion || '', p.registrado_por || '', ETIQUETAS_ESTADO[p.estado] || 'Registrado']))
    anchosColumnasExcel(hoja, [36, 14, 14, 16, 16, 22, 36, 24, 14])
  }
  (esSaldos ? [2, 3, 4] : [5]).forEach(n => { hoja.getColumn(n).numFmt = '#,##0.00' })
  pintarCabeceraExcel(hoja, 30)
  await descargarLibro(libro, esSaldos ? 'saldos_aportes.xlsx' : `pagos_aportes_${anio.value}.xlsx`, formato)
}

const descripcion = computed(() => (pestana.value === 'saldos'
  ? `Saldo de cada persona · Total: ${plural(saldosFiltrados.value.length, 'persona', 'personas')}`
  : `Pagos de ${anio.value} · Total: ${plural(pagosFiltrados.value.length, 'pago', 'pagos')}`))

const actualizar = () => Promise.all([obtenerSaldos(), obtenerPagos()])
onMounted(() => {
  cargarPermisos()
  actualizar()
})
</script>

<style scoped>
</style>
