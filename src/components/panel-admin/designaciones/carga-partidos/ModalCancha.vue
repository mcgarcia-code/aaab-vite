<template>
  <ModalBase
    :show="show"
    titulo="Asignar cancha"
    icono="stadium"
    colorIcono="bg-danger text-white"
    maxWidth="480px"
    @close="emit('close')"
  >
    <p class="text-muted small mb-3" v-if="partido">
      {{ partido.local || '?' }} vs {{ partido.visitante || '?' }}
    </p>

    <label for="buscador-cancha" class="form-label small fw-bold">Cancha</label>
    <div class="input-group mb-2">
      <span class="input-group-text bg-body border-secondary-subtle"><i class="bi bi-search"></i></span>
      <input
        id="buscador-cancha"
        ref="inputBusqueda"
        v-model="busqueda"
        type="search"
        class="form-control shadow-none border-secondary-subtle"
        placeholder="Buscar por cancha o club..."
        autocomplete="off"
        @keydown.enter.prevent="elegirPrimera"
      >
    </div>

    <div v-if="canchaSeleccionada" class="small mb-2">
      <span class="text-muted">Seleccionada:</span>
      <strong>{{ canchaSeleccionada.cj_nombre }}</strong>
      <span class="text-muted"> — {{ canchaSeleccionada.club_nombre }}</span>
    </div>

    <div class="list-group lista-canchas">
      <button
        v-for="cj in canchasFiltradas"
        :key="cj.cj_id"
        type="button"
        class="list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2"
        :class="{ active: cj.cj_id === modelValue }"
        @click="seleccion = cj.cj_id"
      >
        <span class="text-truncate">
          <span class="fw-semibold">{{ cj.cj_nombre }}</span>
          <span class="small opacity-75 d-block text-truncate">{{ cj.club_nombre }}</span>
        </span>
        <i v-if="cj.cj_id === modelValue" class="bi bi-check-lg flex-shrink-0"></i>
      </button>
      <div v-if="canchasFiltradas.length === 0" class="list-group-item text-muted small text-center py-3">
        No hay canchas que coincidan con "{{ busqueda }}"
      </div>
    </div>

    <template #footer>
      <button
        type="button"
        @click="emit('close')"
        class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-md-0"
        :disabled="guardando"
      >
        Cancelar
      </button>
      <button
        type="button"
        @click="emit('confirmar')"
        class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100"
        :disabled="guardando || !modelValue"
      >
        <span v-if="guardando" class="spinner-border spinner-border-sm me-2"></span>
        {{ guardando ? 'Guardando...' : 'Guardar' }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import { normalizarTexto } from '@/utils/texto'

// Elegir la cancha de un partido que llegó sin cancha desde el Excel.
// Buscador por nombre de cancha o club en vez de un select largo.
// v-model: cj_id de la cancha elegida
const props = defineProps({
  show: { type: Boolean, default: false },
  partido: { type: Object, default: null },
  camposJuego: { type: Array, default: () => [] },
  modelValue: { type: [String, Number], default: '' },
  guardando: { type: Boolean, default: false }
})

const emit = defineEmits(['close', 'confirmar', 'update:modelValue'])

const busqueda = ref('')
const inputBusqueda = ref(null)

// v-model hacia afuera: conserva el tipo del cj_id (número)
const seleccion = computed({
  get: () => props.modelValue,
  set: (valor) => emit('update:modelValue', valor)
})

const canchaSeleccionada = computed(() =>
  props.camposJuego.find(cj => cj.cj_id === props.modelValue) || null
)

// Cada palabra buscada tiene que aparecer en el nombre de la cancha o del club
const canchasFiltradas = computed(() => {
  const palabras = normalizarTexto(busqueda.value).split(/\s+/).filter(Boolean)
  if (palabras.length === 0) return props.camposJuego
  return props.camposJuego.filter(cj => {
    const texto = normalizarTexto(`${cj.cj_nombre} ${cj.club_nombre}`)
    return palabras.every(palabra => texto.includes(palabra))
  })
})

// Enter en el buscador: elige la primera coincidencia
const elegirPrimera = () => {
  if (canchasFiltradas.value.length > 0) seleccion.value = canchasFiltradas.value[0].cj_id
}

watch(() => props.show, async (visible) => {
  if (!visible) return
  busqueda.value = ''
  await nextTick()
  inputBusqueda.value?.focus()
})
</script>

<style scoped>
.lista-canchas {
  max-height: 320px;
  overflow-y: auto;
}
</style>
