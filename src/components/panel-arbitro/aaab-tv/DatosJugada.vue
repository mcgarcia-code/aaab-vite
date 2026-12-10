<template>
  <div class="mt-2">
    <span v-if="abierta" class="form-label small fw-bold d-block mt-3 mb-0">Datos de la jugada <span class="fw-normal text-muted">(opcional)</span></span>
    <button v-else type="button" class="btn btn-link btn-sm p-0 fw-bold text-decoration-none" :aria-expanded="abierto" @click="abierto = !abierto">
      <i :class="['bi', abierto ? 'bi-chevron-down' : 'bi-chevron-right']" aria-hidden="true"></i>
      Datos de la jugada <span class="fw-normal text-muted">(opcional)</span>
      <span v-if="!abierto && resumen" class="fw-normal text-muted"> · {{ resumen }}</span>
    </button>
    <div v-if="abierta || abierto" class="row g-2 mt-1">
      <div class="col-6 col-md-3">
        <label :for="`${id}-zona`" class="form-label small fw-bold mb-1">Zona</label>
        <select :id="`${id}-zona`" :value="modelo.zona" class="form-select form-select-sm" @change="cambiar('zona', $event.target.value)">
          <option value="">—</option>
          <option v-for="(nombre, clave) in ZONAS_CANCHA" :key="clave" :value="clave">{{ nombre }}</option>
        </select>
      </div>
      <div class="col-6 col-md-3">
        <label :for="`${id}-arbitro`" class="form-label small fw-bold mb-1">Tomó la decisión</label>
        <select :id="`${id}-arbitro`" :value="modelo.arbitro ?? ''" class="form-select form-select-sm" :disabled="!arbitros.length"
                :aria-describedby="arbitros.length ? undefined : `${id}-arbitro-ayuda`"
                @change="cambiar('arbitro', $event.target.value ? Number($event.target.value) : null)">
          <option value="">—</option>
          <option v-for="a in arbitros" :key="a.id" :value="a.id">{{ a.nombre }}</option>
        </select>
        <span v-if="!arbitros.length" :id="`${id}-arbitro-ayuda`" class="form-text">Elegí antes los árbitros involucrados.</span>
      </div>
      <div class="col-6 col-md-3">
        <label :for="`${id}-sancion`" class="form-label small fw-bold mb-1">Sanción aplicada</label>
        <select :id="`${id}-sancion`" :value="modelo.sancion" class="form-select form-select-sm" @change="cambiar('sancion', $event.target.value)">
          <option value="">—</option>
          <option v-for="(nombre, clave) in SANCIONES" :key="clave" :value="clave">{{ nombre }}</option>
        </select>
      </div>
      <div class="col-6 col-md-3">
        <label :for="`${id}-correcta`" class="form-label small fw-bold mb-1">Correspondía</label>
        <select :id="`${id}-correcta`" :value="modelo.sancionCorrecta" class="form-select form-select-sm" @change="cambiar('sancionCorrecta', $event.target.value)">
          <option value="">— (la misma)</option>
          <option v-for="(nombre, clave) in SANCIONES" :key="clave" :value="clave">{{ nombre }}</option>
        </select>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ZONAS_CANCHA, SANCIONES, JUGADA_VACIA, resumenJugada } from '@/composables/useAaabTv'

// Datos de la jugada de un clip: zona de la cancha, qué árbitro tomó la decisión, sanción aplicada y la que correspondía.
// Todos opcionales; plegado por defecto (se abre solo si ya tiene algo cargado).
// v-model: { zona, arbitro, sancion, sancionCorrecta } o null. arbitro: id de uno de los árbitros involucrados
const props = defineProps({
  id: { type: String, required: true },
  // Árbitros involucrados del clip: [{ id, nombre }]
  arbitros: { type: Array, default: () => [] },
  // Siempre desplegado, sin el botón para plegar (en un modal)
  abierta: { type: Boolean, default: false }
})
const jugada = defineModel({ type: Object, default: null })

const modelo = computed(() => jugada.value || JUGADA_VACIA())
const resumen = computed(() => resumenJugada(jugada.value, props.arbitros))
const abierto = ref(!!resumen.value)

const cambiar = (campo, valor) => {
  const datos = { ...modelo.value, [campo]: valor || null }
  delete datos.equipo // el equipo ya no se usa (clips viejos)
  jugada.value = datos
}

// Si se saca de los involucrados al árbitro que tomó la decisión, se borra
watch(() => props.arbitros.map(a => a.id).join(','), () => {
  const elegido = jugada.value?.arbitro
  if (elegido && !props.arbitros.some(a => Number(a.id) === Number(elegido))) cambiar('arbitro', null)
})
</script>

