<template>
  <section class="linea-pistas mt-3" aria-label="Línea de tiempo por situación">
    <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
      <h6 class="fw-bold m-0 text-dark text-uppercase small d-flex align-items-center gap-2"><i class="bi bi-distribute-horizontal text-danger" aria-hidden="true"></i> Línea de tiempo</h6>
      <div class="btn-group btn-group-sm" role="group" aria-label="Zoom">
        <button type="button" class="btn btn-light border" :disabled="zoom <= ZOOM_MINIMO" aria-label="Alejar" @click="cambiarZoom(-1)">
          <i class="bi bi-zoom-out" aria-hidden="true"></i>
        </button>
        <span class="btn btn-light border disabled valor-zoom">{{ zoom }}x</span>
        <button type="button" class="btn btn-light border" :disabled="zoom >= ZOOM_MAXIMO" aria-label="Acercar" @click="cambiarZoom(1)">
          <i class="bi bi-zoom-in" aria-hidden="true"></i>
        </button>
      </div>
      <i class="bi bi-info-circle text-muted d-none d-md-inline" tabindex="0" role="img"
         aria-label="Tocá un clip para verlo, arrastralo para moverlo y arrastrá sus bordes para ajustar el inicio y el fin. Arrastrá sobre la regla para mover el tiempo; con Shift, más lento. La rueda del mouse sobre el video avanza cuadro a cuadro."
         title="Tocá un clip para verlo · arrastralo para moverlo · arrastrá sus bordes para ajustar el inicio y el fin · arrastrá sobre la regla para mover el tiempo (Shift: más lento) · rueda sobre el video: cuadro a cuadro"></i>
    </div>

    <div class="cuerpo">
      <!-- Nombres de las pistas (columna fija) -->
      <div class="nombres" aria-hidden="true">
        <div class="espacio-regla"></div>
        <div v-for="p in pistas" :key="p.nombre" class="nombre-pista text-truncate" :title="p.nombre">
          <span class="punto" :style="{ background: colorTag(p.color).solido }"></span> {{ p.nombre }}
        </div>
      </div>

      <div ref="desplazable" class="desplazable">
        <div ref="lienzo" class="lienzo" :class="{ recorriendo: !!recorrido }" :style="{ width: `${zoom * 100}%` }" @pointerdown="empezarRecorrido">
          <!-- Regla de tiempo -->
          <div class="regla">
            <span v-for="m in marcasRegla" :key="m" class="marca-regla" :style="{ left: porcentaje(m) + '%' }">
              {{ formatearTiempo(m) }}
            </span>
          </div>

          <!-- Una pista por situación -->
          <div v-for="p in pistas" :key="p.nombre" class="pista">
            <!-- Un clip unido tiene un bloque por cada parte (fijos: para moverlos hay que separarlo) -->
            <button v-for="{ t, tramo, i, unido } in bloquesDe(p.tags)" :key="`${t.id}-${i}`" type="button" class="bloque" :class="{ unido, publicado: t.publicado, arrastrando: arrastre?.id === t.id, activo: t.id === activo }"
                    :style="estiloBloque(t, tramo)" :title="`${numeros[t.id] ? numeros[t.id] + '. ' : ''}${t.titulo}${unido ? ' (clip unido)' : ''}`"
                    :aria-current="t.id === activo ? 'true' : undefined"
                    :aria-label="`${numeros[t.id] ? 'Clip ' + numeros[t.id] + ', ' : ''}${t.titulo}: ${formatearTiempo(tramo.inicio)} a ${formatearTiempo(tramo.fin)}. ${unido ? 'Clip unido' : 'Flechas para moverlo 1 segundo'}`"
                    @pointerdown.stop="empezar($event, t, 'mover')"
                    @keydown.left.prevent="moverTag(t.id, -1)" @keydown.right.prevent="moverTag(t.id, 1)"
                    @keydown.enter.prevent="emit('ver', t)">
              <span v-if="!unido" class="borde inicio" @pointerdown.stop="empezar($event, t, 'inicio')"></span>
              <span v-if="!unido" class="momento" :style="{ left: momentoEnBloque(t) + '%' }"></span>
              <span v-if="numeros[t.id]" class="numero" :style="{ color: colorTag(t.color).texto }" aria-hidden="true">{{ numeros[t.id] }}</span>
              <span v-if="!unido" class="borde fin" @pointerdown.stop="empezar($event, t, 'fin')"></span>
            </button>
          </div>

          <span class="cabezal" :style="{ left: porcentaje(tiempo) + '%' }" aria-hidden="true"></span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useAaabTv, colorTag, formatearTiempo, limitesDeTag, ventanaDeTag, tramosDeTag, esClipUnido } from '@/composables/useAaabTv'

// Línea de tiempo del análisis, como en Dartfish: una pista por situación con sus clips.
// - Tocar un clip lo reproduce (emite "ver"); tocar la regla o una pista vacía salta a ese momento ("saltar").
// - Arrastrar un clip mueve el momento marcado; arrastrar sus bordes ajusta cuántos segundos antes y después dura.
// - Zoom de 1x a 16x, con desplazamiento horizontal; mientras se reproduce, sigue al cabezal.
const props = defineProps({
  duracion: { type: Number, required: true },
  tiempo: { type: Number, default: 0 },
  tags: { type: Array, required: true },
  // Partido completo: la parte del video que se ve (de un clip unido se muestran solo los tramos de esa parte)
  parte: { type: String, default: null },
  botones: { type: Array, default: () => [] },
  // Id del clip que se está viendo (se resalta, igual que en la lista de clips)
  activo: { type: [String, Number], default: null },
  // Número de cada clip (id → número), el mismo que en la lista de clips
  numeros: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['saltar', 'ver'])

const { fijarTag, moverTag } = useAaabTv()

const ZOOM_MINIMO = 1
const ZOOM_MAXIMO = 16
const PASOS_REGLA = [5, 10, 30, 60, 120, 300, 600, 900]
const MARCAS_VISIBLES = 8
// Menos de esto entre que se aprieta y se suelta es un toque, no un arrastre
const UMBRAL_ARRASTRE = 4

const zoom = ref(1)
const desplazable = ref(null)
const lienzo = ref(null)

const porcentaje = (segundo) => (props.duracion ? Math.min(100, Math.max(0, (segundo / props.duracion) * 100)) : 0)

// Pistas en el orden de "Mis botones"; las situaciones que ya no están en el panel van al final
const pistas = computed(() => {
  const conTiempo = props.tags.filter(t => t.segundo !== null)
  const nombres = [...new Set(conTiempo.map(t => t.nombre))]
  const orden = (nombre) => {
    const i = props.botones.findIndex(b => b.nombre === nombre)
    return i === -1 ? Number.MAX_SAFE_INTEGER : i
  }
  return nombres
    .sort((a, b) => orden(a) - orden(b) || a.localeCompare(b))
    .map(nombre => {
      const tags = conTiempo.filter(t => t.nombre === nombre)
      return { nombre, color: tags.at(0).color, tags }
    })
})

const bloquesDe = (tags) => tags.flatMap(t =>
  tramosDeTag(t, props.duracion).filter(tramo => !props.parte || tramo.parte === props.parte).map((tramo, i) => ({ t, tramo, i, unido: esClipUnido(t) })))
const estiloBloque = (t, { inicio, fin }) => {
  return {
    left: porcentaje(inicio) + '%',
    width: Math.max(0.4, porcentaje(fin) - porcentaje(inicio)) + '%',
    background: colorTag(t.color).fondo,
    borderColor: colorTag(t.color).solido
  }
}
const momentoEnBloque = (t) => {
  const { inicio, duracion } = limitesDeTag(t, props.duracion)
  return duracion ? ((t.segundo - inicio) / duracion) * 100 : 50
}

// Regla: un paso que deje unas 8 marcas en la parte visible
const marcasRegla = computed(() => {
  if (!props.duracion) return []
  const visible = props.duracion / zoom.value
  const paso = PASOS_REGLA.find(p => visible / p <= MARCAS_VISIBLES) || PASOS_REGLA.at(-1)
  const marcas = []
  for (let s = 0; s <= props.duracion; s += paso) marcas.push(s)
  return marcas
})

const cambiarZoom = (sentido) => {
  const caja = desplazable.value
  // Se mantiene a la vista el mismo momento (el cabezal) al acercar o alejar
  zoom.value = Math.min(ZOOM_MAXIMO, Math.max(ZOOM_MINIMO, sentido > 0 ? zoom.value * 2 : zoom.value / 2))
  requestAnimationFrame(() => {
    if (!caja || !lienzo.value) return
    caja.scrollLeft = (porcentaje(props.tiempo) / 100) * lienzo.value.scrollWidth - caja.clientWidth / 2
  })
}

const segundoEn = (clientX) => {
  const caja = lienzo.value.getBoundingClientRect()
  return Math.min(props.duracion, Math.max(0, ((clientX - caja.left) / caja.width) * props.duracion))
}

// ─── Recorrer el tiempo arrastrando sobre la regla o una pista vacía ───
// Sin Shift, el cabezal sigue al mouse; con Shift, se mueve 10 veces más lento desde donde estaba (para afinar)
const FACTOR_LENTO = 0.1
const recorrido = ref(null)

const alRecorrer = (e) => {
  const r = recorrido.value
  if (!r) return
  if (e.shiftKey) r.segundo += (e.clientX - r.x) / r.pxPorSegundo * FACTOR_LENTO
  else r.segundo = segundoEn(e.clientX)
  r.segundo = Math.min(props.duracion, Math.max(0, r.segundo))
  r.x = e.clientX
  emit('saltar', r.segundo)
}

const terminarRecorrido = () => {
  recorrido.value = null
  window.removeEventListener('pointermove', alRecorrer)
  window.removeEventListener('pointerup', terminarRecorrido)
  window.removeEventListener('pointercancel', terminarRecorrido)
}

const empezarRecorrido = (e) => {
  if (!props.duracion || !lienzo.value || e.button > 0) return
  e.preventDefault()
  const segundo = e.shiftKey ? props.tiempo : segundoEn(e.clientX)
  recorrido.value = { x: e.clientX, segundo, pxPorSegundo: lienzo.value.getBoundingClientRect().width / props.duracion }
  emit('saltar', segundo)
  window.addEventListener('pointermove', alRecorrer)
  window.addEventListener('pointerup', terminarRecorrido)
  window.addEventListener('pointercancel', terminarRecorrido)
}

// ─── Arrastre ─────────────────────────────────────────────
const arrastre = ref(null)

const alMover = (e) => {
  const a = arrastre.value
  if (!a) return
  if (Math.abs(e.clientX - a.x) >= UMBRAL_ARRASTRE) a.movio = true
  if (!a.movio || a.fijo) return
  const delta = (e.clientX - a.x) / a.pxPorSegundo
  if (a.modo === 'mover') fijarTag(a.id, { segundo: a.original.segundo + delta })
  else if (a.modo === 'inicio') fijarTag(a.id, { antes: a.original.antes - delta })
  else fijarTag(a.id, { despues: a.original.despues + delta })
}

const alSoltar = () => {
  const a = arrastre.value
  window.removeEventListener('pointermove', alMover)
  window.removeEventListener('pointerup', alSoltar)
  window.removeEventListener('pointercancel', alSoltar)
  arrastre.value = null
  // Un toque sin arrastrar reproduce el clip
  if (a && !a.movio) emit('ver', a.tag)
}

const empezar = (e, tag, modo) => {
  if (!lienzo.value || !props.duracion) return
  e.preventDefault()
  arrastre.value = {
    id: tag.id,
    tag,
    modo,
    x: e.clientX,
    movio: false,
    fijo: esClipUnido(tag),
    pxPorSegundo: lienzo.value.getBoundingClientRect().width / props.duracion,
    original: { segundo: tag.segundo, antes: ventanaDeTag(tag, 'antes'), despues: ventanaDeTag(tag, 'despues') }
  }
  window.addEventListener('pointermove', alMover)
  window.addEventListener('pointerup', alSoltar)
  window.addEventListener('pointercancel', alSoltar)
}

// Mientras se reproduce, si el cabezal sale de la parte visible, se lleva a la vista
watch(() => props.tiempo, (t) => {
  const caja = desplazable.value
  if (!caja || !lienzo.value || arrastre.value || recorrido.value || zoom.value === 1) return
  const x = (porcentaje(t) / 100) * lienzo.value.scrollWidth
  if (x < caja.scrollLeft || x > caja.scrollLeft + caja.clientWidth) caja.scrollLeft = x - caja.clientWidth * 0.1
})

onBeforeUnmount(() => {
  alSoltar()
  terminarRecorrido()
})
</script>

<style scoped>
.bloque.unido { border-style: dashed; cursor: pointer; }
.linea-pistas { user-select: none; }
.valor-zoom { min-width: 46px; font-variant-numeric: tabular-nums; opacity: 1; }
.cuerpo { display: flex; border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; overflow: hidden; }
.nombres { flex: 0 0 7.5rem; border-right: 1px solid var(--o-borde, #e2e8f0); background: var(--o-tarjeta, #fff); }
.espacio-regla { height: 22px; border-bottom: 1px solid var(--o-borde, #e2e8f0); }
.nombre-pista {
  height: 30px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 8px;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--o-texto-medio, #475569);
  border-bottom: 1px solid var(--o-borde, #f1f5f9);
}
.punto { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.desplazable { flex: 1; overflow-x: auto; overflow-y: hidden; }
.lienzo { position: relative; min-width: 100%; cursor: pointer; }
.lienzo.recorriendo { cursor: ew-resize; }
.regla { position: relative; height: 22px; border-bottom: 1px solid var(--o-borde, #e2e8f0); }
.marca-regla {
  position: absolute;
  top: 3px;
  padding-left: 3px;
  border-left: 1px solid var(--o-borde, #cbd5e1);
  font-size: 0.65rem;
  color: var(--o-texto-suave, #64748b);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.pista { position: relative; height: 30px; border-bottom: 1px solid var(--o-borde, #f1f5f9); }
.bloque {
  position: absolute;
  top: 5px;
  height: 20px;
  min-width: 6px;
  padding: 0;
  border: 2px solid;
  border-radius: 5px;
  cursor: grab;
  touch-action: none;
}
.bloque.publicado { opacity: 0.55; }
.bloque.arrastrando { cursor: grabbing; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.25); z-index: 2; }
.bloque:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 1px; }
/* El clip que se está viendo: el mismo que se resalta en la lista */
.bloque.activo { top: 2px; height: 26px; box-shadow: 0 0 0 2px var(--o-texto, #0f172a), 0 2px 8px rgba(15, 23, 42, 0.3); z-index: 3; }
.numero {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 5px;
  overflow: hidden;
  font-size: 0.65rem;
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}
.borde { position: absolute; top: -2px; bottom: -2px; width: 8px; cursor: ew-resize; touch-action: none; }
.borde.inicio { left: -4px; }
.borde.fin { right: -4px; }
.momento { position: absolute; top: 2px; bottom: 2px; width: 2px; margin-left: -1px; background: var(--o-texto, #0f172a); pointer-events: none; }
.cabezal { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #dc2626; pointer-events: none; }
@media (max-width: 575px) {
  .nombres { flex-basis: 5.5rem; }
}
</style>
