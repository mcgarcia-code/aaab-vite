<template>
  <ModalBase :show="!!sancion" :hay-cambios="!!mensaje.trim() || cantidadArchivos > 0" mensaje-cambios="Escribiste una respuesta o adjuntaste archivos que todavía no enviaste. Si salís se pierden." icono="forum" colorIcono="bg-danger-subtle text-danger" maxWidth="900px" @close="emit('close')">
    <template #header>
      <div v-if="sancion" class="text-center">
        <span class="fw-bold fs-5">Descargos: {{ sancion.arbitro }}</span>
        <div class="text-muted small fw-normal mt-1">Art. {{ sancion.articulo }}</div>
      </div>
    </template>

    <div v-if="sancion" class="text-start">
      <div class="chat border rounded-3 p-3 mb-3">
        <EstadoCargando v-if="cargando" texto="Cargando los descargos" />
        <EstadoError v-else-if="error" @reintentar="cargar" />
        <p v-else-if="!descargos.length" class="text-center text-muted my-5">
          {{ abierta ? 'Esperando descargo del árbitro.' : 'No se registraron descargos para esta sanción.' }}
        </p>
        <div v-for="d in descargos" v-else :key="d.id" class="mb-3 d-flex flex-column" :class="deEtica(d) ? 'align-items-end' : 'align-items-start'">
          <div class="burbuja p-3 rounded-4 shadow-sm" :class="deEtica(d) ? 'bg-dark text-white' : 'bg-white border text-dark'">
            <div class="small fw-bold mb-1" :class="deEtica(d) ? 'text-light' : 'text-danger'">{{ deEtica(d) ? 'Tribunal de Ética' : sancion.arbitro }}</div>
            <div class="texto-pre-line text-break">{{ d.mensaje }}</div>
            <div v-if="d.archivos?.length" class="mt-2 border-top pt-2 small">
              <a v-for="a in d.archivos" :key="a.url_completa" :href="a.url_completa" target="_blank" rel="noopener noreferrer" class="d-block mb-1 fw-bold text-break" :class="deEtica(d) ? 'text-white' : 'text-danger'">
                <img v-if="esImagen(a.archivo_nombre)" loading="lazy" decoding="async" :src="a.url_completa" class="miniatura rounded" :alt="a.archivo_nombre">
                <template v-else><i class="bi bi-paperclip" aria-hidden="true"></i> {{ a.archivo_nombre }}</template>
              </a>
            </div>
            <div class="text-end mt-2 texto-065 opacity-75">{{ d.fecha_formateada }}</div>
          </div>
        </div>
      </div>

      <template v-if="abierta">
        <textarea v-model="mensaje" class="form-control shadow-none border-secondary-subtle mb-2" rows="3" placeholder="Escribir respuesta al árbitro..." aria-label="Escribir respuesta al árbitro"></textarea>
        <input ref="entradaArchivos" type="file" multiple class="form-control form-control-sm shadow-none border-secondary-subtle" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" aria-label="Adjuntar archivos" @change="cantidadArchivos = $event.target.files.length">
      </template>
      <div v-else class="alert alert-secondary text-center small mb-0 border-0"><i class="bi bi-info-circle-fill me-1" aria-hidden="true"></i>El proceso está finalizado. Los descargos son de solo lectura.</div>
    </div>

    <template #footer="{ cerrar }">
      <template v-if="abierta">
        <button type="button" class="btn btn-outline-danger rounded-pill px-4 fw-bold w-100" @click="resolver">RESOLVER SANCIÓN</button>
        <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="enviando || (!mensaje.trim() && !cantidadArchivos)" @click="enviar">
          <span v-if="enviando" class="spinner-border spinner-border-sm me-1"></span>RESPONDER AL ÁRBITRO
        </button>
      </template>
      <button v-else type="button" class="btn btn-light border rounded-pill px-5 fw-bold" @click="cerrar">CERRAR</button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, inject, ref, watch } from 'vue'
import { api, listaDe } from '@/api/api'
import { auth } from '@/api/auth'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import { enProceso } from '@/utils/sanciones'

const props = defineProps({
  sancion: { type: Object, default: null } // null: cerrado
})
const emit = defineEmits(['close', 'resolver', 'enviado'])
const toast = inject('toast')
const notificar = inject('notificar')

const abierta = computed(() => enProceso(props.sancion))
const deEtica = (d) => d.emisor_tipo === 'admin'
const esImagen = (nombre) => /\.(jpe?g|gif|png|webp)$/i.test(nombre || '')

const descargos = ref([])
const cargando = ref(false)
const error = ref(false)
const mensaje = ref('')
const cantidadArchivos = ref(0)
const entradaArchivos = ref(null)

let ultimoPedido = 0
const cargar = async () => {
  const pedido = ++ultimoPedido
  descargos.value = []
  error.value = false
  if (!props.sancion) return
  cargando.value = true
  const res = await api.get({ entity: 'sanciones', action: 'obtenerDescargos', payload: { id_sancion: props.sancion.id } }).catch(() => null)
  if (pedido !== ultimoPedido) return // se abrió otra sanción mientras respondía
  cargando.value = false
  error.value = !res?.ok
  descargos.value = listaDe(res)
}
watch(() => props.sancion?.id, () => {
  mensaje.value = ''
  cantidadArchivos.value = 0
  cargar()
}, { immediate: true })

const enBase64 = (archivo) => new Promise((resolve, reject) => {
  const lector = new FileReader()
  lector.onload = () => resolve({ nombre: archivo.name, base64: lector.result })
  lector.onerror = reject
  lector.readAsDataURL(archivo)
})

const enviando = ref(false)
const enviar = async () => {
  enviando.value = true
  let res = null
  try {
    const archivos = await Promise.all([...(entradaArchivos.value?.files || [])].map(enBase64))
    res = await api.post({
      entity: 'sanciones',
      action: 'enviarDescargo',
      payload: { id_sancion: props.sancion.id, emisor_tipo: 'admin', emisor_id: auth.getUser()?.id || 0, mensaje: mensaje.value.trim(), archivos }
    })
  } catch (e) {
    console.error('enviarDescargo:', e)
  }
  enviando.value = false
  if (!res?.ok) {
    toast({ titulo: 'No se pudo enviar', mensaje: res?.message || 'Intentá de nuevo.', tipo: 'danger' })
    return
  }
  mensaje.value = ''
  cantidadArchivos.value = 0
  if (entradaArchivos.value) entradaArchivos.value.value = ''
  emit('enviado')
  cargar()
}

const resolver = () => {
  if (!mensaje.value.trim() && !cantidadArchivos.value) {
    emit('resolver', props.sancion)
    return
  }
  notificar({
    titulo: '¿Resolver sin enviar la respuesta?',
    mensaje: 'Escribiste una respuesta que todavía no enviaste. Si seguís se pierde.',
    tipo: 'danger',
    alConfirmar: () => emit('resolver', props.sancion)
  })
}
</script>

<style scoped>
.chat { height: 45vh; overflow-y: auto; background: var(--o-superficie, #f8fafc); }
.burbuja { max-width: 85%; }
.miniatura { max-width: 100%; max-height: 100px; object-fit: cover; }
</style>
