<template>
  <section class="card card-body shadow-sm rounded-3 p-3 clip-actual" :style="{ '--color-tag': colorTag(tag.color).solido }" aria-label="Clip actual">
    <!-- Navegación: anterior / siguiente -->
    <div class="d-flex align-items-center gap-2">
      <button type="button" class="btn btn-light border boton-nav" :disabled="posicion <= 1" aria-label="Clip anterior" title="Clip anterior (P)" @click="emit('anterior')">
        <i class="bi bi-chevron-left" aria-hidden="true"></i>
      </button>
      <div class="flex-grow-1 text-center min-w-0">
        <div class="small fw-bold text-muted text-uppercase">Clip {{ posicion }} de {{ total }}</div>
        <div class="d-flex align-items-center justify-content-center gap-1 flex-wrap mt-1">
          <span v-if="numero" class="numero-clip">{{ numero }}</span>
          <span v-if="unido" class="estado-pill estado-gris">Secuencia de {{ clip.unidos.length }}</span>
          <button type="button" class="estado-pill border-0 boton-situacion" :style="{ background: colorTag(tag.color).fondo, color: colorTag(tag.color).texto }"
                  :aria-label="`Cambiar la situación ${tag.nombre}`" title="Cambiar situación" @click="emit('cambiar-situacion', tag)">
            {{ tag.nombre }} <i class="bi bi-pencil-fill" aria-hidden="true"></i>
          </button>
          <span class="tiempo-clip">{{ momento }}</span>
          <span v-if="clip.publicado" class="estado-pill estado-verde">Publicado</span>
        </div>
      </div>
      <button type="button" class="btn btn-light border boton-nav" :disabled="posicion >= total" aria-label="Clip siguiente" title="Clip siguiente (N)" @click="emit('siguiente', { guardar: false })">
        <i class="bi bi-chevron-right" aria-hidden="true"></i>
      </button>
    </div>

    <!-- Ver y ajustar el clip -->
    <div class="d-flex align-items-center gap-1 flex-wrap mt-2 herramientas">
      <button type="button" class="btn btn-sm btn-dark fw-bold" :disabled="!sePuedeVer" @click="emit('ver')">
        <i class="bi bi-play-fill" aria-hidden="true"></i> Ver clip
      </button>
      <!-- Clip unido: no se mueve ni se ajusta; se puede separar -->
      <button v-if="unido" type="button" class="btn btn-sm btn-light border fw-bold" title="Volver a los clips originales" @click="emit('separar')">
        <i class="bi bi-layout-split" aria-hidden="true"></i> Separar
      </button>
      <template v-else>
      <button type="button" class="btn btn-sm btn-light border" :disabled="!ubicado" aria-label="Mover el momento 1 segundo antes" title="Mover 1 s antes" @click="moverTag(tag.id, -1)">-1s</button>
      <button type="button" class="btn btn-sm btn-light border" :disabled="!ubicado" aria-label="Mover el momento 1 segundo después" title="Mover 1 s después" @click="moverTag(tag.id, 1)">+1s</button>
      <button type="button" class="btn btn-sm" :class="ajustando ? 'btn-dark' : 'btn-light border'" :disabled="!ubicado" :aria-expanded="ajustando"
              title="Ajustar inicio y fin" @click="ajustando = !ajustando">
        <i class="bi bi-scissors" aria-hidden="true"></i><span class="visually-hidden">Ajustar inicio y fin</span>
      </button>
      </template>
      <button type="button" class="btn btn-sm btn-light border ms-auto" :disabled="!sePuedeVer || recortando" :aria-label="`Descargar clip ${clip.titulo}`" title="Descargar clip" @click="emit('descargar')">
        <i class="bi bi-download" aria-hidden="true"></i>
      </button>
      <button type="button" class="btn btn-sm btn-light border text-danger" :aria-label="`Borrar ${clip.titulo}`" title="Borrar" @click="emit('borrar')">
        <i class="bi bi-trash3" aria-hidden="true"></i>
      </button>
    </div>
    <!-- Secuencia: se elige cuál de sus situaciones se valora -->
    <template v-if="unido">
      <div class="mt-3">
        <label :for="`clip-actual-titulo-${clip.id}`" class="form-label small fw-bold mb-1">Título de la secuencia</label>
        <input :id="`clip-actual-titulo-${clip.id}`" v-model="clip.titulo" type="text" maxlength="100" class="form-control form-control-sm" placeholder="Título">
      </div>
      <EtiquetaSecuencia :id="`clip-actual-etiqueta-${clip.id}`" :clip="clip" :botones="botones" chico class="mt-3" @elegir="e => Object.assign(clip, e)" />
      <span class="form-label small fw-bold d-block mt-3 mb-1">Situación que valorás</span>
      <div class="d-flex flex-wrap gap-1" role="group" aria-label="Situación que valorás">
        <button v-for="(s, i) in clip.unidos" :key="s.id" type="button" class="btn btn-sm fw-semibold" :class="i === indice ? 'btn-dark' : 'btn-light border'"
                :aria-pressed="i === indice" @click="indice = i">
          {{ PARTES_PARTIDO[s.parte]?.corto || `${i + 1}.` }} {{ s.nombre }} <i v-if="s.decision" class="bi bi-check2" role="img" aria-label="Valorada"></i>
        </button>
      </div>
      <p class="small text-muted mt-1 mb-0">La secuencia no lleva decisión: cada jugada cuenta por separado en las estadísticas del partido. Para ajustar los tiempos, separalas.</p>
    </template>
    <div v-if="ajustando && ubicado && !unido" class="ajuste-clip bg-light rounded-3 p-2 mt-2">
      <div v-for="campo in CAMPOS_AJUSTE" :key="campo.clave" class="d-flex align-items-center gap-1">
        <span class="small fw-bold etiqueta-ajuste">{{ campo.nombre }}</span>
        <button type="button" class="btn btn-sm btn-light border" :disabled="ventanaDeTag(tag, campo.clave) <= AJUSTE_MINIMO"
                :aria-label="`${campo.nombre}: 1 segundo menos`" @click="ajustarTag(tag.id, campo.clave, -1)">−</button>
        <span class="valor-ajuste">{{ ventanaDeTag(tag, campo.clave) }} s</span>
        <button type="button" class="btn btn-sm btn-light border" :disabled="ventanaDeTag(tag, campo.clave) >= AJUSTE_MAXIMO"
                :aria-label="`${campo.nombre}: 1 segundo más`" @click="ajustarTag(tag.id, campo.clave, 1)">+</button>
      </div>
    </div>

    <!-- Valoración: se guarda en el clip a medida que se elige -->
    <span class="form-label small fw-bold d-block mt-3 mb-1">Decisión arbitral</span>
    <div class="row g-1" role="group" aria-label="Decisión arbitral">
      <div v-for="(d, clave, i) in DECISIONES" :key="clave" class="col-4">
        <button type="button" class="btn w-100 fw-bold boton-decision" :class="['border', `decision-${clave}`, { elegida: tag.decision === clave }]"
                :aria-pressed="tag.decision === clave" :title="`${d.etiqueta} (${i + 1})`" @click="elegirDecision(clave)">
          {{ d.etiqueta }}
        </button>
      </div>
    </div>

    <div class="d-flex align-items-baseline justify-content-between gap-2 mt-3 mb-1">
      <span class="small fw-bold">Tomó la decisión</span>
      <ElegirArbitrosFlotante v-model:abierto="eligiendoArbitros" :id="`clip-actual-arbitros-${tag.id}`" :model-value="arbitrosClip"
                              :texto="usaArbitrosPartido ? 'Fue otro árbitro' : 'Cambiar árbitros'" titulo="Árbitros de esta jugada"
                              ayuda="Cambia los árbitros de este clip; los del partido siguen iguales." @update:model-value="cambiarArbitros" />
    </div>
    <div v-if="arbitrosClip.length" class="row g-1" role="group" aria-label="Tomó la decisión">
      <div v-for="a in arbitrosClip" :key="a.id" class="col-6">
        <button type="button" class="btn btn-sm w-100 fw-semibold text-truncate boton-arbitro" :class="Number(tag.jugada?.arbitro) === Number(a.id) ? 'btn-dark' : 'btn-light border'"
                :aria-pressed="Number(tag.jugada?.arbitro) === Number(a.id)" @click="elegirArbitro(a.id)">
          {{ a.nombre }}
        </button>
      </div>
    </div>
    <p v-else class="small text-muted mb-0">Elegí los árbitros de esta jugada, o los del partido arriba.</p>

    <!-- Sanción, correspondía, zona y título: de a dos -->
    <DatosJugada :id="`clip-actual-jugada-${tag.id}`" v-model="tag.jugada" :arbitros="arbitrosClip" :con-arbitro="false" :para-publicar="false" columna="col-6" abierta sin-titulo class="mt-3">
      <div v-if="!unido" class="col-6">
        <label :for="`clip-actual-titulo-${tag.id}`" class="form-label small fw-bold mb-1">Título</label>
        <input :id="`clip-actual-titulo-${tag.id}`" v-model="tag.titulo" type="text" maxlength="100" class="form-control form-control-sm" placeholder="Título">
      </div>
    </DatosJugada>
    <p v-if="faltaSancionEscrita(tag.jugada)" class="small text-danger fw-semibold mt-2 mb-0" role="alert">Elegiste "Otra" en la sanción: escribí cuál fue.</p>

    <!-- Comentario para las estadísticas: sale en el PDF y en la observación (no en el clip publicado) -->
    <label :for="`clip-actual-comentario-${tag.id}`" class="form-label small fw-bold mt-3 mb-1">Comentario</label>
    <textarea :id="`clip-actual-comentario-${tag.id}`" v-model="tag.comentario" rows="2" :maxlength="MAX_COMENTARIO_CLIP"
              class="form-control form-control-sm" placeholder="Qué pasó en la jugada, qué correspondía"></textarea>
    <div class="form-text texto-075">Sale en las estadísticas (PDF y observación). {{ (tag.comentario || '').length }}/{{ MAX_COMENTARIO_CLIP }}</div>

    <button type="button" class="btn btn-danger rounded-pill fw-bold w-100 mt-3 boton-siguiente" :disabled="guardando" @click="seguir">
      <span v-if="guardando" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
      {{ otraSinValorar >= 0 ? 'Valorar la otra situación' : posicion >= total ? 'Guardar' : 'Guardar y siguiente' }}
      <i v-if="!guardando && posicion < total" class="bi bi-arrow-right" aria-hidden="true"></i>
    </button>
    <p class="small text-muted text-center mt-2 mb-0 d-none d-md-block">
      <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> valorar · <kbd>N</kbd> <kbd>P</kbd> siguiente / anterior
    </p>
  </section>
</template>

<script setup>
import { PARTES_PARTIDO } from '@/utils/aaabTv'
import { ref, computed, watch } from 'vue'
import ElegirArbitrosFlotante from '@/components/panel-arbitro/aaab-tv/ElegirArbitrosFlotante.vue'
import EtiquetaSecuencia from '@/components/panel-arbitro/aaab-tv/EtiquetaSecuencia.vue'
import DatosJugada from '@/components/panel-arbitro/aaab-tv/DatosJugada.vue'
import {
  useAaabTv, DECISIONES, colorTag, ventanaDeTag, AJUSTE_MINIMO, AJUSTE_MAXIMO, faltaSancionEscrita, MAX_COMENTARIO_CLIP, esClipUnido, recalcularUnion
} from '@/composables/useAaabTv'

// Panel del clip que se está revisando: se valora acá mismo (sin modal) y se pasa al siguiente.
// Los cambios van directo al tag del evento; "Guardar y siguiente" guarda el evento y avanza
const props = defineProps({
  // Id del tag del evento abierto (se edita el de la sesión, no una copia)
  idTag: { type: [String, Number], required: true },
  // Número del clip en la línea de tiempo (null si todavía no está ubicado en el video)
  numero: { type: Number, default: null },
  // Lugar en la lista de clips y cuántos hay
  posicion: { type: Number, required: true },
  total: { type: Number, required: true },
  // Texto del momento (ej. "12:30 – 12:50")
  momento: { type: String, default: '' },
  hayVideo: { type: Boolean, default: false },
  // Árbitros del partido: los del clip si todavía no tiene
  arbitrosPartido: { type: Array, default: () => [] },
  guardando: { type: Boolean, default: false },
  recortando: { type: Boolean, default: false }
})
const emit = defineEmits(['anterior', 'siguiente', 'ver', 'cambiar-situacion', 'descargar', 'borrar', 'separar'])

const { sesion, botones, moverTag, ajustarTag } = useAaabTv()
const clip = computed(() => sesion.tags.find(t => t.id === props.idTag) || {})
const unido = computed(() => esClipUnido(clip.value))
// Lo que se valora: el clip o, si es unido, una de sus situaciones
const indice = ref(0)
const tag = computed(() => (unido.value ? clip.value.unidos[indice.value] || clip.value.unidos[0] : clip.value))
// El comentario y los árbitros del clip unido salen de los de sus situaciones
watch(() => clip.value.unidos, () => { if (unido.value) recalcularUnion(clip.value) }, { deep: true })
// La próxima situación del clip unido que falta valorar (-1 si no hay)
const otraSinValorar = computed(() => (unido.value ? clip.value.unidos.findIndex((s, i) => i !== indice.value && !s.decision) : -1))
const seguir = () => {
  if (otraSinValorar.value >= 0) indice.value = otraSinValorar.value
  else emit('siguiente', { guardar: true })
}

const CAMPOS_AJUSTE = [
  { clave: 'antes', nombre: 'Antes' },
  { clave: 'despues', nombre: 'Después' }
]

const ajustando = ref(false)
const eligiendoArbitros = ref(false)
// Al pasar a otro clip se cierran el ajuste y el buscador de árbitros
watch(() => props.idTag, () => {
  indice.value = 0
  ajustando.value = false
  eligiendoArbitros.value = false
})

const ubicado = computed(() => tag.value.segundo !== null && tag.value.segundo !== undefined)
const sePuedeVer = computed(() => props.hayVideo && ubicado.value)

// Árbitros de esta jugada: los propios del clip o, si no tiene, los del partido
const usaArbitrosPartido = computed(() => !tag.value.arbitros?.length)
const arbitrosClip = computed(() => (usaArbitrosPartido.value ? props.arbitrosPartido : tag.value.arbitros))

// El clip se queda con los árbitros que se muestran (los del partido, si no tenía) al elegir quién decidió
const fijarArbitrosClip = () => {
  if (usaArbitrosPartido.value) tag.value.arbitros = props.arbitrosPartido.map(a => ({ ...a }))
}

const elegirDecision = (clave) => {
  fijarArbitrosClip()
  tag.value.decision = tag.value.decision === clave ? null : clave
}

const elegirArbitro = (id) => {
  fijarArbitrosClip()
  const actual = tag.value.jugada || {}
  tag.value.jugada = { ...actual, arbitro: Number(actual.arbitro) === Number(id) ? null : id }
}

// Árbitros propios de este clip; si se saca al que decidió, la decisión queda sin árbitro
const cambiarArbitros = (lista) => {
  tag.value.arbitros = lista.map(a => ({ ...a }))
  const decidio = tag.value.jugada?.arbitro
  if (decidio && !lista.some(a => Number(a.id) === Number(decidio))) tag.value.jugada = { ...tag.value.jugada, arbitro: null }
}

// Para los atajos de teclado del padre
defineExpose({ elegirDecision })
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.clip-actual { border: 2px solid var(--color-tag) !important; }
.herramientas .btn { padding: 2px 8px; font-size: 0.78rem; }
.boton-nav { width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.numero-clip {
  min-width: 1.6rem;
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--color-tag);
  color: #fff;
  font-size: 0.72rem;
  font-weight: 800;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.boton-situacion { cursor: pointer; }
.boton-situacion .bi { font-size: 0.65em; opacity: 0.7; }
.tiempo-clip { font-size: 0.85rem; font-weight: 700; font-variant-numeric: tabular-nums; }
.boton-decision { min-height: 44px; font-size: 0.85rem; padding-left: 4px; padding-right: 4px; white-space: nowrap; }
.boton-decision { background: var(--o-tarjeta, #fff); color: var(--o-texto, #0f172a); }
.boton-decision:hover { background: var(--o-superficie, #f8fafc); }
.boton-decision.elegida { border-width: 2px !important; }
.decision-correcta.elegida { background: #dcfce7; border-color: #16a34a !important; color: #166534; }
.decision-incorrecta.elegida { background: #fee2e2; border-color: #dc2626 !important; color: #991b1b; }
.decision-a_revisar.elegida { background: #fef3c7; border-color: #d97706 !important; color: #92400e; }
.boton-arbitro { min-height: 40px; }
.boton-siguiente { min-height: 46px; }
.ajuste-clip { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
.etiqueta-ajuste { min-width: 52px; color: var(--o-texto-medio, #475569); }
.valor-ajuste { min-width: 36px; text-align: center; font-weight: 800; font-variant-numeric: tabular-nums; }
</style>
