<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">

    <!-- RESUMEN DE SALDO -->
    <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">
      <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-2">
        <p class="seccion-descripcion">Estado de tus pagos</p>
        <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarTodo" />
      </div>

      <EstadoCargando v-if="cargando" texto="Cargando tus aportes" />

      <EstadoError v-else-if="errorCarga" @reintentar="cargarTodo" />

      <div class="card-body p-4" v-else-if="estadoCuenta">
        <div class="text-center mb-4">
          <span class="text-muted small text-uppercase fw-bold d-block mb-1">Saldo Estimado Actual</span>
          <span class="fw-bold" :class="esDeuda ? 'text-danger' : 'text-success'" style="font-size: 2.2rem;">
            {{ formatearMonto(Math.abs(estadoCuenta.saldo_estimado_actual)) }}
          </span>
          <span class="d-block small fw-bold" :class="esDeuda ? 'text-danger' : 'text-success'">
            {{ esDeuda ? 'A PAGAR A LA ASOCIACIÓN' : 'AL DÍA / A FAVOR' }}
          </span>
        </div>

        <div class="row g-2 text-center">
          <div class="col-12 col-sm-4">
            <div class="bg-light rounded p-2 border d-flex d-sm-block justify-content-between align-items-center gap-2">
              <span class="d-block small text-muted">Saldo Último Cierre</span>
              <span class="fw-bold text-nowrap text-dark">{{ formatearMonto(estadoCuenta.saldo_ultimo_cierre) }}</span>
            </div>
          </div>
          <div class="col-12 col-sm-4">
            <div class="bg-light rounded p-2 border d-flex d-sm-block justify-content-between align-items-center gap-2">
              <span class="d-block small text-muted">Débitos Pendientes</span>
              <span class="fw-bold text-nowrap text-danger">{{ formatearMonto(estadoCuenta.debitos_pendientes) }}</span>
            </div>
          </div>
          <div class="col-12 col-sm-4">
            <div class="bg-light rounded p-2 border d-flex d-sm-block justify-content-between align-items-center gap-2">
              <span class="d-block small text-muted">Créditos Pendientes</span>
              <span class="fw-bold text-nowrap text-success">{{ formatearMonto(estadoCuenta.creditos_pendientes) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- RECARGOS VIGENTES -->
    <div v-if="recargosActivos.length > 0" class="alert alert-warning border-0 shadow-sm mb-4" style="border-radius: 12px;">
      <div class="d-flex align-items-start gap-2">
        <i class="bi bi-exclamation-triangle-fill fs-5 mt-1"></i>
        <div>
          <strong class="d-block mb-1">Tenés un recargo aplicado sobre tu porcentaje de aporte</strong>
          <div v-for="r in recargosActivos" :key="r.id" class="small">
            <strong>{{ r.porcentaje }}%</strong> desde el {{ formatearFecha(r.fecha_desde) }}{{ r.fecha_hasta ? ` hasta el ${formatearFecha(r.fecha_hasta)}` : '' }} — {{ r.motivo }}
          </div>
        </div>
      </div>
    </div>

    <!-- MOVIMIENTOS PENDIENTES (si falló la carga, el aviso de error ya está arriba) -->
    <div v-show="!errorCarga" ref="cardMovimientos" class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">
      <div class="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center gap-2">
        <h5 class="fw-bold m-0 text-dark d-flex align-items-center gap-2">
          <i class="bi bi-list-check"></i> Movimientos del Período Actual
        </h5>
        <span v-if="movimientosPendientes.length" class="badge bg-light text-dark border">{{ movimientosPendientes.length }}</span>
      </div>
      <div class="card-body p-0">
        <EstadoVacio v-if="!cargando && movimientosPendientes.length === 0" icono="bi-check2-circle"
                     titulo="No tenés movimientos pendientes" />

        <div v-else class="d-flex flex-column">
          <div v-for="m in movimientosPaginados" :key="m.id" class="border-bottom item-movimiento bg-white p-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <span class="fw-bold text-dark d-block">{{ m.concepto_etiqueta }}</span>
              <span v-if="m.partido_categoria" class="badge bg-danger-subtle text-danger border border-danger-subtle text-wrap text-break text-start me-1 texto-065">{{ m.partido_categoria }}</span>
              <span class="text-muted small">{{ formatearFecha(m.fecha_generacion) }}{{ m.descripcion ? ' · ' + m.descripcion : '' }}</span>
            </div>
            <span class="fw-bold" :class="m.tipo === 'debito' ? 'text-danger' : 'text-success'">
              {{ m.tipo === 'debito' ? '-' : '+' }} {{ formatearMonto(m.monto) }}
            </span>
          </div>

          <!-- PAGINACIÓN -->
          <BarraPaginacion v-model="paginaActual" :total="totalPaginas" :subir="false" class="py-3 bg-white" @cambio="irAMovimientos" />
        </div>
      </div>
    </div>

    <!-- HISTORIAL DE CIERRES -->
    <div v-show="!errorCarga" class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">
      <div class="card-header bg-white py-3 border-bottom">
        <h5 class="fw-bold m-0 text-dark d-flex align-items-center gap-2">
          <i class="bi bi-calendar-check"></i> Historial de Cierres
        </h5>
      </div>
      <div class="card-body p-0">
        <div v-if="errorPdf" class="alert alert-danger small m-3 py-2">{{ errorPdf }}</div>
        <EstadoVacio v-if="!cargando && historialCierres.length === 0" icono="bi-journal-x"
                     titulo="Todavía no tenés cierres registrados" />
        <!-- Celular: lista (la tabla no entra en 390 px) -->
        <ul v-if="historialCierres.length" class="list-unstyled mb-0 d-md-none">
          <li v-for="h in historialCierres" :key="'cel-' + h.periodo" class="border-bottom p-3 d-flex align-items-center gap-3">
            <div class="flex-grow-1 min-w-0">
              <span class="fw-bold text-dark d-block">{{ h.periodo }}</span>
              <span class="small text-muted d-block">Saldo del mes: <span class="fw-semibold" :class="Number(h.saldo_mes) > 0 ? 'text-danger' : 'text-success'">{{ formatearMonto(h.saldo_mes) }}</span></span>
              <span class="small text-muted d-block">Acumulado: <span class="fw-bold" :class="Number(h.saldo_acumulado) > 0 ? 'text-danger' : 'text-success'">{{ formatearMonto(h.saldo_acumulado) }}</span></span>
            </div>
            <button @click="descargarPdf(h.periodo)" :disabled="!!descargando[h.periodo]" class="btn btn-light border shadow-sm text-danger boton-pdf flex-shrink-0" title="Descargar detalle del cierre" aria-label="Descargar detalle del cierre">
              <span v-if="descargando[h.periodo]" class="spinner-border spinner-border-sm"></span>
              <i v-else class="bi bi-file-earmark-pdf fs-5"></i>
            </button>
          </li>
        </ul>
        <div v-if="historialCierres.length" class="table-responsive d-none d-md-block">
          <table class="table align-middle mb-0 texto-085">
            <thead class="table-light">
              <tr>
                <th class="py-2 ps-3 text-uppercase text-muted">Período</th>
                <th class="py-2 text-end text-uppercase text-muted">Saldo del Mes</th>
                <th class="py-2 text-end text-uppercase text-muted">Saldo Acumulado</th>
                <th class="py-2 text-center pe-3 text-uppercase text-muted">PDF</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="h in historialCierres" :key="h.periodo">
                <td class="ps-3 fw-bold text-dark">{{ h.periodo }}</td>
                <td class="text-end" :class="Number(h.saldo_mes) > 0 ? 'text-danger' : 'text-success'">{{ formatearMonto(h.saldo_mes) }}</td>
                <td class="text-end fw-bold" :class="Number(h.saldo_acumulado) > 0 ? 'text-danger' : 'text-success'">{{ formatearMonto(h.saldo_acumulado) }}</td>
                <td class="text-center pe-3">
                  <button @click="descargarPdf(h.periodo)" :disabled="!!descargando[h.periodo]" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-danger" title="Descargar detalle del cierre" aria-label="Descargar detalle del cierre">
                    <span v-if="descargando[h.periodo]" class="spinner-border spinner-border-sm"></span>
                    <i v-else class="bi bi-file-earmark-pdf fs-6"></i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="alert alert-secondary mt-4 border-0 shadow-sm mx-auto w-100 radio-12">
      <div class="d-flex align-items-center">
        <i class="bi bi-info-square-fill me-3 fs-3 text-secondary opacity-75"></i>
        <div class="small text-dark lh-sm">
          Los aportes se calculan a partir de tus designaciones publicadas. Si tenés dudas sobre tus registros, contactate con tesorería.
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import { ref, reactive, computed, onMounted } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { fechaDMA } from '@/utils/fechas'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'

useHead({
  title: 'Mis Aportes | AAAB',
  meta: [
    { name: 'description', content: 'Consultá el estado de tus aportes a la Asociación Argentina de Árbitros de Balonmano.' },
    { property: 'og:title', content: 'Mis Aportes | AAAB' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' }
  ],
})

const cargando = ref(false)
const descargando = reactive({})
const errorPdf = ref('')
const estadoCuenta = ref(null)
const recargos = ref([])


// "2026-09-01" (o "2026-09-01 10:00:00") -> "01-09-2026"
const formatearFecha = (fecha) => fechaDMA(fecha)

const formatearMonto = (v) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 2 }).format(Number(v) || 0)

const esDeuda = computed(() => estadoCuenta.value && Number(estadoCuenta.value.saldo_estimado_actual) > 0)
const movimientosPendientes = computed(() => estadoCuenta.value?.movimientos_pendientes || [])
const historialCierres = computed(() => estadoCuenta.value?.historial_cierres || [])

// Paginación de movimientos del período actual
const registrosPorPagina = 10
const paginaActual = ref(1)
const cardMovimientos = ref(null)

// Al cambiar de página vuelve al inicio de la lista de movimientos (no al inicio de la pantalla)
const irAMovimientos = () => setTimeout(() => cardMovimientos.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
const { totalPaginas, paginados: movimientosPaginados } = usePaginacion(movimientosPendientes, registrosPorPagina, paginaActual)


const recargosActivos = computed(() => {
  const hoy = new Date().toISOString().slice(0, 10)
  return recargos.value.filter(r => Number(r.activo) !== 0 && (!r.fecha_hasta || r.fecha_hasta >= hoy))
})

const errorCarga = ref(false)
const cargarEstadoCuenta = async () => {
  const res = await api.get({ entity: 'tesoreria', action: 'obtenerEstadoCuenta', payload: {} })
  if (res.ok) estadoCuenta.value = res.payload
  else errorCarga.value = true
}

const cargarRecargos = async () => {
  const res = await api.get({ entity: 'tesoreria', action: 'obtenerOverridesPorcentaje', payload: {} })
  if (res.ok) recargos.value = Array.isArray(res.payload) ? res.payload : []
}

const cargarTodo = async () => {
  cargando.value = true
  errorCarga.value = false
  paginaActual.value = 1
  try {
    await Promise.all([cargarEstadoCuenta(), cargarRecargos()])
  } finally {
    cargando.value = false
  }
}

const descargarPdf = async (periodo) => {
  descargando[periodo] = true
  errorPdf.value = ''
  try {
    await api.getFile({ entity: 'tesoreria', action: 'descargarPdfMiCierre', payload: { periodo } }, `mis_aportes_${periodo}.pdf`)
  } catch (e) {
    errorPdf.value = e?.message || 'No se pudo descargar el PDF'
  } finally {
    delete descargando[periodo]
  }
}

onMounted(cargarTodo)
</script>

<style scoped>
.item-movimiento { transition: background-color 0.2s; }
.item-movimiento:hover { background-color: var(--o-superficie, #f8fafc); }
.min-w-0 { min-width: 0; }
/* Tamaño cómodo para tocar con el dedo */
.boton-pdf { width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; }

</style>
