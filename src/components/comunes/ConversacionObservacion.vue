<template>
  <section v-if="visible" class="border rounded p-3 mb-3" aria-labelledby="titulo-conversacion">
    <div class="d-flex align-items-center gap-2 mb-2">
      <h6 id="titulo-conversacion" class="fw-bold m-0 small text-uppercase text-dark d-flex align-items-center gap-2">
        <i class="bi bi-chat-dots text-danger" aria-hidden="true"></i> Conversación con {{ comoCoordinacion ? 'el observador' : 'la coordinación' }}
      </h6>
      <span v-if="estado.cerrada" class="badge rounded-pill bg-secondary ms-auto"><i class="bi bi-lock-fill me-1" aria-hidden="true"></i>Terminada</span>
    </div>

    <div v-if="cargando" class="small text-muted py-2" role="status">
      <span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span> Cargando conversación...
    </div>
    <p v-else-if="error" class="small text-danger mb-0" role="alert">{{ error }}</p>

    <template v-else>
      <p v-if="!mensajes.length" class="small text-muted mb-2">
        {{ comoCoordinacion ? 'El observador todavía no respondió.' : '¿Querés responder a la revisión? Escribí acá: le llega a la coordinación general.' }}
      </p>

      <ul v-else class="list-unstyled m-0 d-flex flex-column gap-2 mb-2">
        <li v-for="m in mensajes" :key="m.id" class="d-flex" :class="esPropio(m) ? 'justify-content-end' : 'justify-content-start'">
          <div class="burbuja rounded-3 px-3 py-2" :class="esPropio(m) ? 'propia' : 'ajena'">
            <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
              <strong class="texto-075">{{ m.emisor_nombre }}</strong>
              <span v-if="m.emisor_tipo === 'coordinacion'" class="badge rounded-pill bg-danger-subtle text-danger texto-07">Coordinación</span>
              <span class="texto-07 text-muted">{{ fechaHora(m.fecha) }}</span>
            </div>
            <p class="small m-0 texto-pre-line">{{ m.mensaje }}</p>
          </div>
        </li>
      </ul>

      <p v-if="estado.cerrada" class="small text-muted mb-0">
        <i class="bi bi-lock" aria-hidden="true"></i> La coordinación general dio por terminada la conversación{{ estado.cerrada_el ? ` el ${fechaHora(estado.cerrada_el)}` : '' }}.
      </p>

      <form v-else-if="estado.puede_escribir" novalidate @submit.prevent="enviar">
        <label :for="`mensaje-obs-${idObservacion}`" class="visually-hidden">Escribir un mensaje</label>
        <textarea :id="`mensaje-obs-${idObservacion}`" v-model="texto" rows="3" maxlength="2000" class="form-control form-control-sm"
                  :class="{ 'is-invalid': intento && !texto.trim() }"
                  :placeholder="comoCoordinacion ? 'Escribí tu respuesta al observador' : 'Escribí tu respuesta a la coordinación'"></textarea>
        <div class="invalid-feedback">Escribí el mensaje.</div>
        <div class="d-flex flex-wrap gap-2 justify-content-end mt-2">
          <button v-if="estado.puede_cerrar" type="button" class="btn btn-sm btn-light border rounded-pill fw-bold px-3 me-auto"
                  :disabled="cerrando || enviando" @click="confirmarCierre">
            <span v-if="cerrando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
            <i v-else class="bi bi-check2-circle me-1" aria-hidden="true"></i> Dar por terminada
          </button>
          <button type="submit" class="btn btn-sm btn-dark rounded-pill fw-bold px-3" :disabled="enviando || cerrando">
            <span v-if="enviando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
            <i v-else class="bi bi-send me-1" aria-hidden="true"></i> Enviar
          </button>
        </div>
      </form>

      <p v-else class="small text-muted mb-0">
        <i class="bi bi-info-circle" aria-hidden="true"></i> Se puede responder cuando la observación está aprobada o rechazada.
      </p>
    </template>
  </section>
</template>

<script setup>
import { ref, reactive, computed, watch, inject } from 'vue'
import { api } from '@/api/api'

// Conversación entre el observador y la coordinación general sobre una observación aprobada o rechazada
// (observaciones: obtenerConversacion, enviarMensajeObservacion, cerrarConversacionObservacion).
// La coordinación general (o el admin) la da por terminada. Emite 'cambio' con
// { cantidad, ultimoEmisor, cerrada } para actualizar el aviso del listado
const props = defineProps({
  idObservacion: { type: [Number, String], required: true },
  // true: la ve la coordinación general (panel de gestión); false: el observador
  comoCoordinacion: { type: Boolean, default: false }
})
const emit = defineEmits(['cambio'])

const toast = inject('toast')
const notificar = inject('notificar')

const mensajes = ref([])
const estado = reactive({ cerrada: false, cerrada_el: null, puede_escribir: false, puede_cerrar: false })
const cargando = ref(false)
const error = ref('')
const texto = ref('')
const intento = ref(false)
const enviando = ref(false)
const cerrando = ref(false)

const miTipo = computed(() => (props.comoCoordinacion ? 'coordinacion' : 'observador'))
const esPropio = (m) => m.emisor_tipo === miTipo.value
// Sin mensajes y sin poder escribir (ej. pendiente): no hay nada que mostrar
const visible = computed(() => cargando.value || !!error.value || mensajes.value.length > 0 || estado.puede_escribir || estado.cerrada)

const fechaHora = (valor) => {
  const d = new Date(String(valor || '').replace(' ', 'T'))
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
}

const avisarCambio = () => emit('cambio', {
  cantidad: mensajes.value.length,
  ultimoEmisor: mensajes.value.at(-1)?.emisor_tipo || null,
  cerrada: estado.cerrada
})

const cargar = async () => {
  cargando.value = true
  error.value = ''
  try {
    const res = await api.get({ entity: 'observaciones', action: 'obtenerConversacion', payload: { id: props.idObservacion } })
    if (!res?.ok) {
      error.value = res?.message || 'No se pudo cargar la conversación.'
      return
    }
    const { mensajes: lista = [], ...resto } = res.payload || {}
    mensajes.value = lista
    Object.assign(estado, resto)
    avisarCambio()
  } finally {
    cargando.value = false
  }
}

const enviar = async () => {
  intento.value = true
  if (!texto.value.trim() || enviando.value) return
  enviando.value = true
  try {
    const res = await api.post({ entity: 'observaciones', action: 'enviarMensajeObservacion', payload: { id: props.idObservacion, mensaje: texto.value.trim() } })
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo enviar', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    mensajes.value = [...mensajes.value, res.payload]
    texto.value = ''
    intento.value = false
    avisarCambio()
    toast({ tipo: 'success', titulo: 'Mensaje enviado', mensaje: props.comoCoordinacion ? 'Le avisamos al observador.' : 'Le avisamos a la coordinación general.' })
  } finally {
    enviando.value = false
  }
}

const cerrar = async () => {
  cerrando.value = true
  try {
    const res = await api.post({ entity: 'observaciones', action: 'cerrarConversacionObservacion', payload: { id: props.idObservacion } })
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo terminar la conversación', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    Object.assign(estado, res.payload || { cerrada: true, puede_escribir: false, puede_cerrar: false })
    avisarCambio()
    toast({ tipo: 'success', titulo: 'Conversación terminada', mensaje: 'Le avisamos al observador.' })
  } finally {
    cerrando.value = false
  }
}

const confirmarCierre = () => {
  notificar({
    tipo: 'warning',
    titulo: 'Dar por terminada la conversación',
    mensaje: 'Ni el observador ni la coordinación van a poder escribir más en esta observación. Le avisamos al observador.',
    textoConfirmar: 'Dar por terminada',
    alConfirmar: cerrar
  })
}

watch(() => props.idObservacion, () => {
  texto.value = ''
  intento.value = false
  cargar()
}, { immediate: true })
</script>

<style scoped>
.burbuja { max-width: 85%; }
.burbuja.propia { background: var(--o-chip-suave, #f1f5f9); border: 1px solid var(--o-borde, #e2e8f0); }
.burbuja.ajena { background: var(--o-tarjeta, #fff); border: 1px solid var(--o-borde, #e2e8f0); border-left: 4px solid #dc2626; }
.texto-07 { font-size: 0.7rem; }
</style>
