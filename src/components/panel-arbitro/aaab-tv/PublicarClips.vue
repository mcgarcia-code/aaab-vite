<template>
  <ModalBase :show="mostrar" titulo="Publicar en AAAB TV" icono="bi-broadcast" color-icono="bg-danger-subtle text-danger"
             max-width="720px" :hay-cambios="!publicando" @close="emit('cerrar')">
    <form id="form-publicar" novalidate @submit.prevent="publicar">
      <div class="row g-2 mb-3">
        <div class="col-12 col-md-8">
          <label for="pub-partido" class="form-label small fw-bold">Partido *</label>
          <input id="pub-partido" v-model="formPublicar.partido" type="text" maxlength="80" class="form-control"
                 :class="{ 'is-invalid': intentoPublicar && !formPublicar.partido.trim() }">
          <div class="invalid-feedback">Indicá el partido.</div>
        </div>
        <div class="col-12 col-md-4">
          <label for="pub-fecha" class="form-label small fw-bold">Fecha *</label>
          <input id="pub-fecha" v-model="formPublicar.fecha" type="date" class="form-control"
                 :class="{ 'is-invalid': intentoPublicar && !formPublicar.fecha }">
          <div class="invalid-feedback">Indicá la fecha.</div>
        </div>
      </div>

      <!-- Canales: el público y/o los de los grupos. El coordinador general autoriza cada uno por separado -->
      <SelectorCanales v-model="formPublicar.canales" class="mb-3" :invalido="intentoPublicar && !formPublicar.canales.length" />

      <p v-if="camaras.length" class="small text-muted mb-3">
        <i class="bi bi-camera-video" aria-hidden="true"></i>
        Cada clip lleva también {{ camaras.length === 1 ? 'el ángulo de' : 'los ángulos de' }}
        {{ camaras.map(c => c.nombre).join(', ') }}.
      </p>

      <div v-for="(c, i) in formPublicar.clips" :key="c.id" class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mb-3">
        <div class="d-flex align-items-center justify-content-between gap-2 mb-2 flex-wrap">
          <span class="estado-pill" :style="{ background: colorTag(c.color).fondo, color: colorTag(c.color).texto }">{{ i + 1 }}. {{ c.nombre }}</span>
          <span class="small text-muted">{{ textoTramos(c, props.videosPorParte ? 0 : video.duracion) }}</span>
        </div>
        <p v-if="esClipUnido(c)" class="small text-muted mb-2">
          <i class="bi bi-collection-play" aria-hidden="true"></i> Secuencia de {{ c.unidos.length }}: se publica como un solo clip del partido, para analizar, sin correcta ni incorrecta{{ camaras.length ? ', solo con la cámara principal' : '' }}.
        </p>
        <!-- Las jugadas de la secuencia que además se publican sueltas: esas llevan decisión y cuentan en las estadísticas -->
        <fieldset v-if="esClipUnido(c)" class="bg-light rounded-3 p-2 mb-2">
          <legend class="form-label small fw-bold mb-1">Publicar también cada jugada suelta (opcional)</legend>
          <div v-for="s in c.unidos" :key="s.id" class="form-check mb-0">
            <input :id="'pub-suelta-' + s.id" type="checkbox" class="form-check-input" :checked="s.publicado || estaSuelta(s)"
                   :disabled="s.publicado || publicando" @change="alternarSuelta(s, $event.target.checked)">
            <label :for="'pub-suelta-' + s.id" class="form-check-label small">{{ nombreDeSituacion(s, c.unidos) }}<template v-if="s.publicado"> · ya publicada</template></label>
          </div>
          <span class="small text-muted">Las sueltas llevan su decisión y cuentan en las estadísticas de AAAB TV; la secuencia no.</span>
        </fieldset>
        <EtiquetaSecuencia v-if="esClipUnido(c)" :id="'pub-etiqueta-' + c.id" :clip="c" :botones="botones" :disabled="publicando" class="mb-2" @elegir="e => Object.assign(c, e)" />
        <label :for="'pub-titulo-' + c.id" class="form-label small fw-bold">Título *</label>
        <input :id="'pub-titulo-' + c.id" v-model="c.titulo" type="text" maxlength="100" class="form-control mb-2"
               :class="{ 'is-invalid': intentoPublicar && !c.titulo.trim() }">
        <div class="invalid-feedback">El clip necesita un título.</div>
        <label :for="'pub-desc-' + c.id" class="form-label small fw-bold">Descripción</label>
        <textarea :id="'pub-desc-' + c.id" v-model="c.descripcion" rows="2" maxlength="600" class="form-control"
                  placeholder="Qué pasó y qué dice el reglamento"></textarea>
        <div class="row g-2 mt-1">
          <!-- Un clip unido se publica sin decisión: cada situación puede tener la suya -->
          <div v-if="!esClipUnido(c)" class="col-12 col-md-5">
            <label :for="'pub-decision-' + c.id" class="form-label small fw-bold">Decisión arbitral</label>
            <select :id="'pub-decision-' + c.id" v-model="c.decision" class="form-select">
              <option :value="null">Sin valorar</option>
              <option v-for="(d, clave) in DECISIONES" :key="clave" :value="clave">{{ d.etiqueta }}</option>
            </select>
          </div>
          <div class="col-12" :class="{ 'col-md-7': !esClipUnido(c) }">
            <span class="form-label small fw-bold d-block">Árbitros involucrados</span>
            <SelectorArbitros v-model="c.arbitros" :id="'pub-arbitros-' + c.id" />
            <span class="small text-muted">Lo ven en "Mis clips" cuando se autoriza.</span>
          </div>
        </div>
        <DatosJugada v-if="!esClipUnido(c)" v-model="c.jugada" :id="'pub-jugada-' + c.id" :arbitros="c.arbitros" />
      </div>
    </form>

    <template #footer>
      <div class="d-flex gap-2 justify-content-end w-100">
        <!-- Mientras sube el video se puede cancelar (lo subido queda: al volver a publicar sigue desde ahí) -->
        <button v-if="subiendoVideo" type="button" class="btn btn-outline-danger rounded-pill px-4 fw-bold" @click="cancelarSubida">
          Cancelar subida
        </button>
        <button v-else type="button" class="btn btn-light border rounded-pill px-4 fw-bold" :disabled="publicando" @click="emit('cerrar')">Cancelar</button>
        <button type="submit" form="form-publicar" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="publicando">
          <span v-if="publicando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
          {{ textoBotonPublicar }}
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, reactive, computed, watch, inject } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import SelectorCanales from '@/components/panel-arbitro/aaab-tv/SelectorCanales.vue'
import SelectorArbitros from '@/components/SelectorArbitros.vue'
import EtiquetaSecuencia from '@/components/panel-arbitro/aaab-tv/EtiquetaSecuencia.vue'
import DatosJugada from '@/components/panel-arbitro/aaab-tv/DatosJugada.vue'
import { nombreDeSituacion } from '@/utils/aaabTv'
import { useAaabTv, colorTag, textoTramos, esClipUnido, situacionesDe, idGrupoDeClave, DECISIONES } from '@/composables/useAaabTv'

// Publicar en AAAB TV los clips elegidos en "Revisar evento": partido, fecha, canales y los datos de cada clip.
// Con servidor sube el video del evento a la VPS (se puede cancelar mientras sube) y la VPS corta los clips.
// mostrar: si el modal está abierto. clips: los tags a publicar. camaras: las cámaras extra sincronizadas
const props = defineProps({
  mostrar: { type: Boolean, default: false },
  clips: { type: Array, default: () => [] },
  camaras: { type: Array, default: () => [] },
  // Partido completo: async (partes) => { parte: File } con el video de cada parte (las que falten no vienen)
  videosPorParte: { type: Function, default: null }
})
const emit = defineEmits(['cerrar', 'publicado'])
const toast = inject('toast')

const { sesion, botones, video, publicarClips, progresoSubida, cancelarSubida, publicaAutorizado, guardarEvento } = useAaabTv()

const publicando = ref(false)
const intentoPublicar = ref(false)
// canales: claves de los canales elegidos ('publico', 'g-<idGrupo>'); los de la vez anterior se mantienen
const formPublicar = reactive({ partido: '', fecha: '', canales: ['publico'], clips: [] })

// Mientras se sube el video a la VPS se muestra cuánto va; después, mientras se registran los clips, "Publicando"
const textoBotonPublicar = computed(() => {
  if (!publicando.value) {
    const n = formPublicar.clips.length
    return `Publicar ${n} ${n === 1 ? 'clip' : 'clips'}`
  }
  const p = progresoSubida.value
  return p !== null && p < 1 ? `Subiendo video ${Math.floor(p * 100)}%...` : 'Publicando...'
})
// Se puede cancelar mientras el video todavía se está subiendo
const subiendoVideo = computed(() => publicando.value && progresoSubida.value !== null && progresoSubida.value < 1)

const copiarClip = (t) => ({
  ...t, decision: t.decision ?? null, arbitros: [...(t.arbitros || [])], jugada: t.jugada ? { ...t.jugada } : null
})
// Jugadas de una secuencia que también se publican sueltas: se agregan al final, para completar
const estaSuelta = (s) => formPublicar.clips.some(c => c.id === s.id)
const alternarSuelta = (s, elegida) => {
  formPublicar.clips = formPublicar.clips.filter(c => c.id !== s.id)
  if (elegida) formPublicar.clips.push(copiarClip(s))
}

// Al abrir: partido y fecha del evento, y una copia de cada clip para completar
// (los tags viejos no tienen valoración ni árbitros). Los canales de la vez anterior se mantienen
watch(() => props.mostrar, (abierto) => {
  if (!abierto) return
  formPublicar.partido = sesion.partido
  formPublicar.fecha = sesion.fecha
  formPublicar.clips = props.clips.map(copiarClip)
  intentoPublicar.value = false
})

// Deja guardado en el evento qué clips ya se publicaron (también si solo se publicó una parte): si no, al
// abrirlo en otro dispositivo se podrían publicar dos veces
const guardarPublicados = async () => {
  const publicados = [...sesion.tags, ...situacionesDe(sesion.tags)].filter(t => t.publicado).map(t => t.id)
  if (!formPublicar.clips.some(c => publicados.includes(c.id))) return
  if (!sesion.partido.trim()) sesion.partido = formPublicar.partido.trim()
  let res = null
  try { res = await guardarEvento() } catch { /* se avisa abajo */ }
  if (!res?.ok) toast({ tipo: 'warning', titulo: 'Falta guardar el evento', mensaje: 'Los clips se publicaron, pero no se pudo guardar el evento. Entrá a “Revisar evento” y tocá “Guardar”.' })
}

const publicar = async () => {
  intentoPublicar.value = true
  const valido = formPublicar.partido.trim() && formPublicar.fecha && formPublicar.canales.length &&
    formPublicar.clips.every(c => c.titulo.trim())
  if (!valido) return
  publicando.value = true
  try {
    const archivosPorParte = props.videosPorParte
      ? await props.videosPorParte([...new Set(situacionesDe(formPublicar.clips).map(c => c.parte))])
      : null
    const res = await publicarClips({
      partido: formPublicar.partido.trim(),
      fecha: formPublicar.fecha,
      destinos: formPublicar.canales.map(idGrupoDeClave),
      clips: formPublicar.clips,
      archivosPorParte
    })
    if (res?.ok) sesion.partido = formPublicar.partido.trim()
    await guardarPublicados()
    if (res?.cancelado) {
      toast({ tipo: 'warning', titulo: 'Subida cancelada', mensaje: res.message })
      return
    }
    if (!res?.ok) throw new Error(res?.message)
    emit('cerrar')
    const uno = res.payload === 1
    toast(publicaAutorizado.value
      ? { tipo: 'success', titulo: 'Publicado en AAAB TV', mensaje: `${uno ? 'El clip ya está autorizado' : `Los ${res.payload} clips ya están autorizados`} en los canales elegidos.` }
      : { tipo: 'success', titulo: 'Enviado a AAAB TV', mensaje: `${uno ? 'El clip quedó pendiente' : `Los ${res.payload} clips quedaron pendientes`} hasta que el coordinador general autorice cada canal.` })
    emit('publicado')
  } catch (e) {
    toast({ tipo: 'danger', titulo: 'No se pudo publicar', mensaje: e.message || 'Intentá de nuevo.' })
  } finally {
    publicando.value = false
  }
}
</script>
