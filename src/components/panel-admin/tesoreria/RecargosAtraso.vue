<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Recargo a quienes no pagaron a tiempo el último cierre</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!busqueda" @click="busqueda = ''" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando deudas" />
          <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
          <EstadoVacio v-else-if="!cierre" icono="bi-calendar-x" titulo="Todavía no hay meses cerrados" mensaje="El plazo para pagar se elige al cerrar el mes." />

          <template v-else>
            <div class="border rounded-3 p-3 mb-3 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
              <div>
                <strong class="d-block">Cierre de {{ nombreMes(cierre.periodo) }}</strong>
                <span class="small text-muted">
                  <template v-if="!cierre.vence_el">No tiene fecha límite: sin ella no se pueden aplicar recargos.</template>
                  <template v-else-if="cierre.vencido">Se podía pagar hasta el {{ fechaArg(cierre.vence_el) }} · Recargo del {{ porcentaje(cierre.porcentaje) }} sobre la deuda</template>
                  <template v-else>Se puede pagar hasta el {{ fechaArg(cierre.vence_el) }}. Los recargos se aplican desde el día siguiente.</template>
                </span>
              </div>
              <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3 flex-shrink-0" @click="abrirPlazo">{{ cierre.vence_el ? 'Cambiar plazo' : 'Poner fecha límite' }}</button>
            </div>

            <PestanasSeccion v-model="pestana" :pestanas="pestanas" class="mb-3" />
            <div class="barra-filtros mb-3">
              <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por árbitro" aria-label="Buscar por árbitro">
            </div>

            <!-- DEUDAS -->
            <template v-if="pestana === 'deudas'">
              <EstadoVacio v-if="!deudasVisibles.length" icono="bi-check2-circle" :titulo="busqueda ? 'Nadie coincide con la búsqueda' : 'No queda nadie con deuda sin resolver'" />
              <template v-else>
                <label v-if="cierre.vencido && seleccionables.length" class="d-inline-flex align-items-center gap-2 fw-bold small mb-2">
                  <input type="checkbox" class="form-check-input shadow-none mt-0" :checked="todas" :indeterminate="!todas && elegidas.length > 0" @change="elegidas = todas ? [] : seleccionables.map(p => p.id)">
                  Seleccionar todas
                </label>
                <ul class="list-unstyled border rounded-3 mb-0">
                  <li v-for="p in deudasVisibles" :key="p.id" class="fila">
                    <component :is="cierre.vencido ? 'label' : 'div'" class="d-flex align-items-start gap-3 px-3 py-2 mb-0">
                      <input v-if="cierre.vencido" v-model="elegidas" type="checkbox" class="form-check-input shadow-none flex-shrink-0" :value="p.id" :disabled="!seleccionable(p)">
                      <span class="min-w-0 flex-grow-1">
                        <span class="d-block fw-semibold text-break">{{ p.arbitro }}</span>
                        <span class="d-block small text-muted">Debía {{ dinero(p.deuda) }}<template v-if="p.pagado"> · Pagó o se le acreditó {{ dinero(p.pagado) }}</template></span>
                        <span v-if="p.pagado_tarde" class="d-block small text-muted">Después del plazo pagó {{ dinero(p.pagado_tarde) }}</span>
                        <span v-if="p.en_revision" class="d-block small texto-aviso">Informó a tiempo una transferencia de {{ dinero(p.en_revision) }}: verificala antes de aplicar el recargo</span>
                      </span>
                      <span class="text-end flex-shrink-0">
                        <strong class="d-block text-nowrap text-danger">{{ dinero(cierre.vencido ? p.recargo : p.impago) }}</strong>
                        <span class="small text-muted">{{ cierre.vencido ? `sobre ${dinero(p.impago)}` : 'le falta pagar' }}</span>
                      </span>
                    </component>
                  </li>
                </ul>
              </template>
            </template>

            <!-- RESUELTOS -->
            <template v-else>
              <EstadoVacio v-if="!resueltosVisibles.length" icono="bi-inbox" :titulo="busqueda ? 'Nadie coincide con la búsqueda' : 'Todavía no se aplicaron recargos de este cierre'" />
              <ul v-else class="list-unstyled border rounded-3 mb-0">
                <li v-for="r in resueltosVisibles" :key="r.id" class="fila d-flex align-items-start gap-3 px-3 py-2">
                  <span class="min-w-0 flex-grow-1">
                    <span class="d-block fw-semibold text-break">{{ r.arbitro }}</span>
                    <span class="d-block small text-muted">{{ dinero(r.monto) }} sobre {{ dinero(r.deuda) }} · {{ fechaArg(r.fecha) }}</span>
                  </span>
                  <span class="estado-pill flex-shrink-0" :class="ESTADOS_RESUELTO[r.estado]?.clase">{{ ESTADOS_RESUELTO[r.estado]?.texto }}</span>
                </li>
              </ul>
              <p v-if="resueltos.some(r => r.estado === 'aplicado')" class="small text-muted mt-2 mb-0">Un recargo aplicado se anula en Movimientos, mientras ese mes siga abierto.</p>
            </template>
          </template>
        </div>

        <div v-if="elegidas.length && pestana === 'deudas'" class="barra-acciones bg-white border-top p-3 d-flex flex-column flex-md-row align-items-md-center gap-3">
          <div class="flex-grow-1">
            <strong class="d-block">{{ plural(elegidas.length, 'recargo', 'recargos') }} por {{ dinero(totalElegido) }}</strong>
            <label class="d-inline-flex align-items-center gap-2 small">
              <input v-model="avisar" type="checkbox" class="form-check-input shadow-none mt-0">Avisar a cada persona
            </label>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-light border rounded-pill fw-bold px-4 flex-fill" :disabled="guardando" @click="confirmar('omitir')">No aplicar</button>
            <button type="button" class="btn btn-danger rounded-pill fw-bold px-4 flex-fill" :disabled="guardando" @click="confirmar('aplicar')">
              <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Aplicar' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <ModalBase :show="editandoPlazo" titulo="Plazo para pagar" icono="event" colorIcono="bg-danger-subtle text-danger" maxWidth="420px" @close="editandoPlazo = false">
      <form id="formPlazo" class="text-start d-flex flex-column gap-3" @submit.prevent="guardarPlazo">
        <div>
          <label for="plazo-vence" class="form-label small fw-bold mb-1">Se puede pagar hasta el *</label>
          <input id="plazo-vence" v-model="plazo.vence" type="date" class="form-control shadow-none" :min="hoyISO()" required>
        </div>
        <label class="d-flex align-items-center gap-2 small">
          <input v-model="plazo.notificar" type="checkbox" class="form-check-input shadow-none mt-0">Avisar a quienes deben
        </label>
      </form>
      <template #footer>
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0" @click="editandoPlazo = false">Cancelar</button>
        <button type="submit" form="formPlazo" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar' }}
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import { dinero, nombreMes, plural, plazoSugerido, porcentaje } from '@/utils/aportes'
import { fechaArg } from '@/utils/fechas'
import { hoyISO } from '@/utils/solicitudesInstitucionales'
import { coincideEnTexto } from '@/utils/texto'

useHead({ title: 'Recargos por atraso | AAAB' })
const notificar = inject('notificar')
const toast = inject('toast')
const { cargarPendientes } = useModulosAdmin()

const ESTADOS_RESUELTO = {
  aplicado: { texto: 'Aplicado', clase: 'estado-verde' },
  sin_aplicar: { texto: 'No se aplicó', clase: 'estado-gris' },
  anulado: { texto: 'Anulado', clase: 'estado-gris' }
}

const cierre = ref(null) // { id, periodo, vence_el, porcentaje, vencido }
const personas = ref([]) // [{ id, arbitro, deuda, pagado, pagado_tarde, en_revision, impago, recargo }]
const resueltos = ref([]) // [{ id, arbitro, deuda, monto, fecha, estado }]
const elegidas = ref([])
const avisar = ref(true)
const cargando = ref(true)
const errorCarga = ref(false)
const guardando = ref(false)

// Con una transferencia informada a tiempo, primero hay que verificarla
const seleccionable = (p) => !p.en_revision && p.recargo > 0

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'recargos_atraso', action: 'obtenerRecargosAtraso', payload: {} })
  errorCarga.value = !res.ok
  if (res.ok) {
    cierre.value = res.payload.cierre
    personas.value = res.payload.personas
    resueltos.value = res.payload.resueltos
    elegidas.value = cierre.value?.vencido ? personas.value.filter(seleccionable).map(p => p.id) : []
  }
  cargando.value = false
}
onMounted(cargar)

const busqueda = ref('')
const pestana = ref('deudas')
const pestanas = computed(() => [
  { clave: 'deudas', etiqueta: cierre.value?.vencido ? 'Para aplicar' : 'Les falta pagar', cantidad: personas.value.length },
  { clave: 'resueltos', etiqueta: 'Resueltos', cantidad: resueltos.value.length }
])
const deudasVisibles = computed(() => personas.value.filter(p => coincideEnTexto([p.arbitro], busqueda.value)))
const resueltosVisibles = computed(() => resueltos.value.filter(r => coincideEnTexto([r.arbitro], busqueda.value)))
const seleccionables = computed(() => personas.value.filter(seleccionable))
const todas = computed(() => elegidas.value.length === seleccionables.value.length)
const totalElegido = computed(() => personas.value.filter(p => elegidas.value.includes(p.id)).reduce((suma, p) => suma + p.recargo, 0))

const confirmar = (accion) => {
  const aplicar = accion === 'aplicar'
  notificar({
    titulo: aplicar ? '¿Aplicar los recargos?' : '¿No aplicar el recargo?',
    mensaje: aplicar
      ? `Se cargan ${plural(elegidas.value.length, 'débito', 'débitos')} por ${dinero(totalElegido.value)} con fecha de hoy.${avisar.value ? ' Cada persona recibe un aviso; por mail, solo quien no tiene activadas las notificaciones.' : ' No se avisa a nadie.'}`
      : `${plural(elegidas.value.length, 'persona queda', 'personas quedan')} sin recargo por el cierre de ${nombreMes(cierre.value.periodo)}. Su deuda no cambia.`,
    tipo: 'danger',
    textoConfirmar: aplicar ? 'Aplicar' : 'No aplicar',
    alConfirmar: () => resolver(accion)
  })
}

const resolver = async (accion) => {
  guardando.value = true
  try {
    const pedidos = personas.value.filter(p => elegidas.value.includes(p.id)).map(p => ({ id: p.id, monto: p.recargo }))
    const res = await api.post({ entity: 'recargos_atraso', action: 'resolverRecargosAtraso', payload: { id_cierre: cierre.value.id, accion, notificar: avisar.value, personas: pedidos } })
    if (!res.ok) throw new Error(res.message || 'El servidor rechazó la solicitud.')
    const { resueltos: hechos, desactualizados } = res.payload
    toast({
      titulo: accion === 'aplicar' ? 'Recargos aplicados' : 'Sin recargo',
      mensaje: `${plural(hechos, 'persona', 'personas')}.${desactualizados ? ` ${plural(desactualizados, 'cambió', 'cambiaron')} mientras tanto: revisá la lista.` : ''}`,
      tipo: desactualizados ? 'warning' : 'success'
    })
    await cargar()
    cargarPendientes()
  } catch (err) {
    toast({ titulo: 'No se guardaron los recargos', mensaje: err.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}

const editandoPlazo = ref(false)
const plazo = reactive({ vence: '', notificar: true })
const abrirPlazo = () => {
  const actual = String(cierre.value.vence_el || '').slice(0, 10)
  Object.assign(plazo, { vence: actual >= hoyISO() ? actual : plazoSugerido(hoyISO()), notificar: true })
  editandoPlazo.value = true
}
const guardarPlazo = async () => {
  guardando.value = true
  try {
    const res = await api.post({ entity: 'recargos_atraso', action: 'cambiarPlazoCierre', payload: { id_cierre: cierre.value.id, vence: plazo.vence, notificar: plazo.notificar } })
    if (!res.ok) throw new Error(res.message || 'El servidor rechazó la solicitud.')
    editandoPlazo.value = false
    toast({ titulo: 'Plazo guardado', mensaje: `Se puede pagar hasta el ${fechaArg(plazo.vence)}.`, tipo: 'success' })
    await cargar()
    cargarPendientes()
  } catch (err) {
    toast({ titulo: 'No se guardó el plazo', mensaje: err.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.fila + .fila { border-top: 1px solid var(--bs-border-color); }
.fila label { cursor: pointer; }
.texto-aviso { color: var(--bs-warning-text-emphasis); }
.barra-acciones { position: sticky; bottom: 0; z-index: 2; }
</style>
