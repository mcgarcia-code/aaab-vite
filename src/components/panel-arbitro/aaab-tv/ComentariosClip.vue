<template>
  <section class="border-top pt-3 mt-3" aria-labelledby="titulo-comentarios">
    <div class="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-2 border-danger">
      <h6 id="titulo-comentarios" class="fw-bold m-0 text-dark text-uppercase d-flex align-items-center gap-2">
        <i class="bi bi-chat-left-text text-danger fs-5" aria-hidden="true"></i> Comentarios
      </h6>
      <span v-if="comentarios.length" class="badge rounded-pill bg-dark">{{ comentarios.length }}</span>
      <span v-if="cerrado" class="estado-pill estado-verde ms-auto"><i class="bi bi-lock-fill" aria-hidden="true"></i> Cerrada</span>
    </div>

    <div v-if="cargando" class="small text-muted py-2">
      <span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span> Cargando comentarios...
    </div>
    <p v-else-if="error" class="small text-danger mb-2" role="alert">{{ error }}</p>
    <p v-else-if="!comentarios.length" class="small text-muted mb-2">
      {{ conReglas && !participa ? 'Cuando la coordinación general tome la decisión final, se va a ver acá.' : 'Todavía no hay comentarios.' }}
    </p>

    <ul v-else class="list-unstyled m-0 d-flex flex-column gap-2">
      <!-- Cada comentario con sus respuestas debajo (un solo nivel). El final va siempre último -->
      <li v-for="c in principales" :key="c.id" class="d-flex flex-column gap-2">
        <div class="card card-body shadow-sm border-light-subtle rounded-3 py-2 px-3"
             :class="c.esFinal ? 'comentario-final' : { 'border-start border-danger border-4': c.esCoordinacion }">
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <strong class="small text-dark">{{ c.autor || 'Usuario' }}</strong>
            <span v-if="c.esFinal" class="estado-pill estado-verde"><i class="bi bi-flag-fill" aria-hidden="true"></i> Decisión final</span>
            <span v-else-if="c.esCoordinacion" class="estado-pill estado-rojo">Coordinación</span>
            <span v-if="c.esFinal && DECISIONES[c.decision]" class="estado-pill" :class="DECISIONES[c.decision].clase">
              <i :class="['bi', DECISIONES[c.decision].icono]" aria-hidden="true"></i> {{ DECISIONES[c.decision].etiqueta }}
            </span>
            <!-- Comentario sobre un momento del clip: lleva el video ahí -->
            <button v-if="tieneMomento(c)" type="button" class="btn btn-sm btn-outline-info rounded-pill py-0 px-2 fw-bold texto-075"
                    :aria-label="`Ir al ${formatearTiempo(c.segundo)} del clip`" @click="emit('ir-a', c.segundo)">
              <i class="bi bi-play-fill" aria-hidden="true"></i> {{ formatearTiempo(c.segundo) }}
            </button>
            <span class="texto-075 text-muted">{{ fechaHora(c.creadoEl) }}</span>
            <button v-if="puedeBorrar(c)" type="button" class="btn btn-link btn-sm text-danger p-0 ms-auto"
                    :disabled="borrandoId === c.id" :aria-label="`Borrar el comentario de ${c.autor || 'usuario'}`" @click="borrar(c)">
              <i class="bi bi-trash3" aria-hidden="true"></i>
            </button>
          </div>
          <p class="small text-dark texto-pre-line mt-1 mb-0">{{ c.texto }}</p>
          <button v-if="puedeEscribir && !c.esFinal && respondiendoA !== c.id" type="button" class="btn btn-link btn-sm p-0 mt-1 fw-bold text-secondary text-decoration-none texto-075 align-self-start"
                  @click="abrirRespuesta(c)">
            <i class="bi bi-reply" aria-hidden="true"></i> Responder
          </button>
        </div>

        <ul v-if="respuestasDe(c.id).length || respondiendoA === c.id" class="list-unstyled m-0 ms-3 ps-2 border-start border-2 d-flex flex-column gap-2">
          <li v-for="r in respuestasDe(c.id)" :key="r.id" class="card card-body shadow-sm border-light-subtle rounded-3 py-2 px-3" :class="{ 'border-start border-danger border-4': r.esCoordinacion }">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <strong class="small text-dark">{{ r.autor || 'Usuario' }}</strong>
              <span v-if="r.esCoordinacion" class="estado-pill estado-rojo">Coordinación</span>
              <span class="texto-075 text-muted">{{ fechaHora(r.creadoEl) }}</span>
              <button v-if="puedeBorrar(r)" type="button" class="btn btn-link btn-sm text-danger p-0 ms-auto"
                      :disabled="borrandoId === r.id" :aria-label="`Borrar la respuesta de ${r.autor || 'usuario'}`" @click="borrar(r)">
                <i class="bi bi-trash3" aria-hidden="true"></i>
              </button>
            </div>
            <p class="small text-dark texto-pre-line mt-1 mb-0">{{ r.texto }}</p>
          </li>
          <!-- Responder a este comentario -->
          <li v-if="respondiendoA === c.id">
            <form novalidate @submit.prevent="enviarRespuesta(c)">
              <label :for="`respuesta-${c.id}`" class="visually-hidden">Responder a {{ c.autor || 'este comentario' }}</label>
              <textarea :id="`respuesta-${c.id}`" v-model="textoRespuesta" rows="2" maxlength="1000" class="form-control form-control-sm"
                        :class="{ 'is-invalid': intentoRespuesta && !textoRespuesta.trim() }" :placeholder="`Responder a ${c.autor || 'este comentario'}`"></textarea>
              <div class="invalid-feedback">Escribí la respuesta.</div>
              <div class="d-flex justify-content-end gap-2 mt-1">
                <button type="button" class="btn btn-sm btn-light border" @click="respondiendoA = null">Cancelar</button>
                <button type="submit" class="btn btn-sm btn-dark fw-bold" :disabled="enviando">
                  <span v-if="enviando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span> Responder
                </button>
              </div>
            </form>
          </li>
        </ul>
      </li>
    </ul>

    <!-- Quién puede escribir -->
    <p v-if="cerrado" class="small text-muted mt-2 mb-0">
      <i class="bi bi-lock" aria-hidden="true"></i> La coordinación general cerró la conversación con la decisión final.
      <template v-if="esCoordinacionGeneral">Si borrás la decisión final, se vuelve a abrir.</template>
    </p>
    <p v-else-if="!puedeEscribir" class="small text-muted mt-2 mb-0">
      <i class="bi bi-lock" aria-hidden="true"></i>
      {{ conReglas ? 'Comentan quien publicó el clip, la coordinación general, los coordinadores de los grupos donde se publicó y las personas autorizadas.' : 'Comentan observadores, coordinadores y la coordinación general.' }}
    </p>
    <form v-else class="mt-2" novalidate @submit.prevent="enviar">
      <label :for="`comentario-${idClip}`" class="visually-hidden">Escribir un comentario</label>
      <textarea :id="`comentario-${idClip}`" v-model="texto" rows="2" maxlength="1000" class="form-control form-control-sm"
                :class="{ 'is-invalid': intento && !texto.trim() }" :placeholder="esFinal ? (secuencia ? 'Escribí la conclusión' : 'Escribí la decisión final y por qué') : 'Escribí un comentario'"></textarea>
      <div class="invalid-feedback">Escribí algo para comentar.</div>

      <!-- Comentario final: solo la coordinación general. Fija la decisión del clip y cierra la conversación -->
      <div v-if="puedeCerrar" class="bg-light rounded-3 p-2 mt-2">
        <div class="form-check form-switch m-0">
          <input :id="`final-${idClip}`" v-model="esFinal" class="form-check-input" type="checkbox" role="switch">
          <label :for="`final-${idClip}`" class="form-check-label small fw-bold">{{ secuencia ? 'Es el comentario final (cierra la conversación)' : 'Es la decisión final (cierra la conversación)' }}</label>
        </div>
        <div v-if="esFinal && !secuencia" class="mt-2">
          <label :for="`decision-final-${idClip}`" class="form-label small fw-bold mb-1">Decisión *</label>
          <select :id="`decision-final-${idClip}`" v-model="decisionFinal" class="form-select form-select-sm" :class="{ 'is-invalid': intento && !decisionFinal }">
            <option :value="null" disabled>Elegí la decisión</option>
            <option v-for="(d, clave) in DECISIONES" :key="clave" :value="clave">{{ d.etiqueta }}</option>
          </select>
          <div class="invalid-feedback">Elegí la decisión.</div>
        </div>
      </div>

      <div class="d-flex flex-wrap align-items-center justify-content-end gap-2 mt-2">
        <button type="submit" class="btn btn-sm rounded-pill fw-bold px-3" :class="esFinal ? 'btn-success' : 'btn-dark'" :disabled="enviando">
          <span v-if="enviando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
          {{ !esFinal ? 'Comentar' : secuencia ? 'Cerrar la conversación' : 'Cerrar con la decisión final' }}
        </button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { useAaabTv, formatearTiempo, DECISIONES } from '@/composables/useAaabTv'
import { esUsuarioActual, esRolPublicador, publicaAutorizado, participaEnComentarios } from '@/api/aaabTvClips'
import { esSecuencia } from '@/utils/aaabTv'
import { AAAB_TV_CON_SERVIDOR, AAAB_TV_COMENTARIOS_DECISION, AAAB_TV_CERRAR_SECUENCIA } from '@/api/aaabTvEventos'

// Comentarios de un clip, para llegar a una decisión.
// Con VITE_AAAB_TV_COMENTARIOS_DECISION: comentan quien publicó el clip (solo en los suyos), la coordinación
// general (en todos), las personas autorizadas y el coordinador de cada grupo donde se publicó el clip.
// Los demás ven solo el comentario final. La coordinación general cierra con el comentario final, que fija la
// decisión del clip ('decision-final'); si lo borra, la conversación se vuelve a abrir ('reabierto').
// Sin el flag, como antes: comentan observadores, coordinadores y la coordinación general en cualquier clip.
// El coordinador general (moderar = true) puede borrar cualquiera. Cada uno puede borrar los suyos.
// "ir-a" pide llevar el video a un momento; "cambiaron" avisa la lista (marcas en la barra del reproductor).
const props = defineProps({
  idClip: { type: [String, Number], required: true },
  // El clip (para saber si el usuario participa: el Go lo manda en puedeComentar)
  clip: { type: Object, default: null },
  moderar: { type: Boolean, default: false }
})
const emit = defineEmits(['ir-a', 'cambiaron', 'decision-final', 'reabierto'])

const toast = inject('toast')
const { listarComentarios, agregarComentario, borrarComentario, listarAutorizadosComentar } = useAaabTv()

const comentarios = ref([])
// Cada cambio de la lista se avisa (el reproductor muestra una marca por comentario con momento)
watch(comentarios, (lista) => emit('cambiaron', lista))
const tieneMomento = (c) => c.segundo !== null && c.segundo !== undefined

// Hilos: los comentarios sin idPadre, cada uno con sus respuestas en orden; el final siempre último
const principales = computed(() => {
  const lista = comentarios.value.filter(c => !c.idPadre)
  return [...lista.filter(c => !c.esFinal), ...lista.filter(c => c.esFinal)]
})
const respuestasDe = (id) => comentarios.value.filter(c => c.idPadre !== null && c.idPadre !== undefined && String(c.idPadre) === String(id))

// ─── Permisos ───────────────────────────────────────────────
const conReglas = AAAB_TV_COMENTARIOS_DECISION
const esCoordinacionGeneral = publicaAutorizado()
// Maqueta: los autorizados se leen acá (con servidor, el Go manda puedeComentar en el clip)
const autorizados = ref([])
const participa = computed(() => {
  if (!conReglas) return esRolPublicador()
  if (typeof props.clip?.puedeComentar === 'boolean') return props.clip.puedeComentar || esCoordinacionGeneral || !!props.clip.comentariosCerrados
  return participaEnComentarios(props.clip, autorizados.value)
})
const cerrado = computed(() => conReglas && comentarios.value.some(c => c.esFinal))
const puedeEscribir = computed(() => participa.value && !cerrado.value)
// Una secuencia se cierra sin decisión: una jugada puede estar bien y otra mal
const secuencia = computed(() => esSecuencia(props.clip))
const puedeCerrar = computed(() => conReglas && esCoordinacionGeneral && !cerrado.value && (!secuencia.value || AAAB_TV_CERRAR_SECUENCIA))
// Autor = mismo id y mismo tipo de usuario (un árbitro y una autoridad pueden compartir id)
const puedeBorrar = (c) => props.moderar || (!c.esFinal && !cerrado.value && esUsuarioActual(c.idAutor, c.tipoAutor))

const respondiendoA = ref(null)
const textoRespuesta = ref('')
const intentoRespuesta = ref(false)

const abrirRespuesta = (comentario) => {
  respondiendoA.value = comentario.id
  textoRespuesta.value = ''
  intentoRespuesta.value = false
}

const enviarRespuesta = async (comentario) => {
  intentoRespuesta.value = true
  if (!textoRespuesta.value.trim() || enviando.value) return
  enviando.value = true
  try {
    const res = await agregarComentario(props.idClip, textoRespuesta.value, null, comentario.id)
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo responder', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    comentarios.value = [...comentarios.value, res.payload]
    respondiendoA.value = null
  } finally {
    enviando.value = false
  }
}
const cargando = ref(false)
const error = ref('')
const texto = ref('')
const intento = ref(false)
const enviando = ref(false)
const borrandoId = ref(null)
const esFinal = ref(false)
const decisionFinal = ref(null)

const fechaHora = (iso) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
}

const cargar = async () => {
  cargando.value = true
  error.value = ''
  try {
    if (conReglas && !AAAB_TV_CON_SERVIDOR && !autorizados.value.length) {
      const aut = await listarAutorizadosComentar()
      if (aut?.ok) autorizados.value = aut.payload
    }
    const res = await listarComentarios(props.idClip)
    if (res?.ok) comentarios.value = res.payload
    else error.value = res?.message || 'No se pudieron cargar los comentarios.'
  } finally {
    cargando.value = false
  }
}

const enviar = async () => {
  intento.value = true
  if (!texto.value.trim() || enviando.value) return
  if (esFinal.value && !secuencia.value && !decisionFinal.value) return
  const final = esFinal.value ? { decision: secuencia.value ? null : decisionFinal.value } : null
  enviando.value = true
  try {
    const res = await agregarComentario(props.idClip, texto.value, null, null, final)
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo comentar', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    comentarios.value = [...comentarios.value, { ...res.payload, ...(final ? { esFinal: true, decision: final.decision } : {}) }]
    if (final) {
      emit('decision-final', final.decision)
      if (!final.decision) toast({ tipo: 'success', titulo: 'Comentario final', mensaje: 'Se cerró la conversación.' })
      else toast({ tipo: 'success', titulo: 'Decisión final', mensaje: `Quedó como ${DECISIONES[final.decision].etiqueta.toLowerCase()} y se cerró la conversación.` })
    }
    texto.value = ''
    intento.value = false
    esFinal.value = false
    decisionFinal.value = null
  } finally {
    enviando.value = false
  }
}

const borrar = async (c) => {
  borrandoId.value = c.id
  try {
    const res = await borrarComentario(c.id)
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo borrar', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    // Se van también sus respuestas
    comentarios.value = comentarios.value.filter(x => x.id !== c.id && String(x.idPadre) !== String(c.id))
    if (c.esFinal) emit('reabierto')
  } finally {
    borrandoId.value = null
  }
}

watch(() => props.idClip, () => {
  texto.value = ''
  intento.value = false
  esFinal.value = false
  decisionFinal.value = null
  respondiendoA.value = null
  cargar()
}, { immediate: true })
</script>

<style scoped>
/* Comentario final de la coordinación general: destacado */
.comentario-final {
  border-left: 4px solid #16a34a !important;
  background: color-mix(in srgb, #16a34a 6%, var(--o-tarjeta, #fff));
}
</style>
