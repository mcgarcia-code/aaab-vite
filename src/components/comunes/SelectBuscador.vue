<template>
  <div ref="contenedor" class="select-buscador">
    <button
      :id="id"
      type="button"
      class="form-select text-start shadow-none border-secondary-subtle text-truncate"
      :class="{ 'text-muted': !elegida, 'is-invalid': invalido }"
      :disabled="deshabilitado || cargando"
      :aria-expanded="abierto"
      @click="alternar"
    >
      <template v-if="cargando">Cargando...</template>
      <template v-else-if="elegida">
        {{ elegida.etiqueta }}<span v-if="elegida.detalle" class="text-muted small"> — {{ elegida.detalle }}</span>
      </template>
      <template v-else>{{ placeholder }}</template>
    </button>

    <div v-if="abierto" class="panel-opciones border rounded-3 shadow-sm mt-1 bg-body">
      <div class="p-2 border-bottom">
        <div class="input-group input-group-sm">
          <span class="input-group-text bg-body border-secondary-subtle"><i class="bi bi-search"></i></span>
          <input
            ref="inputBusqueda"
            v-model="busqueda"
            type="search"
            class="form-control shadow-none border-secondary-subtle"
            :placeholder="placeholderBusqueda"
            :aria-label="placeholderBusqueda"
            autocomplete="off"
            @keydown.enter.prevent="elegirPrimera"
            @keydown.esc.stop.prevent="cerrar"
          >
        </div>
      </div>

      <div class="list-group list-group-flush lista-opciones">
        <button
          v-for="o in filtradas"
          :key="o.valor"
          type="button"
          class="list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2 py-2"
          :class="{ active: esElegida(o) }"
          @click="elegir(o)"
        >
          <span class="text-truncate">
            <span class="fw-semibold">{{ o.etiqueta }}</span>
            <span v-if="o.detalle" class="small opacity-75 d-block text-truncate">{{ o.detalle }}</span>
          </span>
          <i v-if="esElegida(o)" class="bi bi-check-lg flex-shrink-0"></i>
        </button>
        <div v-if="filtradas.length === 0" class="list-group-item text-muted small text-center py-3">
          {{ busqueda ? `No hay resultados para "${busqueda}"` : textoVacio }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onBeforeUnmount } from 'vue'
import { normalizarTexto } from '@/utils/texto'

// Select con buscador: un botón con el valor elegido que despliega la lista filtrable.
// opciones: [{ valor, etiqueta, detalle? }]. v-model: el valor elegido.
const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  opciones: { type: Array, default: () => [] },
  id: { type: String, default: undefined },
  placeholder: { type: String, default: 'Elegí una opción' },
  placeholderBusqueda: { type: String, default: 'Buscar...' },
  textoVacio: { type: String, default: 'No hay opciones' },
  cargando: { type: Boolean, default: false },
  deshabilitado: { type: Boolean, default: false },
  invalido: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue'])

const abierto = ref(false)
const busqueda = ref('')
const contenedor = ref(null)
const inputBusqueda = ref(null)

const esElegida = (o) => String(o.valor) === String(props.modelValue)

const elegida = computed(() => props.opciones.find(esElegida) || null)

// Cada palabra buscada tiene que aparecer en la etiqueta o en el detalle
const filtradas = computed(() => {
  const palabras = normalizarTexto(busqueda.value).split(' ').filter(Boolean)
  if (palabras.length === 0) return props.opciones
  return props.opciones.filter(o => {
    const texto = normalizarTexto(`${o.etiqueta} ${o.detalle || ''}`)
    return palabras.every(palabra => texto.includes(palabra))
  })
})

const clickAfuera = (e) => {
  if (contenedor.value && !contenedor.value.contains(e.target)) cerrar()
}

const abrir = async () => {
  abierto.value = true
  busqueda.value = ''
  document.addEventListener('mousedown', clickAfuera)
  await nextTick()
  inputBusqueda.value?.focus()
}

const cerrar = () => {
  abierto.value = false
  document.removeEventListener('mousedown', clickAfuera)
}

const alternar = () => (abierto.value ? cerrar() : abrir())

const elegir = (o) => {
  emit('update:modelValue', o.valor)
  cerrar()
}

const elegirPrimera = () => {
  if (filtradas.value.length > 0) elegir(filtradas.value[0])
}

onBeforeUnmount(() => document.removeEventListener('mousedown', clickAfuera))
</script>

<style scoped>
.select-buscador {
  position: relative;
}

.lista-opciones {
  max-height: 260px;
  overflow-y: auto;
}
</style>
