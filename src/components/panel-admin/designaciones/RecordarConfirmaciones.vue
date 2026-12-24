<template>
  <div v-if="personas.length" class="alert alert-info small py-2 px-3 d-flex flex-wrap align-items-center gap-2 mb-3" role="status">
    <i class="bi bi-hourglass-split"></i>
    <span class="flex-grow-1">
      <strong>{{ personas.length }} {{ personas.length === 1 ? 'persona' : 'personas' }} sin confirmar.</strong>
      {{ personas.length === 1 ? 'Tiene' : 'Tienen' }} partidos o mini publicados y todavía no {{ personas.length === 1 ? 'tocó' : 'tocaron' }} «Confirmo».
    </span>
    <button type="button" class="btn btn-sm btn-light border rounded-pill fw-bold px-3" @click="abrir">Ver y recordar</button>
  </div>

  <ModalBase :show="mostrar" titulo="Sin confirmar" icono="bi-hourglass-split" color-icono="bg-info-subtle text-info-emphasis" max-width="600px" @close="mostrar = false">
    <EstadoCargando v-if="cargando" texto="Cargando" />
    <EstadoVacio v-else-if="!personas.length" :error="errorCarga" icono="bi-check-circle" :titulo="errorCarga ? 'No se pudo cargar' : 'Confirmaron todos'" @reintentar="cargar" />
    <template v-else>
      <p class="text-muted small">
        El recordatorio les llega a la campanita del panel y como notificación al celular si la tienen activada. No sale por email.
        Aparte, el sistema les avisa automáticamente 24 horas antes del partido.
      </p>
      <div class="form-check mb-2">
        <input id="recordar-todas" type="checkbox" class="form-check-input" :checked="todas" :disabled="!disponibles.length" @change="elegidas = todas ? [] : disponibles.map(p => p.id)">
        <label for="recordar-todas" class="form-check-label small fw-bold">Elegir todas</label>
      </div>
      <ul class="list-group small lista">
        <li v-for="p in personas" :key="p.id" class="list-group-item d-flex align-items-start gap-2">
          <input :id="`recordar-${p.id}`" v-model="elegidas" type="checkbox" class="form-check-input flex-shrink-0" :value="p.id" :disabled="!p.puedeRecordar">
          <label :for="`recordar-${p.id}`" class="flex-grow-1 text-break">
            <span class="fw-bold">{{ p.apellido }}, {{ p.nombre }}</span>
            <span v-if="p.recordadoHace !== null" class="badge text-bg-light border ms-1">Recordado {{ textoHace(p.recordadoHace) }}</span>
            <span v-for="d in p.designaciones" :key="d.tipo + d.id" class="d-block text-muted">
              <i class="bi" :class="d.visto ? 'bi-eye-fill text-info' : 'bi-hourglass-split text-warning'" :title="d.visto ? 'La vio' : 'No la vio'"></i>
              {{ d.tipo === 'mini' && !/^mini/i.test(d.detalle) ? 'Mini · ' : '' }}{{ d.detalle }}
            </span>
          </label>
          <a v-if="linkWhatsApp(p.celular)" :href="linkWhatsApp(p.celular, mensajeRecordatorio(p, enlacePanel))" target="_blank" rel="noopener" class="btn btn-success btn-sm flex-shrink-0" :title="`Escribirle a ${p.nombre} por WhatsApp`" :aria-label="`Escribirle a ${p.nombre} ${p.apellido} por WhatsApp`">
            <i class="bi bi-whatsapp"></i>
          </a>
        </li>
      </ul>
    </template>

    <template v-if="personas.length && !cargando" #footer>
      <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold w-100" :disabled="enviando || !elegidas.length" @click="enviar">
        <span v-if="enviando" class="spinner-border spinner-border-sm me-1"></span>
        {{ elegidas.length ? `Enviar recordatorio a ${elegidas.length} ${elegidas.length === 1 ? 'persona' : 'personas'}` : 'Elegí a quién recordarle' }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, inject, onMounted, watch } from 'vue'
import { api, listaDe } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { linkWhatsApp } from '@/utils/whatsapp'
import { mensajeRecordatorio, textoHace } from '@/utils/recordatorioConfirmacion'

// Cartel y lista de quienes no confirmaron, de partidos y mini juntos (lo usan las dos secciones).
// version: cuando cambia (ej.: se publicó) se vuelve a consultar
const props = defineProps({ version: { type: [Object, Array], default: null } })

const toast = inject('toast')
const enlacePanel = `${window.location.origin}/panel-arbitro/designaciones`

const personas = ref([])
const elegidas = ref([])
const mostrar = ref(false)
const cargando = ref(false)
const enviando = ref(false)
const errorCarga = ref(false)

// A quien se le recordó hace menos de una hora no se le manda otro
const disponibles = computed(() => personas.value.filter(p => p.puedeRecordar))
const todas = computed(() => disponibles.value.length > 0 && elegidas.value.length === disponibles.value.length)

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'confirmaciones_designaciones', action: 'obtenerSinConfirmar', payload: {} })
  cargando.value = false
  errorCarga.value = !res?.ok
  personas.value = listaDe(res)
  elegidas.value = disponibles.value.map(p => p.id)
}

const abrir = () => {
  mostrar.value = true
  cargar()
}

const enviar = async () => {
  if (enviando.value || !elegidas.value.length) return
  enviando.value = true
  const res = await api.post({ entity: 'confirmaciones_designaciones', action: 'recordarSinConfirmar', payload: { ids: elegidas.value } })
  enviando.value = false
  if (!res?.ok) {
    toast({ titulo: 'No se pudo enviar', mensaje: res?.message || 'Intentá de nuevo.', tipo: 'danger' })
    return
  }
  const { avisados } = res.payload
  personas.value = res.payload.personas
  elegidas.value = []
  mostrar.value = false
  toast(avisados
    ? { titulo: 'Recordatorio enviado', mensaje: `Se le avisó a ${avisados} ${avisados === 1 ? 'persona' : 'personas'}.`, tipo: 'success' }
    : { titulo: 'No se envió', mensaje: 'Ya confirmaron o se les recordó hace menos de una hora.', tipo: 'warning' })
}

onMounted(cargar)
watch(() => props.version, cargar)
</script>

<style scoped>
.lista { max-height: 50vh; overflow-y: auto; }
</style>
