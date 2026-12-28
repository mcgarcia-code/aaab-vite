<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Cuánto se cobra y se paga por cada concepto</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarTodo" />
            <BotonHerramienta tipo="enlace" texto="Cargar período" icono="bi-calendar3" :disabled="cargando || !filas.length" @click="mostrarPeriodo = true" />
            <BotonHerramienta tipo="nuevo" texto="Nuevo concepto" icono="bi-plus-circle" @click="abrirModalNuevo" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando valores" />

          <template v-else>
            <PestanasSeccion v-model="tipo" :pestanas="TIPOS" llenar class="mb-3" />
            <div class="barra-filtros mb-3">
              <input v-model="filtros.texto" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por concepto o categoría" aria-label="Buscar por concepto o categoría">
              <select v-model="filtros.estado" class="form-select campo-filtro shadow-none" aria-label="Filtrar por estado">
                <option value="">Todos los estados</option>
                <option value="definido">Con valor</option>
                <option value="sin_definir">Sin valor</option>
                <option value="exenta">Exentas</option>
              </select>
            </div>

            <EstadoVacio v-if="!filasFiltradas.length" :error="errorCarga" icono="bi-cash-coin" :titulo="hayFiltros ? 'No hay conceptos con esos filtros' : 'Todavía no hay conceptos cargados'" @reintentar="cargarTodo" />

            <ul v-else class="list-unstyled d-flex flex-column gap-2 mb-0">
              <li v-for="f in filasFiltradas" :key="f.key" class="border rounded-3 bg-white overflow-hidden">
                <FilaValor v-if="!f.esGrupo" :fila="f" @editar="abrirModalEditar" @historial="abrirModalHistorial">
                  <template #mas><AccionesConcepto :fila="f" @sub="abrirModalSub" @renombrar="abrirModalRenombrar" @eliminar="confirmarEliminarConcepto" /></template>
                </FilaValor>

                <!-- Grupo: división o concepto con subconceptos -->
                <template v-else>
                  <div class="d-flex flex-wrap align-items-center gap-2 pe-3">
                    <button type="button" class="btn border-0 text-start d-flex align-items-center gap-2 cabecera-grupo px-3 py-2 rounded-0" :aria-expanded="estaExpandido(f)" @click="toggleGrupo(f)">
                      <i class="bi" :class="estaExpandido(f) ? 'bi-chevron-up' : 'bi-chevron-down'" aria-hidden="true"></i>
                      <span class="min-w-0">
                        <span class="fw-bold d-block text-break">{{ f.etiqueta }}</span>
                        <span class="small text-muted">{{ f.tipo === 'partido' ? plural(f.hijos.length, 'categoría', 'categorías') : plural(f.hijos.length, 'ítem', 'ítems') }}</span>
                      </span>
                    </button>
                    <span v-if="f.definidos < f.hijos.length" class="estado-pill estado-ambar flex-shrink-0">{{ f.hijos.length - f.definidos }} sin valor</span>
                    <div v-if="f.editable" class="acciones-grupo d-flex gap-2">
                      <AccionesConcepto :fila="f" @sub="abrirModalSub" @renombrar="abrirModalRenombrar" @eliminar="confirmarEliminarConcepto" />
                    </div>
                  </div>
                  <div v-if="estaExpandido(f)" class="border-top bg-body-tertiary">
                    <FilaValor v-for="h in f.hijosVisibles" :key="h.key" :fila="h" class="fila-hijo" @editar="abrirModalEditar" @historial="abrirModalHistorial">
                      <template #mas><AccionesConcepto :fila="h" @sub="abrirModalSub" @renombrar="abrirModalRenombrar" @eliminar="confirmarEliminarConcepto" /></template>
                    </FilaValor>
                  </div>
                </template>
              </li>
            </ul>
          </template>
        </div>
      </div>
    </div>

    <!-- MODAL EDITAR -->
    <ModalBase :show="mostrarModalEditar" :hay-cambios="hayCambiosEditar" @close="mostrarModalEditar = false" icono="edit" colorIcono="bg-danger-subtle text-danger" maxWidth="500px">
      <template #header>
        <div class="text-center">
          <span class="fw-bold fs-5">Editar valor</span>
        </div>
      </template>

      <form id="formValor" @submit.prevent="confirmarGuardado" class="d-flex flex-column gap-4 text-start">

        <!-- CONCEPTO -->
        <div>
          <label class="form-label fw-bold small mb-2">Concepto</label>
          <div class="bg-light border rounded p-2 small fw-bold text-dark">{{ formEdicion.etiqueta }}</div>
        </div>

        <!-- EXENTA (solo valor de partido) -->
        <div v-if="formEdicion.concepto === 'valor_partido'">
          <div class="form-check border-bottom pb-2">
            <input class="form-check-input shadow-none" type="checkbox" v-model="formEdicion.exento" id="checkExento">
            <label class="form-check-label small fw-bold text-danger cursor-pointer" for="checkExento">
              Categoría exenta de aporte
            </label>
          </div>
          <span class="text-muted texto-075">No genera débito de arbitraje.</span>
        </div>

        <!-- VALOR -->
        <div v-if="!(formEdicion.concepto === 'valor_partido' && formEdicion.exento)">
          <label class="form-label fw-bold small mb-2">
            {{ formEdicion.concepto === 'porcentaje_aporte' ? 'Porcentaje (%)' : 'Monto ($)' }} <span class="text-danger">*</span>
          </label>
          <input :aria-label="formEdicion.concepto === 'porcentaje_aporte' ? 'Porcentaje (%)' : 'Monto ($)'" v-model.number="formEdicion.valor" type="number" step="0.01" min="0" class="form-control form-control-sm shadow-none" required>
        </div>

        <!-- QUÉ SE HACE CON EL VALOR ACTUAL -->
        <fieldset v-if="valorActual">
          <legend class="form-label fw-bold small mb-2">¿Qué querés hacer?</legend>
          <div class="d-flex flex-column flex-sm-row gap-2">
            <button v-for="m in MODOS" :key="m.clave" type="button" class="btn btn-sm flex-fill" :class="formEdicion.modo === m.clave ? 'btn-danger text-white shadow-sm' : 'btn-light border'"
                    :aria-pressed="formEdicion.modo === m.clave" @click="elegirModo(m.clave)">{{ m.etiqueta }}</button>
          </div>
          <span class="text-muted texto-075 d-block mt-1">{{ MODOS.find(m => m.clave === formEdicion.modo).ayuda }}</span>
        </fieldset>

        <!-- VIGENCIA -->
        <div class="row g-3">
          <div class="col-6">
            <label for="valor-desde" class="form-label fw-bold small mb-2">Rige desde <span class="text-danger">*</span></label>
            <input id="valor-desde" v-model="formEdicion.desde" type="date" class="form-control form-control-sm shadow-none" required>
          </div>
          <div class="col-6">
            <label for="valor-hasta" class="form-label fw-bold small mb-2">Hasta</label>
            <input id="valor-hasta" v-model="formEdicion.hasta" type="date" class="form-control form-control-sm shadow-none" :min="formEdicion.desde || undefined">
          </div>
          <div class="col-12 mt-2">
            <p v-for="a in avisosEdicion" :key="a" class="text-muted texto-075 mb-1">{{ a }}</p>
          </div>
        </div>
      </form>

      <template #footer="{ cerrar }">
        <div class="d-flex flex-column flex-sm-row gap-2 justify-content-center w-100">
          <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 w-sm-auto">Cancelar</button>
          <button type="submit" form="formValor" :disabled="procesando" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100 w-sm-auto d-flex align-items-center justify-content-center gap-2">
            <span v-if="procesando" class="spinner-border spinner-border-sm"></span>
            {{ procesando ? 'Guardando...' : 'Guardar valor' }}
          </button>
        </div>
      </template>
    </ModalBase>

    <!-- MODAL NUEVO CONCEPTO -->
    <ModalBase :show="mostrarModalNuevo" :hay-cambios="hayCambiosNuevo" @close="mostrarModalNuevo = false" icono="add_circle" colorIcono="bg-success-subtle text-success" maxWidth="600px">
      <template #header>
        <div class="text-center">
          <span class="fw-bold fs-5">Nuevo concepto</span>
        </div>
      </template>

      <form id="formNuevoConcepto" @submit.prevent="confirmarNuevoConcepto" class="d-flex flex-column gap-4 text-start">

        <!-- CONCEPTO -->
        <div>
          <label class="form-label fw-bold small mb-2">
            Concepto <span class="text-danger">*</span>
          </label>
          <input aria-label="Concepto" v-model="formNuevo.etiqueta" type="text" maxlength="120" class="form-control form-control-sm shadow-none" placeholder="Ej: Designaciones" required>
        </div>

        <!-- TIPO -->
        <div>
          <label class="form-label fw-bold small mb-2">Tipo</label>
          <div class="d-flex flex-column flex-sm-row gap-2">
            <button type="button" class="btn btn-sm flex-fill"
                    :class="formNuevo.tipo === 'fijo' ? 'btn-danger text-white shadow-sm' : 'btn-light border'"
                    @click="formNuevo.tipo = 'fijo'">
              Otro concepto
            </button>
            <button type="button" class="btn btn-sm flex-fill"
                    :class="formNuevo.tipo === 'partido' ? 'btn-danger text-white shadow-sm' : 'btn-light border'"
                    @click="formNuevo.tipo = 'partido'">
              Valor de partido
            </button>
          </div>
        </div>

        <!-- ¿TIENE SUBCONCEPTOS? -->
        <div>
          <div class="form-check border-bottom pb-2">
            <input class="form-check-input shadow-none" type="checkbox" v-model="formNuevo.conSubconceptos" id="checkSubconceptos">
            <label class="form-check-label small fw-bold text-danger cursor-pointer" for="checkSubconceptos">
              Tiene subconceptos
            </label>
          </div>
          <span class="text-muted texto-075">
            Ej: "Designaciones" con "Designación Liga de Honor" y "Designadora General". Cada subconcepto lleva su propio valor.
          </span>
        </div>

        <!-- SIN SUBCONCEPTOS: VALOR DEL CONCEPTO -->
        <div v-if="!formNuevo.conSubconceptos">
          <label class="form-label fw-bold small mb-2">Valor ($)</label>
          <input aria-label="Valor ($)" v-model.number="formNuevo.valor" type="number" step="0.01" min="0" class="form-control form-control-sm shadow-none" placeholder="Opcional">
          <span class="text-muted texto-075">Si lo dejás vacío, queda "Sin definir" y lo cargás después con Editar.</span>
        </div>

        <!-- CON SUBCONCEPTOS: LISTA -->
        <div v-else>
          <label class="form-label fw-bold small mb-2">
            Subconceptos <span class="text-danger">*</span>
          </label>

          <div class="d-flex flex-column gap-2">
            <div v-for="(sub, i) in formNuevo.subconceptos" :key="sub.uid" class="d-flex gap-2 align-items-start bg-light border rounded p-2">
              <i class="bi bi-arrow-return-right text-muted mt-1 texto-16px"></i>
              <div class="flex-grow-1">
                <input :aria-label="'Subconcepto ' + (i + 1)" v-model="sub.etiqueta" type="text" maxlength="120" class="form-control form-control-sm shadow-none mb-1" :placeholder="'Subconcepto ' + (i + 1)" required>
                <input aria-label="Valor ($) — opcional" v-model.number="sub.valor" type="number" step="0.01" min="0" class="form-control form-control-sm shadow-none" placeholder="Valor ($) — opcional">
              </div>
              <button type="button" @click="quitarSubconcepto(i)" :disabled="formNuevo.subconceptos.length === 1"
                      class="btn btn-light btn-sm border shadow-sm rounded p-1 text-danger" title="Quitar">
                <i class="bi bi-trash texto-16px"></i>
              </button>
            </div>
          </div>

          <button type="button" @click="agregarSubconcepto" class="btn btn-sm btn-outline-danger fw-bold mt-2 d-flex align-items-center gap-1">
            <i class="bi bi-plus-lg texto-16px"></i> Agregar subconcepto
          </button>
        </div>
      </form>

      <template #footer="{ cerrar }">
        <div class="d-flex flex-column flex-sm-row gap-2 justify-content-center w-100">
          <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 w-sm-auto">Cancelar</button>
          <button type="submit" form="formNuevoConcepto" :disabled="guardandoConcepto" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100 w-sm-auto d-flex align-items-center justify-content-center gap-2">
            <span v-if="guardandoConcepto" class="spinner-border spinner-border-sm"></span>
            {{ guardandoConcepto ? 'Guardando...' : 'Crear concepto' }}
          </button>
        </div>
      </template>
    </ModalBase>

    <!-- MODAL AGREGAR SUBCONCEPTOS -->
    <ModalBase :show="mostrarModalSub" :hay-cambios="hayCambiosSub" @close="mostrarModalSub = false" icono="playlist_add" colorIcono="bg-success-subtle text-success" maxWidth="600px">
      <template #header>
        <div class="text-center">
          <span class="fw-bold fs-5">Agregar subconceptos</span>
          <div class="text-muted small">{{ formSub.etiqueta }}</div>
        </div>
      </template>

      <form id="formSubconceptos" @submit.prevent="confirmarAgregarSub" class="d-flex flex-column gap-2 text-start">
        <label class="form-label fw-bold small mb-0">
          Subconceptos <span class="text-danger">*</span>
        </label>
        <div v-if="formSub.cierraValor" class="alert alert-warning py-2 small mb-1">
          Este concepto tiene un valor definido. Al pasar a tener subconceptos, su valor vigente queda cerrado y cada subconcepto lleva el suyo.
        </div>

        <div class="d-flex flex-column gap-2">
          <div v-for="(sub, i) in formSub.subconceptos" :key="sub.uid" class="d-flex gap-2 align-items-start bg-light border rounded p-2">
            <i class="bi bi-arrow-return-right text-muted mt-1 texto-16px"></i>
            <div class="flex-grow-1">
              <input :aria-label="'Subconcepto ' + (i + 1)" v-model="sub.etiqueta" type="text" maxlength="120" class="form-control form-control-sm shadow-none mb-1" :placeholder="'Subconcepto ' + (i + 1)" required>
              <input aria-label="Valor ($) — opcional" v-model.number="sub.valor" type="number" step="0.01" min="0" class="form-control form-control-sm shadow-none" placeholder="Valor ($) — opcional">
            </div>
            <button type="button" @click="formSub.subconceptos.splice(i, 1)" :disabled="formSub.subconceptos.length === 1"
                    class="btn btn-light btn-sm border shadow-sm rounded p-1 text-danger" title="Quitar">
              <i class="bi bi-trash texto-16px"></i>
            </button>
          </div>
        </div>

        <button type="button" @click="formSub.subconceptos.push(subVacio())" class="btn btn-sm btn-outline-danger fw-bold mt-1 align-self-start d-flex align-items-center gap-1">
          <i class="bi bi-plus-lg texto-16px"></i> Agregar subconcepto
        </button>
      </form>

      <template #footer="{ cerrar }">
        <div class="d-flex flex-column flex-sm-row gap-2 justify-content-center w-100">
          <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 w-sm-auto">Cancelar</button>
          <button type="submit" form="formSubconceptos" :disabled="procesando" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100 w-sm-auto d-flex align-items-center justify-content-center gap-2">
            <span v-if="procesando" class="spinner-border spinner-border-sm"></span>
            {{ procesando ? 'Guardando...' : 'Agregar' }}
          </button>
        </div>
      </template>
    </ModalBase>

    <!-- MODAL RENOMBRAR CONCEPTO -->
    <ModalBase :show="mostrarModalRenombrar" @close="mostrarModalRenombrar = false" icono="drive_file_rename_outline" colorIcono="bg-danger-subtle text-danger" maxWidth="500px">
      <template #header>
        <div class="text-center">
          <span class="fw-bold fs-5">Cambiar el nombre</span>
        </div>
      </template>

      <form id="formRenombrar" @submit.prevent="guardarRenombrado" class="d-flex flex-column gap-2 text-start">
        <label class="form-label fw-bold small mb-0">
          Nombre <span class="text-danger">*</span>
        </label>
        <input aria-label="Nombre" v-model="formRenombrar.etiqueta" type="text" maxlength="120" class="form-control form-control-sm shadow-none" required>
      </form>

      <template #footer>
        <div class="d-flex flex-column flex-sm-row gap-2 justify-content-center w-100">
          <button type="button" @click="mostrarModalRenombrar = false" class="btn btn-light rounded-pill px-4 fw-bold border w-100 w-sm-auto">Cancelar</button>
          <button type="submit" form="formRenombrar" :disabled="procesando" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100 w-sm-auto d-flex align-items-center justify-content-center gap-2">
            <span v-if="procesando" class="spinner-border spinner-border-sm"></span>
            {{ procesando ? 'Guardando...' : 'Guardar nombre' }}
          </button>
        </div>
      </template>
    </ModalBase>

    <!-- MODAL HISTORIAL -->
    <ModalBase :show="mostrarModalHistorial" @close="mostrarModalHistorial = false" icono="history" colorIcono="bg-warning-subtle text-warning-emphasis" maxWidth="600px">
      <template #header>
        <div class="text-center">
          <span class="fw-bold fs-5">Historial</span>
          <div class="text-muted small">{{ historialEtiqueta }}</div>
        </div>
      </template>

      <EstadoCargando v-if="cargandoHistorial" texto="Cargando historial" />
      <EstadoVacio v-else-if="historial.length === 0" icono="bi-inbox" titulo="Sin registros previos" />
      <ul v-else class="list-unstyled border rounded-3 mb-0">
        <li v-for="h in historial" :key="h.id" class="fila-historial d-flex justify-content-between align-items-center gap-3 px-3 py-2">
          <div>
            <strong>{{ textoHistorial(h) }}</strong>
            <div class="small text-muted">{{ h.situacion === 'reemplazado' ? `Era desde el ${fechaArg(h.fecha_desde)}, no llegó a regir o se corrigió` : `Rige ${textoVigencia(h.fecha_desde, h.fecha_hasta)}` }}</div>
          </div>
          <div class="d-flex flex-column flex-sm-row align-items-end align-items-sm-center gap-2 flex-shrink-0">
            <span class="estado-pill" :class="SITUACIONES[h.situacion]?.clase">{{ SITUACIONES[h.situacion]?.texto }}</span>
            <button v-if="h.situacion === 'programado'" type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" :disabled="procesando" @click="confirmarQuitar(h)">Quitar</button>
          </div>
        </li>
      </ul>

      <template #footer>
        <div class="d-flex justify-content-center w-100">
          <button @click="mostrarModalHistorial = false" class="btn btn-light rounded-pill px-4 fw-bold border w-100 w-sm-auto">Cerrar</button>
        </div>
      </template>
    </ModalBase>

    <ModalPeriodoValores :show="mostrarPeriodo" :filas="filas" @close="mostrarPeriodo = false" @guardado="alGuardarPeriodo" />
  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, reactive, computed, onMounted, inject } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import FilaValor from '@/components/panel-admin/tesoreria/valores/FilaValor.vue'
import AccionesConcepto from '@/components/panel-admin/tesoreria/valores/AccionesConcepto.vue'
import ModalPeriodoValores from '@/components/panel-admin/tesoreria/valores/ModalPeriodoValores.vue'
import { dinero, plural, porcentaje } from '@/utils/aportes'
import { fechaArg } from '@/utils/fechas'
import { hayFiltrosPuestos } from '@/utils/filtros'
import { hoyISO } from '@/utils/solicitudesInstitucionales'
import { normalizarTexto } from '@/utils/texto'
import { avisosDeCambio, avisosDeCorreccion, errorCambio, errorVigencia, textoVigencia } from '@/utils/vigencias'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'

useHead({
  title: 'Valores y porcentaje de aporte | AAAB',
  meta: [{ name: 'description', content: 'Gestión de valores y porcentaje de aporte de la AAAB.' }],
})

// Sistemas globales (mismos que usa toda la web)
const notificar = inject('notificar')
const toast = inject('toast')

const mostrarToast = (mensaje, tipo = 'success') => {
  toast({
    titulo: tipo === 'danger' ? 'Error' : 'Éxito',
    mensaje,
    tipo
  })
}

// ====================================================
//  ESTADO
// ====================================================
const cargando = ref(false)
const procesando = ref(false)
const cargandoHistorial = ref(false)

const categorias = ref([])
const valoresVigentes = ref([])
const conceptos = ref([]) // tabla tesoreria_conceptos (viene del back)

// ----------------------------------------------------
//  FILTROS
// ----------------------------------------------------
const TIPOS = [
  { clave: 'partido', etiqueta: 'Partidos', icono: 'bi-trophy' },
  { clave: 'fijo', etiqueta: 'Otros conceptos', icono: 'bi-tags' }
]
const tipo = ref('partido')
const filtrosVacios = () => ({ texto: '', estado: '' })
const filtros = reactive(filtrosVacios())
const limpiarFiltros = () => Object.assign(filtros, filtrosVacios())
const hayFiltros = computed(() => hayFiltrosPuestos(filtros))

// ====================================================
//  HELPERS
// ====================================================
function buscarRegistro(concepto, idCategoria) {
  return valoresVigentes.value.find(v => v.concepto === concepto && Number(v.id_categoria) === Number(idCategoria || 0)) || null
}

const textoHistorial = (h) => {
  if (h.concepto === 'valor_partido' && Number(h.exento) === 1) return 'Exenta'
  return h.concepto === 'porcentaje_aporte' ? porcentaje(h.valor) : dinero(h.valor)
}

const calcularEstado = (valor, exento) => {
  if (exento) return 'exenta'
  if (valor === null) return 'sin_definir'
  return 'definido'
}

// ====================================================
//  COMPUTED
// ====================================================
// Conceptos de primer nivel (sin padre), cada uno con sus subconceptos, ordenados
const arbolConceptos = computed(() => {
  const porOrden = (a, b) => (Number(a.orden) - Number(b.orden)) || (Number(a.id) - Number(b.id))
  const todos = conceptos.value
  return todos
    .filter(c => !c.id_padre)
    .sort(porOrden)
    .map(c => {
      const hijos = todos.filter(h => Number(h.id_padre) === Number(c.id)).sort(porOrden)
      return { ...c, hijos }
    })
})

const MOTIVO_ITEM = 'Lo usa el cálculo de aportes: se le puede cambiar el valor, pero no eliminar.'
const MOTIVO_GRUPO = 'Tiene ítems que usa el cálculo de aportes: no se puede eliminar.'

// Fila de un concepto editable (fijo, ítem de grupo o valor de partido)
const filaConcepto = ({ clave, etiqueta, idCategoria = null, tipo = 'fijo', esHijo = false, idConcepto = null, sistema = false, protegido = false }) => {
  const registro = buscarRegistro(clave, idCategoria)
  // Puede venir sin valor hoy y con uno ya cargado para más adelante (proximo)
  const valor = registro && registro.valor !== null ? Number(registro.valor) : null
  const exento = clave === 'valor_partido' && registro ? Number(registro.exento) === 1 : false
  return {
    key: `${tipo}-${clave}-${idCategoria ?? ''}`,
    tipo,
    clave,
    idCategoria,
    etiqueta,
    valor,
    exento,
    esHijo,
    esGrupo: false,
    idConcepto,
    editable: !!idConcepto && !sistema,
    eliminable: !!idConcepto && !sistema && !protegido,
    motivoFijo: protegido || clave === 'porcentaje_aporte' ? MOTIVO_ITEM : '',
    admiteSubconceptos: !!idConcepto && !sistema && !esHijo && (!protegido || clave === 'curso_de_arbitros'),
    estado: calcularEstado(valor, exento),
    desde: registro?.fecha_desde || null,
    hasta: registro?.fecha_hasta || null,
    proximo: registro?.proximo || null,
  }
}

// Fila agrupadora que contiene ítems editables (ya construidos con filaConcepto)
const filaGrupo = ({ key, tipo, etiqueta, hijos, idConcepto = null, sistema = false, protegido = false }) => {
  const definidos = hijos.filter(h => h.estado !== 'sin_definir').length
  return {
    key,
    tipo,
    esGrupo: true,
    etiqueta,
    hijos,
    definidos,
    idConcepto,
    editable: !!idConcepto && !sistema,
    eliminable: !!idConcepto && !sistema && !protegido,
    motivoFijo: protegido ? MOTIVO_GRUPO : '',
    admiteSubconceptos: !!idConcepto && !sistema,
    estado: definidos === hijos.length ? 'definido' : 'sin_definir',
  }
}

// Concepto de la base -> fila suelta o grupo (si tiene subconceptos)
const filaDesdeConcepto = (c) => {
  const tipo = c.tipo === 'partido' ? 'partido' : 'fijo'
  const sistema = Number(c.sistema) === 1
  if (!c.hijos.length) return filaConcepto({ clave: c.clave, etiqueta: c.etiqueta, tipo, idConcepto: c.id, sistema, protegido: c.protegido })
  return filaGrupo({
    key: 'grupo-' + c.clave,
    tipo,
    etiqueta: c.etiqueta,
    idConcepto: c.id,
    sistema,
    protegido: c.protegido,
    hijos: c.hijos.map(h => filaConcepto({ clave: h.clave, etiqueta: h.etiqueta, tipo, esHijo: true, idConcepto: h.id, sistema: Number(h.sistema) === 1, protegido: h.protegido })),
  })
}

// Divisiones para agrupar los valores de partido (en orden de edad).
// Se detectan por el nombre de la categoría; lo que no coincide va a "Otras".
const divisionesPartido = [
  { clave: 'mini', etiqueta: 'Mini', patron: /\bmini/ },
  { clave: 'infantiles', etiqueta: 'Infantiles', patron: /\binfantil/ },
  { clave: 'menores', etiqueta: 'Menores', patron: /\bmenor/ },
  { clave: 'cadetes', etiqueta: 'Cadetes', patron: /\bcadete/ },
  { clave: 'juveniles', etiqueta: 'Juveniles', patron: /\bjuvenil/ },
  { clave: 'juniors', etiqueta: 'Juniors', patron: /\bjunior/ },
  { clave: 'mayores', etiqueta: 'Mayores', patron: /\bmayor/ },
]

const divisionDeCategoria = (cat) => {
  const nombre = normalizarTexto(cat.nombre_completo || cat.categoria)
  const div = divisionesPartido.find(d => d.patron.test(nombre))
  return div ? div.clave : 'otras'
}

// Lista unificada: primero los otros conceptos, después los valores de partido agrupados
// por división y al final los conceptos nuevos de tipo partido
const filas = computed(() => {
  const fijos = arbolConceptos.value.filter(c => c.tipo !== 'partido').map(filaDesdeConcepto)
  const conceptosPartido = arbolConceptos.value.filter(c => c.tipo === 'partido').map(filaDesdeConcepto)

  const porDivision = {}
  categorias.value.forEach(cat => {
    const div = divisionDeCategoria(cat)
    if (!porDivision[div]) porDivision[div] = []
    porDivision[div].push(filaConcepto({
      clave: 'valor_partido',
      etiqueta: cat.nombre_completo,
      idCategoria: cat.id,
      tipo: 'partido',
      esHijo: true,
    }))
  })

  const partidos = [...divisionesPartido, { clave: 'otras', etiqueta: 'Otras categorías' }]
    .filter(d => porDivision[d.clave]?.length)
    .map(d => filaGrupo({
      key: 'division-' + d.clave,
      tipo: 'partido',
      etiqueta: d.etiqueta,
      hijos: porDivision[d.clave],
    }))

  return [...fijos, ...partidos, ...conceptosPartido]
})

const cumpleFiltros = (f, fTexto, ignorarTexto = false) => {
  if (!ignorarTexto && fTexto && !normalizarTexto(f.etiqueta).includes(fTexto)) return false
  if (filtros.estado && f.estado !== filtros.estado) return false
  return true
}

// Los grupos se muestran si alguno de sus ítems cumple los filtros
// (si el texto coincide con el nombre del grupo, se muestran todos sus ítems)
const filasFiltradas = computed(() => {
  const fTexto = normalizarTexto(filtros.texto)
  const resultado = []
  filas.value.filter(f => f.tipo === tipo.value).forEach(f => {
    if (!f.esGrupo) {
      if (cumpleFiltros(f, fTexto)) resultado.push(f)
      return
    }
    const grupoCoincide = !fTexto || normalizarTexto(f.etiqueta).includes(fTexto)
    const hijosVisibles = f.hijos.filter(h => cumpleFiltros(h, fTexto, grupoCoincide))
    if (hijosVisibles.length) resultado.push({ ...f, hijosVisibles })
  })
  return resultado
})

// Grupos desplegables: todos cerrados por defecto.
// Se abren solos al buscar por texto o filtrar por estado.
const expandidos = ref({})
const filtroAbreGrupos = computed(() => filtros.texto.trim() !== '' || filtros.estado !== '')
const estaExpandido = (f) => filtroAbreGrupos.value || !!expandidos.value[f.key]
const toggleGrupo = (f) => {
  expandidos.value[f.key] = !estaExpandido(f)
}

// ====================================================
//  CARGA DE DATOS
// ====================================================
const cargarCategorias = async () => {
  const res = await api.get({ entity: 'tesoreria', action: 'obtenerCategoriasEquipos', payload: {} })
  if (res.ok) categorias.value = Array.isArray(res.payload) ? res.payload : []
}

const cargarValores = async () => {
  const res = await api.get({ entity: 'tesoreria', action: 'obtenerValoresVigentes', payload: {} })
  if (res.ok) valoresVigentes.value = Array.isArray(res.payload) ? res.payload : []
}

const errorCarga = ref(false)
const cargarConceptos = async () => {
  const res = await api.get({ entity: 'tesoreria', action: 'obtenerConceptos', payload: {} })
  errorCarga.value = !res.ok
  if (res.ok) conceptos.value = Array.isArray(res.payload) ? res.payload : []
  else mostrarToast(res.message || 'No se pudieron cargar los conceptos', 'danger')
}

const cargarTodo = async () => {
  cargando.value = true
  try {
    await Promise.all([cargarConceptos(), cargarCategorias(), cargarValores()])
  } catch (err) {
    console.error('Error al cargar valores:', err)
    mostrarToast('No se pudieron cargar los valores', 'danger')
  } finally {
    cargando.value = false
  }
}

// ====================================================
//  MODAL EDITAR
// ====================================================
const mostrarModalEditar = ref(false)
const formEdicion = reactive({ concepto: '', id_categoria: null, etiqueta: '', valor: null, exento: false, desde: '', hasta: '', modo: 'corregir' })
const MODOS = [
  { clave: 'corregir', etiqueta: 'Corregir el actual', ayuda: 'Cambia las fechas o el monto del valor que ya está cargado.' },
  { clave: 'nuevo', etiqueta: 'Cambiar desde una fecha', ayuda: 'El actual sigue hasta el día anterior y después rige el nuevo.' }
]
// El que rige hoy o, si no hay, el que ya está cargado para más adelante
const valorActual = computed(() => {
  const registro = buscarRegistro(formEdicion.concepto, formEdicion.id_categoria)
  return registro?.id ? registro : registro?.proximo || null
})
const corrige = computed(() => !!valorActual.value && formEdicion.modo === 'corregir')
const cambiaMonto = computed(() => Number(formEdicion.valor) !== Number(valorActual.value?.valor) || formEdicion.exento !== (Number(valorActual.value?.exento) === 1))
const avisosEdicion = computed(() => (corrige.value
  ? avisosDeCorreccion(formEdicion.desde, formEdicion.hasta, valorActual.value, cambiaMonto.value)
  : avisosDeCambio(formEdicion.desde, formEdicion.hasta, buscarRegistro(formEdicion.concepto, formEdicion.id_categoria))))
const { hayCambios: hayCambiosEditar } = useCambiosSinGuardar(formEdicion, mostrarModalEditar)

// Al corregir vienen las fechas guardadas; un cambio empieza hoy y termina cuando termina el actual (ej. el período del año)
const elegirModo = (modo) => {
  formEdicion.modo = modo
  const actual = valorActual.value
  formEdicion.desde = (modo === 'corregir' && actual?.fecha_desde) || hoyISO()
  formEdicion.hasta = actual?.fecha_hasta || ''
}

const abrirModalEditar = ({ clave: concepto, idCategoria, etiqueta }) => {
  formEdicion.concepto = concepto
  formEdicion.id_categoria = idCategoria
  formEdicion.etiqueta = etiqueta
  const actual = valorActual.value
  formEdicion.valor = actual ? Number(actual.valor) : null
  formEdicion.exento = concepto === 'valor_partido' && Number(actual?.exento) === 1
  elegirModo('corregir')
  mostrarModalEditar.value = true
}

const confirmarGuardado = () => {
  const error = corrige.value ? errorVigencia(formEdicion.desde, formEdicion.hasta) : errorCambio(formEdicion.desde, formEdicion.hasta, valorActual.value)
  if (error) return mostrarToast(error, 'danger')
  notificar({
    titulo: corrige.value ? '¿Corregir el valor actual?' : '¿Guardar nuevo valor?',
    mensaje: `${formEdicion.etiqueta}: rige ${textoVigencia(formEdicion.desde, formEdicion.hasta)}. Los meses ya cerrados no se modifican${formEdicion.desde < hoyISO() ? '; los que siguen abiertos se corrigen al volver a calcular los aportes' : ''}.`,
    tipo: 'success',
    alConfirmar: guardarValor
  })
}

const guardarValor = async () => {
  procesando.value = true
  try {
    const esExenta = formEdicion.concepto === 'valor_partido' && formEdicion.exento
    const res = await api.post({
      entity: 'tesoreria',
      action: 'actualizarValor',
      payload: {
        concepto: formEdicion.concepto,
        id_categoria: formEdicion.id_categoria,
        valor: esExenta ? 0 : formEdicion.valor,
        exento: esExenta ? 1 : 0,
        desde: formEdicion.desde,
        hasta: formEdicion.hasta || null,
        corrige: corrige.value ? valorActual.value.id : null
      }
    })
    if (res.ok && res.payload !== false) {
      mostrarModalEditar.value = false
      await cargarValores()
      mostrarToast('El valor se actualizó correctamente')
    } else {
      mostrarToast(res.message || 'No pudo guardarse el valor', 'danger')
    }
  } catch {
    mostrarToast('Error al conectar con el servidor', 'danger')
  } finally {
    procesando.value = false
  }
}

// ====================================================
//  MODAL NUEVO CONCEPTO
//  Crea un concepto, solo o con sus subconceptos (cada uno con su valor)
// ====================================================
const mostrarModalNuevo = ref(false)
const guardandoConcepto = ref(false)

let uidSub = 0
const subVacio = () => ({ uid: ++uidSub, etiqueta: '', valor: null })
const formNuevoBase = () => ({ etiqueta: '', tipo: 'fijo', conSubconceptos: false, valor: null, subconceptos: [subVacio()] })
const formNuevo = reactive(formNuevoBase())
const { hayCambios: hayCambiosNuevo } = useCambiosSinGuardar(formNuevo, mostrarModalNuevo)

const agregarSubconcepto = () => formNuevo.subconceptos.push(subVacio())
const quitarSubconcepto = (i) => formNuevo.subconceptos.splice(i, 1)

const abrirModalNuevo = () => {
  Object.assign(formNuevo, formNuevoBase())
  mostrarModalNuevo.value = true
}

const tieneValor = (v) => v !== null && v !== '' && !Number.isNaN(Number(v))

const confirmarNuevoConcepto = () => {
  const nombre = formNuevo.etiqueta.trim()
  if (!nombre) return mostrarToast('Ingresá el nombre del concepto', 'danger')

  const subs = formNuevo.conSubconceptos ? formNuevo.subconceptos.map(x => x.etiqueta.trim()) : []
  if (formNuevo.conSubconceptos) {
    if (subs.some(x => !x)) return mostrarToast('Completá el nombre de todos los subconceptos', 'danger')
    const normalizados = subs.map(normalizarTexto)
    if (new Set(normalizados).size !== normalizados.length) return mostrarToast('Hay subconceptos con el mismo nombre', 'danger')
  }

  const existentes = conceptos.value.map(c => normalizarTexto(c.etiqueta))
  const repetido = [nombre, ...subs].find(n => existentes.includes(normalizarTexto(n)))
  if (repetido) return mostrarToast(`Ya existe un concepto llamado "${repetido}"`, 'danger')

  notificar({
    titulo: '¿Crear concepto?',
    mensaje: formNuevo.conSubconceptos
      ? `Se creará "${nombre}" con ${subs.length} subconcepto${subs.length > 1 ? 's' : ''}: ${subs.join(', ')}.`
      : `Se creará el concepto "${nombre}".`,
    tipo: 'success',
    alConfirmar: guardarNuevoConcepto
  })
}

const guardarNuevoConcepto = async () => {
  guardandoConcepto.value = true
  try {
    const conSubs = formNuevo.conSubconceptos
    const res = await api.post({
      entity: 'tesoreria',
      action: 'crearConcepto',
      payload: {
        etiqueta: formNuevo.etiqueta.trim(),
        tipo: formNuevo.tipo,
        subconceptos: conSubs ? formNuevo.subconceptos.map(x => x.etiqueta.trim()) : [],
      }
    })
    if (!res.ok || res.payload?.success === false || !res.payload?.clave) {
      mostrarToast(res.payload?.message || res.message || 'No se pudo crear el concepto', 'danger')
      return
    }

    // Valores: el back devuelve las claves creadas (los subconceptos en el mismo orden en que se mandaron)
    const aGuardar = []
    if (conSubs) {
      const clavesSubs = Array.isArray(res.payload.subconceptos) ? res.payload.subconceptos : []
      formNuevo.subconceptos.forEach((sub, i) => {
        if (tieneValor(sub.valor) && clavesSubs[i]?.clave) aGuardar.push({ clave: clavesSubs[i].clave, valor: sub.valor })
      })
    } else if (tieneValor(formNuevo.valor)) {
      aGuardar.push({ clave: res.payload.clave, valor: formNuevo.valor })
    }

    const resultados = await Promise.all(aGuardar.map(v => api.post({
      entity: 'tesoreria',
      action: 'actualizarValor',
      payload: { concepto: v.clave, id_categoria: null, valor: v.valor, exento: 0 }
    }).catch(() => ({ ok: false }))))
    const fallaron = resultados.filter(r => !(r.ok && r.payload !== false)).length

    mostrarModalNuevo.value = false
    await Promise.all([cargarConceptos(), cargarValores()])
    if (fallaron) mostrarToast(`El concepto se creó, pero no se pudieron guardar ${fallaron} valor(es). Cargalos con Editar.`, 'danger')
    else mostrarToast('El concepto se creó correctamente')
  } catch {
    mostrarToast('Error al conectar con el servidor', 'danger')
  } finally {
    guardandoConcepto.value = false
  }
}

// ====================================================
//  RENOMBRAR Y ELIMINAR CONCEPTO
// ====================================================
const mostrarModalRenombrar = ref(false)
const formRenombrar = reactive({ id: null, etiqueta: '' })

const abrirModalRenombrar = (f) => {
  formRenombrar.id = f.idConcepto
  formRenombrar.etiqueta = f.etiqueta
  mostrarModalRenombrar.value = true
}

const guardarRenombrado = async () => {
  const nombre = formRenombrar.etiqueta.trim()
  if (!nombre) return mostrarToast('Ingresá el nombre del concepto', 'danger')
  const repetido = conceptos.value.some(c => Number(c.id) !== Number(formRenombrar.id) && normalizarTexto(c.etiqueta) === normalizarTexto(nombre))
  if (repetido) return mostrarToast(`Ya existe un concepto llamado "${nombre}"`, 'danger')

  procesando.value = true
  try {
    const res = await api.post({
      entity: 'tesoreria',
      action: 'editarConcepto',
      payload: { id: formRenombrar.id, etiqueta: nombre }
    })
    if (res.ok && res.payload?.success !== false) {
      mostrarModalRenombrar.value = false
      await cargarConceptos()
      mostrarToast('El concepto se renombró correctamente')
    } else {
      mostrarToast(res.message || 'No se pudo renombrar el concepto', 'danger')
    }
  } catch {
    mostrarToast('Error al conectar con el servidor', 'danger')
  } finally {
    procesando.value = false
  }
}

const mostrarModalSub = ref(false)
const formSub = reactive({ idPadre: null, etiqueta: '', cierraValor: false, subconceptos: [] })
const { hayCambios: hayCambiosSub } = useCambiosSinGuardar(formSub, mostrarModalSub)

const abrirModalSub = (f) => {
  formSub.idPadre = f.idConcepto
  formSub.etiqueta = f.etiqueta
  formSub.cierraValor = !f.esGrupo && f.estado === 'definido'
  formSub.subconceptos = [subVacio()]
  mostrarModalSub.value = true
}

const confirmarAgregarSub = () => {
  const subs = formSub.subconceptos.map(x => x.etiqueta.trim())
  if (subs.some(x => !x)) return mostrarToast('Completá el nombre de todos los subconceptos', 'danger')
  const normalizados = subs.map(normalizarTexto)
  if (new Set(normalizados).size !== normalizados.length) return mostrarToast('Hay subconceptos con el mismo nombre', 'danger')
  const existentes = conceptos.value.map(c => normalizarTexto(c.etiqueta))
  const repetido = subs.find(n => existentes.includes(normalizarTexto(n)))
  if (repetido) return mostrarToast(`Ya existe un concepto llamado "${repetido}"`, 'danger')

  notificar({
    titulo: '¿Agregar subconceptos?',
    mensaje: `Se agregarán a "${formSub.etiqueta}": ${subs.join(', ')}.`,
    tipo: 'success',
    alConfirmar: guardarSubconceptos
  })
}

const guardarSubconceptos = async () => {
  procesando.value = true
  try {
    const res = await api.post({
      entity: 'tesoreria',
      action: 'agregarSubconceptos',
      payload: { idPadre: formSub.idPadre, subconceptos: formSub.subconceptos.map(x => x.etiqueta.trim()) }
    })
    if (!res.ok || res.payload?.success === false || !Array.isArray(res.payload?.subconceptos)) {
      mostrarToast(res.message || 'No se pudieron agregar los subconceptos', 'danger')
      return
    }

    const claves = res.payload.subconceptos
    const aGuardar = []
    formSub.subconceptos.forEach((sub, i) => {
      if (tieneValor(sub.valor) && claves[i]?.clave) aGuardar.push({ clave: claves[i].clave, valor: sub.valor })
    })
    const resultados = await Promise.all(aGuardar.map(v => api.post({
      entity: 'tesoreria',
      action: 'actualizarValor',
      payload: { concepto: v.clave, id_categoria: null, valor: v.valor, exento: 0 }
    }).catch(() => ({ ok: false }))))
    const fallaron = resultados.filter(r => !(r.ok && r.payload !== false)).length

    mostrarModalSub.value = false
    await Promise.all([cargarConceptos(), cargarValores()])
    if (fallaron) mostrarToast(`Los subconceptos se agregaron, pero no se pudieron guardar ${fallaron} valor(es). Cargalos con Editar.`, 'danger')
    else mostrarToast('Los subconceptos se agregaron correctamente')
  } catch {
    mostrarToast('Error al conectar con el servidor', 'danger')
  } finally {
    procesando.value = false
  }
}

const confirmarEliminarConcepto = (f) => {
  const cantHijos = f.esGrupo ? f.hijos.length : 0
  notificar({
    titulo: '¿Eliminar concepto?',
    mensaje: cantHijos
      ? `Se eliminará "${f.etiqueta}" junto con sus ${cantHijos} subconcepto${cantHijos > 1 ? 's' : ''}. Sus valores vigentes quedarán cerrados.`
      : `Se eliminará "${f.etiqueta}". Su valor vigente quedará cerrado.`,
    tipo: 'danger',
    alConfirmar: () => eliminarConcepto(f)
  })
}

const eliminarConcepto = async (f) => {
  procesando.value = true
  try {
    const res = await api.post({
      entity: 'tesoreria',
      action: 'eliminarConcepto',
      payload: { id: f.idConcepto }
    })
    if (res.ok && res.payload?.success !== false) {
      await Promise.all([cargarConceptos(), cargarValores()])
      mostrarToast('El concepto se eliminó correctamente')
    } else {
      mostrarToast(res.message || 'No se pudo eliminar el concepto', 'danger')
    }
  } catch {
    mostrarToast('Error al conectar con el servidor', 'danger')
  } finally {
    procesando.value = false
  }
}

// ====================================================
//  CARGAR PERÍODO (todos los valores con las mismas fechas)
// ====================================================
const mostrarPeriodo = ref(false)
const alGuardarPeriodo = () => {
  mostrarPeriodo.value = false
  cargarValores()
}

// ====================================================
//  MODAL HISTORIAL
// ====================================================
const SITUACIONES = {
  vigente: { texto: 'Vigente', clase: 'estado-vigente' },
  programado: { texto: 'Programado', clase: 'estado-ambar' },
  en_espera: { texto: 'Vuelve después', clase: 'estado-gris' },
  terminado: { texto: 'Terminado', clase: 'estado-gris' },
  reemplazado: { texto: 'Reemplazado', clase: 'estado-gris' }
}
let filaHistorial = null

const confirmarQuitar = (h) => {
  notificar({
    titulo: '¿Quitar este valor?',
    mensaje: `${textoHistorial(h)}, ${textoVigencia(h.fecha_desde, h.fecha_hasta)}. Todavía no empezó a regir: sigue el anterior.`,
    tipo: 'danger',
    textoConfirmar: 'Quitar',
    alConfirmar: () => quitarProgramado(h.id)
  })
}
const quitarProgramado = async (id) => {
  procesando.value = true
  try {
    const res = await api.post({ entity: 'tesoreria', action: 'quitarValorProgramado', payload: { id } })
    if (res.ok) mostrarToast('El valor se quitó')
    else mostrarToast(res.message || 'No se pudo quitar el valor', 'danger')
    await Promise.all([cargarValores(), abrirModalHistorial(filaHistorial)])
  } catch {
    mostrarToast('Error al conectar con el servidor', 'danger')
  } finally {
    procesando.value = false
  }
}
const mostrarModalHistorial = ref(false)
const historial = ref([])
const historialEtiqueta = ref('')

const abrirModalHistorial = async (fila) => {
  const { clave: concepto, idCategoria, etiqueta } = fila
  filaHistorial = fila
  historialEtiqueta.value = etiqueta
  mostrarModalHistorial.value = true
  cargandoHistorial.value = true
  historial.value = []
  try {
    const res = await api.get({
      entity: 'tesoreria',
      action: 'obtenerHistorialValores',
      payload: { concepto, id_categoria: idCategoria }
    })
    if (res.ok) historial.value = Array.isArray(res.payload) ? res.payload : []
  } catch (err) {
    console.error('Error al cargar historial:', err)
    mostrarToast('No se pudo cargar el historial', 'danger')
  } finally {
    cargandoHistorial.value = false
  }
}

// ====================================================
//  INIT
// ====================================================
onMounted(cargarTodo)
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.cabecera-grupo { flex: 1 1 0; min-width: 0; }
/* Celular: los botones del grupo van en su propio renglón */
@media (max-width: 767.98px) {
  .acciones-grupo { width: 100%; padding: 0 1rem 0.75rem; }
}
.fila-hijo + .fila-hijo,
.fila-historial + .fila-historial { border-top: 1px solid var(--bs-border-color); }
.fila-hijo { padding-left: 2.4rem !important; }
</style>
