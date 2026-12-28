<template>
  <ModalBase :show="show" titulo="Recordar apto médico" icono="bi-bell" color-icono="bg-warning-subtle text-warning-emphasis" max-width="600px" @close="emit('close')">
    <EstadoVacio v-if="!personas.length" icono="bi-check-circle" titulo="Todos tienen el apto presentado" />
    <template v-else>
      <p class="text-muted small">
        El recordatorio les llega a la campanita del panel y como notificación al celular si la tienen activada. No sale por email.
        Aparte, el sistema les avisa automáticamente una vez por mes; a quien no activó los avisos en el celular, también por email.
      </p>
      <input v-model.trim="busqueda" type="search" class="form-control campo-filtro shadow-none mb-2" placeholder="Buscar por apellido, nombre o grupo" aria-label="Buscar por apellido, nombre o grupo">
      <div class="form-check mb-2">
        <input id="recordar-apto-todas" type="checkbox" class="form-check-input" :checked="todas" :disabled="!disponibles.length" @change="alternarTodas">
        <label for="recordar-apto-todas" class="form-check-label small fw-bold">Elegir {{ busqueda ? 'las encontradas' : 'todas' }}</label>
      </div>
      <ul class="list-group small lista">
        <li v-for="p in visibles" :key="p.id_persona" class="list-group-item d-flex align-items-center gap-2">
          <input :id="`recordar-apto-${p.id_persona}`" v-model="elegidas" type="checkbox" class="form-check-input flex-shrink-0 mt-0" :value="p.id_persona" :disabled="!p.puedeRecordar">
          <label :for="`recordar-apto-${p.id_persona}`" class="flex-grow-1 text-break">
            <span class="fw-bold">{{ p.apellido }}, {{ p.nombre }}</span>
            <span v-if="p.recordadoHace !== null" class="badge text-bg-light border ms-1">Recordado {{ textoHace(p.recordadoHace) }}</span>
            <span v-if="p.grupo" class="d-block text-muted">{{ p.grupo }}</span>
          </label>
          <a v-if="linkWhatsApp(p.celular)" :href="linkWhatsApp(p.celular, mensajeRecordatorioApto(p, temporada, enlacePanel))" target="_blank" rel="noopener" class="btn btn-success btn-sm flex-shrink-0" :title="`Escribirle a ${p.nombre} por WhatsApp`" :aria-label="`Escribirle a ${p.nombre} por WhatsApp`">
            <i class="bi bi-whatsapp"></i>
          </a>
        </li>
        <li v-if="!visibles.length" class="list-group-item text-muted text-center">Sin resultados.</li>
      </ul>
    </template>

    <template v-if="personas.length" #footer>
      <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold w-100" :disabled="enviando || !elegidas.length" @click="enviar">
        <span v-if="enviando" class="spinner-border spinner-border-sm me-1"></span>
        {{ elegidas.length ? `Enviar recordatorio a ${elegidas.length} ${elegidas.length === 1 ? 'persona' : 'personas'}` : 'Elegí a quién recordarle' }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { linkWhatsApp } from '@/utils/whatsapp'
import { textoHace } from '@/utils/recordatorioConfirmacion'
import { mensajeRecordatorioApto } from '@/utils/recordatorioApto'
import { normalizarTexto } from '@/utils/texto'

// personas: las que no presentaron el apto de la temporada actual (sinApto de obtenerAptosMedicos)
const props = defineProps({
  show: { type: Boolean, default: false },
  personas: { type: Array, required: true },
  tipo: { type: String, required: true },
  temporada: { type: Number, required: true }
})
const emit = defineEmits(['close', 'enviado'])
const toast = inject('toast')

const enlacePanel = computed(() => `${window.location.origin}${props.tipo === 'curso' ? '/panel-curso/datos-curso' : '/panel-arbitro/datos'}`)

const busqueda = ref('')
const elegidas = ref([])
const enviando = ref(false)

const visibles = computed(() => {
  const q = normalizarTexto(busqueda.value)
  return props.personas.filter(p => !q || normalizarTexto(`${p.apellido} ${p.nombre} ${p.grupo}`).includes(q))
})
// A quien se le recordó hace menos de un día no se le manda otro
const disponibles = computed(() => visibles.value.filter(p => p.puedeRecordar).map(p => p.id_persona))
const todas = computed(() => disponibles.value.length > 0 && disponibles.value.every(id => elegidas.value.includes(id)))

const alternarTodas = () => {
  const ids = new Set(disponibles.value)
  const otras = elegidas.value.filter(id => !ids.has(id))
  elegidas.value = todas.value ? otras : [...otras, ...ids]
}

watch(() => props.show, (abierto) => {
  if (!abierto) return
  busqueda.value = ''
  elegidas.value = [...disponibles.value]
})

const enviar = async () => {
  if (enviando.value || !elegidas.value.length) return
  enviando.value = true
  const res = await api.post({ entity: 'aptos_medicos', action: 'recordarAptoMedico', payload: { tipo: props.tipo, ids: elegidas.value } })
  enviando.value = false
  if (!res?.ok) {
    toast({ titulo: 'No se pudo enviar', mensaje: res?.message || 'Intentá de nuevo.', tipo: 'danger' })
    return
  }
  const { avisados } = res.payload
  toast(avisados
    ? { titulo: 'Recordatorio enviado', mensaje: `Se le avisó a ${avisados} ${avisados === 1 ? 'persona' : 'personas'}.`, tipo: 'success' }
    : { titulo: 'No se envió', mensaje: 'Ya lo presentaron o se les recordó hace menos de un día.', tipo: 'warning' })
  emit('enviado')
}
</script>

<style scoped>
.lista { max-height: 45vh; overflow-y: auto; }
</style>
