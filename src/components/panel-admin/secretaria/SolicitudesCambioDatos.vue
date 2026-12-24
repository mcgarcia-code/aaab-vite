<template>
  <ModalBase :show="show" icono="history" color-icono="bg-danger-subtle text-danger" max-width="800px" @close="emit('close')">
    <template #header>
      <div class="text-center">
        <span class="fw-bold fs-5">Solicitudes de Cambios</span>
      </div>
    </template>

    <PestanasSeccion
      v-model="estado"
      llenar
      class="mb-3"
      :pestanas="[{ clave: 'enviado', etiqueta: 'Pendientes', cantidad: pendientes || null }, { clave: 'aprobado', etiqueta: 'Aprobadas' }, { clave: 'rechazado', etiqueta: 'Rechazadas' }]"
    />
    <input v-model="busqueda" type="search" class="form-control form-control-sm shadow-none mb-2" placeholder="Buscar por nombre, DNI o lo que pidió" aria-label="Buscar por nombre, DNI o lo que pidió">
    <p v-if="!cargando && !errorCarga && total" class="small text-muted mb-3">{{ total }} {{ total === 1 ? 'solicitud' : 'solicitudes' }}</p>

    <EstadoCargando v-if="cargando" texto="Cargando solicitudes" />
    <EstadoVacio
      v-else-if="!solicitudes.length"
      :error="errorCarga"
      :icono="VACIOS[estado].icono"
      :titulo="busqueda.trim() ? 'No hay solicitudes que coincidan con la búsqueda' : VACIOS[estado].titulo"
      @reintentar="cargar"
    />

    <template v-else>
      <div v-for="sol in solicitudes" :key="sol.id"
           class="shadow-sm mb-3 bg-white p-3 rounded-3 border"
           :class="{'border-success-subtle': sol.estado === 'aprobado', 'border-danger-subtle': sol.estado === 'rechazado'}">

        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
          <div style="flex: 1 1 0%; min-width: 0;">
            <div class="text-xs fw-bold text-muted mb-1">{{ sol.fecha }}</div>
            <strong class="d-block text-dark mb-1 fs-6 text-uppercase">{{ sol.arbitro_nombre }}</strong>
            <p class="m-0 small text-secondary bg-light p-2 rounded border border-light-subtle texto-pre-line" style="line-height: 1.4; text-align: justify; word-break: break-word;">{{ sol.mensaje }}</p>
            <p v-if="sol.estado === 'rechazado' && sol.motivo_rechazo" class="m-0 mt-2 small text-danger-emphasis bg-danger-subtle p-2 rounded texto-pre-line" style="word-break: break-word;"><strong>Motivo del rechazo:</strong> {{ sol.motivo_rechazo }}</p>
          </div>

          <div v-if="enRechazo !== sol.id" class="d-flex flex-column align-items-start align-items-md-end gap-2" style="flex: 0 0 auto;">
            <span class="estado-pill align-self-start align-self-md-end" :class="'estado-' + sol.estado">{{ sol.estado.toUpperCase() }}</span>

            <div v-if="sol.estado === 'enviado'" class="d-flex flex-wrap flex-md-nowrap gap-2 mt-2 w-100 justify-content-start justify-content-md-end">
              <button type="button" class="btn btn-sm btn-outline-secondary d-flex align-items-center justify-content-center gap-1 fw-bold flex-fill" title="Abrir legajo para editar" @click="emit('legajo', sol)">
                <i class="bi bi-pencil texto-16px"></i> LEGAJO
              </button>
              <button type="button" class="btn btn-sm btn-danger rounded-pill fw-bold flex-fill" :disabled="guardando" @click="abrirRechazo(sol)">RECHAZAR</button>
              <button type="button" class="btn btn-sm btn-success fw-bold flex-fill" :disabled="guardando" @click="cambiarEstado(sol, 'aprobado')">APROBAR</button>
            </div>
          </div>
        </div>

        <div v-if="enRechazo === sol.id" class="mt-3 pt-3 border-top text-start">
          <label :for="'motivo-rechazo-' + sol.id" class="small fw-bold text-dark mb-1">Motivo del rechazo *</label>
          <textarea :id="'motivo-rechazo-' + sol.id" v-model="motivo" class="form-control shadow-none border-secondary-subtle" rows="3" placeholder="Ej: El DNI no coincide con la documentación presentada..."></textarea>
          <small class="text-muted d-block mt-1">El árbitro lo va a ver en su panel y le llega por aviso y email.</small>
          <div class="d-flex gap-2 mt-2 justify-content-end">
            <button type="button" class="btn btn-sm btn-light border rounded-pill px-3 fw-bold" :disabled="guardando" @click="enRechazo = null">CANCELAR</button>
            <button type="button" class="btn btn-sm btn-danger rounded-pill px-3 fw-bold" :disabled="motivo.trim().length < 5 || guardando" @click="cambiarEstado(sol, 'rechazado')">
              <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
              CONFIRMAR RECHAZO
            </button>
          </div>
        </div>
      </div>

      <BarraPaginacion v-model="pagina" :total="paginas" :subir="false" class="mt-3" />
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, inject, watch, onMounted, onBeforeUnmount } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'

// Pedidos de cambio de datos de los árbitros: todo el historial, con buscador y de a una página.
// La búsqueda y las páginas las resuelve el servidor.
const props = defineProps({ show: { type: Boolean, default: false } })
const emit = defineEmits(['close', 'legajo', 'pendientes'])

const notificar = inject('notificar')
const toast = inject('toast')

const VACIOS = {
  enviado: { icono: 'bi-inbox', titulo: 'No hay solicitudes pendientes' },
  aprobado: { icono: 'bi-check-circle', titulo: 'No hay solicitudes aprobadas' },
  rechazado: { icono: 'bi-x-circle', titulo: 'No hay solicitudes rechazadas' }
}

const estado = ref('enviado')
const busqueda = ref('')
const pagina = ref(1)
const paginas = ref(1)
const total = ref(0)
const pendientes = ref(0)
const solicitudes = ref([])
const cargando = ref(false)
const errorCarga = ref(false)

const enRechazo = ref(null)
const motivo = ref('')
const guardando = ref(false)

let pedido = 0
let temporizador = null

const cargar = async () => {
  clearTimeout(temporizador)
  const actual = ++pedido
  cargando.value = true
  errorCarga.value = false
  enRechazo.value = null
  const res = await api.get({
    entity: 'datos_personales',
    action: 'buscarSolicitudes',
    payload: { estado: estado.value, busqueda: busqueda.value.trim(), pagina: pagina.value }
  })
  if (actual !== pedido) return // se pidió otra cosa mientras respondía
  cargando.value = false
  if (!res?.ok || !res.payload) {
    errorCarga.value = true
    solicitudes.value = []
    return
  }
  solicitudes.value = res.payload.solicitudes
  total.value = res.payload.total
  paginas.value = res.payload.paginas
  pagina.value = res.payload.pagina
  pendientes.value = res.payload.pendientes
  emit('pendientes', res.payload.pendientes)
}

// Con otra búsqueda o pestaña se vuelve a la primera página
const desdeElPrincipio = () => {
  if (pagina.value === 1) cargar()
  else pagina.value = 1
}
watch(pagina, cargar)
watch(estado, desdeElPrincipio)
watch(busqueda, () => {
  clearTimeout(temporizador)
  temporizador = setTimeout(desdeElPrincipio, 350)
})

watch(() => props.show, (abierto) => {
  if (!abierto) return
  if (estado.value === 'enviado' && !busqueda.value && pagina.value === 1) {
    cargar()
    return
  }
  estado.value = 'enviado'
  busqueda.value = ''
  pagina.value = 1
})

const abrirRechazo = (sol) => {
  enRechazo.value = sol.id
  motivo.value = ''
}

const cambiarEstado = async (sol, nuevo) => {
  if (guardando.value) return
  const rechaza = nuevo === 'rechazado'
  const texto = motivo.value.trim()
  if (rechaza && texto.length < 5) return
  guardando.value = true
  const res = await api.post({
    entity: 'datos_personales',
    action: 'cambiarEstadoSolicitud',
    payload: { id_historial: sol.id, nuevo_estado: nuevo, ...(rechaza ? { motivo: texto } : {}) }
  })
  guardando.value = false
  if (!res?.ok) {
    notificar({ titulo: 'Error', mensaje: res?.message || `No se pudo ${rechaza ? 'rechazar' : 'aprobar'}.`, tipo: 'danger' })
    return
  }
  toast({ titulo: 'Éxito', mensaje: rechaza ? 'Se rechazó la solicitud y se le avisó al árbitro con el motivo.' : 'Se aprobó la solicitud de cambios.', tipo: 'success' })
  cargar()
  emit('close')
}

onMounted(cargar)
onBeforeUnmount(() => clearTimeout(temporizador))
</script>
