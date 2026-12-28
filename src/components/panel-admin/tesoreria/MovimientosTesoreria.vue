<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">{{ alcance }} · Total: {{ plural(movimientosFiltrados.length, 'movimiento', 'movimientos') }}</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerMovimientos" />
            <BotonDescargar :accion="exportarExcel" />
            <BotonHerramienta tipo="nuevo" texto="Ajuste manual" icono="bi-plus-circle" @click="abrirModalManual" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <CambiosMesesCerrados @ajustado="obtenerMovimientos" />

          <!-- GENERAR APORTES DEL MES -->
          <div class="border rounded-3 p-3 mb-3">
            <div class="d-flex flex-column flex-md-row align-items-md-center gap-2 gap-md-3">
              <div class="flex-grow-1">
                <strong class="d-block">Calcular los aportes de un mes</strong>
                <span class="small text-muted">Los pone al día según los partidos publicados, los viáticos y las observaciones aprobadas. Se puede repetir hasta que el mes se cierre.</span>
              </div>
              <div class="d-flex gap-2">
                <input v-model="periodoGenerar" type="month" class="form-control campo-filtro campo-calcular shadow-none" aria-label="Mes a calcular">
                <button type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3 text-nowrap" :disabled="!periodoGenerar || generando" @click="confirmarGenerar">
                  <span v-if="generando" class="spinner-border spinner-border-sm me-1"></span>{{ generando ? 'Calculando...' : 'Calcular' }}
                </button>
              </div>
            </div>
            <div v-if="alertasGeneracion.length" class="alert alert-warning small mt-3 mb-0" role="status">
              <strong>Revisá antes de cerrar {{ nombreMes(periodoGenerado) }}:</strong>
              <ul class="mb-0 ps-3">
                <li v-for="a in alertasGeneracion" :key="a">{{ a }}</li>
              </ul>
            </div>
          </div>

          <EstadoCargando v-if="cargando" texto="Cargando movimientos" />

          <template v-else>
            <PestanasSeccion v-model="filtros.estado" :pestanas="pestanasEstado" class="mb-3" />
            <div class="barra-filtros mb-3">
              <input v-model="filtros.arbitro" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por árbitro" aria-label="Buscar por árbitro">
              <input v-model="filtros.periodo" type="month" class="form-control campo-filtro campo-mes shadow-none" aria-label="Filtrar por mes">
              <select v-model="filtros.concepto" class="form-select campo-filtro shadow-none" aria-label="Filtrar por concepto">
                <option value="">Todos los conceptos</option>
                <option v-for="t in tiposMovimiento" :key="t.clave" :value="t.clave">{{ t.etiqueta }}</option>
              </select>
            </div>

            <ListaRegistros :filas="movimientosPaginados" :columnas="COLUMNAS" icono="bi-receipt" :error="errorCarga" :vacio="movimientos.length ? 'No hay movimientos con esos filtros' : 'No hay movimientos en ese mes'" @reintentar="obtenerMovimientos">
              <template #arbitro="{ fila: m }"><span class="fw-bold">{{ m.arbitro }}</span></template>
              <template #fecha="{ fila: m }"><span class="text-nowrap">{{ fechaArg(m.fecha_generacion) }}</span></template>
              <template #concepto="{ fila: m }">
                <div>{{ m.concepto_etiqueta }}</div>
                <div v-if="m.partido_categoria" class="text-muted small">{{ m.partido_categoria }}</div>
                <div v-if="m.descripcion" class="text-muted small">{{ m.descripcion }}</div>
              </template>
              <template #monto="{ fila: m }">
                <strong class="text-nowrap" :class="m.tipo === 'debito' ? 'text-danger' : 'text-success'">{{ dinero(m.monto) }}</strong>
                <span class="small text-muted ms-1">{{ m.tipo === 'debito' ? 'Débito' : 'Crédito' }}</span>
              </template>
              <template #estado="{ fila: m }"><span :class="['estado-pill', claseEstadoMovimiento(m.estado)]">{{ ESTADOS.find(e => e.clave === m.estado)?.uno || m.estado }}</span></template>
              <template #acciones="{ fila: m }">
                <button v-if="m.concepto === 'recargo_atraso' && m.estado === 'pendiente'" type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" :aria-label="`Anular el recargo de ${m.arbitro}`" @click="confirmarAnular(m)">Anular</button>
                <template v-if="m.concepto === 'ajuste_manual' && m.estado === 'pendiente'">
                  <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Editar el ajuste de ${m.arbitro}`" @click="abrirModalEditarManual(m)">Editar</button>
                  <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" :aria-label="`Anular el ajuste de ${m.arbitro}`" @click="confirmarAnular(m)">Anular</button>
                </template>
              </template>
            </ListaRegistros>

            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>
        </div>
      </div>
    </div>

    <ModalBase :show="mostrarModalEditar" :hay-cambios="hayCambiosEditar" @close="mostrarModalEditar = false" icono="edit" colorIcono="bg-danger-subtle text-danger" maxWidth="500px">
      <template #header>
        <div class="text-center">
          <span class="fw-bold fs-5">Editar ajuste manual</span>
          <div class="text-muted small">{{ formEditar.arbitro }}</div>
        </div>
      </template>

      <form id="formEditarManual" @submit.prevent="confirmarEditarManual" class="d-flex flex-column gap-3 text-start">
        <div>
          <label class="small fw-bold text-dark mb-1 d-block">Tipo de movimiento</label>
          <div class="btn-group btn-group-sm w-100" role="group" aria-label="Tipo de movimiento">
            <button type="button" class="btn fw-bold" :class="formEditar.opcion === 'debito' ? 'btn-danger' : 'btn-outline-secondary bg-white'" @click="elegirOpcionEditar('debito')">Débito</button>
            <button type="button" class="btn fw-bold" :class="formEditar.opcion === 'credito' ? 'btn-success' : 'btn-outline-secondary bg-white'" @click="elegirOpcionEditar('credito')">Crédito</button>
            <button type="button" class="btn fw-bold" :class="formEditar.opcion === 'item' ? 'btn-danger' : 'btn-outline-secondary bg-white'" @click="elegirOpcionEditar('item')">Concepto con valor</button>
          </div>
          <span v-if="formEditar.opcion === 'item'" class="d-block text-muted small mt-1">{{ detalleItem(formEditar.item) }}</span>
        </div>

        <div v-if="formEditar.opcion === 'item'">
          <select aria-label="Concepto" v-model="formEditar.item" @change="formEditar.monto = montoItem(formEditar.item)" class="form-select form-select-sm shadow-none">
            <option value="" disabled>Elegí un concepto</option>
            <optgroup v-for="g in itemsAgrupados" :key="g.grupo" :label="g.grupo">
              <option v-for="i in g.items" :key="i.clave" :value="i.clave">
                {{ i.etiqueta }}{{ valorDeItem(i.clave) !== null ? ' — ' + dinero(valorDeItem(i.clave)) : ' — sin definir' }}
              </option>
            </optgroup>
          </select>
        </div>

        <div class="row g-2">
          <div class="col-12 col-sm-6">
            <label class="small fw-bold text-dark mb-1">Monto ($)</label>
            <input aria-label="Monto ($)" v-model.number="formEditar.monto" type="number" step="0.01" min="0.01" inputmode="decimal" class="form-control form-control-sm shadow-none" required>
          </div>
          <div class="col-12 col-sm-6">
            <label class="small fw-bold text-dark mb-1">Fecha</label>
            <input aria-label="Fecha" v-model="formEditar.fecha" type="date" class="form-control form-control-sm shadow-none" required>
          </div>
        </div>

        <div>
          <label class="small fw-bold text-dark mb-1">Descripción</label>
          <input aria-label="Descripción" v-model="formEditar.descripcion" type="text" maxlength="255" class="form-control form-control-sm shadow-none" placeholder="Opcional">
        </div>

        <div class="form-check mb-0">
          <input id="avisar-editar" v-model="avisarArbitro" type="checkbox" class="form-check-input shadow-none">
          <label for="avisar-editar" class="form-check-label small fw-bold">Avisar al árbitro</label>
          <span class="d-block text-muted small">Le llega una notificación (por mail si no activó los avisos en el celular). Queda como lo dejes hasta que salgas de esta pantalla.</span>
        </div>
      </form>

      <template #footer="{ cerrar }">
        <div class="d-flex flex-column flex-sm-row gap-2 justify-content-center w-100">
          <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 w-sm-auto">Cancelar</button>
          <button type="submit" form="formEditarManual" :disabled="procesando" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100 w-sm-auto d-flex align-items-center justify-content-center gap-2">
            <span v-if="procesando" class="spinner-border spinner-border-sm"></span>
            {{ procesando ? 'Guardando...' : 'Guardar cambios' }}
          </button>
        </div>
      </template>
    </ModalBase>

    <ModalBase :show="mostrarModalManual" :hay-cambios="hayCambiosManual" @close="mostrarModalManual = false" icono="add_circle" colorIcono="bg-success-subtle text-success" maxWidth="600px">
      <template #header><span class="fw-bold fs-5">Nuevo ajuste manual</span></template>

      <form id="formManual" @submit.prevent="confirmarGuardarManual" class="text-start">
        <div class="row g-3">

          <!-- 1. ÁRBITROS Y FECHA (valen para todos los movimientos de la lista) -->
          <div class="col-12 col-sm-7">
            <label for="ajuste-arbitros" class="small fw-bold text-dark mb-1">Árbitros * <span v-if="formManual.arbitros.length" class="badge bg-dark ms-1">{{ formManual.arbitros.length }}</span></label>
            <SelectorArbitros id="ajuste-arbitros" v-model="formManual.arbitros" />
            <span v-if="variosArbitros" class="d-block text-muted small mt-1">Los movimientos de la lista se cargan a cada uno.</span>
          </div>
          <div class="col-12 col-sm-5">
            <label class="small fw-bold text-dark mb-1">Fecha</label>
            <input aria-label="Fecha" v-model="formManual.fecha" type="date" class="form-control shadow-none">
          </div>

          <!-- 2. ARMAR UN MOVIMIENTO -->
          <div class="col-12">
            <div class="border rounded p-3 bg-light">
              <label class="small fw-bold text-dark mb-1 d-block">Tipo de movimiento</label>
              <div class="btn-group btn-group-sm w-100" role="group" aria-label="Tipo de movimiento">
                <button type="button" class="btn fw-bold"
                        :class="linea.opcion === 'debito' ? 'btn-danger' : 'btn-outline-secondary bg-white'"
                        @click="elegirOpcion('debito')">
                  Débito
                </button>
                <button type="button" class="btn fw-bold"
                        :class="linea.opcion === 'credito' ? 'btn-success' : 'btn-outline-secondary bg-white'"
                        @click="elegirOpcion('credito')">
                  Crédito
                </button>
                <button type="button" class="btn fw-bold"
                        :class="linea.opcion === 'item' ? 'btn-danger' : 'btn-outline-secondary bg-white'"
                        @click="elegirOpcion('item')">
                  Concepto con valor
                </button>
              </div>
              <span class="d-block text-muted small mt-1 mb-2">
                <template v-if="linea.opcion === 'debito'">Genera deuda al árbitro.</template>
                <template v-else-if="linea.opcion === 'credito'">Queda a favor del árbitro.</template>
                <template v-else-if="variosArbitros && linea.item === ITEM_DELEGADO_CLUBES">Es un débito: a cada uno se le carga su porcentaje de aporte sobre este valor.</template>
                <template v-else>{{ detalleItem(linea.item) }}</template>
              </span>
              <p v-if="linea.opcion === 'item'" class="alert alert-warning small py-2 px-3 mb-2">
                Trae el valor cargado en Valores y porcentaje. Las reuniones, los viáticos, las observaciones y las clases del curso ya entran solos: usalo solo para lo que falte o para corregir un mes cerrado, porque si no se cuenta dos veces.
              </p>

              <div class="row g-2">
                <!-- Ítem -->
                <div v-if="linea.opcion === 'item'" class="col-12">
                  <select aria-label="Concepto" v-model="linea.item" @change="alElegirItem" class="form-select form-select-sm shadow-none">
                    <option value="" disabled>Elegí un concepto</option>
                    <optgroup v-for="g in itemsAgrupados" :key="g.grupo" :label="g.grupo">
                      <option v-for="i in g.items" :key="i.clave" :value="i.clave">
                        {{ i.etiqueta }}{{ valorDeItem(i.clave) !== null ? ' — ' + dinero(valorDeItem(i.clave)) : ' — sin definir' }}
                      </option>
                    </optgroup>
                  </select>
                  <span v-if="cargandoValores" class="d-block text-muted small mt-1">Cargando valores vigentes...</span>
                  <span v-else-if="linea.item && valorDeItem(linea.item) === null" class="d-block text-warning-emphasis small mt-1">
                    Este concepto no tiene valor definido. Ingresá el monto a mano.
                  </span>
                </div>

                <!-- Ítem: cantidad x valor unitario -->
                <template v-if="linea.opcion === 'item'">
                  <div class="col-4 col-sm-3">
                    <label class="small text-muted mb-1">Cantidad</label>
                    <input aria-label="Cantidad" v-model.number="linea.cantidad" type="number" min="1" max="999" step="1" inputmode="numeric"
                           class="form-control form-control-sm shadow-none border-secondary-subtle text-center">
                  </div>
                  <div class="col-8 col-sm-4">
                    <label class="small text-muted mb-1">Valor unitario ($)</label>
                    <input aria-label="Valor unitario ($)" v-model.number="linea.monto" type="number" step="0.01" min="0.01" inputmode="decimal"
                           class="form-control form-control-sm shadow-none" placeholder="Valor ($)">
                  </div>
                  <div class="col-12 col-sm-5 d-flex align-items-end">
                    <div class="w-100 bg-white border rounded px-2 py-1 small d-flex justify-content-between align-items-center" style="min-height: 31px;">
                      <span class="text-muted">Total</span>
                      <strong :class="tipoDeItem(linea.item) === 'debito' ? 'text-danger' : 'text-success'">{{ dinero(totalLinea) }}</strong>
                    </div>
                  </div>
                </template>

                <!-- Débito / Crédito: monto libre -->
                <div v-else class="col-12 col-sm-5">
                  <input aria-label="Monto ($)" v-model.number="linea.monto" type="number" step="0.01" min="0.01" inputmode="decimal"
                         class="form-control form-control-sm shadow-none" placeholder="Monto ($)">
                </div>

                <!-- Descripción -->
                <div class="col-12" :class="{ 'col-sm-7': linea.opcion !== 'item' }">
                  <input aria-label="Descripción (opcional)" v-model="linea.descripcion" type="text" maxlength="255"
                         class="form-control form-control-sm shadow-none" placeholder="Descripción (opcional)">
                </div>

                <div class="col-12">
                  <button type="button" @click="agregarLinea" class="btn btn-sm btn-outline-danger fw-bold w-100 d-flex align-items-center justify-content-center gap-1">
                    <i class="bi bi-plus-lg texto-16px"></i> Agregar a la lista
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 3. LISTA DE MOVIMIENTOS A GUARDAR -->
          <div class="col-12">
            <label class="small fw-bold text-dark mb-1 d-block">
              Movimientos a guardar <span class="badge bg-dark ms-1">{{ lineas.length }}</span>
            </label>

            <div v-if="!lineas.length" class="text-muted small border rounded p-3 text-center">
              Todavía no agregaste movimientos. Armá uno arriba y tocá <strong>Agregar a la lista</strong>.
            </div>

            <div v-else class="border rounded">
              <div v-for="(l, i) in lineas" :key="l.uid"
                   class="d-flex align-items-center gap-2 p-2" :class="{ 'border-bottom': i < lineas.length - 1 }">
                <span :class="['estado-pill', l.tipo === 'debito' ? 'estado-rojo' : 'estado-verde']">{{ l.tipo === 'debito' ? 'Débito' : 'Crédito' }}</span>
                <div class="flex-grow-1 small text-truncate">
                  <span class="fw-bold text-dark">{{ l.item ? etiquetaItem(l.item) : (l.tipo === 'debito' ? 'Débito' : 'Crédito') }}</span>
                  <span v-if="l.cantidad > 1" class="text-muted"> × {{ l.cantidad }} ({{ dinero(l.unitario) }} c/u)</span>
                  <span v-if="l.descripcion" class="text-muted"> · {{ l.descripcion }}</span>
                </div>
                <span class="fw-bold small text-nowrap" :class="l.tipo === 'debito' ? 'text-danger' : 'text-success'">
                  <template v-if="l.porPorcentaje">- su % de {{ dinero(l.monto) }}</template>
                  <template v-else>{{ l.tipo === 'debito' ? '-' : '+' }} {{ dinero(l.monto) }}</template>
                </span>
                <button type="button" @click="quitarLinea(i)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-danger" title="Quitar">
                  <i class="bi bi-trash texto-16px"></i>
                </button>
              </div>

              <!-- Totales -->
              <div class="bg-light border-top p-2 small d-flex flex-wrap justify-content-between gap-2">
                <span v-if="variosArbitros" class="w-100 text-muted">Total de cada árbitro{{ lineas.some(l => l.porPorcentaje) ? ', sin contar lo que depende de su porcentaje' : '' }}</span>
                <span>Débitos: <strong class="text-danger">{{ dinero(totales.debitos) }}</strong></span>
                <span>Créditos: <strong class="text-success">{{ dinero(totales.creditos) }}</strong></span>
                <span>Neto: <strong :class="totales.neto > 0 ? 'text-danger' : 'text-success'">{{ dinero(Math.abs(totales.neto)) }} {{ totales.neto > 0 ? 'a pagar' : 'a favor' }}</strong></span>
              </div>
            </div>
          </div>

          <div class="col-12">
            <div class="form-check mb-0">
              <input id="avisar-nuevo" v-model="avisarArbitro" type="checkbox" class="form-check-input shadow-none">
              <label for="avisar-nuevo" class="form-check-label small fw-bold">Avisar al árbitro</label>
              <span class="d-block text-muted small">Le llega una notificación (por mail si no activó los avisos en el celular). Queda como lo dejes hasta que salgas de esta pantalla.</span>
            </div>
          </div>
        </div>
      </form>

      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="submit" form="formManual" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="procesando">
          <span v-if="procesando" class="spinner-border spinner-border-sm me-1"></span>
          {{ procesando ? 'Guardando...' : variosArbitros ? `Guardar para ${formManual.arbitros.length} árbitros` : (lineas.length > 1 ? `Guardar ${lineas.length} movimientos` : 'Crear ajuste') }}
        </button>
      </template>
    </ModalBase>

  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, reactive, computed, onMounted, inject, watch } from 'vue'
import { normalizarTexto } from '@/utils/texto'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import CambiosMesesCerrados from '@/components/panel-admin/tesoreria/movimientos/CambiosMesesCerrados.vue'
import SelectorArbitros from '@/components/SelectorArbitros.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { anchosColumnasExcel, crearPlanillaExcel, descargarLibro, pintarCabeceraExcel } from '@/composables/useExcelPlanilla'
import { api } from '@/api/api'
import { ITEM_DELEGADO_CLUBES, alertasDeAportes, dinero, montoDeItem, nombreMes, plural, porcentaje, tipoDeItem } from '@/utils/aportes'
import { fechaArg } from '@/utils/fechas'
import { hayFiltrosPuestos, pestanasPorEstado } from '@/utils/filtros'
import { hoyISO } from '@/utils/solicitudesInstitucionales'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { useRoute } from 'vue-router'
useHead({ title: 'Movimientos de tesorería | AAAB' })

const COLUMNAS = [
  { clave: 'arbitro', titulo: 'Árbitro' },
  { clave: 'fecha', titulo: 'Fecha' },
  { clave: 'concepto', titulo: 'Concepto' },
  { clave: 'monto', titulo: 'Monto' }
]
const ESTADOS = [
  { clave: 'pendiente', etiqueta: 'Pendientes', uno: 'Pendiente' },
  { clave: 'cerrado', etiqueta: 'Cerrados', uno: 'Cerrado' },
  { clave: 'anulado', etiqueta: 'Anulados', uno: 'Anulado' }
]

const route = useRoute()
const notificar = inject('notificar')
const toast = inject('toast')

const cargando = ref(false)
const generando = ref(false)
const procesando = ref(false)
const movimientos = ref([])

const mesActual = hoyISO().slice(0, 7)
const periodoGenerar = ref(mesActual)

// Se piden los movimientos de un mes. Desde Estado de cuenta (?id_arbitro=) se piden todos los de esa persona
const idArbitro = ref(route.query.id_arbitro || '')
const filtrosVacios = () => ({ arbitro: '', periodo: mesActual, concepto: '', estado: '' })
const filtros = reactive({ ...filtrosVacios(), periodo: idArbitro.value ? '' : mesActual })
const hayFiltros = computed(() => hayFiltrosPuestos(filtros, { periodo: mesActual }))
const alcance = computed(() => {
  if (filtros.periodo) return `Movimientos de ${nombreMes(filtros.periodo)}`
  return idArbitro.value ? 'Movimientos de una persona' : 'Movimientos de todos los meses'
})
const paginaActual = ref(1)
const registrosPorPagina = 20

// ----------------------------------------------------
//  CONCEPTOS (tabla tesoreria_conceptos, vienen del back)
// ----------------------------------------------------
const conceptos = ref([])

// Ítems del Ajuste Manual: los "otros conceptos" que llevan valor
// (los que no tienen subconceptos), menos el Porcentaje de Aporte Global.
const itemsAjusteManual = computed(() => {
  const porOrden = (a, b) => (Number(a.orden) - Number(b.orden)) || (Number(a.id) - Number(b.id))
  const todos = conceptos.value
  const items = []
  todos
    .filter(c => !c.id_padre && c.tipo !== 'partido' && c.clave !== 'porcentaje_aporte')
    .sort(porOrden)
    .forEach(c => {
      const hijos = todos.filter(h => Number(h.id_padre) === Number(c.id)).sort(porOrden)
      if (hijos.length) hijos.forEach(h => items.push({ clave: h.clave, etiqueta: h.etiqueta, grupo: c.etiqueta }))
      else items.push({ clave: c.clave, etiqueta: c.etiqueta, grupo: 'Otros conceptos' })
    })
  return items
})

const etiquetaItem = (clave) => conceptos.value.find(c => c.clave === clave)?.etiqueta || clave

const tiposMovimiento = ref([])

const cargarTiposMovimiento = async () => {
  try {
    const res = await api.get({ entity: 'tesoreria', action: 'obtenerTiposMovimiento', payload: {} })
    if (res.ok) tiposMovimiento.value = Array.isArray(res.payload) ? res.payload : []
  } catch (err) {
    console.error('Error cargando tipos de movimiento:', err)
  }
}

const cargarConceptos = async () => {
  try {
    const res = await api.get({ entity: 'tesoreria', action: 'obtenerConceptos', payload: {} })
    if (res.ok) conceptos.value = Array.isArray(res.payload) ? res.payload : []
  } catch (err) {
    console.error('Error cargando conceptos:', err)
  }
}

const buscados = computed(() => {
  return movimientos.value.filter(m => {
    const matchArbitro = normalizarTexto(m.arbitro).includes(normalizarTexto(filtros.arbitro))
    return matchArbitro && (!filtros.concepto || m.concepto === filtros.concepto)
  }).sort((a, b) => b.id - a.id)
})
const estaEn = (m, estado) => m.estado === estado
const pestanasEstado = computed(() => pestanasPorEstado(ESTADOS, buscados.value, estaEn, filtros.estado, 'Todos'))
const movimientosFiltrados = computed(() => buscados.value.filter(m => !filtros.estado || estaEn(m, filtros.estado)))

const { totalPaginas, paginados: movimientosPaginados } = usePaginacion(movimientosFiltrados, registrosPorPagina, paginaActual)

watch(filtros, () => { paginaActual.value = 1 }, { deep: true })


const limpiarFiltros = () => {
  idArbitro.value = ''
  Object.assign(filtros, filtrosVacios())
}

// Si se cambia de mes antes de que termine, solo vale la última respuesta
const errorCarga = ref(false)
let pedido = 0
const obtenerMovimientos = async () => {
  const esteMio = ++pedido
  cargando.value = true
  errorCarga.value = false
  const payload = {}
  if (filtros.periodo) payload.periodo = filtros.periodo
  if (idArbitro.value) payload.id_arbitro = idArbitro.value
  const res = await api.get({ entity: 'tesoreria', action: 'obtenerMovimientos', payload })
  if (esteMio !== pedido) return
  errorCarga.value = !res.ok
  movimientos.value = res.ok && Array.isArray(res.payload) ? res.payload : []
  cargando.value = false
}
watch(() => [filtros.periodo, idArbitro.value], obtenerMovimientos)

// Lo que quedó sin cobrar en la última generación, para revisarlo antes de cerrar el mes
const periodoGenerado = ref('')
const alertasGeneracion = ref([])
const confirmarGenerar = () => {
  notificar({
    titulo: `¿Calcular los aportes de ${nombreMes(periodoGenerar.value)}?`,
    mensaje: `Se calculan los aportes de los partidos publicados de ese mes y los créditos de viáticos, observaciones aprobadas, reuniones y clases del curso. Los que sigan pendientes se ponen al día: si cambió el árbitro, si alguien rechazó, o si el partido se suspendió o se borró, se anula lo que ya no corresponde. Lo cerrado no se modifica. Se puede repetir las veces que haga falta.`,
    tipo: 'success',
    alConfirmar: generarAportes
  })
}

const generarAportes = async () => {
  generando.value = true
  try {
    const res = await api.post({ entity: 'tesoreria', action: 'generarAportesPeriodo', payload: { periodo: periodoGenerar.value } })
    if (res.ok) {
      periodoGenerado.value = periodoGenerar.value
      alertasGeneracion.value = alertasDeAportes(res.payload)
      if (filtros.periodo === periodoGenerar.value) await obtenerMovimientos()
      else {
        idArbitro.value = ''
        filtros.periodo = periodoGenerar.value
      }
      toast({ titulo: 'Aportes calculados', mensaje: `Generados: ${res.payload.generados} · Actualizados: ${res.payload.actualizados} · Anulados: ${res.payload.anulados} · Sin cambios: ${res.payload.sin_cambios} · Exentos: ${res.payload.exentos}`, tipo: 'success' })
    } else {
      toast({ titulo: 'Error', mensaje: res.message || 'El servidor rechazó la solicitud.', tipo: 'danger' })
    }
  } catch {
    toast({ titulo: 'Error', mensaje: 'Fallo de conexión.', tipo: 'danger' })
  } finally {
    generando.value = false
  }
}

const mostrarModalManual = ref(false)
// Vale para crear, editar y anular ajustes. No se reinicia al abrir cada ventana, para cargar varios seguidos sin avisar
const avisarArbitro = ref(true)
const textoAviso = (varios = false) => {
  if (varios) return avisarArbitro.value ? 'Se les avisa por notificación, o por mail a quien no la tiene activada.' : 'No se les avisa.'
  return avisarArbitro.value ? 'Se le avisa al árbitro por notificación, o por mail si no la tiene activada.' : 'No se le avisa al árbitro.'
}

// Árbitros ([{ id, nombre }]) y fecha: valen para todos los movimientos de la lista
const formManualBase = () => ({ arbitros: [], fecha: hoyISO() })
const formManual = reactive(formManualBase())
const variosArbitros = computed(() => formManual.arbitros.length > 1)

// Movimiento que se está armando. opcion: 'debito' | 'credito' | 'item' (el ítem va como crédito, salvo el delegado de clubes)
// En ítems, monto es el valor unitario y cantidad cuántas veces se carga (ej: 6 viáticos)
const lineaBase = () => ({ opcion: 'debito', item: '', cantidad: 1, monto: null, descripcion: '' })
const linea = reactive(lineaBase())

// Movimientos agregados a la lista, listos para guardar
const lineas = ref([])
let uidLinea = 0
const { hayCambios: hayCambiosManual } = useCambiosSinGuardar(() => ({ formManual, linea, lineas: lineas.value }), mostrarModalManual)

const totales = computed(() => {
  const debitos = lineas.value.filter(l => l.tipo === 'debito' && !l.porPorcentaje).reduce((t, l) => t + Number(l.monto), 0)
  const creditos = lineas.value.filter(l => l.tipo === 'credito').reduce((t, l) => t + Number(l.monto), 0)
  return { debitos, creditos, neto: debitos - creditos }
})

// Cantidad válida (entero de 1 a 999); solo aplica a ítems
const cantidadLinea = computed(() => (linea.opcion === 'item' ? Number(linea.cantidad) : 1))
const totalLinea = computed(() => {
  const total = Number(linea.monto) * cantidadLinea.value
  return Number.isFinite(total) && total > 0 ? Math.round(total * 100) / 100 : 0
})

// Valida la línea en armado; devuelve un mensaje de error o null
const errorLinea = () => {
  if (linea.opcion === 'item' && !linea.item) return 'Elegí un concepto.'
  if (linea.opcion === 'item') {
    const cant = Number(linea.cantidad)
    if (!Number.isInteger(cant) || cant < 1 || cant > 999) return 'La cantidad tiene que ser un número entero entre 1 y 999.'
  }
  if (!(Number(linea.monto) > 0)) return 'Ingresá un monto mayor a 0.'
  return null
}
const lineaVacia = () => !linea.item && !linea.monto && !linea.descripcion.trim()

const agregarLinea = () => {
  const error = errorLinea()
  if (error) {
    toast({ titulo: 'Falta completar', mensaje: error, tipo: 'danger' })
    return false
  }
  const esItem = linea.opcion === 'item'
  const cantidad = esItem ? Number(linea.cantidad) : 1
  lineas.value.push({
    uid: ++uidLinea,
    tipo: esItem ? tipoDeItem(linea.item) : linea.opcion,
    item: esItem ? linea.item : null,
    cantidad,
    unitario: Number(linea.monto),
    monto: totalLinea.value,          // total = cantidad x valor unitario
    descripcion: linea.descripcion.trim(),
    porPorcentaje: variosArbitros.value && linea.item === ITEM_DELEGADO_CLUBES,
  })
  // Deja el mismo tipo elegido para cargar el siguiente más rápido
  Object.assign(linea, { ...lineaBase(), opcion: linea.opcion })
  return true
}

const quitarLinea = (i) => lineas.value.splice(i, 1)

// ----------------------------------------------------
//  ÍTEMS (otros conceptos, sin Porcentaje de Aporte)
// ----------------------------------------------------
const valoresVigentes = ref([])
const cargandoValores = ref(false)

const itemsAgrupados = computed(() => {
  const grupos = []
  itemsAjusteManual.value.forEach(i => {
    let g = grupos.find(x => x.grupo === i.grupo)
    if (!g) grupos.push(g = { grupo: i.grupo, items: [] })
    g.items.push(i)
  })
  return grupos
})

const valorDeItem = (clave) => {
  const registro = valoresVigentes.value.find(v => v.concepto === clave && Number(v.id_categoria || 0) === 0)
  return registro && registro.valor !== null ? Number(registro.valor) : null
}

// Los valores que rigen en la fecha del ajuste
const cargarValoresVigentes = async (fecha) => {
  cargandoValores.value = true
  try {
    const res = await api.get({ entity: 'tesoreria', action: 'obtenerValoresVigentes', payload: { fecha } })
    if (res.ok) valoresVigentes.value = Array.isArray(res.payload) ? res.payload : []
  } catch (err) {
    console.error('Error cargando valores vigentes:', err)
  } finally {
    cargandoValores.value = false
  }
}

const elegirOpcion = (opcion) => {
  if (linea.opcion === opcion) return
  const veniaDeItem = linea.opcion === 'item'
  linea.opcion = opcion
  // Al entrar o salir de Ítem se limpia el ítem, la cantidad y el monto; entre Débito y Crédito el monto se mantiene
  if (opcion === 'item' || veniaDeItem) {
    linea.item = ''
    linea.cantidad = 1
    linea.monto = null
  }
}

const alElegirItem = () => {
  linea.monto = montoLinea(linea.item)
}

// Porcentaje de la persona del ajuste en esa fecha (con su recargo): hace falta para el delegado de clubes
const porcentajePersona = ref(null)
let pedidoPorcentaje = 0
const cargarPorcentaje = async (id, fecha) => {
  const esteMio = ++pedidoPorcentaje
  porcentajePersona.value = null
  if (!id) return
  const res = await api.get({ entity: 'tesoreria', action: 'obtenerPorcentajeArbitro', payload: { id_arbitro: id, fecha } })
  if (esteMio === pedidoPorcentaje && res.ok) porcentajePersona.value = res.payload.porcentaje === null ? null : Number(res.payload.porcentaje)
}
const montoItem = (clave) => montoDeItem(clave, valorDeItem(clave), porcentajePersona.value)
// Con varios árbitros, el delegado de clubes va por el valor entero y el servidor le aplica a cada uno su porcentaje
const montoLinea = (clave) => (variosArbitros.value ? valorDeItem(clave) : montoItem(clave))
const detalleItem = (clave) => {
  if (clave !== ITEM_DELEGADO_CLUBES) return 'Queda a favor del árbitro (crédito).'
  if (porcentajePersona.value === null || valorDeItem(clave) === null) return 'Es un débito: su porcentaje de aporte sobre el valor del concepto. Elegí al árbitro y revisá que los dos estén cargados para esa fecha.'
  return `Es un débito: ${porcentaje(porcentajePersona.value)} de ${dinero(valorDeItem(clave))}, igual que un árbitro.`
}

const abrirModalManual = () => {
  Object.assign(formManual, formManualBase())
  Object.assign(linea, lineaBase())
  lineas.value = []
  porcentajePersona.value = null
  mostrarModalManual.value = true
  // siempre frescos, por si se creó un concepto o se editó algún valor
  cargarConceptos()
  cargarValoresVigentes(formManual.fecha)
}

// Si cambian las personas o la fecha, lo que depende del porcentaje se vuelve a calcular
watch(() => [formManual.arbitros.map(a => a.id).join(), formManual.fecha], async ([, fecha], [, fechaAntes]) => {
  if (!mostrarModalManual.value) return
  // Hasta tener el monto nuevo no queda el anterior, que era para otras personas
  if (linea.item === ITEM_DELEGADO_CLUBES) linea.monto = null
  const id = formManual.arbitros.length === 1 ? formManual.arbitros[0].id : null
  await Promise.all([cargarPorcentaje(id, fecha), fecha !== fechaAntes && cargarValoresVigentes(fecha)])
  if (linea.item && (fecha !== fechaAntes || linea.item === ITEM_DELEGADO_CLUBES)) linea.monto = montoLinea(linea.item)
  const unitario = montoLinea(ITEM_DELEGADO_CLUBES)
  if (unitario === null) return
  lineas.value.filter(l => l.item === ITEM_DELEGADO_CLUBES).forEach(l => {
    l.unitario = unitario
    l.monto = Math.round(unitario * l.cantidad * 100) / 100
    l.porPorcentaje = variosArbitros.value
  })
})

const mostrarModalEditar = ref(false)
const formEditar = reactive({ id: null, arbitro: '', opcion: 'debito', item: '', monto: null, fecha: '', descripcion: '' })
const { hayCambios: hayCambiosEditar } = useCambiosSinGuardar(formEditar, mostrarModalEditar)

const abrirModalEditarManual = (m) => {
  Object.assign(formEditar, {
    id: m.id,
    arbitro: m.arbitro,
    opcion: m.item ? 'item' : m.tipo,
    item: m.item || '',
    monto: Number(m.monto),
    fecha: String(m.fecha_generacion).slice(0, 10),
    descripcion: m.descripcion || '',
  })
  mostrarModalEditar.value = true
  cargarPorcentaje(m.id_arbitro, formEditar.fecha)
  cargarConceptos()
  cargarValoresVigentes(formEditar.fecha)
}

const elegirOpcionEditar = (opcion) => {
  if (formEditar.opcion === opcion) return
  const veniaDeItem = formEditar.opcion === 'item'
  formEditar.opcion = opcion
  if (opcion === 'item' || veniaDeItem) formEditar.item = ''
}

const confirmarEditarManual = () => {
  if (formEditar.opcion === 'item' && !formEditar.item) {
    toast({ titulo: 'Falta completar', mensaje: 'Elegí un concepto.', tipo: 'danger' })
    return
  }
  if (!(Number(formEditar.monto) > 0)) {
    toast({ titulo: 'Falta completar', mensaje: 'Ingresá un monto mayor a 0.', tipo: 'danger' })
    return
  }
  notificar({
    titulo: '¿Guardar cambios?',
    mensaje: `Se actualizará el ajuste manual de ${formEditar.arbitro}. ${textoAviso()}`,
    tipo: 'success',
    alConfirmar: guardarEdicionManual
  })
}

const guardarEdicionManual = async () => {
  procesando.value = true
  try {
    const esItem = formEditar.opcion === 'item'
    const res = await api.post({
      entity: 'tesoreria',
      action: 'editarMovimientoManual',
      payload: {
        id: formEditar.id,
        tipo: esItem ? tipoDeItem(formEditar.item) : formEditar.opcion,
        item: esItem ? formEditar.item : null,
        monto: Number(formEditar.monto),
        fecha: formEditar.fecha,
        descripcion: formEditar.descripcion.trim() || null,
        notificar: avisarArbitro.value,
      }
    })
    if (res.ok && res.payload?.success !== false) {
      mostrarModalEditar.value = false
      await obtenerMovimientos()
      toast({ titulo: 'Éxito', mensaje: 'El ajuste manual se actualizó correctamente.', tipo: 'success' })
    } else {
      toast({ titulo: 'Error', mensaje: res.payload?.message || res.message || 'El servidor rechazó la solicitud.', tipo: 'danger' })
    }
  } catch {
    toast({ titulo: 'Error', mensaje: 'Fallo de conexión.', tipo: 'danger' })
  } finally {
    procesando.value = false
  }
}

const confirmarGuardarManual = () => {
  if (!formManual.arbitros.length) {
    toast({ titulo: 'Falta completar', mensaje: 'Elegí al menos un árbitro.', tipo: 'danger' })
    return
  }
  // Si quedó un movimiento armado sin agregar, se suma a la lista
  if (!lineaVacia() && !agregarLinea()) return
  if (!lineas.value.length) {
    toast({ titulo: 'Lista vacía', mensaje: 'Agregá al menos un movimiento.', tipo: 'danger' })
    return
  }
  const cant = lineas.value.length
  const personas = formManual.arbitros.length
  notificar({
    titulo: personas > 1 ? `¿Guardar para ${personas} árbitros?` : cant > 1 ? `¿Guardar ${cant} movimientos?` : '¿Crear ajuste manual?',
    mensaje: `Se registrará${cant > 1 ? `n los ${cant} movimientos` : ' el movimiento'}${personas > 1 ? ' a cada uno' : ''}. ${textoAviso(personas > 1)}`,
    tipo: 'success',
    alConfirmar: guardarManual
  })
}

// Si se cargó más de una unidad, el detalle queda en la descripción: "6 x $ 15.000,00 · texto"
const descripcionConCantidad = (l) => {
  const partes = []
  if (l.cantidad > 1) partes.push(l.porPorcentaje ? `${l.cantidad} delegaciones` : `${l.cantidad} x ${dinero(l.unitario)}`)
  if (l.descripcion) partes.push(l.descripcion)
  return partes.length ? partes.join(' · ').slice(0, 255) : null
}

const guardarManual = async () => {
  procesando.value = true
  try {
    const payload = {
      id_arbitros: formManual.arbitros.map(a => a.id),
      fecha: formManual.fecha,
      notificar: avisarArbitro.value,
      movimientos: lineas.value.map(l => ({
        tipo: l.tipo,
        monto: l.monto,
        descripcion: descripcionConCantidad(l),
        item: l.item,
        por_porcentaje: l.porPorcentaje,
      })),
    }
    const cant = lineas.value.length
    const varios = variosArbitros.value
    const res = await api.post({ entity: 'tesoreria', action: 'crearMovimientosManuales', payload })
    if (res.ok && res.payload?.success !== false) {
      mostrarModalManual.value = false
      await obtenerMovimientos()
      toast({
        titulo: 'Éxito',
        mensaje: varios ? `Se cargó a ${plural(res.payload?.personas, 'árbitro', 'árbitros')}.` : cant > 1 ? `Se guardaron ${cant} movimientos.` : 'El ajuste manual se creó correctamente.',
        tipo: 'success'
      })
    } else {
      toast({ titulo: 'Error', mensaje: res.payload?.message || res.message || 'El servidor rechazó la solicitud.', tipo: 'danger' })
    }
  } catch {
    toast({ titulo: 'Error', mensaje: 'Fallo de conexión.', tipo: 'danger' })
  } finally {
    procesando.value = false
  }
}

const confirmarAnular = (m) => {
  const esRecargo = m.concepto === 'recargo_atraso' // de un recargo siempre se avisa
  notificar({
    titulo: esRecargo ? '¿Anular el recargo?' : '¿Anular el ajuste?',
    mensaje: `Se anulará el ${esRecargo ? 'recargo por atraso' : 'ajuste manual'} de ${m.arbitro} por ${dinero(m.monto)}.${esRecargo ? '' : ` ${textoAviso()}`}`,
    tipo: 'danger',
    alConfirmar: () => anular(m.id, esRecargo || avisarArbitro.value)
  })
}

const anular = async (id, avisar) => {
  const res = await api.post({ entity: 'tesoreria', action: 'anularMovimientoManual', payload: { id, notificar: avisar } })
  if (res.ok && res.payload?.success !== false) {
    obtenerMovimientos()
    toast({ titulo: 'Anulado', mensaje: 'El movimiento fue anulado.', tipo: 'success' })
  } else {
    toast({ titulo: 'Error', mensaje: res.payload?.mensaje || 'No pudo anularse el movimiento.', tipo: 'danger' })
  }
}

const exportarExcel = async (formato) => {
  const { libro, hoja } = await crearPlanillaExcel('Movimientos')
  hoja.addRow(['Árbitro', 'Fecha', 'Concepto', 'Tipo', 'Monto', 'Estado', 'Descripción'])
  movimientosFiltrados.value.forEach(m => hoja.addRow([
    m.arbitro,
    fechaArg(m.fecha_generacion),
    m.concepto_etiqueta + (m.partido_categoria ? ` (${m.partido_categoria})` : ''),
    m.tipo === 'debito' ? 'Débito' : 'Crédito',
    Number(m.monto),
    ESTADOS.find(e => e.clave === m.estado)?.uno || m.estado,
    m.descripcion || ''
  ]))
  anchosColumnasExcel(hoja, [36, 14, 44, 12, 16, 14, 40])
  hoja.getColumn(5).numFmt = '#,##0.00'
  pintarCabeceraExcel(hoja, 30)
  await descargarLibro(libro, `movimientos_aportes${filtros.periodo ? `_${filtros.periodo}` : ''}.xlsx`, formato)
}

onMounted(() => {
  obtenerMovimientos()
  cargarConceptos() // para mostrar el nombre del ítem en la tabla
  cargarTiposMovimiento()
})

// Color del estado del movimiento: cerrado = confirmado (verde)
const claseEstadoMovimiento = (estado) => (estado === 'cerrado' ? 'estado-verde' : 'estado-' + estado)
</script>

<style scoped>
.campo-calcular { min-width: 0; }
.campo-mes { flex: 0 1 auto; width: auto; }
</style>
