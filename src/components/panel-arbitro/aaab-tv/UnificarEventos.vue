<template>
  <ModalBase :show="mostrar" titulo="Unificar eventos" icono="bi-intersect" color-icono="bg-danger-subtle text-danger"
             max-width="640px" @close="cerrar">
    <template v-if="mostrar">
      <p class="small text-muted mb-3">
        Elegí los eventos del mismo partido e indicá qué parte es cada uno. Se crea un evento nuevo con todas las situaciones
        y los minutos acumulados (el 2.º tiempo arranca en el 30'). Tus eventos originales no cambian.
      </p>

      <p v-if="!disponibles.length" class="small text-muted mb-0">No tenés eventos con situaciones marcadas para unificar.</p>

      <ul v-else class="list-unstyled d-flex flex-column gap-2 mb-3">
        <li v-for="ev in disponibles" :key="ev.id" class="border rounded-3 p-2 d-flex flex-wrap align-items-center gap-2"
            :class="{ 'border-danger': elegido(ev.id) }">
          <div class="form-check m-0 flex-grow-1 min-w-0">
            <input :id="`unificar-${ev.id}`" class="form-check-input" type="checkbox" :checked="elegido(ev.id)" @change="alternar(ev)">
            <label :for="`unificar-${ev.id}`" class="form-check-label d-block">
              <span class="fw-bold d-block text-truncate">{{ ev.partido || 'Partido sin nombre' }}</span>
              <span class="small text-muted">{{ fechaDMA(ev.fecha) }} · {{ ev.cantidadTags }} {{ ev.cantidadTags === 1 ? 'situación' : 'situaciones' }}</span>
            </label>
          </div>
          <template v-if="elegido(ev.id)">
            <label :for="`unificar-parte-${ev.id}`" class="visually-hidden">Parte del partido de {{ ev.partido }}</label>
            <select :id="`unificar-parte-${ev.id}`" v-model="partes[ev.id]" class="form-select form-select-sm selector-parte"
                    :class="{ 'is-invalid': intento && parteRepetida(ev.id) }">
              <option value="" disabled>Parte…</option>
              <option v-for="(p, clave) in PARTES_PARTIDO" :key="clave" :value="clave">{{ p.nombre }}</option>
            </select>
          </template>
        </li>
      </ul>

      <div v-if="disponibles.length" class="row g-2">
        <div class="col-12 col-sm-8">
          <label for="unificar-partido" class="form-label small fw-bold mb-1">Partido</label>
          <input id="unificar-partido" v-model="partido" type="text" maxlength="200" class="form-control form-control-sm"
                 :class="{ 'is-invalid': intento && !partido.trim() }" placeholder="Ej. Ferro vs. SAG Villa Ballester">
        </div>
        <div class="col-12 col-sm-4">
          <label for="unificar-fecha" class="form-label small fw-bold mb-1">Fecha</label>
          <input id="unificar-fecha" v-model="fecha" type="date" class="form-control form-control-sm">
        </div>
      </div>

      <p v-if="intento && error" class="small text-danger fw-semibold mt-3 mb-0" role="alert">{{ error }}</p>
    </template>

    <template #footer>
      <div class="d-flex justify-content-end gap-2 w-100">
        <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold" :disabled="guardando" @click="cerrar">Cancelar</button>
        <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold" :disabled="guardando || !disponibles.length" @click="unificar">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
          Unificar
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, reactive, computed, watch, inject } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import { useAaabTv, PARTES_PARTIDO, MODO_UNIFICADO, errorUnificacion } from '@/composables/useAaabTv'
import { fechaDMA } from '@/utils/fechas'

// Une los eventos de un mismo partido (cada tiempo se marca aparte) en un evento nuevo para las estadísticas
const props = defineProps({
  mostrar: { type: Boolean, default: false },
  // Resúmenes de Mis eventos
  eventos: { type: Array, default: () => [] }
})
const emit = defineEmits(['cerrar', 'unificado'])

const toast = inject('toast')
const { unificarEventos } = useAaabTv()

// Un evento unificado no se vuelve a unificar; uno sin situaciones no aporta nada
const disponibles = computed(() => props.eventos.filter(e => e.modo !== MODO_UNIFICADO && e.cantidadTags > 0))

// Orden en que se tildaron (el primero da el nombre y la fecha) e id del evento → parte
const orden = ref([])
const partes = reactive({})
const partido = ref('')
const fecha = ref('')
const intento = ref(false)
const guardando = ref(false)

watch(() => props.mostrar, (abierto) => {
  if (!abierto) return
  orden.value = []
  Object.keys(partes).forEach(k => delete partes[k])
  partido.value = ''
  fecha.value = ''
  intento.value = false
})

const SUFIJO = 'Partido completo'
const nombrePartidoCompleto = (nombre = '') => {
  const base = String(nombre).trim()
  if (!base) return SUFIJO
  return base.toLowerCase().includes(SUFIJO.toLowerCase()) ? base : `${base} · ${SUFIJO}`
}

const elegido = (id) => orden.value.includes(id)
const elegidos = computed(() => orden.value.map(id => ({ idEvento: id, parte: partes[id] || '' })))
const error = computed(() => errorUnificacion(elegidos.value, partido.value))
const parteRepetida = (id) => !partes[id] || orden.value.some(otro => otro !== id && partes[otro] === partes[id])

const alternar = (ev) => {
  if (elegido(ev.id)) {
    orden.value = orden.value.filter(id => id !== ev.id)
    delete partes[ev.id]
    return
  }
  // Se propone la primera parte que todavía no se usó
  const usadas = orden.value.map(id => partes[id])
  partes[ev.id] = Object.keys(PARTES_PARTIDO).find(p => !usadas.includes(p)) || ''
  orden.value = [...orden.value, ev.id]
  // El nombre propuesto: el del primer evento elegido, como partido completo (se puede cambiar)
  if (orden.value.length === 1) {
    partido.value = partido.value || nombrePartidoCompleto(ev.partido)
    fecha.value = fecha.value || ev.fecha || ''
  }
}

const cerrar = () => {
  if (!guardando.value) emit('cerrar')
}

const unificar = async () => {
  intento.value = true
  if (error.value) return
  guardando.value = true
  try {
    const res = await unificarEventos({ partido: partido.value, fecha: fecha.value, elegidos: elegidos.value })
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo unificar', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    const n = res.payload.tags.length
    toast({ tipo: 'success', titulo: 'Partido completo', mensaje: `“${res.payload.partido}” quedó en Mis eventos con ${n} ${n === 1 ? 'situación' : 'situaciones'}.` })
    emit('unificado', res.payload)
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.selector-parte { width: auto; min-width: 11rem; }
</style>
