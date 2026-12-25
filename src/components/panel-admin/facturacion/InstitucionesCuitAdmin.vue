<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Datos fiscales de clubes · Total: {{ totalFiltrados }} {{ totalFiltrados === 1 ? 'club' : 'clubes' }}</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />

            <!-- Botón Recargar (Agregado aquí respetando diseño) -->
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarDatos" />

            <BotonHerramienta tipo="excel" @click="exportarExcel" />

            <BotonHerramienta tipo="nuevo" texto="Nuevo club" icono="bi-building-add" @click="crearNuevo" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando datos" />

          <template v-else>
            <div class="barra-filtros mb-3">
              <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por club, CUIT, email o celular" aria-label="Buscar por club, CUIT, email o celular">
              <select v-model="filtros.forma_de_pago" class="form-select campo-filtro shadow-none" aria-label="Filtrar por forma de pago">
                <option value="">Todas las formas de pago</option>
                <option v-for="f in opcionesDe('forma_de_pago')" :key="f" :value="f">{{ f }}</option>
              </select>
              <select v-model="filtros.condicion" class="form-select campo-filtro shadow-none" aria-label="Filtrar por condición de IVA">
                <option value="">Todas las condiciones de IVA</option>
                <option v-for="c in opcionesDe('condicion')" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>

            <ListaRegistros :filas="institucionesPaginadas" :columnas="COLUMNAS" icono="bi-building-x" :error="errorCarga" :vacio="instituciones.length ? 'No hay clubes con esos filtros' : 'Todavía no hay clubes cargados'" @reintentar="cargarDatos">
              <template #club="{ fila: inst }">
                <div class="fw-bold">{{ inst.club }}</div>
                <div class="text-muted small">#{{ inst.id }}</div>
              </template>
              <template #cuit="{ fila: inst }">
                <div class="text-nowrap">{{ valorDe(inst, 'cuit') || 'Sin CUIT' }}</div>
                <div class="text-muted small">{{ valorDe(inst, 'condicion') || 'Condición de IVA sin cargar' }}</div>
              </template>
              <template #pago="{ fila: inst }"><span class="d-lg-none text-muted">Forma de pago: </span>{{ valorDe(inst, 'forma_de_pago') || '-' }}</template>
              <template #contacto="{ fila: inst }">
                <div v-if="valorDe(inst, 'email')">{{ valorDe(inst, 'email') }}</div>
                <div v-if="valorDe(inst, 'celular')" class="text-muted small">{{ valorDe(inst, 'celular') }}</div>
                <span v-if="!valorDe(inst, 'email') && !valorDe(inst, 'celular')" class="text-muted">Sin contacto</span>
              </template>
              <template #acciones="{ fila: inst }">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Editar ${inst.club}`" @click="editarInstitucion(inst)">Editar</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger px-3 solo-icono" title="Eliminar" :aria-label="`Eliminar ${inst.club}`" @click="confirmarEliminacion(inst.id)"><i class="bi bi-trash" aria-hidden="true"></i></button>
              </template>
            </ListaRegistros>

            <!-- PAGINACIÓN -->
            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>

        </div>
      </div>
    </div>

    <!-- ==============================================
         MODALES
         ============================================== -->

    <ModalBase
      :show="mostrarModal"
      :hay-cambios="hayCambios"
      @close="cerrarModal"
      :icono="modoModal === 'editar' ? 'domain' : 'domain_add'"
      :colorIcono="modoModal === 'editar' ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'"
      maxWidth="600px"
    >
      <template #header>
        <div class="text-center">
          <span class="fw-bold fs-5">{{ modoModal === 'editar' ? 'Editar Institución' : 'Registrar Nueva Institución' }}</span>
          <div v-if="modoModal === 'editar'" class="text-muted small mt-1 texto-085">
            {{ formModal.club }} (ID #{{ formModal.id }})
          </div>
        </div>
      </template>

      <form id="formInstitucion" @submit.prevent="guardarDatos" class="text-start mt-2">
        <div class="row g-3">
          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-0">Datos de la Institución</div>

          <div class="col-12">
            <label class="small fw-bold text-dark mb-1">Nombre del Club / Institución *</label>
            <input aria-label="Nombre del Club / Institución" v-model="formModal.club" class="form-control shadow-none border-secondary-subtle" placeholder="Ej: Club Atlético" required>
          </div>

          <!-- SECCIÓN: FORMA DE PAGO -->
          <div class="col-md-6">
            <label class="small fw-bold text-dark mb-1">Forma de Pago</label>
            <select aria-label="Forma de Pago" v-model="tipoPagoSelect" class="form-select shadow-none border-secondary-subtle">
              <option value="">Seleccionar...</option>
              <option value="Cancha">Cancha</option>
              <option value="Contrafactura">Contrafactura</option>
              <option value="Otro">Otro (Especificar)</option>
            </select>
          </div>

          <div class="col-md-6" v-if="tipoPagoSelect === 'Otro'">
            <label class="small fw-bold text-dark mb-1">Especificar *</label>
            <input aria-label="Especificar" v-model="tipoPagoOtro" class="form-control shadow-none border-secondary-subtle" placeholder="Ej: Consultar en cancha" required>
          </div>
          <!-- FIN SECCIÓN: FORMA DE PAGO -->

          <div class="col-md-6">
            <label class="small fw-bold text-dark mb-1">CUIT *</label>
            <input aria-label="Cuit" v-model="formModal.cuit" inputmode="numeric" class="form-control shadow-none border-secondary-subtle" :class="{ 'is-invalid': cuitMal }" placeholder="11 números" required>
            <div v-if="cuitMal" class="invalid-feedback">El CUIT no es válido: revisá los 11 números.</div>
            <div v-else-if="mismoCuit" class="form-text text-warning-emphasis">Ya está cargado en {{ mismoCuit.club }}.</div>
          </div>

          <div class="col-md-6">
            <label class="small fw-bold text-dark mb-1">Condición frente al IVA</label>
            <select aria-label="Condición frente al IVA" v-model="formModal.condicion" class="form-select shadow-none border-secondary-subtle">
              <option value="">Seleccionar...</option>
              <option value="Consumidor Final">Consumidor Final</option>
              <option value="Exento">Exento</option>
              <option value="Responsable Inscripto">Responsable Inscripto</option>
              <option value="Inscripto">Inscripto</option>
              <option value="Monotributo">Monotributo</option>
            </select>
          </div>

          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-4">Contacto</div>

          <div class="col-md-6">
            <label class="small fw-bold text-dark mb-1">Email Institucional</label>
            <input aria-label="Email Institucional" v-model="formModal.email" type="email" class="form-control shadow-none border-secondary-subtle" placeholder="correo@club.com">
          </div>

          <div class="col-md-6">
            <label class="small fw-bold text-dark mb-1">Celular / Teléfono</label>
            <input aria-label="Celular / Teléfono" v-model="formModal.celular" class="form-control shadow-none border-secondary-subtle" placeholder="Ej: 11 1234-5678">
          </div>
        </div>
      </form>

      <template #footer="{ cerrar }">
        <div class="w-100 d-flex justify-content-center gap-3">
          <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-50">Cancelar</button>

          <button type="submit" form="formInstitucion" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-50" :disabled="cargando">
            <span v-if="cargando" class="spinner-border spinner-border-sm me-1"></span>
            {{ modoModal === 'editar' ? 'Guardar cambios' : 'Crear institución' }}
          </button>
        </div>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { hayFiltrosPuestos } from '@/utils/filtros'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, onMounted, computed, reactive, inject, watch } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { cuitValido, soloNumeros } from '@/utils/cuit'
import { coincideEnTexto } from '@/utils/texto'
import { cargarExcelJS } from '@/utils/librerias'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'

useHead({
  title: 'Instituciones y Cuits | AAAB',
  meta: [{ name: 'description', content: 'Gestión de Instituciones y Clubes.' }],
})

const notificar = inject('notificar')
const toast = inject('toast')

const instituciones = ref([])
const COLUMNAS = [
  { clave: 'club', titulo: 'Club' }, { clave: 'cuit', titulo: 'CUIT y condición' },
  { clave: 'pago', titulo: 'Forma de pago' }, { clave: 'contacto', titulo: 'Contacto' }
]
const filtros = reactive({ busqueda: '', forma_de_pago: '', condicion: '' })
const cargando = ref(false)
const paginaActual = ref(1)
const registrosPorPagina = 10

const mostrarModal = ref(false)
const modoModal = ref('nuevo')


const tipoPagoSelect = ref('')
const tipoPagoOtro = ref('')

const formModalVacio = () => ({
  id: null,
  club: '',
  forma_de_pago: '',
  cuit: '',
  condicion: '',
  email: '',
  celular: ''
})

const formModal = ref(formModalVacio())
const { hayCambios } = useCambiosSinGuardar(
  () => ({ form: formModal.value, tipoPago: tipoPagoSelect.value, otro: tipoPagoOtro.value }),
  mostrarModal
)

const errorCarga = ref(false)
const cargarDatos = async () => {
  errorCarga.value = false
  cargando.value = true // Habilita el spinner al iniciar
  try {
    const res = await api.get({ entity: 'facturacion', action: 'getInstitucionesCuit' })
    if (res.payload) {
      instituciones.value = res.payload
    }
    errorCarga.value = !res?.ok
  } catch (err) {
    console.error('Error al cargar instituciones:', err)
    errorCarga.value = true
  }
  finally {
    cargando.value = false // Detiene el spinner al finalizar
  }
}

const crearNuevo = () => {
  formModal.value = formModalVacio()
  cuitGuardado.value = ''
  tipoPagoSelect.value = ''
  tipoPagoOtro.value = ''
  modoModal.value = 'nuevo'
  mostrarModal.value = true
}

const editarInstitucion = (inst) => {
  formModal.value = { ...inst }
  cuitGuardado.value = soloNumeros(inst.cuit)

  if (inst.forma_de_pago === 'Cancha' || inst.forma_de_pago === 'Contrafactura') {
    tipoPagoSelect.value = inst.forma_de_pago
    tipoPagoOtro.value = ''
  } else if (inst.forma_de_pago) {
    tipoPagoSelect.value = 'Otro'
    tipoPagoOtro.value = inst.forma_de_pago
  } else {
    tipoPagoSelect.value = ''
    tipoPagoOtro.value = ''
  }

  modoModal.value = 'editar'
  mostrarModal.value = true
}

const cerrarModal = () => {
  mostrarModal.value = false
}

// Si el CUIT que ya tenía está mal, se pueden corregir los demás datos igual
const cuitGuardado = ref('')
const cuitCambiado = computed(() => soloNumeros(formModal.value.cuit) !== cuitGuardado.value)
const cuitMal = computed(() => soloNumeros(formModal.value.cuit).length >= 11 && !cuitValido(formModal.value.cuit))
const mismoCuit = computed(() => {
  const cuit = soloNumeros(formModal.value.cuit)
  return cuit ? instituciones.value.find(i => i.id != formModal.value.id && soloNumeros(i.cuit) === cuit) : null
})

const guardarDatos = () => {
  if (!formModal.value.club || !formModal.value.cuit) {
    notificar({ titulo: 'Faltan datos', mensaje: 'El Nombre del Club y el CUIT son obligatorios.', tipo: 'danger' })
    return
  }

  if (cuitCambiado.value && !cuitValido(formModal.value.cuit)) {
    notificar({ titulo: 'CUIT inválido', mensaje: 'Revisá el CUIT: tienen que ser 11 números y alguno está mal.', tipo: 'danger' })
    return
  }
  if (cuitCambiado.value && mismoCuit.value) {
    notificar({
      titulo: 'CUIT repetido',
      mensaje: `Ese CUIT ya está cargado en ${mismoCuit.value.club}. ¿Lo guardás igual?`,
      tipo: 'warning',
      alConfirmar: enviarDatos
    })
    return
  }
  enviarDatos()
}

const enviarDatos = async () => {
  formModal.value.forma_de_pago = tipoPagoSelect.value === 'Otro' ? tipoPagoOtro.value : tipoPagoSelect.value

  cargando.value = true
  try {
    const action = modoModal.value === 'nuevo' ? 'guardarInstitucion' : 'editarInstitucion'
    const res = await api.post({
      entity: 'facturacion',
      action: action,
      payload: formModal.value
    })

    if (res.ok || res.success) {
      toast({ mensaje: `Institución ${modoModal.value === 'nuevo' ? 'creada' : 'actualizada'} correctamente.`, tipo: 'success' })
      mostrarModal.value = false
      await cargarDatos()
    } else {
      notificar({ titulo: 'Error', mensaje: res.message || 'Error al guardar la institución.', tipo: 'danger' })
    }
  } catch {
    notificar({ titulo: 'Error Fatal', mensaje: 'Error al conectar con el servidor.', tipo: 'danger' })
  } finally {
    cargando.value = false
  }
}

const confirmarEliminacion = (id) => {
  notificar({
    titulo: '¿Eliminar Institución?',
    mensaje: 'Esta acción ocultará el club del sistema.',
    tipo: 'danger',
    alConfirmar: () => eliminarInstitucion(id)
  })
}

const eliminarInstitucion = async (id) => {
  try {
    const res = await api.post({ entity: 'facturacion', action: 'eliminarInstitucion', payload: { id } })
    if (res.ok || res.success) {
      toast({ mensaje: 'La institución fue eliminada.', tipo: 'success' })
      await cargarDatos()
    }
  } catch {
    notificar({ titulo: 'Error', mensaje: 'No se pudo eliminar.', tipo: 'danger' })
  }
}

const hayFiltros = computed(() => hayFiltrosPuestos(filtros))
const limpiarFiltros = () => {
  Object.keys(filtros).forEach(key => (filtros[key] = ''))
}

const exportarExcel = async () => {
  const datos = institucionesFiltradas.value.map(i => ({
    ID: i.id,
    Club: i.club,
    FormaPago: i.forma_de_pago,
    CUIT: i.cuit,
    Condicion: i.condicion,
    Email: i.email,
    Celular: i.celular
  }))

  const wb = new (await cargarExcelJS()).Workbook()
  const ws = wb.addWorksheet('Instituciones')

  const claves = Object.keys(datos[0] || {})
  ws.columns = claves.map(clave => ({ header: clave, key: clave, width: 18 }))
  datos.forEach(fila => ws.addRow(fila))
  if (claves.length) ws.getRow(1).font = { bold: true }

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Listado_Instituciones_AAAB.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

// Valores que hay cargados en ese campo, para elegir de una lista
// (hay datos viejos guardados con el texto "NULL": cuentan como vacíos)
const valorDe = (inst, campo) => {
  const valor = String(inst[campo] || '').trim()
  return valor.toUpperCase() === 'NULL' ? '' : valor
}
const opcionesDe = (campo) => [...new Set(instituciones.value.map(i => valorDe(i, campo)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))

const institucionesFiltradas = computed(() => {
  const filtrados = instituciones.value.filter(inst =>
    ['forma_de_pago', 'condicion'].every(campo => !filtros[campo] || valorDe(inst, campo) === filtros[campo]) &&
    coincideEnTexto([inst.club, inst.cuit, String(inst.cuit || '').replace(/\D/g, ''), inst.email, inst.celular], filtros.busqueda)
  )

  return filtrados.sort((a, b) => String(a.club || '').localeCompare(String(b.club || ''), 'es'))
})

const { totalPaginas, paginados: institucionesPaginadas } = usePaginacion(institucionesFiltradas, registrosPorPagina, paginaActual)
const totalFiltrados = computed(() => institucionesFiltradas.value.length)


watch(filtros, () => { paginaActual.value = 1 }, { deep: true })

onMounted(() => {
  cargarDatos()
})
</script>
