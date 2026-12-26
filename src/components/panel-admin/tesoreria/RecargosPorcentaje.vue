<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Porcentaje que paga una persona por sus partidos, en lugar del general · Total: {{ plural(recargosFiltrados.length, 'recargo', 'recargos') }}</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerRecargos" />
            <BotonHerramienta tipo="nuevo" texto="Nuevo recargo" icono="bi-plus-circle" @click="abrirModalNuevo" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando recargos" />

          <template v-else>
            <PestanasSeccion v-model="filtros.estado" :pestanas="pestanasEstado" class="mb-3" />
            <div class="barra-filtros mb-3">
              <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por árbitro o motivo" aria-label="Buscar por árbitro o motivo">
            </div>

            <ListaRegistros :filas="recargosPaginados" :columnas="COLUMNAS" icono="bi-percent" :error="errorCarga" :vacio="recargos.length ? 'No hay recargos con esos filtros' : 'Todavía no hay recargos'" @reintentar="obtenerRecargos">
              <template #arbitro="{ fila: r }"><span class="fw-bold">{{ r.arbitro }}</span></template>
              <template #porcentaje="{ fila: r }"><strong>{{ porcentaje(r.porcentaje) }}</strong></template>
              <template #motivo="{ fila: r }">{{ r.motivo }}</template>
              <template #vigencia="{ fila: r }">Desde el {{ fechaArg(r.fecha_desde) }}{{ r.fecha_hasta ? ` hasta el ${fechaArg(r.fecha_hasta)}` : '' }}</template>
              <template #estado="{ fila: r }"><span :class="['estado-pill', estaActivo(r) ? 'estado-vigente' : 'estado-gris']">{{ estaActivo(r) ? 'Activo' : 'Finalizado' }}</span></template>
              <template #acciones="{ fila: r }">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Editar el recargo de ${r.arbitro}`" @click="abrirModalEditar(r)">Editar</button>
                <button v-if="estaActivo(r)" type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" :aria-label="`Finalizar el recargo de ${r.arbitro}`" @click="confirmarFinalizar(r)">Finalizar</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger solo-icono" title="Eliminar" :aria-label="`Eliminar el recargo de ${r.arbitro}`" @click="confirmarEliminar(r)"><i class="bi bi-trash" aria-hidden="true"></i></button>
              </template>
            </ListaRegistros>

            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>
        </div>
      </div>
    </div>

    <!-- MODAL NUEVO / EDITAR -->
    <ModalBase :show="mostrarModal" :hay-cambios="hayCambios" @close="mostrarModal = false" :icono="modoModal === 'editar' ? 'edit' : 'graph_up_arrow'" :colorIcono="modoModal === 'editar' ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'" maxWidth="550px">
      <template #header>
        <span class="fw-bold fs-5">{{ modoModal === 'editar' ? 'Editar recargo' : 'Nuevo recargo' }}</span>
      </template>

      <form id="formRecargo" @submit.prevent="confirmarGuardado" class="text-start">
        <div class="row g-3">
          <div class="col-12">
            <label class="small fw-bold text-dark mb-1">Árbitro *</label>
            <!-- En edición el árbitro no se cambia -->
            <div v-if="modoModal === 'editar'" class="form-control bg-light fw-bold">{{ recargoEnEdicion?.arbitro }}</div>
            <SelectBuscador v-else v-model="form.id_arbitro" :opciones="opcionesArbitros" placeholder="Elegí un árbitro" placeholder-busqueda="Buscar por apellido o nombre" />
          </div>
          <div class="col-12">
            <label class="small fw-bold text-dark mb-1">Porcentaje (%) *</label>
            <input aria-label="Porcentaje (%)" v-model.number="form.porcentaje" type="number" step="0.01" min="0" class="form-control shadow-none" required>
          </div>
          <div class="col-12">
            <label class="small fw-bold text-dark mb-1">Motivo *</label>
            <textarea aria-label="Motivo" v-model="form.motivo" rows="2" class="form-control shadow-none" placeholder="Deuda acumulada, decisión administrativa, etc." required></textarea>
          </div>
          <div class="col-6">
            <label class="small fw-bold text-dark mb-1">Desde</label>
            <input aria-label="Desde" v-model="form.fecha_desde" type="date" class="form-control shadow-none">
          </div>
          <div class="col-6">
            <label class="small fw-bold text-dark mb-1">Hasta (opcional)</label>
            <input aria-label="Hasta (opcional)" v-model="form.fecha_hasta" type="date" class="form-control shadow-none">
            <span class="text-muted small">Vacío = indefinido</span>
          </div>
        </div>
      </form>

      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="submit" form="formRecargo" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="procesando">
          <span v-if="procesando" class="spinner-border spinner-border-sm me-1"></span>
          {{ procesando ? 'Guardando...' : (modoModal === 'editar' ? 'Guardar cambios' : 'Crear recargo') }}
        </button>
      </template>
    </ModalBase>

  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, reactive, computed, onMounted, inject, watch } from 'vue'
import { normalizarTexto } from '@/utils/texto'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import SelectBuscador from '@/components/comunes/SelectBuscador.vue'
import { plural, porcentaje } from '@/utils/aportes'
import { fechaArg } from '@/utils/fechas'
import { hayFiltrosPuestos, pestanasPorEstado } from '@/utils/filtros'
import { hoyISO } from '@/utils/solicitudesInstitucionales'
import { usePaginacion } from '@/composables/usePaginacion'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'

useHead({ title: 'Recargos de porcentaje | AAAB' })

const COLUMNAS = [
  { clave: 'arbitro', titulo: 'Árbitro' },
  { clave: 'porcentaje', titulo: 'Porcentaje' },
  { clave: 'motivo', titulo: 'Motivo' },
  { clave: 'vigencia', titulo: 'Vigencia' }
]
const ESTADOS = [
  { clave: 'activo', etiqueta: 'Activos' },
  { clave: 'finalizado', etiqueta: 'Finalizados' }
]

const notificar = inject('notificar')
const toast = inject('toast')

const cargando = ref(false)
const procesando = ref(false)
const recargos = ref([])
const arbitros = ref([])

const filtros = reactive({ busqueda: '', estado: '' })
const hayFiltros = computed(() => hayFiltrosPuestos(filtros))
const paginaActual = ref(1)
const registrosPorPagina = 20

const mostrarModal = ref(false)
const modoModal = ref('nuevo')
const recargoEnEdicion = ref(null)
const formBase = () => ({ id_arbitro: '', porcentaje: null, motivo: '', fecha_desde: hoyISO(), fecha_hasta: '' })
const form = reactive(formBase())
const { hayCambios } = useCambiosSinGuardar(form, mostrarModal)


const estaActivo = (r) => {
  if (!r.activo || Number(r.activo) === 0) return false
  return !r.fecha_hasta || String(r.fecha_hasta).slice(0, 10) >= hoyISO()
}

const buscados = computed(() => {
  const texto = normalizarTexto(filtros.busqueda)
  return recargos.value.filter(r => normalizarTexto(`${r.arbitro} ${r.motivo}`).includes(texto)).sort((a, b) => b.id - a.id)
})
const estaEn = (r, estado) => estaActivo(r) === (estado === 'activo')
const pestanasEstado = computed(() => pestanasPorEstado(ESTADOS, buscados.value, estaEn, filtros.estado, 'Todos'))
const recargosFiltrados = computed(() => buscados.value.filter(r => !filtros.estado || estaEn(r, filtros.estado)))

const { totalPaginas, paginados: recargosPaginados } = usePaginacion(recargosFiltrados, registrosPorPagina, paginaActual)

watch(filtros, () => { paginaActual.value = 1 }, { deep: true })


const limpiarFiltros = () => { filtros.busqueda = ''; filtros.estado = '' }

const errorCarga = ref(false)
const obtenerRecargos = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({ entity: 'tesoreria', action: 'obtenerOverridesPorcentaje', payload: {} })
    errorCarga.value = !res.ok
    if (res.ok) recargos.value = Array.isArray(res.payload) ? res.payload : []
  } finally {
    cargando.value = false
  }
}

const cargarArbitros = async () => {
  try {
    const res = await api.get({ entity: 'arbitros', action: 'getArbitros' })
    let lista = Array.isArray(res) ? res : (res.payload ?? [])
    lista.sort((a, b) => `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`))
    arbitros.value = lista
  } catch (err) {
    console.error('Error cargando árbitros:', err)
  }
}

// ====================================================
//  MODAL NUEVO / EDITAR
// ====================================================
const abrirModalNuevo = () => {
  modoModal.value = 'nuevo'
  recargoEnEdicion.value = null
  Object.assign(form, formBase())
  mostrarModal.value = true
}

const abrirModalEditar = (r) => {
  modoModal.value = 'editar'
  recargoEnEdicion.value = r
  Object.assign(form, {
    id_arbitro: r.id_arbitro ?? '',
    porcentaje: r.porcentaje !== null && r.porcentaje !== undefined ? Number(r.porcentaje) : null,
    motivo: r.motivo || '',
    fecha_desde: r.fecha_desde ? String(r.fecha_desde).slice(0, 10) : '',
    fecha_hasta: r.fecha_hasta ? String(r.fecha_hasta).slice(0, 10) : '',
  })
  mostrarModal.value = true
}

const opcionesArbitros = computed(() => arbitros.value.map(a => ({ valor: a.id, etiqueta: `${a.apellido}, ${a.nombre}` })))

const confirmarGuardado = () => {
  if (modoModal.value !== 'editar' && !form.id_arbitro) {
    toast({ titulo: 'Falta completar', mensaje: 'Elegí un árbitro.', tipo: 'danger' })
    return
  }
  if (form.fecha_desde && form.fecha_hasta && form.fecha_hasta < form.fecha_desde) {
    toast({ titulo: 'Error', mensaje: 'La fecha "Hasta" no puede ser anterior a "Desde".', tipo: 'danger' })
    return
  }
  const esEdicion = modoModal.value === 'editar'
  notificar({
    titulo: esEdicion ? '¿Guardar cambios?' : '¿Crear recargo?',
    mensaje: esEdicion
      ? `Se actualizará el recargo de ${recargoEnEdicion.value?.arbitro}.`
      : 'Se aplicará un recargo de porcentaje sobre el aporte de este árbitro y se le notificará.',
    tipo: 'success',
    alConfirmar: guardarRecargo
  })
}

const guardarRecargo = async () => {
  procesando.value = true
  const esEdicion = modoModal.value === 'editar'
  try {
    const payload = {
      porcentaje: form.porcentaje,
      motivo: form.motivo,
      fecha_desde: form.fecha_desde || undefined,
      fecha_hasta: form.fecha_hasta || (esEdicion ? null : undefined)
    }
    if (esEdicion) {
      payload.id = recargoEnEdicion.value.id
    } else {
      payload.id_arbitro = form.id_arbitro
    }

    const res = await api.post({
      entity: 'tesoreria',
      action: esEdicion ? 'editarOverridePorcentaje' : 'crearOverridePorcentaje',
      payload
    })
    if (res.ok && res.payload?.success !== false) {
      mostrarModal.value = false
      await obtenerRecargos()
      toast({
        titulo: 'Éxito',
        mensaje: esEdicion ? 'El recargo se actualizó correctamente.' : 'El recargo se creó y se notificó al árbitro.',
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

// ====================================================
//  FINALIZAR
// ====================================================
const confirmarFinalizar = (r) => {
  notificar({
    titulo: '¿Finalizar recargo?',
    mensaje: `Se dará por finalizado el recargo de ${r.arbitro} a partir de hoy.`,
    tipo: 'danger',
    alConfirmar: () => finalizar(r.id)
  })
}

const finalizar = async (id) => {
  const res = await api.post({ entity: 'tesoreria', action: 'finalizarOverridePorcentaje', payload: { id } })
  if (!res.ok) {
    toast({ titulo: 'Error', mensaje: res.message || 'No se pudo finalizar el recargo.', tipo: 'danger' })
    return
  }
  obtenerRecargos()
  toast({ titulo: 'Finalizado', mensaje: 'El recargo fue dado de baja.', tipo: 'success' })
}

// ====================================================
//  ELIMINAR
// ====================================================
const confirmarEliminar = (r) => {
  notificar({
    titulo: '¿Eliminar recargo?',
    mensaje: `Se borra el recargo del ${porcentaje(r.porcentaje)} de ${r.arbitro}, como si no se hubiera cargado, y no se puede recuperar. Los meses sin cerrar vuelven al porcentaje general al recalcularlos; los cerrados no cambian. Si ya no corresponde de hoy en adelante, usá Finalizar.`,
    tipo: 'danger',
    textoConfirmar: 'Eliminar',
    alConfirmar: () => eliminar(r.id)
  })
}

const eliminar = async (id) => {
  const res = await api.post({ entity: 'tesoreria', action: 'eliminarOverridePorcentaje', payload: { id } })
  if (res.ok) toast({ titulo: 'Eliminado', mensaje: 'El recargo se eliminó.', tipo: 'success' })
  else toast({ titulo: 'No se eliminó', mensaje: res.message || 'El servidor rechazó la solicitud.', tipo: 'danger' })
  obtenerRecargos()
}

onMounted(() => {
  obtenerRecargos()
  cargarArbitros()
})
</script>

<style scoped>

</style>
