<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Cierre mensual de aportes · Total: {{ plural(cierres.length, 'mes cerrado', 'meses cerrados') }}</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="actualizar" :cargando="cargando || cargandoPrevia" @click="actualizar" />
            <BotonDescargar v-if="pestana === 'cerrar' && previa?.terminado" :disabled="cargandoPrevia || !filtrados.length" :accion="descargarPrevia" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" llenar class="mb-3" />

          <!-- CERRAR EL MES -->
          <template v-if="pestana === 'cerrar'">
            <EstadoCargando v-if="cargandoPrevia" texto="Calculando el mes" />
            <EstadoVacio v-else-if="!previa" error icono="bi-calendar-x" titulo="No se pudo calcular el mes" @reintentar="obtenerPrevia" />
            <EstadoVacio
              v-else-if="!previa.terminado"
              icono="bi-calendar-check"
              titulo="No hay meses para cerrar"
              :mensaje="`El próximo es ${nombreMes(previa.periodo)} y se cierra cuando termine.`"
            />

            <template v-else>
              <h2 class="h6 fw-bold mb-1">Vista previa de {{ nombreMes(previa.periodo) }}</h2>
              <p class="small text-muted mb-3">
                Todavía no se guardó nada. Los meses se cierran en orden y, al cerrar, los aportes se ponen al día solos.
                <template v-if="cambios">Se van a actualizar: {{ cambios }}.</template>
              </p>

              <dl class="row g-2 mb-3">
                <div v-for="t in totales" :key="t.titulo" class="col-6 col-lg-3">
                  <div class="border rounded-3 p-2 p-md-3 h-100">
                    <dt class="small text-muted fw-normal">{{ t.titulo }}</dt>
                    <dd class="fw-bold mb-0 text-break">{{ t.valor }}</dd>
                  </div>
                </div>
              </dl>

              <div v-if="alertas.length" class="alert alert-warning small mb-3" role="status">
                <strong>Revisá antes de cerrar:</strong>
                <ul class="mb-0 ps-3">
                  <li v-for="a in alertas" :key="a">{{ a }}</li>
                </ul>
              </div>

              <div class="barra-filtros mb-3">
                <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por árbitro" aria-label="Buscar por árbitro">
              </div>

              <ListaRegistros :filas="paginados" :columnas="COLUMNAS_PREVIA" icono="bi-people" :vacio="previa.arbitros.length ? 'Nadie coincide con la búsqueda' : 'No hay movimientos en este mes'">
                <template #arbitro="{ fila: a }"><span class="fw-bold">{{ a.arbitro }}</span></template>
                <template #debitos="{ fila: a }"><span class="d-lg-none text-muted">Débitos: </span>{{ dinero(a.debitos) }}</template>
                <template #creditos="{ fila: a }"><span class="d-lg-none text-muted">Créditos: </span>{{ dinero(a.creditos) }}</template>
                <template #anterior="{ fila: a }"><span class="d-lg-none text-muted">Saldo anterior: </span>{{ dinero(a.saldo_anterior) }}</template>
                <template #final="{ fila: a }">
                  <span class="d-lg-none text-muted">Saldo final: </span>
                  <strong :class="estadoSaldo(a.saldo_acumulado).clase">{{ dinero(Math.abs(a.saldo_acumulado)) }}</strong>
                  <span class="small text-muted ms-1">{{ estadoSaldo(a.saldo_acumulado).texto }}</span>
                </template>
              </ListaRegistros>
              <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />

              <div v-if="previa.recargos_sin_aplicar" class="alert alert-warning small mt-3 mb-0" role="status">
                {{ plural(previa.recargos_sin_aplicar, 'persona no pagó', 'personas no pagaron') }} a tiempo el cierre anterior y no se resolvió su recargo. Al cerrar este mes ya no se va a poder aplicar.
                <router-link to="/panel-admin/tesoreria/aportes-pagos/atrasos" class="fw-bold">Ver recargos por atraso</router-link>
              </div>

              <div class="border-top pt-3 mt-3 d-flex flex-wrap align-items-end gap-3">
                <div>
                  <label for="cierre-vence" class="form-label small fw-bold mb-1">Se puede pagar hasta el *</label>
                  <input id="cierre-vence" v-model="plazo.vence" type="date" class="form-control form-control-sm shadow-none" :min="hoyISO()" required>
                </div>
                <div>
                  <label for="cierre-recargo" class="form-label small fw-bold mb-1">Recargo si se pasa (%)</label>
                  <input id="cierre-recargo" v-model.number="plazo.recargo" type="number" min="0" max="100" step="0.01" class="form-control form-control-sm shadow-none">
                </div>
                <p class="small text-muted mb-0 texto-plazo">El recargo no se cobra solo: pasada la fecha, te aparece la lista en Recargos por atraso.</p>
              </div>

              <div class="pt-3 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
                <div class="form-check form-switch mb-0">
                  <input id="notificarArbitros" v-model="notificarArbitros" type="checkbox" class="form-check-input">
                  <label for="notificarArbitros" class="form-check-label small fw-bold">Avisar a cada persona su saldo</label>
                </div>
                <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="cerrando" @click="confirmarCierre">
                  <span v-if="cerrando" class="spinner-border spinner-border-sm me-2"></span>{{ cerrando ? 'Cerrando...' : `Cerrar ${nombreMes(previa.periodo)}` }}
                </button>
              </div>
            </template>
          </template>

          <!-- MESES CERRADOS -->
          <template v-else>
            <EstadoCargando v-if="cargando" texto="Cargando cierres" />
            <ListaRegistros v-else :filas="cierres" :columnas="COLUMNAS_CIERRES" icono="bi-calendar3" :error="errorCarga" vacio="Todavía no se cerró ningún mes" @reintentar="obtenerCierres">
              <template #mes="{ fila: c }"><span class="fw-bold mes">{{ nombreMes(c.periodo) }}</span></template>
              <template #fecha="{ fila: c }"><span class="d-lg-none text-muted">Cerrado el </span>{{ fechaHoraArg(c.fecha_cierre) }}</template>
              <template #persona="{ fila: c }"><span class="d-lg-none text-muted">Por: </span>{{ c.cerrado_por || '-' }}</template>
              <template #plazo="{ fila: c }"><span class="d-lg-none text-muted">Se paga hasta el </span>{{ fechaArg(c.vence_el, '-') }}</template>
              <template #acciones="{ fila: c }">
                <button
                  v-for="f in FORMATOS"
                  :key="f.clave"
                  type="button"
                  class="btn btn-light btn-sm border rounded-pill fw-bold px-3"
                  :disabled="!!descargando"
                  :aria-label="`Descargar ${f.etiqueta} de ${nombreMes(c.periodo)}`"
                  @click="descargar(c, f)"
                >
                  <span v-if="descargando === c.periodo + f.clave" class="spinner-border spinner-border-sm me-1"></span>
                  <i v-else class="bi me-1" :class="f.icono" aria-hidden="true"></i>{{ f.etiqueta }}
                </button>
              </template>
            </ListaRegistros>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { anchosColumnasExcel, crearPlanillaExcel, descargarLibro, pintarCabeceraExcel } from '@/composables/useExcelPlanilla'
import { usePaginacion } from '@/composables/usePaginacion'
import { alertasDeAportes, dinero, estadoSaldo, nombreMes, plazoSugerido, plural } from '@/utils/aportes'
import { fechaArg, fechaHoraArg } from '@/utils/fechas'
import { hoyISO } from '@/utils/solicitudesInstitucionales'
import { normalizarTexto } from '@/utils/texto'

useHead({ title: 'Cierre mensual | AAAB' })

const PESTANAS = [
  { clave: 'cerrar', etiqueta: 'Cerrar el mes', icono: 'bi-lock' },
  { clave: 'cerrados', etiqueta: 'Meses cerrados', icono: 'bi-calendar3' }
]
const COLUMNAS_PREVIA = [
  { clave: 'arbitro', titulo: 'Árbitro' },
  { clave: 'debitos', titulo: 'Débitos' },
  { clave: 'creditos', titulo: 'Créditos' },
  { clave: 'anterior', titulo: 'Saldo anterior' },
  { clave: 'final', titulo: 'Saldo final' }
]
const COLUMNAS_CIERRES = [
  { clave: 'mes', titulo: 'Mes' },
  { clave: 'fecha', titulo: 'Fecha de cierre' },
  { clave: 'persona', titulo: 'Cerrado por' },
  { clave: 'plazo', titulo: 'Se paga hasta' }
]
const FORMATOS = [
  { clave: 'pdf', etiqueta: 'PDF', icono: 'bi-file-earmark-pdf text-danger', extension: 'pdf' },
  { clave: 'excel', etiqueta: 'Excel', icono: 'bi-file-earmark-excel text-success', extension: 'xlsx' }
]

const notificar = inject('notificar')
const toast = inject('toast')

const pestana = ref('cerrar')

/* ====================================================
   VISTA PREVIA: el back hace la cuenta completa y no guarda nada
   ==================================================== */
const previa = ref(null) // { periodo, terminado, generacion, arbitros, saldo_total }
const cargandoPrevia = ref(false)
const cerrando = ref(false)
const notificarArbitros = ref(true)
const busqueda = ref('')
const plazo = reactive({ vence: plazoSugerido(hoyISO()), recargo: 25 })

const obtenerPrevia = async () => {
  cargandoPrevia.value = true
  try {
    const res = await api.get({ entity: 'tesoreria', action: 'obtenerVistaPreviaCierre', payload: {} })
    previa.value = res.ok ? { ...res.payload, arbitros: (res.payload.arbitros || []).map(a => ({ ...a, id: a.id_arbitro })) } : null
    if (previa.value?.terminado) plazo.recargo = previa.value.recargo
  } catch (err) {
    console.error('Error al calcular el cierre:', err)
    previa.value = null
  } finally {
    cargandoPrevia.value = false
  }
}

const alertas = computed(() => alertasDeAportes(previa.value?.generacion))
const cambios = computed(() => {
  const g = previa.value?.generacion || {}
  return [
    g.generados && plural(g.generados, 'aporte nuevo', 'aportes nuevos'),
    g.actualizados && plural(g.actualizados, 'corregido', 'corregidos'),
    g.anulados && plural(g.anulados, 'anulado', 'anulados')
  ].filter(Boolean).join(', ')
})
const sumar = (campo) => (previa.value?.arbitros || []).reduce((total, a) => total + Number(a[campo]), 0)
const totales = computed(() => [
  { titulo: 'Personas', valor: previa.value?.arbitros.length || 0 },
  { titulo: 'Débitos', valor: dinero(sumar('debitos')) },
  { titulo: 'Créditos', valor: dinero(sumar('creditos')) },
  { titulo: 'Saldo del mes', valor: dinero(previa.value?.saldo_total) }
])

const filtrados = computed(() => {
  const texto = normalizarTexto(busqueda.value)
  return (previa.value?.arbitros || []).filter(a => normalizarTexto(a.arbitro).includes(texto))
})
const { paginaActual, totalPaginas, paginados } = usePaginacion(filtrados, 20)
watch(busqueda, () => { paginaActual.value = 1 })

// La vista previa como se ve en pantalla, para revisarla antes de cerrar
const descargarPrevia = async (formato) => {
  const [anio, mes] = previa.value.periodo.split('-')
  const filas = filtrados.value
  const total = (campo) => filas.reduce((suma, a) => suma + Number(a[campo]), 0)
  const { libro, hoja } = await crearPlanillaExcel(`Vista previa del cierre ${mes}-${anio}`)
  hoja.addRow(['Árbitro', 'Débitos', 'Créditos', 'Saldo anterior', 'Saldo final', 'Situación'])
  filas.forEach(a => hoja.addRow([
    a.arbitro, Number(a.debitos), Number(a.creditos), Number(a.saldo_anterior), Math.abs(Number(a.saldo_acumulado)), estadoSaldo(a.saldo_acumulado).texto
  ]))
  hoja.addRow(['Total', total('debitos'), total('creditos')]).font = { bold: true }
  anchosColumnasExcel(hoja, [36, 18, 18, 18, 18, 14])
  for (const n of [2, 3, 4, 5]) hoja.getColumn(n).numFmt = '#,##0.00'
  pintarCabeceraExcel(hoja, 30)
  await descargarLibro(libro, `vista_previa_cierre_${previa.value.periodo}.xlsx`, formato)
}

const confirmarCierre = () => {
  if (!plazo.vence || plazo.vence < hoyISO()) return toast({ titulo: 'Falta el plazo', mensaje: 'Indicá hasta cuándo se puede pagar, de hoy en adelante.', tipo: 'warning' })
  if (!(plazo.recargo >= 0 && plazo.recargo <= 100)) return toast({ titulo: 'Revisá el recargo', mensaje: 'Tiene que ser un porcentaje entre 0 y 100.', tipo: 'warning' })
  notificar({
    titulo: `¿Cerrar ${nombreMes(previa.value.periodo)}?`,
    mensaje: 'No se puede deshacer: los movimientos del mes pasan al saldo de cada persona y no se pueden modificar. Lo que haya que corregir después se carga como ajuste en el mes siguiente. ' +
      (notificarArbitros.value ? `Cada persona recibe su saldo por notificación en la web y en el celular; por mail, solo quien no tiene activadas las notificaciones. Quien debe tiene hasta el ${fechaArg(plazo.vence)} para pagar.` : 'No se avisa a nadie.'),
    tipo: 'danger',
    textoConfirmar: 'Cerrar el mes',
    alConfirmar: cerrarPeriodo
  })
}

const cerrarPeriodo = async () => {
  cerrando.value = true
  try {
    const { periodo, saldo_total: saldoTotal } = previa.value
    const res = await api.post({ entity: 'tesoreria', action: 'cerrarPeriodo', payload: { periodo, saldoTotal, vence: plazo.vence, recargo: plazo.recargo || 0, notificar: notificarArbitros.value } })
    if (!res.ok || res.payload?.success === false) {
      toast({ titulo: 'No se cerró el mes', mensaje: res.payload?.mensaje || res.message || 'El servidor rechazó la solicitud.', tipo: 'danger' })
      if (res.payload?.success === false) await obtenerPrevia()
      return
    }
    toast({ titulo: 'Mes cerrado', mensaje: `${nombreMes(periodo)}: ${plural(res.payload.arbitros_procesados, 'persona', 'personas')}.`, tipo: 'success' })
    pestana.value = 'cerrados'
    await actualizar()
  } catch (err) {
    console.error('Error al cerrar el mes:', err)
    toast({ titulo: 'Error', mensaje: 'Falló la conexión. Tocá Actualizar para ver si el mes se cerró antes de volver a intentar.', tipo: 'danger' })
  } finally {
    cerrando.value = false
  }
}

/* ====================================================
   MESES CERRADOS
   ==================================================== */
const cierres = ref([]) // el back los manda del más nuevo al más viejo
const cargando = ref(false)
const errorCarga = ref(false)
const descargando = ref('')

const obtenerCierres = async () => {
  errorCarga.value = false
  cargando.value = true
  try {
    const res = await api.get({ entity: 'tesoreria', action: 'obtenerCierres', payload: {} })
    if (res.ok) cierres.value = Array.isArray(res.payload) ? res.payload : []
    else errorCarga.value = true
  } catch (err) {
    console.error('Error al cargar los cierres:', err)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

const descargar = async (cierre, formato) => {
  descargando.value = cierre.periodo + formato.clave
  try {
    await api.getFile({
      entity: 'tesoreria',
      action: 'descargarCierre',
      payload: { periodo: cierre.periodo, formato: formato.clave }
    }, `cierre_${cierre.periodo}.${formato.extension}`)
  } catch (err) {
    toast({ titulo: 'Error', mensaje: err?.message || 'No se pudo descargar el archivo.', tipo: 'danger' })
  } finally {
    descargando.value = ''
  }
}

const actualizar = () => Promise.all([obtenerPrevia(), obtenerCierres()])
onMounted(actualizar)
</script>

<style scoped>
.mes::first-letter { text-transform: uppercase; }
.mes { display: inline-block; }
.texto-plazo { flex: 1 1 260px; }
</style>
