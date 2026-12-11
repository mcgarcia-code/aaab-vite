<template>
  <ModalBase :show="!!tag" :titulo="tag ? `Valorar: ${tag.titulo || tag.nombre}` : 'Valorar'" icono="bi-clipboard-check"
             color-icono="bg-danger-subtle text-danger" max-width="640px" :hay-cambios="hayCambios" @close="emit('cerrar')">
    <form v-if="tag" id="form-valorar-tag" novalidate @submit.prevent="guardar">
      <div class="d-flex align-items-center gap-2 flex-wrap mb-3">
        <span class="estado-pill" :style="{ background: colorTag(tag.color).fondo, color: colorTag(tag.color).texto }">{{ tag.nombre }}</span>
        <span v-if="momento" class="small text-muted">{{ momento }}</span>
      </div>

      <label for="valorar-decision" class="form-label small fw-bold">Decisión arbitral</label>
      <select id="valorar-decision" v-model="form.decision" class="form-select mb-3">
        <option :value="null">Sin valorar</option>
        <option v-for="(d, clave) in DECISIONES" :key="clave" :value="clave">{{ d.etiqueta }}</option>
      </select>

      <span class="form-label small fw-bold d-block">Árbitros involucrados</span>
      <p v-if="usaArbitrosPartido" class="small text-muted mb-1">
        <i class="bi bi-people" aria-hidden="true"></i> Los del partido. Cambialos si en esta jugada fue otro.
      </p>
      <SelectorArbitros id="valorar-arbitros" v-model="form.arbitros" />

      <DatosJugada id="valorar-jugada" v-model="form.jugada" :arbitros="form.arbitros" abierta />
      <p v-if="error" class="text-danger small fw-semibold mt-2 mb-0" role="alert">{{ error }}</p>
    </form>

    <template #footer>
      <div class="d-flex gap-2 justify-content-end w-100">
        <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold" @click="emit('cerrar')">Cancelar</button>
        <button type="submit" form="form-valorar-tag" class="btn btn-danger rounded-pill px-4 fw-bold">Guardar</button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import SelectorArbitros from '@/components/SelectorArbitros.vue'
import DatosJugada from '@/components/panel-arbitro/aaab-tv/DatosJugada.vue'
import { DECISIONES, colorTag, faltaSancionEscrita } from '@/utils/aaabTv'

// Modal para valorar un tag del análisis: decisión, árbitros involucrados y datos de la jugada.
// Lo usan todos (también los árbitros): sale en las estadísticas del partido. Trabaja sobre una copia
// y la devuelve al guardar con 'guardar' ({ decision, arbitros, jugada }); Cancelar no cambia nada
const props = defineProps({
  // Tag a valorar (null: cerrado)
  tag: { type: Object, default: null },
  // Texto del momento del tag (ej. "12:30 – 12:46")
  momento: { type: String, default: '' },
  // Árbitros del partido ([{ id, nombre }]): con ellos arranca un clip que todavía no tiene árbitros
  arbitrosPartido: { type: Array, default: () => [] }
})
const emit = defineEmits(['cerrar', 'guardar'])

const form = reactive({ decision: null, arbitros: [], jugada: null })
const error = ref('')
const usaArbitrosPartido = computed(() => !props.tag?.arbitros?.length && props.arbitrosPartido.length > 0)
const original = () => ({
  decision: props.tag?.decision ?? null,
  arbitros: (props.tag?.arbitros?.length ? props.tag.arbitros : props.arbitrosPartido).map(a => ({ ...a })),
  jugada: props.tag?.jugada ? { ...props.tag.jugada } : null
})
watch(() => props.tag, (t) => {
  error.value = ''
  if (t) Object.assign(form, original())
}, { immediate: true })

const hayCambios = computed(() => !!props.tag && JSON.stringify(form) !== JSON.stringify(original()))

const guardar = () => {
  if (faltaSancionEscrita(form.jugada)) {
    error.value = 'Elegiste "Otra" en la sanción: escribí cuál fue.'
    return
  }
  error.value = ''
  emit('guardar', { decision: form.decision, arbitros: [...form.arbitros], jugada: form.jugada ? { ...form.jugada } : null })
}
</script>
