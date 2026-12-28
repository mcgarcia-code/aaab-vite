<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Pagos a externos, otros ingresos y dólares · Total: {{ plural(filtrados.length, 'movimiento', 'movimientos') }}</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
            <BotonDescargar :disabled="!filtrados.length" :accion="exportarExcel" />
            <BotonHerramienta tipo="enlace" texto="Categorías" icono="bi-tags" @click="verCategorias = true" />
            <BotonHerramienta tipo="nuevo" texto="Nuevo movimiento" @click="enEdicion = {}" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando && !cargado" texto="Cargando movimientos" />
          <template v-else>
            <PestanasSeccion v-model="filtros.tipo" :pestanas="pestanas" class="mb-3" />
            <div class="barra-filtros mb-3">
              <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por persona o detalle" aria-label="Buscar por persona, detalle o comprobante">
              <select v-model="anio" class="form-select campo-filtro shadow-none" aria-label="Año">
                <option v-for="a in ANIOS" :key="a" :value="a">{{ a }}</option>
              </select>
              <select v-model="filtros.mes" class="form-select campo-filtro shadow-none" aria-label="Filtrar por mes">
                <option value="">Todos los meses</option>
                <option v-for="(m, i) in MESES" :key="m" :value="String(i + 1).padStart(2, '0')">{{ m }}</option>
              </select>
              <select v-model="filtros.medio" class="form-select campo-filtro shadow-none" aria-label="Efectivo o banco">
                <option value="">Efectivo y banco</option>
                <option v-for="m in MEDIOS_CAJA" :key="m.clave" :value="m.clave">{{ m.etiqueta }}</option>
              </select>
              <select v-model="filtros.categoria" class="form-select campo-filtro shadow-none" aria-label="Filtrar por categoría">
                <option value="">Todas las categorías</option>
                <option v-for="c in categoriasUsadas" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>

            <div class="row g-2 mb-3">
              <div v-for="t in resumen" :key="t.clave" class="col-12 col-sm-6">
                <div class="border rounded-3 p-3 h-100">
                  <span class="small text-muted d-block">{{ t.etiqueta }}</span>
                  <strong class="fs-5" :class="t.clase">{{ dinero(t.total) }}</strong>
                  <span class="small text-muted d-block">Efectivo {{ dinero(t.efectivo) }} · Banco {{ dinero(t.transferencia) }}</span>
                </div>
              </div>
            </div>

            <ListaRegistros :filas="paginados" :columnas="COLUMNAS" icono="bi-arrow-left-right" :error="errorCarga" :vacio="movimientos.length ? 'No hay movimientos con esos filtros' : `No hay movimientos cargados en ${anio}`" @reintentar="cargar">
              <template #persona="{ fila: m }">
                <div class="fw-bold">{{ m.persona || m.categoria || (m.tipo === 'pase' ? 'Pase entre cuentas' : tipoCaja(m.tipo).etiqueta) }}</div>
                <div v-if="m.detalle" class="text-muted small">{{ m.detalle }}</div>
              </template>
              <template #fecha="{ fila: m }">{{ fechaArg(m.fecha) }}</template>
              <template #categoria="{ fila: m }">
                <div>{{ m.categoria || '-' }}</div>
                <div v-if="m.comprobante" class="text-muted small">Comprobante {{ m.comprobante }}</div>
              </template>
              <template #medio="{ fila: m }">{{ nombreMedioCaja(m) }}</template>
              <template #registro="{ fila: m }">
                <span class="d-lg-none text-muted">Registrado por: </span>{{ m.registrado_por || '-' }}
                <span v-if="m.modificado_por" class="text-muted small d-block">{{ m.estado === 'anulado' ? 'Anulado' : 'Modificado' }} por {{ m.modificado_por }}</span>
              </template>
              <template #estado="{ fila: m }">
                <strong v-if="m.dolares" class="d-block text-nowrap" :class="{ 'text-decoration-line-through text-muted': m.estado === 'anulado' }">{{ dolares(m.dolares) }}</strong>
                <strong class="d-block text-nowrap" :class="{ 'text-decoration-line-through text-muted': m.estado === 'anulado' }">{{ dinero(m.monto) }}</strong>
                <span class="estado-pill mt-1" :class="m.estado === 'anulado' ? 'estado-gris' : tipoCaja(m.tipo).pill">{{ m.estado === 'anulado' ? 'Anulado' : tipoCaja(m.tipo).etiqueta }}</span>
              </template>
              <template #acciones="{ fila: m }">
                <button v-if="Number(m.tiene_archivo)" type="button" class="btn btn-light btn-sm border rounded-pill px-3 solo-icono" title="Ver comprobante" :aria-label="`Ver el comprobante de ${dinero(m.monto)}`" @click="visto = m"><i class="bi bi-receipt" aria-hidden="true"></i></button>
                <span v-if="esDeMesCerrado(m)" class="small text-muted" title="El balance de ese mes está cerrado"><i class="bi bi-lock me-1" aria-hidden="true"></i>Mes cerrado</span>
                <template v-else-if="m.estado !== 'anulado'">
                  <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Modificar ${dinero(m.monto)}`" @click="enEdicion = m">Editar</button>
                  <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" :aria-label="`Anular ${dinero(m.monto)}`" @click="confirmarAnular(m)">Anular</button>
                </template>
              </template>
            </ListaRegistros>
            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>
        </div>
      </div>
    </div>

    <ModalMovimientoCaja :movimiento="enEdicion" :categorias="categorias" :personas="personas" @close="enEdicion = null" @guardado="alGuardar" />
    <ModalCategoriasCaja :show="verCategorias" :categorias="categorias" @close="verCategorias = false" @cambio="cargar" />
    <VisorArchivo :show="!!visto" :id="visto?.id || 0" entity="caja" accion="verComprobanteCaja" icono="bi-receipt" titulo="Comprobante" :nombre="`comprobante-caja-${visto?.id || ''}`" @close="visto = null" />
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
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import ModalCategoriasCaja from '@/components/panel-admin/tesoreria/caja/ModalCategoriasCaja.vue'
import ModalMovimientoCaja from '@/components/panel-admin/tesoreria/caja/ModalMovimientoCaja.vue'
import { anchosColumnasExcel, crearPlanillaExcel, descargarLibro, pintarCabeceraExcel } from '@/composables/useExcelPlanilla'
import { usePaginacion } from '@/composables/usePaginacion'
import { anioActual, conAnioActual } from '@/utils/anios'
import { dinero, plural } from '@/utils/aportes'
import { PRIMER_MES_BALANCE, dolares } from '@/utils/balance'
import { MEDIOS_CAJA, TIPOS_CAJA, esCambio, nombreMedioCaja, tipoCaja, totalesCaja } from '@/utils/caja'
import { MESES, fechaArg } from '@/utils/fechas'
import { hayFiltrosPuestos, pestanasPorEstado } from '@/utils/filtros'
import { coincideEnTexto } from '@/utils/texto'

useHead({ title: 'Ingresos y egresos | AAAB' })
const notificar = inject('notificar')
const toast = inject('toast')

const COLUMNAS = [
  { clave: 'persona', titulo: 'Persona o detalle' },
  { clave: 'fecha', titulo: 'Fecha' },
  { clave: 'categoria', titulo: 'Categoría' },
  { clave: 'medio', titulo: 'Medio' },
  { clave: 'registro', titulo: 'Registrado por' }
]
const ANIOS = conAnioActual()

const movimientos = ref([])
const categorias = ref([])
const personas = ref([])
const ultimoCierre = ref('') // último mes con el balance cerrado, "2027-01"
const esDeMesCerrado = (m) => !!ultimoCierre.value && m.fecha.slice(0, 7) >= PRIMER_MES_BALANCE && m.fecha.slice(0, 7) <= ultimoCierre.value
const anio = ref(anioActual())
const cargando = ref(false)
const cargado = ref(false)
const errorCarga = ref(false)
const enEdicion = ref(null) // {} = nuevo
const visto = ref(null)
const verCategorias = ref(false)

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'caja', action: 'obtenerCaja', payload: { anio: anio.value } })
  errorCarga.value = !res.ok
  if (res.ok) {
    movimientos.value = res.payload.movimientos
    categorias.value = res.payload.categorias
    personas.value = res.payload.personas
    ultimoCierre.value = res.payload.ultimo_cierre || ''
  }
  cargado.value = true
  cargando.value = false
}
onMounted(cargar)
watch(anio, cargar)

const filtrosVacios = () => ({ tipo: '', busqueda: '', mes: '', medio: '', categoria: '' })
const filtros = reactive(filtrosVacios())
const hayFiltros = computed(() => hayFiltrosPuestos(filtros))
const limpiarFiltros = () => Object.assign(filtros, filtrosVacios())
const categoriasUsadas = computed(() => [...new Set(movimientos.value.map(m => m.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b)))
const deTipo = (m, tipo) => (tipo === 'dolares' ? esCambio(m.tipo) : m.tipo === tipo)
const sinTipo = computed(() => movimientos.value.filter(m =>
  coincideEnTexto([m.persona || '', m.detalle || '', m.comprobante || ''], filtros.busqueda) &&
  (!filtros.mes || m.fecha.slice(5, 7) === filtros.mes) &&
  (!filtros.medio || m.medio === filtros.medio) &&
  (!filtros.categoria || m.categoria === filtros.categoria)))
const pestanas = computed(() => pestanasPorEstado(TIPOS_CAJA.map(t => ({ clave: t.clave, etiqueta: t.plural })), sinTipo.value, deTipo, filtros.tipo, 'Todos'))
const filtrados = computed(() => sinTipo.value.filter(m => !filtros.tipo || deTipo(m, filtros.tipo)))
const { paginaActual, totalPaginas, paginados } = usePaginacion(filtrados, 20)
watch(filtros, () => { paginaActual.value = 1 })

const resumen = computed(() => {
  const { ingreso, egreso } = totalesCaja(filtrados.value)
  return [
    { clave: 'ingreso', etiqueta: 'Ingresos', clase: 'text-success', ...ingreso },
    { clave: 'egreso', etiqueta: 'Egresos', clase: 'text-danger', ...egreso }
  ].filter(t => !['ingreso', 'egreso'].includes(filtros.tipo) || t.clave === filtros.tipo)
})

// Si se cargó en otro año, se pasa a ese para que se vea
const alGuardar = (fecha) => {
  enEdicion.value = null
  const suAnio = ANIOS.find(a => String(a) === fecha.slice(0, 4))
  if (suAnio && suAnio !== anio.value) anio.value = suAnio
  else cargar()
}

const confirmarAnular = (m) => notificar({
  titulo: '¿Anular el movimiento?',
  mensaje: `${m.persona || m.categoria || nombreMedioCaja(m)}: ${dinero(m.monto)} del ${fechaArg(m.fecha)}. Deja de sumar, pero sigue a la vista como anulado.`,
  tipo: 'danger',
  textoConfirmar: 'Anular',
  alConfirmar: () => anular(m)
})
const anular = async (m) => {
  const res = await api.post({ entity: 'caja', action: 'anularMovimientoCaja', payload: { id: m.id } })
  if (res.ok) toast({ titulo: 'Movimiento anulado', mensaje: `${dinero(m.monto)}.`, tipo: 'success' })
  else toast({ titulo: 'No se anuló', mensaje: res.message || 'El servidor rechazó la solicitud.', tipo: 'danger' })
  cargar()
}

const exportarExcel = async (formato) => {
  const { libro, hoja } = await crearPlanillaExcel('Ingresos y egresos')
  hoja.addRow(['Fecha', 'Tipo', 'Persona', 'Categoría', 'Detalle', 'Medio', 'Monto', 'Dólares', 'Comprobante', 'Registrado por', 'Estado'])
  filtrados.value.forEach(m => hoja.addRow([fechaArg(m.fecha), tipoCaja(m.tipo).etiqueta, m.persona || '', m.categoria || '', m.detalle || '', nombreMedioCaja(m), Number(m.monto), m.dolares ? Number(m.dolares) : '', m.comprobante || '', m.registrado_por || '', m.estado === 'anulado' ? 'Anulado' : 'Registrado']))
  anchosColumnasExcel(hoja, [14, 12, 32, 24, 36, 22, 16, 14, 22, 24, 14])
  for (const n of [7, 8]) hoja.getColumn(n).numFmt = '#,##0.00'
  pintarCabeceraExcel(hoja, 30)
  await descargarLibro(libro, `ingresos_egresos_${anio.value}.xlsx`, formato)
}
</script>

<style scoped>
</style>
